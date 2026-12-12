import ConnectedProfile from '../models/ConnectedProfile.js';
import {
  ConnectorError,
  normalizePlatformInput,
} from './connectors/profileConnectorBase.js';
import {
  getPlatformSpec,
  fetchPlatformMetrics,
} from './connectors/profileConnectorRegistry.js';
import { recomputeAndSaveCategoryScores } from './categoryScoringService.js';

const MANUAL_REFRESH_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes per platform per user
const FAILED_SYNC_COOLDOWN_MS = 30_000;
const DEFAULT_SYNC_INTERVAL_HOURS = 1; // Hourly background re-sync (Phase 11.2)

export async function connectOrUpdateProfile(userId, platform, handleOrUrl) {
  const spec = getPlatformSpec(platform);
  if (!spec) {
    throw new ConnectorError('INVALID_INPUT', `Unsupported platform "${platform}".`, 400);
  }

  const { handle, profileUrl } = normalizePlatformInput(platform, handleOrUrl);
  const now = new Date();

  if (spec.linkOnly) {
    const profile = await ConnectedProfile.findOneAndUpdate(
      { userId, platform },
      {
        userId,
        platform,
        tier: spec.tier,
        handle,
        profileUrl,
        status: 'link_only',
        lastSyncedAt: null,
        lastCheckedAt: now,
        nextSyncAt: null,
        lastSyncError: null,
        lastSyncErrorCode: null,
        rawMetrics: null,
      },
      { upsert: true, returnDocument: 'after' }
    );
    const categoryScore = await recomputeAndSaveCategoryScores(userId);
    return { profile, categoryScore };
  }

  const existing = await ConnectedProfile.findOne({ userId, platform });
  if (existing && existing.handle.toLowerCase() === handle.toLowerCase()) {
    return refreshConnectedProfile(userId, platform);
  }

  const profile = await ConnectedProfile.findOneAndUpdate(
    { userId, platform },
    {
      userId,
      platform,
      tier: spec.tier,
      handle,
      profileUrl,
      status: 'unverified',
      lastCheckedAt: now,
      lastSyncedAt: null,
      lastSyncError: null,
      lastSyncErrorCode: null,
      nextSyncAt: new Date(now.getTime() + FAILED_SYNC_COOLDOWN_MS),
      rawMetrics: null,
    },
    { upsert: true, returnDocument: 'after' }
  );

  return syncProfile(profile);
}

async function syncProfile(profile) {
  const { platform, handle, userId } = profile;
  let metrics;
  let failure;
  try {
    metrics = await fetchPlatformMetrics(platform, handle);
  } catch (error) {
    failure = error instanceof ConnectorError
      ? error
      : new ConnectorError('UNAVAILABLE', 'Profile metrics are temporarily unavailable.', 503);
  }

  const checked = new Date();
  const cachedMetrics = profile.lastSyncedAt && profile.rawMetrics;
  const update = failure ? {
    status: cachedMetrics ? 'connected' : 'unavailable',
    lastCheckedAt: checked,
    lastSyncError: failure.message,
    lastSyncErrorCode: failure.code,
    nextSyncAt: new Date(checked.getTime() + Math.max(FAILED_SYNC_COOLDOWN_MS, failure.retryAfterMs || 0)),
  } : {
    status: 'connected',
    profileUrl: metrics.profileUrl || profile.profileUrl,
    rawMetrics: metrics,
    lastSyncedAt: checked,
    lastCheckedAt: checked,
    lastSyncError: null,
    lastSyncErrorCode: null,
    nextSyncAt: new Date(checked.getTime() + MANUAL_REFRESH_COOLDOWN_MS),
  };
  // Apply the result only to the profile that was checked. An edit or disconnect can finish first.
  const updated = await ConnectedProfile.findOneAndUpdate(
    { _id: profile._id, userId, platform, handle, updatedAt: profile.updatedAt },
    update,
    { returnDocument: 'after' }
  );
  if (!updated) throw new ConnectorError('INVALID_INPUT', 'The profile changed during sync. Refresh and try again.', 409);
  const categoryScore = await recomputeAndSaveCategoryScores(userId);
  return { profile: updated, categoryScore };
}

export async function refreshConnectedProfile(userId, platform, { bypassCooldown = false } = {}) {
  const profile = await ConnectedProfile.findOne({ userId, platform });
  if (!profile) {
    throw new ConnectorError('NOT_FOUND', `No ${platform} profile is connected.`, 404);
  }

  if (getPlatformSpec(platform)?.linkOnly) {
    const categoryScore = await recomputeAndSaveCategoryScores(userId);
    return { profile, categoryScore };
  }

  const failed = Boolean(profile.lastSyncError);
  const fallbackCooldown = failed ? FAILED_SYNC_COOLDOWN_MS : MANUAL_REFRESH_COOLDOWN_MS;
  const nextTime = profile.nextSyncAt?.getTime() ||
    (profile.lastCheckedAt ? profile.lastCheckedAt.getTime() + fallbackCooldown : 0);
  const remainingMs = nextTime - Date.now();
  if (remainingMs > 0 && (!bypassCooldown || failed)) {
    const err = new ConnectorError(
      failed ? 'RETRY_PENDING' : 'COOLDOWN',
      failed ? 'The last sync failed. Try again after the retry window.' : 'This profile synced recently.',
      429
    );
    err.retryAfterMs = remainingMs;
    err.nextSyncAt = new Date(nextTime).toISOString();
    throw err;
  }

  return syncProfile(profile);
}

export async function disconnectProfile(userId, platform) {
  const removed = await ConnectedProfile.findOneAndDelete({ userId, platform });
  if (!removed) {
    throw new ConnectorError('NOT_FOUND', `No connected ${platform} profile found.`, 404);
  }
  const categoryScore = await recomputeAndSaveCategoryScores(userId);
  return { categoryScore };
}

export async function refreshAllConnectedProfiles(userId) {
  const profiles = await ConnectedProfile.find({ userId, tier: { $in: ['A', 'B'] } });
  const results = [];
  for (const profile of profiles) {
    try {
      const res = await refreshConnectedProfile(userId, profile.platform);
      results.push({
        platform: profile.platform,
        status: res.profile.lastSyncError ? 'unavailable' : res.profile.status,
        nextSyncAt: res.profile.nextSyncAt || null,
        error: res.profile.lastSyncError || null,
      });
    } catch (err) {
      results.push({
        platform: profile.platform,
        status: err.code === 'COOLDOWN' ? 'cooldown' : err.code === 'RETRY_PENDING' ? 'retry_pending' : 'unavailable',
        error: err.message,
        retryAfterMs: err.retryAfterMs || null,
        nextSyncAt: err.nextSyncAt || null,
      });
    }
  }
  const categoryScore = await recomputeAndSaveCategoryScores(userId);
  return { results, categoryScore };
}

export async function runScheduledProfileSyncBatch() {
  const hours = Math.max(1, Number(process.env.PROFILE_SYNC_INTERVAL_HOURS) || DEFAULT_SYNC_INTERVAL_HOURS);
  const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);

  const staleProfiles = await ConnectedProfile.find({
    tier: { $in: ['A', 'B'] },
    $or: [{ lastCheckedAt: null }, { lastCheckedAt: { $lte: cutoff } }],
  }).limit(50);

  console.log(`[ProfileSync] Hourly sync started (interval=${hours}h, queued=${staleProfiles.length})`);
  let synced = 0;
  let unavailable = 0;

  for (const profile of staleProfiles) {
    try {
      const res = await refreshConnectedProfile(profile.userId, profile.platform, { bypassCooldown: true });
      if (!res.profile.lastSyncError) synced++;
      else unavailable++;
    } catch (err) {
      unavailable++;
      console.warn(`[ProfileSync] Background sync failed for ${profile.platform}: ${err.code || err.name}`);
    }
  }

  console.log(`[ProfileSync] Hourly sync complete (synced=${synced}, unavailable=${unavailable})`);
  return { queued: staleProfiles.length, synced, unavailable };
}

let syncTimer = null;

export function startScheduledProfileSync() {
  if (process.env.NODE_ENV === 'test' || syncTimer) return;
  const intervalHours = Math.max(
    1,
    Number(process.env.PROFILE_SYNC_INTERVAL_HOURS) || DEFAULT_SYNC_INTERVAL_HOURS
  );
  const checkMs = intervalHours * 60 * 60 * 1000;
  console.log(`[ProfileSync] Scheduled hourly background sync every ${intervalHours}h`);
  syncTimer = setInterval(() => {
    runScheduledProfileSyncBatch().catch((err) =>
      console.error('[ProfileSync] Scheduled batch error:', err.message)
    );
  }, checkMs);
  if (typeof syncTimer.unref === 'function') syncTimer.unref();
}

export default {
  MANUAL_REFRESH_COOLDOWN_MS,
  connectOrUpdateProfile,
  refreshConnectedProfile,
  refreshAllConnectedProfiles,
  disconnectProfile,
  runScheduledProfileSyncBatch,
  startScheduledProfileSync,
};


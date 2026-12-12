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
        lastSyncError: null,
        lastSyncErrorCode: null,
        rawMetrics: null,
      },
      { upsert: true, new: true }
    );
    const categoryScore = await recomputeAndSaveCategoryScores(userId);
    return { profile, categoryScore };
  }

  let profile = await ConnectedProfile.findOneAndUpdate(
    { userId, platform },
    {
      userId,
      platform,
      tier: spec.tier,
      handle,
      profileUrl,
      status: 'unverified',
      lastCheckedAt: now,
      lastSyncError: null,
      lastSyncErrorCode: null,
    },
    { upsert: true, new: true }
  );

  try {
    const metrics = await fetchPlatformMetrics(platform, handle);
    profile.status = 'connected';
    profile.profileUrl = metrics?.profileUrl || profileUrl;
    profile.rawMetrics = metrics;
    profile.lastSyncedAt = new Date();
    profile.lastCheckedAt = profile.lastSyncedAt;
    profile.lastSyncError = null;
    profile.lastSyncErrorCode = null;
    await profile.save();
  } catch (err) {
    profile.status = 'unavailable';
    profile.lastCheckedAt = new Date();
    profile.lastSyncError = err.message || 'Unable to sync profile metrics';
    profile.lastSyncErrorCode = err instanceof ConnectorError ? err.code : 'UNAVAILABLE';
    if (err instanceof ConnectorError && err.code === 'NOT_FOUND') {
      profile.rawMetrics = null;
    }
    await profile.save();
  }

  const categoryScore = await recomputeAndSaveCategoryScores(userId);
  return { profile, categoryScore };
}

export async function refreshConnectedProfile(userId, platform, { bypassCooldown = false } = {}) {
  const profile = await ConnectedProfile.findOne({ userId, platform });
  if (!profile) {
    throw new ConnectorError('NOT_FOUND', `No ${platform} profile is connected.`, 404);
  }

  const spec = getPlatformSpec(platform);
  if (spec?.linkOnly) {
    const categoryScore = await recomputeAndSaveCategoryScores(userId);
    return { profile, categoryScore };
  }

  if (!bypassCooldown && profile.lastCheckedAt) {
    const elapsed = Date.now() - new Date(profile.lastCheckedAt).getTime();
    if (elapsed < MANUAL_REFRESH_COOLDOWN_MS) {
      const remainingMs = MANUAL_REFRESH_COOLDOWN_MS - elapsed;
      const waitMinutes = Math.ceil(remainingMs / 60000);
      const err = new ConnectorError(
        'RATE_LIMITED',
        `Available again in ${waitMinutes}m — ${spec.label} can only be synced once every 5 minutes.`,
        429
      );
      err.retryAfterMs = remainingMs;
      err.nextSyncAt = new Date(Date.now() + remainingMs).toISOString();
      throw err;
    }
  }

  try {
    const metrics = await fetchPlatformMetrics(platform, profile.handle);
    profile.status = 'connected';
    profile.profileUrl = metrics?.profileUrl || profile.profileUrl;
    profile.rawMetrics = metrics;
    profile.lastSyncedAt = new Date();
    profile.lastCheckedAt = profile.lastSyncedAt;
    profile.lastSyncError = null;
    profile.lastSyncErrorCode = null;
    await profile.save();
  } catch (err) {
    profile.status = 'unavailable';
    profile.lastCheckedAt = new Date();
    profile.lastSyncError = err.message || 'Sync failed';
    profile.lastSyncErrorCode = err instanceof ConnectorError ? err.code : 'UNAVAILABLE';
    if (err instanceof ConnectorError && err.code === 'NOT_FOUND') {
      profile.rawMetrics = null;
    }
    await profile.save();
  }

  const categoryScore = await recomputeAndSaveCategoryScores(userId);
  return { profile, categoryScore };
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
        status: res.profile.status,
        error: res.profile.lastSyncError || null,
      });
    } catch (err) {
      results.push({
        platform: profile.platform,
        status: err.code === 'RATE_LIMITED' ? 'cooldown' : 'unavailable',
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
      if (res.profile.status === 'connected') synced++;
      else unavailable++;
    } catch (err) {
      unavailable++;
      console.warn(`[ProfileSync] Background sync failed for ${profile.platform}/${profile.handle}: ${err.message}`);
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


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
const DEFAULT_SYNC_INTERVAL_HOURS = 12;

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
      const waitMinutes = Math.ceil((MANUAL_REFRESH_COOLDOWN_MS - elapsed) / 60000);
      throw new ConnectorError(
        'RATE_LIMITED',
        `Please wait ${waitMinutes} minute(s) before refreshing ${spec.label} again.`,
        429
      );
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

export async function runScheduledProfileSyncBatch() {
  const hours = Math.max(1, Number(process.env.PROFILE_SYNC_INTERVAL_HOURS) || DEFAULT_SYNC_INTERVAL_HOURS);
  const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);

  const staleProfiles = await ConnectedProfile.find({
    tier: { $in: ['A', 'B'] },
    $or: [{ lastCheckedAt: null }, { lastCheckedAt: { $lte: cutoff } }],
  }).limit(25);

  for (const profile of staleProfiles) {
    try {
      await refreshConnectedProfile(profile.userId, profile.platform, { bypassCooldown: true });
    } catch (err) {
      console.warn(`[ProfileSync] Background sync failed for ${profile.platform}/${profile.handle}: ${err.message}`);
    }
  }
}

let syncTimer = null;

export function startScheduledProfileSync() {
  if (process.env.NODE_ENV === 'test' || syncTimer) return;
  const intervalHours = Math.max(
    1,
    Number(process.env.PROFILE_SYNC_INTERVAL_HOURS) || DEFAULT_SYNC_INTERVAL_HOURS
  );
  const checkMs = Math.min(intervalHours * 60 * 60 * 1000, 6 * 60 * 60 * 1000);
  syncTimer = setInterval(() => {
    runScheduledProfileSyncBatch().catch((err) =>
      console.error('[ProfileSync] Scheduled batch error:', err.message)
    );
  }, checkMs);
  if (typeof syncTimer.unref === 'function') syncTimer.unref();
}

export default {
  connectOrUpdateProfile,
  refreshConnectedProfile,
  disconnectProfile,
  runScheduledProfileSyncBatch,
  startScheduledProfileSync,
};


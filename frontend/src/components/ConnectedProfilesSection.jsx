import React, { useState, useEffect, useId, useRef } from 'react';
import { profileService } from '../services/api';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { ScoreCountUp } from './MotionPrimitives';
import {
  ChevronDown,
  ExternalLink,
  Link2,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

const MANUAL_COOLDOWN_MS = 5 * 60 * 1000;

const DEFAULT_PLATFORMS = [
  {
    platform: 'github',
    label: 'GitHub',
    tier: 'A',
    linkOnly: false,
    placeholder: 'username or https://github.com/username',
  },
  {
    platform: 'codeforces',
    label: 'Codeforces',
    tier: 'A',
    linkOnly: false,
    placeholder: 'handle or https://codeforces.com/profile/handle',
  },
  {
    platform: 'leetcode',
    label: 'LeetCode',
    tier: 'B',
    linkOnly: false,
    placeholder: 'username or https://leetcode.com/u/username',
  },
  {
    platform: 'codechef',
    label: 'CodeChef',
    tier: 'B',
    linkOnly: false,
    placeholder: 'handle or https://www.codechef.com/users/username',
  },
  {
    platform: 'geeksforgeeks',
    label: 'GeeksforGeeks',
    tier: 'B',
    linkOnly: false,
    placeholder: 'handle or https://www.geeksforgeeks.org/user/username/',
  },
  {
    platform: 'hackerrank',
    label: 'HackerRank',
    tier: 'B',
    linkOnly: false,
    placeholder: 'username or https://www.hackerrank.com/profile/username',
  },
  {
    platform: 'neetcode',
    label: 'NeetCode',
    tier: 'C',
    linkOnly: true,
    placeholder: 'https://neetcode.io/',
  },
  {
    platform: 'codolio',
    label: 'Codolio',
    tier: 'C',
    linkOnly: true,
    placeholder: 'https://codolio.com/profile/username',
  },
  {
    platform: 'linkedin',
    label: 'LinkedIn',
    tier: 'C',
    linkOnly: true,
    placeholder: 'https://www.linkedin.com/in/username',
  },
];

function summarizeMetrics(platform, rawMetrics) {
  if (!rawMetrics) return null;
  if (platform === 'github') {
    const langs = (rawMetrics.topLanguages || []).slice(0, 3).map((l) => l.language).join(', ');
    return (
      <>
        <ScoreCountUp value={rawMetrics.publicRepos ?? 0} /> repos ·{' '}
        <ScoreCountUp value={rawMetrics.totalStars ?? 0} /> stars
        {langs ? ` · ${langs}` : ''}
      </>
    );
  }
  if (platform === 'codeforces') {
    return (
      <>
        Rating{' '}
        {rawMetrics.rating !== null && rawMetrics.rating !== undefined ? (
          <ScoreCountUp value={rawMetrics.rating} />
        ) : (
          'unrated'
        )}{' '}
        (max <ScoreCountUp value={rawMetrics.maxRating} />) ·{' '}
        <ScoreCountUp value={rawMetrics.uniqueSolvedCount ?? 0} /> solved
      </>
    );
  }
  if (platform === 'leetcode') {
    return (
      <>
        <ScoreCountUp value={rawMetrics.totalSolved ?? 0} /> solved (
        <ScoreCountUp value={rawMetrics.mediumSolved ?? 0} />M /{' '}
        <ScoreCountUp value={rawMetrics.hardSolved ?? 0} />H)
        {rawMetrics.contestRating ? (
          <>
            {' '}· Contest <ScoreCountUp value={rawMetrics.contestRating} />
          </>
        ) : null}
      </>
    );
  }
  if (platform === 'codechef') {
    return (
      <>
        Rating <ScoreCountUp value={rawMetrics.rating} /> (max{' '}
        <ScoreCountUp value={rawMetrics.highestRating} />) ·{' '}
        <ScoreCountUp value={rawMetrics.stars ?? 0} />★ ·{' '}
        <ScoreCountUp value={rawMetrics.totalSolved ?? 0} /> solved
      </>
    );
  }
  if (platform === 'geeksforgeeks') {
    return (
      <>
        Coding score <ScoreCountUp value={rawMetrics.codingScore ?? 0} /> ·{' '}
        <ScoreCountUp value={rawMetrics.totalProblemsSolved ?? 0} /> solved ·{' '}
        <ScoreCountUp value={rawMetrics.podLongestStreak ?? 0} />d longest streak
      </>
    );
  }
  if (platform === 'hackerrank') {
    return (
      <>
        Problem Solving <ScoreCountUp value={rawMetrics.problemSolvingStars ?? 0} />★ (
        <ScoreCountUp value={rawMetrics.problemSolvingSolved ?? 0} /> solved) ·{' '}
        <ScoreCountUp value={rawMetrics.totalBadgeSolved ?? 0} /> badge solves
      </>
    );
  }
  return null;
}

export const ConnectedProfilesSection = ({
  platforms = DEFAULT_PLATFORMS,
  connectedProfiles = [],
  onUpdated,
  readOnly = false,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editingPlatform, setEditingPlatform] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const [savingPlatform, setSavingPlatform] = useState(null);
  const [refreshingPlatform, setRefreshingPlatform] = useState(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [cooldownMap, setCooldownMap] = useState({});
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (readOnly) return undefined;
    const timer = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [readOnly]);

  const specList = platforms.length > 0 ? platforms : DEFAULT_PLATFORMS;
  const byPlatform = {};
  connectedProfiles.forEach((cp) => {
    byPlatform[cp.platform] = cp;
  });

  const connectedSpecs = specList.filter(({ platform }) => byPlatform[platform]);
  const availableSpecs = specList
    .filter(({ platform }) => !byPlatform[platform])
    .sort((a, b) => a.tier.localeCompare(b.tier));
  const addingSpec = availableSpecs.find(({ platform }) => platform === editingPlatform);
  const addingPlatform = addingSpec?.platform;
  const addInputRef = useRef(null);
  const addButtonRef = useRef(null);
  const pickerId = useId();

  useEffect(() => {
    if (addingPlatform) addInputRef.current?.focus();
  }, [addingPlatform]);

  const getCooldownMinutesLeft = (platform, existing) => {
    const explicitUntil = cooldownMap[platform] || 0;
    const checkedUntil = existing?.nextSyncAt
      ? new Date(existing.nextSyncAt).getTime()
      : existing?.lastCheckedAt
        ? new Date(existing.lastCheckedAt).getTime() + (existing.lastSyncError ? 30_000 : MANUAL_COOLDOWN_MS)
        : 0;
    const targetUntil = Math.max(explicitUntil, checkedUntil);
    const remaining = targetUntil - nowMs;
    if (remaining <= 0) return 0;
    return Math.ceil(remaining / 60000);
  };

  const startEdit = (spec, existing) => {
    setEditingPlatform(spec.platform);
    setInputValue(existing?.profileUrl || existing?.handle || '');
  };

  const handleSave = async (platform) => {
    if (!inputValue.trim()) {
      toast.error('Enter a handle or profile URL');
      return;
    }
    try {
      setSavingPlatform(platform);
      const data = await profileService.connectProfile(platform, inputValue.trim());
      setEditingPlatform(null);
      setInputValue('');
      if (data.profile?.lastSyncError) {
        toast.warning('Profile sync failed. See the profile row for retry details.');
      } else {
        toast.success('Profile connected');
      }
      if (onUpdated) onUpdated(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSavingPlatform(null);
    }
  };

  const handleRefresh = async (platform) => {
    try {
      setRefreshingPlatform(platform);
      const data = await profileService.refreshProfile(platform);
      setNowMs(Date.now());
      if (data.profile?.lastSyncError) {
        toast.warning('Profile sync failed. See the profile row for retry details.');
      } else {
        toast.success('Profile synced');
      }
      if (onUpdated) onUpdated(data);
    } catch (err) {
      const nextSyncAt = err.response?.data?.nextSyncAt;
      if (nextSyncAt) {
        setCooldownMap((prev) => ({ ...prev, [platform]: new Date(nextSyncAt).getTime() }));
        setNowMs(Date.now());
      }
      toast.error(err.response?.data?.message || 'Sync failed');
    } finally {
      setRefreshingPlatform(null);
    }
  };

  const handleSyncAll = async () => {
    try {
      setSyncingAll(true);
      const data = await profileService.refreshAllProfiles();
      setNowMs(Date.now());
      const nextCooldowns = {};
      (data.results || []).forEach((r) => {
        if (r.nextSyncAt) nextCooldowns[r.platform] = new Date(r.nextSyncAt).getTime();
      });
      if (Object.keys(nextCooldowns).length > 0) {
        setCooldownMap((prev) => ({ ...prev, ...nextCooldowns }));
      }
      const syncedCount = (data.results || []).filter((r) => r.status === 'connected').length;
      const cooldownCount = (data.results || []).filter((r) => r.status === 'cooldown').length;
      const failureCount = (data.results || []).filter((r) => ['unavailable', 'retry_pending'].includes(r.status)).length;
      if (failureCount > 0) {
        toast.warning(`Synced ${syncedCount} profile(s). ${failureCount} failed or are waiting to retry.`);
      } else if (syncedCount > 0) {
        toast.success(`Synced ${syncedCount} profile(s)`);
      } else if (cooldownCount > 0) {
        toast.info('Connected profiles are within their 5-minute sync cooldown window');
      } else {
        toast.warning('No connected profiles could be updated right now');
      }
      if (onUpdated) onUpdated(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Sync all failed');
    } finally {
      setSyncingAll(false);
    }
  };

  const handleDisconnect = async (platform) => {
    try {
      setSavingPlatform(platform);
      const data = await profileService.disconnectProfile(platform);
      toast.success('Profile disconnected');
      if (onUpdated) onUpdated(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to disconnect profile');
    } finally {
      setSavingPlatform(null);
    }
  };

  const renderEditor = (spec) => (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
      <input
        type="text"
        ref={addingSpec ? addInputRef : undefined}
        aria-label={`${spec.label} handle or URL`}
        placeholder={spec.placeholder}
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        className="min-w-0 flex-1 min-h-[42px] px-3 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
      />
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="primary"
          loading={savingPlatform === spec.platform}
          onClick={() => handleSave(spec.platform)}
        >
          Save
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setEditingPlatform(null);
            setInputValue('');
            if (addingSpec) addButtonRef.current?.focus();
          }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );

  const hasSyncableConnected = connectedProfiles.some((cp) => cp.tier === 'A' || cp.tier === 'B');

  return (
    <Card className="p-6 space-y-5">
      <div className="pb-4 border-b border-border flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-bold font-display text-foreground">Connected Profiles</h2>
          <p className="text-xs text-muted-foreground">
            {readOnly
              ? 'External coding accounts and self-reported portfolio links attached to this candidate.'
              : 'Sync coding profiles here. NeetCode, Codolio, and LinkedIn are saved as links.'}
          </p>
        </div>
        {!readOnly && hasSyncableConnected && (
          <Button
            size="sm"
            variant="outline"
            loading={syncingAll}
            onClick={handleSyncAll}
            icon={<RotateCw className="w-3.5 h-3.5" />}
            className="shrink-0"
          >
            Sync all
          </Button>
        )}
      </div>

      {connectedSpecs.length > 0 && (
        <div className="divide-y divide-border">
          {connectedSpecs.map((spec) => {
            const existing = byPlatform[spec.platform];
            const isEditing = editingPlatform === spec.platform;
            const metricsSummary = summarizeMetrics(spec.platform, existing.rawMetrics);

            return (
              <div key={spec.platform} className="py-4 first:pt-0 last:pb-0 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-foreground">{spec.label}</span>
                    </div>

                    <div className="space-y-1">
                      <a
                        href={existing.profileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-accent-text hover:underline inline-flex items-center gap-1 break-all"
                      >
                        <span>{existing.profileUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>

                      {existing.status === 'connected' && metricsSummary && (
                        <p className="text-xs text-muted-foreground">{metricsSummary}</p>
                      )}
                    </div>
                  </div>

                  {!readOnly && !isEditing && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {!spec.linkOnly && (() => {
                        const minsLeft = getCooldownMinutesLeft(spec.platform, existing);
                        const isSyncing = refreshingPlatform === spec.platform;
                        return (
                          <Button
                            size="sm"
                            variant="outline"
                            loading={isSyncing}
                            disabled={minsLeft > 0 || isSyncing || syncingAll}
                            onClick={() => handleRefresh(spec.platform)}
                            icon={<RotateCw className="w-3.5 h-3.5" />}
                          >
                            {minsLeft > 0 ? `${existing.lastSyncError ? 'Retry' : 'Available'} in ${minsLeft}m` : 'Sync now'}
                          </Button>
                        );
                      })()}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => startEdit(spec, existing)}
                        icon={<Link2 className="w-3.5 h-3.5" />}
                      >
                        Update
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        aria-label={`Disconnect ${spec.label}`}
                        loading={savingPlatform === spec.platform}
                        onClick={() => handleDisconnect(spec.platform)}
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                      />
                    </div>
                  )}
                </div>

                {existing?.lastSyncError && (
                  <p className="text-xs text-muted-foreground" role="status">
                    {existing.lastCheckedAt
                      ? `Last sync failed on ${new Date(existing.lastCheckedAt).toLocaleString()}. `
                      : 'Last sync failed. '}
                    {existing.lastSyncedAt &&
                      `Last successful sync was ${new Date(existing.lastSyncedAt).toLocaleString()}. `}
                    {spec.platform === 'github' && existing.nextSyncAt
                      ? existing.lastSyncError
                      : 'Use Sync now when the retry window ends.'}
                  </p>
                )}

                {!readOnly && isEditing && renderEditor(spec)}
              </div>
            );
          })}
        </div>
      )}

      {readOnly && connectedSpecs.length === 0 && (
        <p className="text-sm text-muted-foreground">No profiles connected.</p>
      )}

      {!readOnly && availableSpecs.length > 0 && (
        <div className={connectedSpecs.length ? 'space-y-3 border-t border-border pt-4' : 'space-y-3'}>
          {connectedSpecs.length === 0 && !addingSpec && (
            <p className="text-sm text-muted-foreground">Connect your first profile.</p>
          )}
          <div
            className="w-fit max-w-full space-y-2"
            onKeyDown={(event) => {
              if (event.key !== 'Escape' || !pickerOpen) return;
              event.stopPropagation();
              setPickerOpen(false);
              addButtonRef.current?.focus();
            }}
          >
            <button
              type="button"
              ref={addButtonRef}
              aria-expanded={pickerOpen}
              aria-controls={pickerId}
              disabled={Boolean(savingPlatform)}
              onClick={() => setPickerOpen((open) => !open)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-muted-foreground bg-surface px-3 text-sm font-medium text-foreground hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text disabled:opacity-50"
            >
              Add a profile
              <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
            </button>
            <ul id={pickerId} hidden={!pickerOpen} aria-label="Available platforms" className="max-h-64 min-w-48 max-w-full overflow-y-auto rounded-lg border border-border bg-surface p-1">
              {availableSpecs.map((spec) => (
                <li key={spec.platform}>
                  <button
                    type="button"
                    disabled={Boolean(savingPlatform)}
                    onClick={() => {
                      setPickerOpen(false);
                      startEdit(spec);
                    }}
                    className="flex min-h-[44px] w-full flex-wrap items-center gap-x-2 rounded-md px-2.5 text-left text-sm text-foreground hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-text"
                  >
                    {spec.label}
                    {spec.linkOnly && <span className="text-xs text-muted-foreground">(link only)</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {addingSpec && renderEditor(addingSpec)}
        </div>
      )}
    </Card>
  );
};

export default ConnectedProfilesSection;


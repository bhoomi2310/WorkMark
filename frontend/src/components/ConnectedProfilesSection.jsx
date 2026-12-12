import React, { useState } from 'react';
import { profileService } from '../services/api';
import { Card } from './ui/Card';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Link2,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

const DEFAULT_PLATFORMS = [
  {
    platform: 'github',
    label: 'GitHub',
    tier: 'A',
    bestEffort: false,
    linkOnly: false,
    placeholder: 'username or https://github.com/username',
  },
  {
    platform: 'codeforces',
    label: 'Codeforces',
    tier: 'A',
    bestEffort: false,
    linkOnly: false,
    placeholder: 'handle or https://codeforces.com/profile/handle',
  },
  {
    platform: 'leetcode',
    label: 'LeetCode',
    tier: 'B',
    bestEffort: true,
    linkOnly: false,
    placeholder: 'username or https://leetcode.com/u/username',
  },
  {
    platform: 'codechef',
    label: 'CodeChef',
    tier: 'C',
    bestEffort: false,
    linkOnly: true,
    placeholder: 'https://www.codechef.com/users/username',
  },
  {
    platform: 'codolio',
    label: 'Codolio',
    tier: 'C',
    bestEffort: false,
    linkOnly: true,
    placeholder: 'https://codolio.com/profile/username',
  },
  {
    platform: 'linkedin',
    label: 'LinkedIn',
    tier: 'C',
    bestEffort: false,
    linkOnly: true,
    placeholder: 'https://www.linkedin.com/in/username',
  },
];

function summarizeMetrics(platform, rawMetrics) {
  if (!rawMetrics) return null;
  if (platform === 'github') {
    const langs = (rawMetrics.topLanguages || []).slice(0, 3).map((l) => l.language).join(', ');
    return `${rawMetrics.publicRepos ?? 0} repos · ${rawMetrics.totalStars ?? 0} stars${
      langs ? ` · ${langs}` : ''
    }`;
  }
  if (platform === 'codeforces') {
    return `Rating ${rawMetrics.rating ?? 'unrated'} (max ${rawMetrics.maxRating ?? '—'}) · ${
      rawMetrics.uniqueSolvedCount ?? 0
    } solved`;
  }
  if (platform === 'leetcode') {
    return `${rawMetrics.totalSolved ?? 0} solved (${rawMetrics.mediumSolved ?? 0}M / ${
      rawMetrics.hardSolved ?? 0
    }H)${rawMetrics.contestRating ? ` · Contest ${rawMetrics.contestRating}` : ''}`;
  }
  return null;
}

export const ConnectedProfilesSection = ({
  platforms = DEFAULT_PLATFORMS,
  connectedProfiles = [],
  onUpdated,
  readOnly = false,
}) => {
  const [editingPlatform, setEditingPlatform] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const [savingPlatform, setSavingPlatform] = useState(null);
  const [refreshingPlatform, setRefreshingPlatform] = useState(null);

  const specList = platforms.length > 0 ? platforms : DEFAULT_PLATFORMS;
  const byPlatform = {};
  connectedProfiles.forEach((cp) => {
    byPlatform[cp.platform] = cp;
  });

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
      if (data.profile?.status === 'unavailable') {
        toast.warning(data.profile.lastSyncError || 'Saved profile link, but live metrics were unavailable');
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
      if (data.profile?.status === 'unavailable') {
        toast.warning(data.profile.lastSyncError || 'Metrics temporarily unavailable');
      } else {
        toast.success('Profile synced');
      }
      if (onUpdated) onUpdated(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Refresh failed');
    } finally {
      setRefreshingPlatform(null);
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

  return (
    <Card className="p-6 space-y-5">
      <div className="pb-4 border-b border-border space-y-1">
        <h2 className="text-lg font-bold font-display text-foreground">Connected Profiles</h2>
        <p className="text-xs text-muted-foreground">
          {readOnly
            ? 'External coding accounts and self-reported portfolio links attached to this candidate.'
            : 'Link GitHub, Codeforces, and LeetCode (best-effort) to feed Development, DSA, and supplementary ML/AI categories. CodeChef, Codolio, and LinkedIn are link-only and carry zero score weight.'}
        </p>
      </div>

      <div className="divide-y divide-border">
        {specList.map((spec) => {
          const existing = byPlatform[spec.platform];
          const isEditing = editingPlatform === spec.platform;
          const metricsSummary = existing ? summarizeMetrics(spec.platform, existing.rawMetrics) : null;

          return (
            <div key={spec.platform} className="py-4 first:pt-0 last:pb-0 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-foreground">{spec.label}</span>
                    {spec.bestEffort && (
                      <Badge variant="warning">Best-effort (may be unavailable)</Badge>
                    )}
                    {spec.linkOnly && <Badge variant="default">Link only (0% weight)</Badge>}

                    {existing && existing.status === 'connected' && (
                      <Badge variant="success">
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        <span>Synced</span>
                      </Badge>
                    )}
                    {existing && existing.status === 'unavailable' && (
                      <Badge variant="danger">
                        <AlertCircle className="w-3 h-3" aria-hidden="true" />
                        <span>Unavailable</span>
                      </Badge>
                    )}
                  </div>

                  {existing ? (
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
                        <p className="text-xs text-muted-foreground">
                          {metricsSummary}
                          {existing.lastSyncedAt && (
                            <span className="font-mono">
                              {' '}
                              · Synced {new Date(existing.lastSyncedAt).toLocaleString()}
                            </span>
                          )}
                        </p>
                      )}

                      {existing.status === 'unavailable' && (
                        <p className="text-xs text-[#B42318] dark:text-[#F87171]">
                          Unavailable, last checked{' '}
                          {existing.lastCheckedAt
                            ? new Date(existing.lastCheckedAt).toLocaleString()
                            : 'recently'}
                          {existing.lastSyncError ? ` — ${existing.lastSyncError}` : ''}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">Not connected</p>
                  )}
                </div>

                {!readOnly && !isEditing && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {existing && !spec.linkOnly && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={refreshingPlatform === spec.platform}
                        onClick={() => handleRefresh(spec.platform)}
                        icon={<RotateCw className="w-3.5 h-3.5" />}
                      >
                        Refresh now
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => startEdit(spec, existing)}
                      icon={<Link2 className="w-3.5 h-3.5" />}
                    >
                      {existing ? 'Update' : 'Connect'}
                    </Button>
                    {existing && (
                      <Button
                        size="sm"
                        variant="danger"
                        aria-label={`Disconnect ${spec.label}`}
                        loading={savingPlatform === spec.platform}
                        onClick={() => handleDisconnect(spec.platform)}
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                      />
                    )}
                  </div>
                )}
              </div>

              {!readOnly && isEditing && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                  <input
                    type="text"
                    aria-label={`${spec.label} handle or URL`}
                    placeholder={spec.placeholder}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    className="flex-1 min-h-[42px] px-3 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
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
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
};

export default ConnectedProfilesSection;


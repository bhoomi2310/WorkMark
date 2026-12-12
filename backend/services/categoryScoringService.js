import ConnectedProfile from '../models/ConnectedProfile.js';
import CategoryScore from '../models/CategoryScore.js';
import SkillVerification from '../models/SkillVerification.js';

const ML_TASK_KEYWORDS = [
  'machine learning',
  'deep learning',
  'pytorch',
  'tensorflow',
  'scikit-learn',
  'sklearn',
  'nlp',
  'llm',
  'rag',
  'computer vision',
  'neural',
  'transformers',
  'data science',
  'xgboost',
  'keras',
  'ml',
  'ai',
];

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function parseWeight(envValue, fallback) {
  const num = Number(envValue);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
}

export function getConfiguredWeights() {
  const raw = {
    dev: parseWeight(process.env.SCORE_WEIGHT_DEV, 0.25),
    dsa: parseWeight(process.env.SCORE_WEIGHT_DSA, 0.25),
    verified_work: parseWeight(process.env.SCORE_WEIGHT_VERIFIED_WORK, 0.4),
    ml_ai: parseWeight(process.env.SCORE_WEIGHT_ML_AI, 0.1),
  };
  const sum = raw.dev + raw.dsa + raw.verified_work + raw.ml_ai;
  if (sum <= 0) {
    return { dev: 0.25, dsa: 0.25, verified_work: 0.4, ml_ai: 0.1 };
  }
  return {
    dev: raw.dev / sum,
    dsa: raw.dsa / sum,
    verified_work: raw.verified_work / sum,
    ml_ai: raw.ml_ai / sum,
  };
}

export function computeDevScore(githubProfile) {
  if (!githubProfile || githubProfile.status !== 'connected' || !githubProfile.rawMetrics) {
    return {
      score: null,
      status: 'insufficient_data',
      contributingSources: [],
      details: null,
    };
  }

  const m = githubProfile.rawMetrics;
  const publicRepos = Number(m.publicRepos) || 0;
  const totalStars = Number(m.totalStars) || 0;
  const activeRepos90d = Number(m.activeReposLast90d) || 0;
  const pushEvents90d = Number(m.recentPushEvents90d) || 0;
  const langCount = Array.isArray(m.topLanguages) ? m.topLanguages.length : 0;

  // Transparent sub-components summing to 100
  const repoBreadth = 25 * Math.min(1, Math.log10(1 + publicRepos) / Math.log10(26));
  const activity =
    20 * Math.min(1, activeRepos90d / 5) + 15 * Math.min(1, pushEvents90d / 30);
  const community = 20 * Math.min(1, Math.log10(1 + totalStars) / Math.log10(51));
  const languages = 20 * Math.min(1, langCount / 5);

  const score = clampScore(repoBreadth + activity + community + languages);

  return {
    score,
    status: 'sufficient',
    contributingSources: [
      {
        source: 'github',
        label: `GitHub (@${githubProfile.handle || m.login})`,
        detail: `${publicRepos} public repos, ${totalStars} stars, ${activeRepos90d} active in 90d, ${langCount} primary languages`,
        weightShare: 1,
      },
    ],
    details: {
      publicRepos,
      totalStars,
      activeReposLast90d: activeRepos90d,
      recentPushEvents90d: pushEvents90d,
      languagesCount: langCount,
    },
  };
}

function scoreCodeforcesMetrics(m) {
  const peakRating = Number(m.maxRating || m.rating || 0);
  const ratingPoints = 60 * Math.min(1, Math.max(0, peakRating - 600) / 1400);

  const d = m.solvedByDifficulty || {};
  const weightedSolved =
    (Number(d.under1200) || 0) * 0.5 +
    (Number(d.d1200_1599) || 0) * 1.2 +
    (Number(d.d1600_1999) || 0) * 2.0 +
    (Number(d.d2000_plus) || 0) * 3.0 +
    (Number(d.unrated) || 0) * 0.7;

  const solvedPoints = 40 * Math.min(1, weightedSolved / 250);
  return clampScore(ratingPoints + solvedPoints);
}

function scoreLeetCodeMetrics(m) {
  const easy = Number(m.easySolved) || 0;
  const medium = Number(m.mediumSolved) || 0;
  const hard = Number(m.hardSolved) || 0;
  const total = Number(m.totalSolved) || 0;
  const contestRating = Number(m.contestRating) || 0;

  const weighted = easy * 0.5 + medium * 1.5 + hard * 3.0;
  const volumePoints = 75 * Math.min(1, weighted / 350);
  const contestPoints =
    contestRating > 0
      ? 25 * Math.min(1, Math.max(0, contestRating - 1200) / 900)
      : 10 * Math.min(1, total / 300);

  return clampScore(volumePoints + contestPoints);
}

export function computeDsaScore(codeforcesProfile, leetcodeProfile) {
  const cfValid = Boolean(
    codeforcesProfile && codeforcesProfile.status === 'connected' && codeforcesProfile.rawMetrics
  );
  const lcValid = Boolean(
    leetcodeProfile && leetcodeProfile.status === 'connected' && leetcodeProfile.rawMetrics
  );

  if (!cfValid && !lcValid) {
    return {
      score: null,
      status: 'insufficient_data',
      contributingSources: [],
      details: null,
    };
  }

  const cfScore = cfValid ? scoreCodeforcesMetrics(codeforcesProfile.rawMetrics) : null;
  const lcScore = lcValid ? scoreLeetCodeMetrics(leetcodeProfile.rawMetrics) : null;

  const contributingSources = [];
  let finalScore;
  if (cfValid && lcValid) {
    finalScore = clampScore(cfScore * 0.55 + lcScore * 0.45);
    contributingSources.push({
      source: 'codeforces',
      label: `Codeforces (${codeforcesProfile.handle})`,
      detail: `Rating ${codeforcesProfile.rawMetrics.rating ?? 'unrated'} (max ${codeforcesProfile.rawMetrics.maxRating ?? '—'}), ${codeforcesProfile.rawMetrics.uniqueSolvedCount} solved (sub-score ${cfScore}/100)`,
      weightShare: 0.55,
    });
    contributingSources.push({
      source: 'leetcode',
      label: `LeetCode (${leetcodeProfile.handle}, best-effort)`,
      detail: `${leetcodeProfile.rawMetrics.totalSolved} solved (${leetcodeProfile.rawMetrics.mediumSolved}M / ${leetcodeProfile.rawMetrics.hardSolved}H) (sub-score ${lcScore}/100)`,
      weightShare: 0.45,
    });
  } else if (cfValid) {
    finalScore = cfScore;
    contributingSources.push({
      source: 'codeforces',
      label: `Codeforces (${codeforcesProfile.handle})`,
      detail: `Rating ${codeforcesProfile.rawMetrics.rating ?? 'unrated'} (max ${codeforcesProfile.rawMetrics.maxRating ?? '—'}), ${codeforcesProfile.rawMetrics.uniqueSolvedCount} solved`,
      weightShare: 1,
    });
  } else {
    finalScore = lcScore;
    contributingSources.push({
      source: 'leetcode',
      label: `LeetCode (${leetcodeProfile.handle}, best-effort)`,
      detail: `${leetcodeProfile.rawMetrics.totalSolved} solved (${leetcodeProfile.rawMetrics.easySolved}E / ${leetcodeProfile.rawMetrics.mediumSolved}M / ${leetcodeProfile.rawMetrics.hardSolved}H)`,
      weightShare: 1,
    });
  }

  return {
    score: finalScore,
    status: 'sufficient',
    contributingSources,
    details: { codeforcesSubScore: cfScore, leetcodeSubScore: lcScore },
  };
}

export function computeVerifiedWorkScore(verifications = []) {
  const valid = verifications.filter((v) => Number.isFinite(Number(v?.overallScore)));
  if (valid.length === 0) {
    return {
      score: null,
      status: 'insufficient_data',
      contributingSources: [],
      details: null,
    };
  }

  const total = valid.reduce((sum, v) => sum + Number(v.overallScore), 0);
  const avg = clampScore(total / valid.length);

  return {
    score: avg,
    status: 'sufficient',
    contributingSources: valid.slice(0, 6).map((v) => ({
      source: 'workmark_verification',
      label: v.taskId?.title || 'Evaluated Challenge',
      detail: `Verified score ${v.overallScore}/100`,
      weightShare: Number((1 / Math.min(valid.length, 6)).toFixed(2)),
    })),
    details: {
      verifiedSubmissionsCount: valid.length,
      averageScore: avg,
    },
  };
}

function isMlTaskVerification(v) {
  const title = String(v?.taskId?.title || '').toLowerCase();
  const skills = Array.isArray(v?.taskId?.requiredSkills)
    ? v.taskId.requiredSkills.map((s) => String(s).toLowerCase())
    : [];
  const breakdownKeys =
    v?.skillBreakdown instanceof Map
      ? Array.from(v.skillBreakdown.keys()).map((k) => String(k).toLowerCase())
      : Object.keys(v?.skillBreakdown || {}).map((k) => String(k).toLowerCase());

  const tokens = [title, ...skills, ...breakdownKeys];
  return ML_TASK_KEYWORDS.some((kw) => {
    const regex = kw.length <= 2 ? new RegExp(`\\b${kw}\\b`, 'i') : null;
    return tokens.some((t) => (regex ? regex.test(t) : t.includes(kw)));
  });
}

export function computeMlAiScore(verifications = [], githubProfile = null) {
  const mlVerifications = verifications.filter(
    (v) => Number.isFinite(Number(v?.overallScore)) && isMlTaskVerification(v)
  );

  const ghMlSignals =
    githubProfile?.status === 'connected' ? githubProfile?.rawMetrics?.mlProjectSignals : null;
  const ghMlCount = Number(ghMlSignals?.repoCount) || 0;
  const ghMlStars = Number(ghMlSignals?.totalStars) || 0;

  if (mlVerifications.length === 0 && ghMlCount === 0) {
    return {
      score: null,
      status: 'insufficient_data',
      contributingSources: [],
      details: null,
    };
  }

  const contributingSources = [];
  let workmarkAvg = null;
  if (mlVerifications.length > 0) {
    workmarkAvg = clampScore(
      mlVerifications.reduce((sum, v) => sum + Number(v.overallScore), 0) / mlVerifications.length
    );
  }

  // GitHub ML/AI signal sub-score (strictly capped at 45 if no evaluated ML/AI WorkMark tasks exist)
  const githubMlSubScore =
    ghMlCount > 0 ? Math.min(100, 35 + ghMlCount * 15 + Math.min(20, ghMlStars * 2)) : null;

  let finalScore;
  if (mlVerifications.length > 0 && ghMlCount > 0) {
    // Option 1: Primarily evaluated WorkMark ML/AI work (80%) + capped GitHub ML project signal (20%)
    finalScore = clampScore(workmarkAvg * 0.8 + githubMlSubScore * 0.2);
    contributingSources.push({
      source: 'workmark_ml_verification',
      label: `WorkMark ML/AI Evaluations (${mlVerifications.length})`,
      detail: `Average ${workmarkAvg}/100 across evaluated ML/AI tasks`,
      weightShare: 0.8,
    });
    contributingSources.push({
      source: 'github_ml_repos',
      label: `GitHub ML/AI Repositories (${ghMlCount})`,
      detail: `Identifiable ML/AI repos: ${(ghMlSignals.matchedRepos || []).join(', ')}`,
      weightShare: 0.2,
    });
  } else if (mlVerifications.length > 0) {
    finalScore = workmarkAvg;
    contributingSources.push({
      source: 'workmark_ml_verification',
      label: `WorkMark ML/AI Evaluations (${mlVerifications.length})`,
      detail: `Average ${workmarkAvg}/100 across evaluated ML/AI tasks`,
      weightShare: 1,
    });
  } else {
    // Only GitHub ML projects exist without an evaluated WorkMark ML/AI task -> capped at 45/100
    finalScore = Math.min(45, clampScore(20 + ghMlCount * 8 + Math.min(10, ghMlStars)));
    contributingSources.push({
      source: 'github_ml_repos',
      label: `GitHub ML/AI Repositories (${ghMlCount}, capped)`,
      detail: `Repos (${(ghMlSignals.matchedRepos || []).join(', ')}) capped at 45/100 until an ML/AI WorkMark task is verified`,
      weightShare: 1,
    });
  }

  return {
    score: finalScore,
    status: 'sufficient',
    contributingSources,
    details: {
      workmarkMlTaskCount: mlVerifications.length,
      workmarkMlAverage: workmarkAvg,
      githubMlReposCount: ghMlCount,
      cappedWithoutWorkMarkTask: mlVerifications.length === 0 && ghMlCount > 0,
    },
  };
}

export function calculateCategoryScores({ profiles = [], verifications = [], weights = getConfiguredWeights() }) {
  const byPlatform = {};
  for (const p of profiles) {
    byPlatform[p.platform] = p;
  }

  const categories = {
    dev: computeDevScore(byPlatform.github),
    dsa: computeDsaScore(byPlatform.codeforces, byPlatform.leetcode),
    verified_work: computeVerifiedWorkScore(verifications),
    ml_ai: computeMlAiScore(verifications, byPlatform.github),
  };

  let activeWeightSum = 0;
  let weightedSum = 0;
  for (const key of ['dev', 'dsa', 'verified_work', 'ml_ai']) {
    const cat = categories[key];
    if (cat.status === 'sufficient' && Number.isFinite(cat.score)) {
      activeWeightSum += weights[key];
      weightedSum += cat.score * weights[key];
    }
  }

  const coveragePercent = Math.round(activeWeightSum * 100);
  const cumulativeScore = activeWeightSum > 0 ? clampScore(weightedSum / activeWeightSum) : null;

  return {
    categories,
    weights,
    cumulativeScore,
    coveragePercent,
    computedAt: new Date(),
  };
}

export async function recomputeAndSaveCategoryScores(userId) {
  const [profiles, verifications] = await Promise.all([
    ConnectedProfile.find({ userId }),
    SkillVerification.find({ studentId: userId }).populate('taskId', 'title requiredSkills'),
  ]);

  const result = calculateCategoryScores({ profiles, verifications });

  const saved = await CategoryScore.findOneAndUpdate(
    { userId },
    {
      userId,
      categories: result.categories,
      weights: result.weights,
      cumulativeScore: result.cumulativeScore,
      coveragePercent: result.coveragePercent,
      computedAt: result.computedAt,
    },
    { upsert: true, new: true }
  );

  return saved;
}

export default {
  getConfiguredWeights,
  computeDevScore,
  computeDsaScore,
  computeVerifiedWorkScore,
  computeMlAiScore,
  calculateCategoryScores,
  recomputeAndSaveCategoryScores,
};


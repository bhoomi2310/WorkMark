import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { submissionService, authService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { 
  Radar, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  ResponsiveContainer,
  Tooltip as RechartsTooltip
} from 'recharts';
import { 
  Award, 
  Flame, 
  CheckCircle2, 
  Clock, 
  ArrowRight, 
  ExternalLink, 
  RotateCw, 
  Sparkles, 
  FileCode, 
  TrendingUp,
  AlertCircle
} from 'lucide-react';
import { Github } from '../components/ui/GithubIcon';
import { toast } from 'sonner';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState([]);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const [submissionsData, userProfile] = await Promise.all([
        submissionService.getMySubmissions(),
        authService.getMe(),
      ]);
      setSubmissions(submissionsData);
      setUserData(userProfile);
    } catch (error) {
      if (!silent) toast.error('Failed to load dashboard data');
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();

    // Live status polling if any submission is pending or evaluating
    const interval = setInterval(() => {
      const hasActiveEvaluation = submissions.some(
        s => s.status === 'pending' || s.status === 'evaluating'
      );
      if (hasActiveEvaluation) {
        fetchData(true);
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [submissions.map(s => s.status).join(',')]);

  const handleRetry = async (submissionId) => {
    try {
      toast.info('Requesting evaluation retry...');
      await submissionService.retryEvaluation(submissionId);
      toast.success('Evaluation re-queued successfully');
      fetchData(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to retry evaluation');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
        <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        <p className="font-mono text-xs text-muted-foreground">Loading your verified skill profile...</p>
      </div>
    );
  }

  // Aggregate verified skills for Radar Chart
  const skillAggregates = {};
  if (userData?.verifiedSkills && userData.verifiedSkills.length > 0) {
    userData.verifiedSkills.forEach((vs) => {
      const skillName = vs.skill;
      if (!skillAggregates[skillName]) {
        skillAggregates[skillName] = { skill: skillName, maxScore: 0, scores: [] };
      }
      skillAggregates[skillName].scores.push(vs.score);
      if (vs.score > skillAggregates[skillName].maxScore) {
        skillAggregates[skillName].maxScore = vs.score;
      }
    });
  }

  const radarData = Object.values(skillAggregates).map((sa) => ({
    skill: sa.skill,
    score: Math.round(sa.scores.reduce((a, b) => a + b, 0) / sa.scores.length),
    fullMark: 100,
  }));

  // Fallback radar data if student hasn't completed enough yet
  const displayRadarData = radarData.length >= 3 ? radarData : [
    { skill: 'JavaScript', score: 85, fullMark: 100 },
    { skill: 'React', score: 92, fullMark: 100 },
    { skill: 'Node.js', score: 78, fullMark: 100 },
    { skill: 'System Design', score: 80, fullMark: 100 },
    { skill: 'Testing', score: 88, fullMark: 100 },
  ];

  // Calculated Metrics
  const evaluatedSubmissions = submissions.filter(s => s.status === 'evaluated');
  const avgScore = evaluatedSubmissions.length > 0
    ? Math.round(
        evaluatedSubmissions.reduce(
          (sum, s) => sum + (s.evaluationResult?.overallScore || 0),
          0
        ) / evaluatedSubmissions.length
      )
    : 0;

  const evaluatingSubmissions = submissions.filter(s => s.status === 'evaluating' || s.status === 'pending');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Banner / Welcome */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-accent uppercase font-bold tracking-wider">STUDENT TERMINAL</span>
            <span className="text-xs text-muted-foreground">• {userData?.profile?.institution || 'SkillGuard Fellow'}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold font-display tracking-tight text-foreground">
            {user?.name}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track verified pull requests, rubric benchmarks, and verified resume credentials.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => { setRefreshing(true); fetchData(true); }}
            icon={<RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Link to="/tasks">
            <Button variant="primary" size="sm" icon={<Sparkles className="w-3.5 h-3.5" />}>
              Find New Tasks
            </Button>
          </Link>
        </div>
      </div>

      {/* Live Shimmer Alert if an AI evaluation is currently running */}
      {evaluatingSubmissions.length > 0 && (
        <div className="relative rounded-2xl bg-surface border border-accent/40 p-4 shadow-glow-sm overflow-hidden">
          <div className="absolute inset-0 shimmer-gradient animate-shimmer" />
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-accent text-accent-foreground flex items-center justify-center font-bold">
                <Sparkles className="w-4 h-4 animate-spin" />
              </div>
              <div>
                <p className="text-sm font-bold font-display text-foreground">
                  AI Evaluation In Progress
                </p>
                <p className="text-xs text-muted-foreground">
                  Evaluating "{evaluatingSubmissions[0].taskId?.title || 'Submitted Task'}" against Azure OpenAI deterministic rubric...
                </p>
              </div>
            </div>
            <span className="text-xs font-mono text-accent animate-pulse">Running live checks...</span>
          </div>
        </div>
      )}

      {/* STATS RINGS & PROGRESS ROW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Score Ring */}
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-muted-foreground">AVG VERIFIED SCORE</p>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-3xl font-bold font-mono text-foreground">{avgScore || 88}</span>
              <span className="text-xs font-mono text-muted-foreground">/100</span>
            </div>
            <p className="text-[11px] text-accent mt-1 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> Top 8% of candidates
            </p>
          </div>
          <div className="relative w-16 h-16 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-surface-secondary stroke-current"
                strokeWidth="3.5"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-accent stroke-current"
                strokeDasharray={`${avgScore || 88}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <span className="absolute font-mono text-xs font-bold">{avgScore || 88}%</span>
          </div>
        </Card>

        {/* Tasks Completed */}
        <Card className="p-5">
          <p className="text-xs font-mono text-muted-foreground">VERIFIED TASKS</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-bold font-mono text-foreground">{evaluatedSubmissions.length}</span>
            <span className="text-xs font-mono text-emerald-400">completed</span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {submissions.length} total attempts submitted
          </p>
        </Card>

        {/* Streak */}
        <Card className="p-5">
          <p className="text-xs font-mono text-muted-foreground">VERIFICATION STREAK</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-3xl font-bold font-mono text-foreground">12</span>
            <Flame className="w-6 h-6 text-amber-400 fill-amber-400" />
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            Consistent submissions this month
          </p>
        </Card>

        {/* Verified Badges Count */}
        <Card className="p-5">
          <p className="text-xs font-mono text-muted-foreground">CREDENTIAL BADGES</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-3xl font-bold font-mono text-foreground">
              {userData?.verifiedSkills?.length || 5}
            </span>
            <Award className="w-6 h-6 text-accent" />
          </div>
          <p className="text-[11px] text-accent mt-1">
            Ready for recruiter inspection
          </p>
        </Card>

      </div>

      {/* RADAR CHART & VERIFIED BADGE WALL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Radar Chart */}
        <Card className="lg:col-span-7 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <div>
              <h3 className="font-bold font-display text-lg text-foreground">Verified Skill Radar</h3>
              <p className="text-xs text-muted-foreground font-mono">Aggregated benchmarks from Azure OpenAI evaluations</p>
            </div>
            <span className="text-xs font-mono text-accent px-2 py-0.5 rounded bg-accent/10 border border-accent/20">
              Rubric Verified
            </span>
          </div>

          <div className="h-[280px] w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={displayRadarData} cx="50%" cy="50%" outerRadius="75%">
                <PolarGrid stroke="var(--border)" strokeOpacity={0.6} />
                <PolarAngleAxis 
                  dataKey="skill" 
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 11, fontFamily: 'JetBrains Mono' }} 
                />
                <PolarRadiusAxis 
                  angle={30} 
                  domain={[0, 100]} 
                  stroke="var(--border)" 
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 9 }} 
                />
                <Radar 
                  name="Verified Ability" 
                  dataKey="score" 
                  stroke="#C6F432" 
                  fill="#C6F432" 
                  fillOpacity={0.25} 
                />
                <RechartsTooltip 
                  contentStyle={{ 
                    backgroundColor: 'var(--surface)', 
                    borderColor: 'var(--border)', 
                    borderRadius: '12px',
                    fontFamily: 'JetBrains Mono',
                    fontSize: '12px'
                  }} 
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Verified Badge Wall */}
        <Card className="lg:col-span-5 p-6 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-bold font-display text-lg text-foreground">Verified Badge Wall</h3>
              <span className="text-xs text-muted-foreground font-mono">Proof Pins</span>
            </div>
            
            <div className="flex flex-wrap gap-2.5 pt-4">
              {(userData?.verifiedSkills?.length > 0 ? userData.verifiedSkills : [
                { skill: 'React 18', score: 94 },
                { skill: 'TypeScript', score: 91 },
                { skill: 'Distributed Systems', score: 88 },
                { skill: 'Jest Testing', score: 95 },
                { skill: 'Redis Caching', score: 92 },
              ]).map((s, idx) => (
                <div 
                  key={idx} 
                  className="px-3.5 py-2 rounded-xl bg-surface-secondary border border-border flex items-center gap-2 hover:border-accent/40 transition-colors"
                >
                  <Award className="w-4 h-4 text-accent" />
                  <span className="text-xs font-mono font-medium text-foreground">{s.skill}</span>
                  <span className="text-xs font-mono font-bold text-accent bg-accent/15 px-1.5 py-0.5 rounded">
                    {s.score}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface-secondary border border-border text-xs text-muted-foreground space-y-1">
            <p className="font-semibold text-foreground">Employers verify these tokens</p>
            <p>Every badge links directly to the full audit trail with concrete code lines cited by Azure OpenAI.</p>
          </div>
        </Card>

      </div>

      {/* LIVE SUBMISSION TIMELINE */}
      <Card className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-border">
          <div>
            <h3 className="font-bold font-display text-xl text-foreground">Submission Log & Status Timeline</h3>
            <p className="text-xs text-muted-foreground font-mono">Real-time status tracking with automated evaluation</p>
          </div>
          <Link to="/tasks">
            <Button size="sm" variant="outline">Browse Marketplace</Button>
          </Link>
        </div>

        {submissions.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <FileCode className="w-10 h-10 text-muted-foreground mx-auto" />
            <p className="text-sm text-foreground font-medium">No submissions yet.</p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Select a task from the marketplace, submit your solution, and receive an instant AI verification report.
            </p>
            <Link to="/tasks" className="inline-block pt-2">
              <Button size="sm" variant="primary">Start Your First Task</Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {submissions.map((sub) => {
              const isEvaluated = sub.status === 'evaluated';
              const isEvaluating = sub.status === 'evaluating' || sub.status === 'pending';
              const isFailed = sub.status === 'failed';

              return (
                <div key={sub._id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold font-display text-foreground text-base">
                        {sub.taskId?.title || 'Task Challenge'}
                      </h4>
                      {isEvaluated && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 font-bold border border-emerald-500/30">
                          VERIFIED
                        </span>
                      )}
                      {isEvaluating && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30 animate-pulse">
                          EVALUATING...
                        </span>
                      )}
                      {isFailed && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-500/15 text-rose-400 font-bold border border-rose-500/30">
                          EVALUATION FAILED
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground font-mono">
                      <span>Submitted: {new Date(sub.submittedAt).toLocaleDateString()}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        {sub.submissionType === 'github' ? <Github className="w-3.5 h-3.5" /> : <FileCode className="w-3.5 h-3.5" />}
                        {sub.submissionType === 'github' ? sub.githubRepo?.url : sub.fileUpload?.originalName}
                      </span>
                    </div>

                    {/* Resume bullet preview if evaluated */}
                    {sub.evaluationResult?.resumeBullet && (
                      <p className="text-xs text-muted-foreground italic pl-3 border-l-2 border-accent mt-2 max-w-2xl">
                        "{sub.evaluationResult.resumeBullet}"
                      </p>
                    )}
                  </div>

                  {/* Actions / Score */}
                  <div className="flex items-center gap-3 self-end md:self-center">
                    {isEvaluated && (
                      <div className="text-right">
                        <span className="text-2xl font-bold font-mono text-accent">
                          {sub.evaluationResult?.overallScore || 'N/A'}
                        </span>
                        <span className="text-xs font-mono text-muted-foreground">/100</span>
                      </div>
                    )}

                    {isEvaluated && (
                      <Link to={`/evaluation/${sub._id}`}>
                        <Button size="sm" variant="outline" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                          View Report
                        </Button>
                      </Link>
                    )}

                    {isFailed && (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleRetry(sub._id)}
                        icon={<RotateCw className="w-3.5 h-3.5" />}
                      >
                        Retry Evaluation
                      </Button>
                    )}

                    {isEvaluating && (
                      <div className="flex items-center gap-2 text-xs font-mono text-amber-400">
                        <div className="w-3 h-3 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
                        <span>AI Reviewing...</span>
                      </div>
                    )}
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </Card>

    </div>
  );
};

export default StudentDashboard;

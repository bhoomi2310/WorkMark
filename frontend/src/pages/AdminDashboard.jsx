import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { taskService, adminService, submissionService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { HeadlineWipe, ScoreCountUp } from '../components/MotionPrimitives';
import { getScoreBand } from '../lib/scoreBands';
import {
  Users,
  FileCode,
  Trash2,
  Eye,
  RotateCw,
  Search,
  X,
  ExternalLink,
  RefreshCw,
  Calendar,
} from 'lucide-react';
import { toast } from 'sonner';

const AdminDashboard = () => {
  const { user: currentUser } = useAuth();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalStudents: 0,
    totalEvaluators: 0,
    totalAdmins: 0,
    totalTasks: 0,
    totalSubmissions: 0,
    pendingEvaluations: 0,
  });
  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [aiStatus, setAiStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [userPagination, setUserPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const [subStatusFilter, setSubStatusFilter] = useState('all');
  const [subPage, setSubPage] = useState(1);
  const [subPagination, setSubPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [deletingUserId, setDeletingUserId] = useState(null);

  const fetchUsers = useCallback(async () => {
    const usersRes = await adminService.getUsers({
      page: userPage,
      limit: 20,
      role: userRoleFilter !== 'all' ? userRoleFilter : undefined,
      search: userSearch.trim() || undefined,
    });
    setUsers(usersRes.users || []);
    setUserPagination(usersRes.pagination || { page: 1, totalPages: 1, total: 0 });
    return usersRes;
  }, [userPage, userRoleFilter, userSearch]);

  const fetchSubmissions = useCallback(async () => {
    const subsRes = await adminService.getSubmissions({
      page: subPage,
      limit: 20,
      status: subStatusFilter !== 'all' ? subStatusFilter : undefined,
    });
    setSubmissions(subsRes.submissions || []);
    setSubPagination(subsRes.pagination || { page: 1, totalPages: 1, total: 0 });
    return subsRes;
  }, [subPage, subStatusFilter]);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const [usersRes, allTasks, subsRes, providerStatusRes] = await Promise.all([
        fetchUsers(),
        taskService.getTasks({ status: 'all', limit: 100 }),
        fetchSubmissions(),
        adminService.getAIProviderStatus().catch(() => null),
      ]);

      const roleCounts = usersRes.roleCounts || {};
      const statusCounts = subsRes.statusCounts || {};
      const tasksList = Array.isArray(allTasks) ? allTasks : [];

      setAiStatus(providerStatusRes);
      setTasks(tasksList);
      setStats({
        totalUsers: roleCounts.total ?? (usersRes.users?.length || 0),
        totalStudents: roleCounts.student ?? 0,
        totalEvaluators: roleCounts.evaluator ?? 0,
        totalAdmins: roleCounts.admin ?? 0,
        totalTasks: tasksList.length,
        totalSubmissions: statusCounts.total ?? (subsRes.submissions?.length || 0),
        pendingEvaluations: (statusCounts.pending ?? 0) + (statusCounts.evaluating ?? 0),
      });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load admin console');
    } finally {
      setLoading(false);
    }
  }, [fetchUsers, fetchSubmissions]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedUser(null);
        setSelectedSubmission(null);
      }
    };
    if (selectedUser || selectedSubmission) {
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }
    return undefined;
  }, [selectedUser, selectedSubmission]);

  const handleDeleteUser = async (targetUser) => {
    if (targetUser._id === currentUser?._id) {
      toast.error('Cannot delete your own active administrator account');
      return;
    }
    if (!window.confirm(`Delete user "${targetUser.name}" (${targetUser.email})? This action cannot be undone.`)) {
      return;
    }
    try {
      setDeletingUserId(targetUser._id);
      await adminService.deleteUser(targetUser._id);
      toast.success(`User "${targetUser.name}" deleted`);
      if (selectedUser?._id === targetUser._id) setSelectedUser(null);
      await fetchDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user');
    } finally {
      setDeletingUserId(null);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this challenge? This action cannot be undone.')) return;
    try {
      await taskService.deleteTask(taskId);
      toast.success('Challenge deleted');
      await fetchDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete challenge');
    }
  };

  const handleRetryEvaluation = async (submissionId) => {
    try {
      await submissionService.retryEvaluation(submissionId);
      toast.success('Evaluation re-queued');
      setSelectedSubmission(null);
      await fetchDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to retry evaluation');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" aria-busy="true">
        <div className="h-12 w-72 bg-muted rounded animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-7 gap-3">
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="h-24 bg-surface border border-border rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-80 bg-surface border border-border rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-border">
        <div className="space-y-1">
          <HeadlineWipe as="h1" className="text-3xl sm:text-4xl font-bold font-display text-foreground">
            Platform Administration
          </HeadlineWipe>
          <p className="text-sm text-muted-foreground">
            User governance, challenge moderation, submission oversight, and AI evaluation chain health.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/scheduling">
            <Button variant="outline" size="sm" icon={<Calendar className="w-3.5 h-3.5" />}>
              Interviews &amp; Invites
            </Button>
          </Link>
          <Button variant="outline" size="sm" icon={<RotateCw className="w-3.5 h-3.5" />} onClick={fetchDashboardData}>
            Refresh data
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <dl className="rounded-xl border border-border bg-border grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-px overflow-hidden">
        {[
          { label: 'Total users', value: stats.totalUsers },
          { label: 'Students', value: stats.totalStudents },
          { label: 'Evaluators', value: stats.totalEvaluators },
          { label: 'Admins', value: stats.totalAdmins },
          { label: 'Challenges', value: stats.totalTasks },
          { label: 'Submissions', value: stats.totalSubmissions },
          { label: 'In queue', value: stats.pendingEvaluations },
        ].map((item) => (
          <div key={item.label} className="bg-surface p-4 space-y-1 min-w-0">
            <dt className="text-xs text-muted-foreground truncate">{item.label}</dt>
            <dd className="text-2xl font-bold font-mono tabular-nums text-foreground">
              <ScoreCountUp value={item.value} />
            </dd>
          </div>
        ))}
        <div className="block lg:hidden bg-surface" aria-hidden="true" />
      </dl>

      {/* AI Evaluation Chain Status */}
      {aiStatus && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border">
            <div>
              <h2 className="text-base font-bold font-display text-foreground">
                AI Evaluation Provider Chain
              </h2>
              <p className="text-xs font-mono text-muted-foreground">
                Order: {aiStatus.providerOrder?.join(' → ')}
              </p>
            </div>
            <span className="text-xs font-mono text-muted-foreground">
              Circuit cooldown: {Math.round((aiStatus.cooldownMs || 300000) / 1000)}s
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(aiStatus.providers || []).map((p, idx) => (
              <div
                key={p.name}
                className="p-4 rounded-lg bg-surface-secondary border border-border space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-foreground uppercase">
                    #{idx + 1} {p.name}
                  </span>
                  <Badge variant={p.inCooldown ? 'danger' : p.configured ? 'success' : 'default'}>
                    {p.inCooldown
                      ? `Cooldown (${p.cooldownRemainingSec}s)`
                      : p.configured
                      ? 'Healthy'
                      : 'Unconfigured'}
                  </Badge>
                </div>
                <p className="text-xs font-mono text-muted-foreground truncate" title={p.model}>
                  Model: {p.model}
                </p>
                <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground pt-1 border-t border-border">
                  <span>Verifications: {p.totalVerifications || 0}</span>
                  <span>Failures: {p.failureCount || 0}</span>
                </div>
                {p.lastError && (
                  <p className="text-[11px] font-mono text-[#B42318] dark:text-[#F87171] line-clamp-2" title={p.lastError}>
                    {p.lastError}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-surface border border-border" role="tablist" aria-label="Admin sections">
        {['overview', 'users', 'tasks', 'submissions'].map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => setActiveTab(tab)}
            className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors duration-150 cursor-pointer ${
              activeTab === tab
                ? 'bg-accent text-accent-foreground font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab === 'tasks' ? 'Challenges' : tab}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 space-y-4">
            <h2 className="font-bold font-display text-lg text-foreground">Recent users</h2>
            <div className="space-y-2">
              {users.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No users found.</p>
              ) : (
                users.slice(0, 5).map((u) => (
                  <div
                    key={u._id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface-secondary border border-border"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">{u.name}</p>
                      <p className="text-xs text-muted-foreground font-mono truncate">{u.email}</p>
                    </div>
                    <Badge variant={u.role === 'student' ? 'default' : u.role === 'evaluator' ? 'success' : 'danger'}>
                      {u.role}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <h2 className="font-bold font-display text-lg text-foreground">Recent challenges</h2>
            <div className="space-y-2">
              {tasks.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No challenges found.</p>
              ) : (
                tasks.slice(0, 5).map((task) => (
                  <div
                    key={task._id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface-secondary border border-border"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-foreground line-clamp-1">{task.title}</p>
                      <p className="text-xs text-muted-foreground font-mono truncate">
                        {task.requiredSkills?.slice(0, 3).join(', ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge difficulty={task.difficulty}>{task.difficulty}</Badge>
                      <span className="text-xs font-mono tabular-nums text-muted-foreground">
                        {task.currentSubmissions || 0} subs
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="lg:col-span-2 p-6 space-y-4">
            <h2 className="font-bold font-display text-lg text-foreground">Recent submissions</h2>
            <div className="space-y-2">
              {submissions.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No submissions found.</p>
              ) : (
                submissions.slice(0, 5).map((sub) => {
                  const band = getScoreBand(sub.evaluationResult?.overallScore);
                  return (
                    <div
                      key={sub._id}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface-secondary border border-border"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-foreground truncate">
                          {sub.taskId?.title || 'Challenge'}
                        </p>
                        <p className="text-xs text-muted-foreground font-mono truncate">
                          {sub.studentId?.name || 'Candidate'} · {new Date(sub.submittedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={sub.status === 'evaluated' ? 'success' : sub.status === 'failed' ? 'danger' : 'warning'}>
                          {sub.status}
                        </Badge>
                        {sub.evaluationResult && (
                          <span className={`text-xs font-mono tabular-nums font-bold ${band.textClass}`}>
                            <ScoreCountUp value={sub.evaluationResult.overallScore} suffix="/100" />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h2 className="font-bold font-display text-lg text-foreground">
              User management ({userPagination.total})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => {
                    setUserPage(1);
                    setUserSearch(e.target.value);
                  }}
                  placeholder="Search name or email…"
                  aria-label="Search users"
                  className="min-h-[44px] pl-8 pr-3 rounded-lg bg-surface-secondary border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                />
              </div>
              {['all', 'student', 'evaluator', 'admin'].map((roleOpt) => (
                <button
                  key={roleOpt}
                  type="button"
                  aria-pressed={userRoleFilter === roleOpt}
                  onClick={() => {
                    setUserPage(1);
                    setUserRoleFilter(roleOpt);
                  }}
                  className={`min-h-[44px] px-3 rounded-lg text-xs font-mono capitalize border transition-colors duration-150 cursor-pointer ${
                    userRoleFilter === roleOpt
                      ? 'bg-accent-muted border-accent text-accent-text font-semibold'
                      : 'bg-surface-secondary border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {roleOpt}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="text-xs font-mono text-muted-foreground border-b border-border">
                  <th className="pb-2.5 font-medium">Name</th>
                  <th className="pb-2.5 font-medium">Email</th>
                  <th className="pb-2.5 font-medium">Role</th>
                  <th className="pb-2.5 font-medium">Skills</th>
                  <th className="pb-2.5 font-medium">Joined</th>
                  <th className="pb-2.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                      No matching users found.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u._id}>
                      <td className="py-3 font-medium text-foreground">{u.name}</td>
                      <td className="py-3 text-muted-foreground font-mono text-xs">{u.email}</td>
                      <td className="py-3">
                        <Badge variant={u.role === 'student' ? 'default' : u.role === 'evaluator' ? 'success' : 'danger'}>
                          {u.role}
                        </Badge>
                      </td>
                      <td className="py-3 font-mono tabular-nums text-xs">{u.verifiedSkills?.length || 0}</td>
                      <td className="py-3 text-muted-foreground font-mono text-xs">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            icon={<Eye className="w-3.5 h-3.5" />}
                            onClick={() => setSelectedUser(u)}
                          >
                            View
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={u._id === currentUser?._id || deletingUserId === u._id}
                            loading={deletingUserId === u._id}
                            title={u._id === currentUser?._id ? 'Cannot delete your own active account' : 'Delete user'}
                            aria-label={`Delete ${u.name}`}
                            icon={<Trash2 className="w-3.5 h-3.5" />}
                            onClick={() => handleDeleteUser(u)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {userPagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-3 border-t border-border text-xs font-mono text-muted-foreground">
              <span>
                Page {userPagination.page} of {userPagination.totalPages}
              </span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={userPage <= 1} onClick={() => setUserPage((p) => Math.max(1, p - 1))}>
                  Previous
                </Button>
                <Button size="sm" variant="outline" disabled={userPage >= userPagination.totalPages} onClick={() => setUserPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Challenges Tab */}
      {activeTab === 'tasks' && (
        <Card className="p-6 space-y-4">
          <h2 className="font-bold font-display text-lg text-foreground">
            Challenge moderation ({tasks.length})
          </h2>
          <div className="space-y-2">
            {tasks.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No challenges found.</p>
            ) : (
              tasks.map((task) => (
                <div
                  key={task._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-surface-secondary border border-border"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-bold font-display text-foreground">{task.title}</h3>
                      <Badge difficulty={task.difficulty}>{task.difficulty}</Badge>
                      <Badge variant="default">{task.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono">
                      Author: {task.providerId?.name || 'Unknown'} · {task.requiredSkills?.join(', ')}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="text-xs font-mono tabular-nums text-muted-foreground">
                      {task.currentSubmissions || 0} submissions
                    </span>
                    <Link to={`/evaluator/tasks/${task._id}/submissions`}>
                      <Button variant="outline" size="sm" icon={<Eye className="w-3.5 h-3.5" />}>
                        Submissions
                      </Button>
                    </Link>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDeleteTask(task._id)}
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      )}

      {/* Submissions Tab */}
      {activeTab === 'submissions' && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="font-bold font-display text-lg text-foreground">
              Submission oversight ({subPagination.total})
            </h2>
            <div className="flex flex-wrap gap-2">
              {['all', 'pending', 'evaluating', 'evaluated', 'failed'].map((statusOpt) => (
                <button
                  key={statusOpt}
                  type="button"
                  aria-pressed={subStatusFilter === statusOpt}
                  onClick={() => {
                    setSubPage(1);
                    setSubStatusFilter(statusOpt);
                  }}
                  className={`min-h-[44px] px-3 rounded-lg text-xs font-mono capitalize border transition-colors duration-150 cursor-pointer ${
                    subStatusFilter === statusOpt
                      ? 'bg-accent-muted border-accent text-accent-text font-semibold'
                      : 'bg-surface-secondary border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {statusOpt}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {submissions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No matching submissions found.</p>
            ) : (
              submissions.map((sub) => {
                const band = getScoreBand(sub.evaluationResult?.overallScore);
                return (
                  <div
                    key={sub._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-surface-secondary border border-border"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-bold font-display text-foreground">
                          {sub.taskId?.title || 'Unknown Challenge'}
                        </h3>
                        <Badge variant={sub.status === 'evaluated' ? 'success' : sub.status === 'failed' ? 'danger' : 'warning'}>
                          {sub.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground font-mono">
                        Candidate: {sub.studentId?.name || 'Unknown'} ({sub.studentId?.email || 'N/A'}) · {new Date(sub.submittedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {sub.evaluationResult && (
                        <span className={`text-xs font-mono tabular-nums font-bold px-2.5 py-1 rounded bg-surface border border-border ${band.textClass}`}>
                          <ScoreCountUp value={sub.evaluationResult.overallScore} suffix="/100" /> ({band.code})
                        </span>
                      )}
                      <Button variant="outline" size="sm" icon={<Eye className="w-3.5 h-3.5" />} onClick={() => setSelectedSubmission(sub)}>
                        View
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {subPagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-3 border-t border-border text-xs font-mono text-muted-foreground">
              <span>
                Page {subPagination.page} of {subPagination.totalPages}
              </span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={subPage <= 1} onClick={() => setSubPage((p) => Math.max(1, p - 1))}>
                  Previous
                </Button>
                <Button size="sm" variant="outline" disabled={subPage >= subPagination.totalPages} onClick={() => setSubPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* User Detail Modal */}
      {selectedUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="User details"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setSelectedUser(null)}
        >
          <Card
            className="w-full max-w-lg p-6 space-y-5 bg-surface border border-border shadow-elevated max-h-[85vh] overflow-y-auto overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-border">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold font-display text-foreground">{selectedUser.name}</h3>
                  <Badge variant={selectedUser.role === 'student' ? 'default' : selectedUser.role === 'evaluator' ? 'success' : 'danger'}>
                    {selectedUser.role}
                  </Badge>
                </div>
                <p className="text-xs font-mono text-muted-foreground mt-1">{selectedUser.email}</p>
              </div>
              <button
                type="button"
                aria-label="Close user details"
                onClick={() => setSelectedUser(null)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-secondary cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              {selectedUser.profile?.bio && (
                <div>
                  <span className="text-xs font-mono text-muted-foreground block">Bio</span>
                  <p className="text-foreground mt-0.5">{selectedUser.profile.bio}</p>
                </div>
              )}
              <dl className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 rounded-lg bg-surface-secondary border border-border">
                  <dt className="text-muted-foreground">Affiliation</dt>
                  <dd className="text-foreground font-semibold mt-0.5">
                    {selectedUser.profile?.institution || selectedUser.profile?.company || 'Not specified'}
                  </dd>
                </div>
                <div className="p-3 rounded-lg bg-surface-secondary border border-border">
                  <dt className="text-muted-foreground">Joined</dt>
                  <dd className="text-foreground font-semibold mt-0.5">
                    {new Date(selectedUser.createdAt).toLocaleDateString()}
                  </dd>
                </div>
              </dl>

              {selectedUser.verifiedSkills?.length > 0 && (
                <div>
                  <span className="text-xs font-mono text-muted-foreground block mb-2">
                    Verified skills ({selectedUser.verifiedSkills.length})
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {selectedUser.verifiedSkills.map((vs, idx) => (
                      <Badge key={idx} variant={getScoreBand(vs.score).badgeVariant}>
                        {vs.skill}: {vs.score}/100
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-border">
              {selectedUser.role === 'student' ? (
                <Link to={`/recruiter/student/${selectedUser._id}`}>
                  <Button variant="outline" size="sm" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                    Full talent dossier
                  </Button>
                </Link>
              ) : (
                <span />
              )}
              <Button
                variant="danger"
                size="sm"
                disabled={selectedUser._id === currentUser?._id || deletingUserId === selectedUser._id}
                onClick={() => handleDeleteUser(selectedUser)}
                icon={<Trash2 className="w-3.5 h-3.5" />}
              >
                Delete user
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Submission Detail Modal */}
      {selectedSubmission && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Submission details"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setSelectedSubmission(null)}
        >
          <Card
            className="w-full max-w-xl p-6 space-y-5 bg-surface border border-border shadow-elevated max-h-[85vh] overflow-y-auto overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-border">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant={selectedSubmission.status === 'evaluated' ? 'success' : selectedSubmission.status === 'failed' ? 'danger' : 'warning'}>
                    {selectedSubmission.status}
                  </Badge>
                  <span className="text-xs font-mono text-muted-foreground uppercase">
                    {selectedSubmission.submissionType}
                  </span>
                </div>
                <h3 className="text-xl font-bold font-display text-foreground mt-1">
                  {selectedSubmission.taskId?.title || 'Unknown Challenge'}
                </h3>
                <p className="text-xs font-mono text-muted-foreground mt-1">
                  Candidate: {selectedSubmission.studentId?.name || 'Unknown'} ({selectedSubmission.studentId?.email || 'N/A'})
                </p>
              </div>
              <button
                type="button"
                aria-label="Close submission details"
                onClick={() => setSelectedSubmission(null)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-secondary cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="p-3 rounded-lg bg-surface-secondary border border-border text-xs font-mono break-all">
                <span className="text-muted-foreground block mb-1">Source</span>
                {selectedSubmission.submissionType === 'github'
                  ? selectedSubmission.githubRepo?.url || 'N/A'
                  : selectedSubmission.fileUpload?.originalName || 'Uploaded file'}
              </div>

              {selectedSubmission.lastError && (
                <div className="p-3 rounded-lg bg-[#B42318]/10 border border-[#B42318]/30 text-xs font-mono text-[#B42318] dark:text-[#F87171]">
                  {selectedSubmission.lastError}
                </div>
              )}

              {selectedSubmission.evaluationResult && (
                <div className="space-y-3 p-4 rounded-lg bg-surface-secondary border border-border">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-muted-foreground">Composite score</span>
                    <span className="text-2xl font-bold font-mono tabular-nums text-foreground">
                      {selectedSubmission.evaluationResult.overallScore}/100
                    </span>
                  </div>
                  {selectedSubmission.evaluationResult.summary && (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {selectedSubmission.evaluationResult.summary}
                    </p>
                  )}
                  {selectedSubmission.evaluationResult.resumeBullet && (
                    <p className="text-xs italic text-foreground border-l-2 border-accent pl-3">
                      “{selectedSubmission.evaluationResult.resumeBullet}”
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-border">
              {(selectedSubmission.status === 'failed' || selectedSubmission.status === 'pending') ? (
                <Button
                  variant="outline"
                  size="sm"
                  icon={<RefreshCw className="w-3.5 h-3.5" />}
                  onClick={() => handleRetryEvaluation(selectedSubmission._id)}
                >
                  Retry evaluation
                </Button>
              ) : (
                <span />
              )}
              <Link to={`/evaluation/${selectedSubmission._id}`}>
                <Button variant="primary" size="sm" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                  Open full scorecard
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;

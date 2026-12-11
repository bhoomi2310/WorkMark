import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { taskService, adminService, submissionService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import {
  Users,
  Briefcase,
  FileCode,
  Shield,
  Activity,
  Database,
  Trash2,
  Eye,
  RotateCw,
  GraduationCap,
  Search,
  X,
  ExternalLink,
  RefreshCw,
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

  // Filters & pagination
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [userPagination, setUserPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const [subStatusFilter, setSubStatusFilter] = useState('all');
  const [subPage, setSubPage] = useState(1);
  const [subPagination, setSubPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  // Detail modals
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
      console.error('Failed to load admin dashboard:', error);
      toast.error(error.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [fetchUsers, fetchSubmissions]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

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
      if (selectedUser?._id === targetUser._id) {
        setSelectedUser(null);
      }
      await fetchDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user');
    } finally {
      setDeletingUserId(null);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await taskService.deleteTask(taskId);
      toast.success('Task removed');
      await fetchDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete task');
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
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
        <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        <p className="font-mono text-xs text-muted-foreground">Loading admin dashboard...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div>
          <span className="text-xs font-mono text-accent uppercase font-bold tracking-wider">ADMIN PORTAL</span>
          <h1 className="text-3xl font-bold font-display text-foreground mt-1">Platform Administration</h1>
          <p className="text-sm text-muted-foreground mt-1">
            System overview, user management, task moderation, and platform health monitoring.
          </p>
        </div>
        <Button variant="outline" icon={<RotateCw className="w-3.5 h-3.5" />} onClick={fetchDashboardData}>
          Refresh Data
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-muted-foreground">TOTAL USERS</p>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-3xl font-bold font-mono text-foreground">{stats.totalUsers}</span>
            </div>
          </div>
          <Users className="w-8 h-8 text-accent opacity-50" />
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-muted-foreground">STUDENTS</p>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-3xl font-bold font-mono text-foreground">{stats.totalStudents}</span>
            </div>
          </div>
          <GraduationCap className="w-8 h-8 text-blue-400 opacity-50" />
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-muted-foreground">EVALUATORS</p>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-3xl font-bold font-mono text-foreground">{stats.totalEvaluators}</span>
            </div>
          </div>
          <Briefcase className="w-8 h-8 text-green-400 opacity-50" />
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-muted-foreground">ADMINS</p>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-3xl font-bold font-mono text-foreground">{stats.totalAdmins}</span>
            </div>
          </div>
          <Shield className="w-8 h-8 text-purple-400 opacity-50" />
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-muted-foreground">TASKS</p>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-3xl font-bold font-mono text-foreground">{stats.totalTasks}</span>
            </div>
          </div>
          <FileCode className="w-8 h-8 text-amber-400 opacity-50" />
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-muted-foreground">SUBMISSIONS</p>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-3xl font-bold font-mono text-foreground">{stats.totalSubmissions}</span>
            </div>
          </div>
          <Database className="w-8 h-8 text-cyan-400 opacity-50" />
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-muted-foreground">PENDING EVAL</p>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-3xl font-bold font-mono text-foreground">{stats.pendingEvaluations}</span>
            </div>
          </div>
          <Activity className="w-8 h-8 text-orange-400 opacity-50" />
        </Card>
      </div>

      {/* AI Provider Chain Status */}
      {aiStatus && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-mono text-accent uppercase font-bold tracking-wider">
                AI EVALUATION CHAIN
              </span>
              <h2 className="text-base font-bold font-display text-foreground">
                Active Provider Order: {aiStatus.providerOrder?.join(' → ')}
              </h2>
            </div>
            <span className="text-xs font-mono text-muted-foreground">
              Cooldown window: {Math.round((aiStatus.cooldownMs || 300000) / 1000)}s
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(aiStatus.providers || []).map((p, idx) => (
              <div
                key={p.name}
                className="p-4 rounded-xl bg-surface-secondary border border-border space-y-2"
              >
                <div className="flex items-center justify-between">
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
                <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground pt-1 border-t border-border/60">
                  <span>Verifications: {p.totalVerifications || 0}</span>
                  <span>Failures: {p.failureCount || 0}</span>
                </div>
                {p.lastError && (
                  <p className="text-[11px] font-mono text-destructive line-clamp-2" title={p.lastError}>
                    Last error: {p.lastError}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-surface border border-border">
        {['overview', 'users', 'tasks', 'submissions'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-mono transition-all ${
              activeTab === tab
                ? 'bg-accent text-accent-foreground font-bold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold font-display text-lg text-foreground">Recent Users</h3>
            </div>
            <div className="space-y-2">
              {users.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No users found</p>
              ) : (
                users.slice(0, 5).map((u) => (
                  <div key={u._id} className="flex items-center justify-between p-3 rounded-xl bg-surface-secondary border border-border">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-accent/15 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4 text-accent" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">{u.name}</p>
                        <p className="text-xs text-muted-foreground font-mono truncate">{u.email}</p>
                      </div>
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
            <div className="flex items-center justify-between">
              <h3 className="font-bold font-display text-lg text-foreground">Recent Tasks</h3>
            </div>
            <div className="space-y-2">
              {tasks.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No tasks found</p>
              ) : (
                tasks.slice(0, 5).map((task) => (
                  <div key={task._id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-secondary border border-border">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-blue-400/15 flex items-center justify-center shrink-0">
                        <FileCode className="w-4 h-4 text-blue-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground line-clamp-1">{task.title}</p>
                        <p className="text-xs text-muted-foreground font-mono truncate">
                          {task.requiredSkills?.slice(0, 3).join(', ')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge difficulty={task.difficulty}>{task.difficulty}</Badge>
                      <span className="text-xs font-mono text-muted-foreground">
                        {task.currentSubmissions || 0} subs
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="lg:col-span-2 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold font-display text-lg text-foreground">Recent Submissions</h3>
            </div>
            <div className="space-y-2">
              {submissions.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No submissions found</p>
              ) : (
                submissions.slice(0, 5).map((sub) => (
                  <div key={sub._id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-secondary border border-border">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-emerald-400/15 flex items-center justify-center shrink-0">
                        <FileCode className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">{sub.taskId?.title || 'Unknown Task'}</p>
                        <p className="text-xs text-muted-foreground font-mono truncate">
                          {sub.studentId?.name || 'Unknown'} • {new Date(sub.submittedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={sub.status === 'evaluated' ? 'success' : sub.status === 'failed' ? 'danger' : 'default'}>
                        {sub.status}
                      </Badge>
                      {sub.evaluationResult && (
                        <span className="text-xs font-mono text-accent font-bold">
                          {sub.evaluationResult.overallScore}/100
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h3 className="font-bold font-display text-lg text-foreground">
              User Management ({userPagination.total})
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => {
                    setUserPage(1);
                    setUserSearch(e.target.value);
                  }}
                  placeholder="Search name, email..."
                  aria-label="Search users"
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
              {['all', 'student', 'evaluator', 'admin'].map((roleOpt) => (
                <button
                  key={roleOpt}
                  type="button"
                  onClick={() => {
                    setUserPage(1);
                    setUserRoleFilter(roleOpt);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono capitalize border transition-all ${
                    userRoleFilter === roleOpt
                      ? 'bg-accent/15 border-accent text-accent font-bold'
                      : 'bg-surface-secondary border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {roleOpt}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-mono text-muted-foreground border-b border-border">
                  <th className="pb-2">Name</th>
                  <th className="pb-2">Email</th>
                  <th className="pb-2">Role</th>
                  <th className="pb-2">Verified Skills</th>
                  <th className="pb-2">Joined</th>
                  <th className="pb-2 text-right">Actions</th>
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
                      <td className="py-3">{u.verifiedSkills?.length || 0}</td>
                      <td className="py-3 text-muted-foreground font-mono text-xs">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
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
                <Button
                  size="sm"
                  variant="outline"
                  disabled={userPage <= 1}
                  onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={userPage >= userPagination.totalPages}
                  onClick={() => setUserPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Tasks Tab */}
      {activeTab === 'tasks' && (
        <Card className="p-6 space-y-4">
          <h3 className="font-bold font-display text-lg text-foreground">Task Moderation ({tasks.length})</h3>
          <div className="space-y-2">
            {tasks.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No tasks found.</p>
            ) : (
              tasks.map((task) => (
                <div key={task._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-surface-secondary border border-border">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <h4 className="font-bold font-display text-foreground">{task.title}</h4>
                      <Badge difficulty={task.difficulty}>{task.difficulty}</Badge>
                      <Badge variant="default">{task.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono">
                      By: {task.providerId?.name || 'Unknown'} • {task.requiredSkills?.join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-muted-foreground">
                      {task.currentSubmissions || 0} submissions
                    </span>
                    <Link to={`/evaluator/tasks/${task._id}/submissions`}>
                      <Button variant="outline" size="sm" icon={<Eye className="w-3.5 h-3.5" />}>
                        Submissions
                      </Button>
                    </Link>
                    <Button variant="danger" size="sm" onClick={() => handleDeleteTask(task._id)} icon={<Trash2 className="w-3.5 h-3.5" />}>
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
            <h3 className="font-bold font-display text-lg text-foreground">
              Submission Oversight ({subPagination.total})
            </h3>
            <div className="flex flex-wrap gap-2">
              {['all', 'pending', 'evaluating', 'evaluated', 'failed'].map((statusOpt) => (
                <button
                  key={statusOpt}
                  type="button"
                  onClick={() => {
                    setSubPage(1);
                    setSubStatusFilter(statusOpt);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono capitalize border transition-all ${
                    subStatusFilter === statusOpt
                      ? 'bg-accent/15 border-accent text-accent font-bold'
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
              submissions.map((sub) => (
                <div key={sub._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-surface-secondary border border-border">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <h4 className="font-bold font-display text-foreground">{sub.taskId?.title || 'Unknown Task'}</h4>
                      <Badge variant={sub.status === 'evaluated' ? 'success' : sub.status === 'failed' ? 'danger' : 'default'}>
                        {sub.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono">
                      Student: {sub.studentId?.name || 'Unknown'} ({sub.studentId?.email || 'N/A'}) • {new Date(sub.submittedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {sub.evaluationResult && (
                      <span className="text-xs font-mono text-accent font-bold px-2 py-1 rounded bg-accent/10">
                        Score: {sub.evaluationResult.overallScore}/100
                      </span>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<Eye className="w-3.5 h-3.5" />}
                      onClick={() => setSelectedSubmission(sub)}
                    >
                      View
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>

          {subPagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-3 border-t border-border text-xs font-mono text-muted-foreground">
              <span>
                Page {subPagination.page} of {subPagination.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={subPage <= 1}
                  onClick={() => setSubPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={subPage >= subPagination.totalPages}
                  onClick={() => setSubPage((p) => p + 1)}
                >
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setSelectedUser(null)}
        >
          <Card
            className="w-full max-w-lg p-6 space-y-5 bg-surface border border-border shadow-2xl max-h-[85vh] overflow-y-auto"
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
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              {selectedUser.profile?.bio && (
                <div>
                  <span className="text-xs font-mono text-muted-foreground uppercase block">Bio</span>
                  <p className="text-foreground mt-0.5">{selectedUser.profile.bio}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 rounded-xl bg-surface-secondary border border-border">
                  <span className="text-muted-foreground block">AFFILIATION</span>
                  <span className="text-foreground font-semibold">
                    {selectedUser.profile?.institution || selectedUser.profile?.company || 'Not specified'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-surface-secondary border border-border">
                  <span className="text-muted-foreground block">JOINED</span>
                  <span className="text-foreground font-semibold">
                    {new Date(selectedUser.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {selectedUser.verifiedSkills?.length > 0 && (
                <div>
                  <span className="text-xs font-mono text-muted-foreground uppercase block mb-2">
                    Verified Skills ({selectedUser.verifiedSkills.length})
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {selectedUser.verifiedSkills.map((vs, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-lg bg-accent/10 border border-accent/30 text-xs font-mono text-accent">
                        {vs.skill}: {vs.score}/100
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-border">
              {selectedUser.role === 'student' ? (
                <Link to={`/recruiter/student/${selectedUser._id}`}>
                  <Button variant="outline" size="sm" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                    Full Talent Profile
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
                Delete User
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Submission Detail Modal */}
      {selectedSubmission && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setSelectedSubmission(null)}
        >
          <Card
            className="w-full max-w-xl p-6 space-y-5 bg-surface border border-border shadow-2xl max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-border">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant={selectedSubmission.status === 'evaluated' ? 'success' : selectedSubmission.status === 'failed' ? 'danger' : 'default'}>
                    {selectedSubmission.status}
                  </Badge>
                  <span className="text-xs font-mono text-muted-foreground">
                    {selectedSubmission.submissionType?.toUpperCase()}
                  </span>
                </div>
                <h3 className="text-xl font-bold font-display text-foreground mt-1">
                  {selectedSubmission.taskId?.title || 'Unknown Task'}
                </h3>
                <p className="text-xs font-mono text-muted-foreground mt-1">
                  Student: {selectedSubmission.studentId?.name || 'Unknown'} ({selectedSubmission.studentId?.email || 'N/A'})
                </p>
              </div>
              <button
                type="button"
                aria-label="Close submission details"
                onClick={() => setSelectedSubmission(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="p-3 rounded-xl bg-surface-secondary border border-border text-xs font-mono break-all">
                <span className="text-muted-foreground block mb-1">SOURCE</span>
                {selectedSubmission.submissionType === 'github'
                  ? selectedSubmission.githubRepo?.url || 'N/A'
                  : selectedSubmission.fileUpload?.originalName || 'Uploaded file'}
              </div>

              {selectedSubmission.lastError && (
                <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-xs font-mono text-destructive">
                  Error: {selectedSubmission.lastError}
                </div>
              )}

              {selectedSubmission.evaluationResult && (
                <div className="space-y-3 p-4 rounded-xl bg-surface-secondary border border-border">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-muted-foreground">OVERALL SCORE</span>
                    <span className="text-2xl font-bold font-mono text-accent">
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
                      "{selectedSubmission.evaluationResult.resumeBullet}"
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
                  Retry Evaluation
                </Button>
              ) : (
                <span />
              )}
              <Link to={`/evaluation/${selectedSubmission._id}`}>
                <Button variant="primary" size="sm" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                  Open Evaluation Page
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

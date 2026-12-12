import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { taskService, submissionService, inviteService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import {
  ArrowLeft,
  ArrowRight,
  Upload,
  CheckCircle2,
  AlertCircle,
  FileCheck,
} from 'lucide-react';
import { Github } from '../components/ui/GithubIcon';
import { toast } from 'sonner';

const SubmissionForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get('invite') || '';
  const fileInputRef = useRef(null);

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [step, setStep] = useState(1);
  const [submissionType, setSubmissionType] = useState('github');
  const [githubUrl, setGithubUrl] = useState('');
  const [repoPreview, setRepoPreview] = useState(null);
  const [file, setFile] = useState(null);
  const [codeNotes, setCodeNotes] = useState('');
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    if (!inviteToken) return;
    inviteService.markInviteStarted(inviteToken).catch(() => {});
  }, [inviteToken]);

  useEffect(() => {
    const fetchTask = async () => {
      try {
        setLoading(true);
        const data = await taskService.getTask(id);
        setTask(data);
      } catch {
        toast.error('Failed to load challenge details');
      } finally {
        setLoading(false);
      }
    };
    fetchTask();
  }, [id]);

  const validateGitHubUrl = (raw) => {
    const cleanUrl = raw.trim();
    if (!cleanUrl) {
      setRepoPreview(null);
      return;
    }
    const regex = /github\.com\/([^/]+)\/([^/]+)(?:\/tree\/([^/]+))?/;
    const match = cleanUrl.match(regex);
    if (match) {
      setRepoPreview({
        valid: true,
        owner: match[1],
        repo: match[2].replace('.git', ''),
        branch: match[3] || 'main',
        rawUrl: cleanUrl,
      });
    } else {
      setRepoPreview({
        valid: false,
        error: 'Enter a valid GitHub repository URL (e.g. https://github.com/owner/repository)',
      });
    }
  };

  useEffect(() => {
    if (submissionType !== 'github') return;
    const cleanUrl = githubUrl.trim();
    if (!cleanUrl) {
      setRepoPreview(null);
      return;
    }
    const regex = /github\.com\/([^/]+)\/([^/]+)(?:\/tree\/([^/]+))?/;
    const match = cleanUrl.match(regex);
    if (match) {
      setRepoPreview({
        valid: true,
        owner: match[1],
        repo: match[2].replace('.git', ''),
        branch: match[3] || 'main',
        rawUrl: cleanUrl,
      });
    } else {
      setRepoPreview((prev) => (prev && !prev.valid ? prev : null));
    }
  }, [githubUrl, submissionType]);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      let payload;

      if (submissionType === 'github') {
        if (!repoPreview || !repoPreview.valid) {
          validateGitHubUrl(githubUrl);
          toast.error('Please enter a valid GitHub repository URL');
          setSubmitting(false);
          return;
        }
        payload = {
          taskId: id,
          submissionType: 'github',
          githubRepo: { url: githubUrl.trim() },
          notes: codeNotes,
        };
      } else {
        if (!file) {
          toast.error('Please select a source file or archive');
          setSubmitting(false);
          return;
        }
        const formData = new FormData();
        formData.append('taskId', id);
        formData.append('submissionType', 'file');
        formData.append('notes', codeNotes);
        formData.append('file', file);
        payload = formData;
      }

      await submissionService.createSubmission(payload);
      toast.success('Submission queued for AI evaluation');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed. Verify inputs and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" aria-busy="true">
        <div className="h-10 w-64 bg-muted rounded animate-pulse" />
        <div className="h-80 bg-surface border border-border rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center space-y-4">
        <h1 className="text-2xl font-bold font-display text-foreground">Challenge not found</h1>
        <Link to="/tasks" className="inline-block">
          <Button variant="outline">Back to directory</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <Link
        to={`/tasks/${id}`}
        className="inline-flex items-center gap-2 min-h-[44px] text-xs font-mono text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Challenge Specification</span>
      </Link>

      <div className="space-y-3">
        <h1 className="text-2xl sm:text-3xl font-bold font-display text-foreground">
          Submit work: {task.title}
        </h1>

        <div className="grid grid-cols-3 gap-2" aria-label="Submission steps">
          {[
            { num: 1, label: 'Method' },
            { num: 2, label: 'Source' },
            { num: 3, label: 'Confirm' },
          ].map((s) => (
            <div
              key={s.num}
              className={`p-3 rounded-lg border text-xs font-medium ${
                step === s.num
                  ? 'bg-accent-muted border-accent text-accent-text font-semibold'
                  : step > s.num
                  ? 'bg-verified-bg border-verified/30 text-verified'
                  : 'bg-surface border-border text-muted-foreground'
              }`}
            >
              <span className="font-mono mr-1.5">{s.num}.</span>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {step === 1 && (
        <Card className="p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-bold font-display text-foreground">Choose submission method</h2>
            <p className="text-xs text-muted-foreground">
              Connect a public GitHub repository for full tree and commit inspection, or upload a code archive.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              aria-pressed={submissionType === 'github'}
              onClick={() => setSubmissionType('github')}
              className={`p-6 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                submissionType === 'github'
                  ? 'bg-accent-muted border-accent'
                  : 'bg-surface-secondary border-border hover:border-foreground/30'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <Github className="w-7 h-7 text-foreground" aria-hidden="true" />
                {submissionType === 'github' && (
                  <CheckCircle2 className="w-5 h-5 text-accent-text" aria-hidden="true" />
                )}
              </div>
              <span className="font-bold font-display text-foreground text-base block">
                GitHub repository
              </span>
              <span className="text-xs text-muted-foreground mt-1 block">
                Inspects file tree, README, languages, commits, and key source files.
              </span>
            </button>

            <button
              type="button"
              aria-pressed={submissionType === 'file'}
              onClick={() => setSubmissionType('file')}
              className={`p-6 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                submissionType === 'file'
                  ? 'bg-accent-muted border-accent'
                  : 'bg-surface-secondary border-border hover:border-foreground/30'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <Upload className="w-7 h-7 text-foreground" aria-hidden="true" />
                {submissionType === 'file' && (
                  <CheckCircle2 className="w-5 h-5 text-accent-text" aria-hidden="true" />
                )}
              </div>
              <span className="font-bold font-display text-foreground text-base block">
                File upload
              </span>
              <span className="text-xs text-muted-foreground mt-1 block">
                Upload a .js, .ts, .py, .go, .rs, or archive file up to 10&nbsp;MB.
              </span>
            </button>
          </div>

          <div className="flex justify-end pt-2">
            <Button variant="primary" onClick={() => setStep(2)} icon={<ArrowRight className="w-4 h-4" />}>
              Continue
            </Button>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card className="p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-bold font-display text-foreground">
              {submissionType === 'github' ? 'Connect GitHub repository' : 'Upload solution file'}
            </h2>
            <p className="text-xs text-muted-foreground">
              {submissionType === 'github'
                ? 'Paste a public GitHub URL. Branch paths (/tree/branch) are supported.'
                : 'Select or drop your implementation file below.'}
            </p>
          </div>

          {submissionType === 'github' ? (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="github-url-input" className="block text-xs font-semibold text-foreground">
                  GitHub repository URL
                </label>
                <div className="relative">
                  <Github
                    className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="github-url-input"
                    type="url"
                    spellCheck={false}
                    placeholder="https://github.com/username/project…"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    onBlur={(e) => validateGitHubUrl(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text font-mono"
                  />
                </div>
              </div>

              {repoPreview && (
                <div
                  role="status"
                  className={`p-4 rounded-lg border text-xs font-mono ${
                    repoPreview.valid
                      ? 'bg-verified-bg border-verified/30 text-foreground'
                      : 'bg-[#B42318]/10 border-[#B42318]/30 text-[#B42318] dark:text-[#F87171]'
                  }`}
                >
                  {repoPreview.valid ? (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-verified font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          Repository detected
                        </span>
                        <span>Branch: {repoPreview.branch}</span>
                      </div>
                      <p className="text-muted-foreground">
                        Target: <span className="text-foreground">{repoPreview.owner}/{repoPreview.repo}</span>
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{repoPreview.error}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`p-8 rounded-xl border-2 border-dashed text-center transition-colors duration-150 ${
                dragActive
                  ? 'border-accent bg-accent-muted'
                  : 'border-border bg-surface-secondary'
              }`}
            >
              <Upload className="w-9 h-9 text-muted-foreground mx-auto mb-3" aria-hidden="true" />
              <p className="text-sm font-medium text-foreground">
                {file ? `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)` : 'Drop your code file here'}
              </p>
              <p className="text-xs text-muted-foreground font-mono mt-1">
                .zip, .tar.gz, .js, .ts, .py, .go, .rs, .java (max 10&nbsp;MB)
              </p>
              <input
                ref={fileInputRef}
                type="file"
                id="file-upload"
                className="sr-only"
                onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])}
              />
              <div className="mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {file ? 'Replace file' : 'Select file'}
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="submission-notes" className="block text-xs font-semibold text-foreground">
              Implementation notes <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <textarea
              id="submission-notes"
              rows={3}
              placeholder="Highlight architecture decisions, trade-offs, or test commands…"
              value={codeNotes}
              onChange={(e) => setCodeNotes(e.target.value)}
              className="w-full p-3 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
            />
          </div>

          <div className="flex justify-between pt-2">
            <Button variant="ghost" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button
              variant="primary"
              disabled={submissionType === 'github' ? !repoPreview?.valid : !file}
              onClick={() => setStep(3)}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Review submission
            </Button>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card className="p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-bold font-display text-foreground">Confirm &amp; submit</h2>
            <p className="text-xs text-muted-foreground">
              Verify your submission target before queueing automated rubric evaluation.
            </p>
          </div>

          <dl className="p-4 rounded-xl bg-surface-secondary border border-border space-y-2.5 text-xs">
            <div className="flex justify-between gap-4 py-1 border-b border-border">
              <dt className="text-muted-foreground">Challenge</dt>
              <dd className="text-foreground font-semibold text-right">{task.title}</dd>
            </div>
            <div className="flex justify-between gap-4 py-1 border-b border-border">
              <dt className="text-muted-foreground">Method</dt>
              <dd className="font-mono text-accent-text uppercase">{submissionType}</dd>
            </div>
            <div className="flex justify-between gap-4 py-1">
              <dt className="text-muted-foreground">Source</dt>
              <dd className="font-mono text-foreground truncate max-w-xs">
                {submissionType === 'github' ? githubUrl : file?.name}
              </dd>
            </div>
          </dl>

          <div className="flex justify-between pt-2">
            <Button variant="ghost" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button
              variant="primary"
              loading={submitting}
              onClick={handleSubmit}
              icon={<FileCheck className="w-4 h-4" />}
            >
              {submitting ? 'Submitting…' : 'Submit for evaluation'}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};

export default SubmissionForm;

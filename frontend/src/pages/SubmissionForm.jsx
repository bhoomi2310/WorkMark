import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { taskService, submissionService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { 
  ArrowLeft, 
  ArrowRight, 
  Upload, 
  FileCode, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  Layers,
  FileCheck
} from 'lucide-react';
import { Github } from '../components/ui/GithubIcon';
import { toast } from 'sonner';

const SubmissionForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form Steps: 1: Source, 2: Details & Preview, 3: Review
  const [step, setStep] = useState(1);

  // Submission data
  const [submissionType, setSubmissionType] = useState('github');
  const [githubUrl, setGithubUrl] = useState('');
  const [repoPreview, setRepoPreview] = useState(null);
  const [file, setFile] = useState(null);
  const [codeNotes, setCodeNotes] = useState('');
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    const fetchTask = async () => {
      try {
        setLoading(true);
        const data = await taskService.getTask(id);
        setTask(data);
      } catch (err) {
        toast.error('Failed to load task');
      } finally {
        setLoading(false);
      }
    };
    fetchTask();
  }, [id]);

  // Instant GitHub URL Parser and Validator
  useEffect(() => {
    if (submissionType !== 'github') return;
    const cleanUrl = githubUrl.trim();
    if (!cleanUrl) {
      setRepoPreview(null);
      return;
    }

    const regex = /github\.com\/([^\/]+)\/([^\/]+)(?:\/tree\/([^\/]+))?/;
    const match = cleanUrl.match(regex);
    if (match) {
      const owner = match[1];
      const repo = match[2].replace('.git', '');
      const branch = match[3] || 'main';
      setRepoPreview({
        valid: true,
        owner,
        repo,
        branch,
        rawUrl: cleanUrl,
      });
    } else if (cleanUrl.length > 15) {
      setRepoPreview({
        valid: false,
        error: 'Invalid GitHub URL format (e.g. https://github.com/owner/repository)',
      });
    }
  }, [githubUrl, submissionType]);

  // Drag and drop handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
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
      toast.info('Submitting solution to Azure evaluation queue...');

      let payload;
      if (submissionType === 'github') {
        if (!repoPreview || !repoPreview.valid) {
          toast.error('Please enter a valid GitHub repository URL');
          setSubmitting(false);
          return;
        }
        payload = {
          taskId: id,
          submissionType: 'github',
          githubRepo: {
            url: githubUrl.trim(),
          },
          notes: codeNotes,
        };
      } else {
        if (!file) {
          toast.error('Please upload your code archive or script');
          setSubmitting(false);
          return;
        }
        payload = {
          taskId: id,
          submissionType: 'file',
          fileUpload: {
            filename: file.name,
            originalName: file.name,
            mimeType: file.type || 'application/octet-stream',
            size: file.size,
          },
          notes: codeNotes,
        };
      }

      await submissionService.createSubmission(payload);
      toast.success('Submitted successfully! AI evaluation pipeline started.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed. Please check inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
        <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        <p className="font-mono text-xs text-muted-foreground">Preparing submission portal...</p>
      </div>
    );
  }

  if (!task) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Back button */}
      <Link to={`/tasks/${id}`} className="inline-flex items-center gap-2 text-xs font-mono text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Task Details</span>
      </Link>

      {/* Stepper Progress Header */}
      <div className="space-y-3">
        <span className="text-xs font-mono text-accent uppercase font-bold tracking-wider">
          SUBMISSION FLOW
        </span>
        <h1 className="text-3xl font-bold font-display text-foreground">
          Submit Work for: {task.title}
        </h1>
        
        {/* Progress pills */}
        <div className="grid grid-cols-3 gap-2 pt-2">
          {[
            { num: 1, label: 'Select Method' },
            { num: 2, label: 'Code & Inspection' },
            { num: 3, label: 'Review & Verify' },
          ].map((s) => (
            <div
              key={s.num}
              className={`p-2.5 rounded-xl border text-xs font-mono transition-all ${
                step === s.num
                  ? 'bg-accent/15 border-accent text-accent font-bold'
                  : step > s.num
                  ? 'bg-surface-secondary border-border text-foreground'
                  : 'bg-surface/50 border-border text-muted-foreground opacity-60'
              }`}
            >
              <span>{s.num}. {s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* STEP 1: METHOD SELECTION */}
      {step === 1 && (
        <Card className="p-8 space-y-6">
          <div className="space-y-1">
            <h3 className="text-xl font-bold font-display text-foreground">Choose Submission Method</h3>
            <p className="text-xs text-muted-foreground">
              Select whether you are connecting a public GitHub repository or uploading a source file.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* GitHub Option */}
            <div
              onClick={() => setSubmissionType('github')}
              className={`p-6 rounded-2xl border cursor-pointer transition-all ${
                submissionType === 'github'
                  ? 'bg-accent/10 border-accent shadow-glow-sm'
                  : 'bg-surface-secondary border-border hover:border-border/80'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <Github className="w-8 h-8 text-foreground" />
                {submissionType === 'github' && <CheckCircle2 className="w-5 h-5 text-accent" />}
              </div>
              <h4 className="font-bold font-display text-foreground text-base">GitHub Repository</h4>
              <p className="text-xs text-muted-foreground mt-1">
                Recommended. Connects directly to your public repo to parse commits, README, and AST.
              </p>
            </div>

            {/* File Upload Option */}
            <div
              onClick={() => setSubmissionType('file')}
              className={`p-6 rounded-2xl border cursor-pointer transition-all ${
                submissionType === 'file'
                  ? 'bg-accent/10 border-accent shadow-glow-sm'
                  : 'bg-surface-secondary border-border hover:border-border/80'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <Upload className="w-8 h-8 text-foreground" />
                {submissionType === 'file' && <CheckCircle2 className="w-5 h-5 text-accent" />}
              </div>
              <h4 className="font-bold font-display text-foreground text-base">File Archive / Script</h4>
              <p className="text-xs text-muted-foreground mt-1">
                Upload a .zip, .js, .ts, .py, or .go file directly for code analysis.
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <Button
              variant="primary"
              onClick={() => setStep(2)}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Continue to Details
            </Button>
          </div>
        </Card>
      )}

      {/* STEP 2: CODE DETAILS & LIVE PREVIEW */}
      {step === 2 && (
        <Card className="p-8 space-y-6">
          <div className="space-y-1">
            <h3 className="text-xl font-bold font-display text-foreground">
              {submissionType === 'github' ? 'Connect GitHub Repository' : 'Upload Solution Files'}
            </h3>
            <p className="text-xs text-muted-foreground">
              {submissionType === 'github'
                ? 'Provide the URL to your repository. SkillGuard will preview and validate access.'
                : 'Drag and drop your code bundle below.'}
            </p>
          </div>

          {submissionType === 'github' ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-muted-foreground mb-2">
                  GITHUB REPOSITORY URL
                </label>
                <div className="relative">
                  <Github className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    placeholder="https://github.com/username/project"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent font-mono"
                  />
                </div>
              </div>

              {/* Instant Live Repo Preview Card */}
              {repoPreview && (
                <div className={`p-4 rounded-xl border text-xs font-mono transition-all ${
                  repoPreview.valid
                    ? 'bg-accent/10 border-accent/40 text-foreground'
                    : 'bg-destructive/10 border-destructive/40 text-destructive'
                }`}>
                  {repoPreview.valid ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-accent font-bold">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" /> REPOSITORY READY FOR AST INSPECTION
                        </span>
                        <span>Branch: {repoPreview.branch}</span>
                      </div>
                      <div className="text-muted-foreground">
                        Target: <span className="text-foreground">{repoPreview.owner} / {repoPreview.repo}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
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
              className={`p-8 rounded-2xl border-2 border-dashed text-center transition-all ${
                dragActive
                  ? 'border-accent bg-accent/10'
                  : 'border-border bg-surface-secondary hover:border-accent/40'
              }`}
            >
              <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground">
                {file ? file.name : 'Drag & drop code file here, or click to browse'}
              </p>
              <p className="text-xs text-muted-foreground font-mono mt-1">
                Supports .zip, .tar.gz, .js, .ts, .py, .go (Max 10MB)
              </p>
              <input
                type="file"
                id="file-upload"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])}
              />
              <label htmlFor="file-upload" className="inline-block mt-4">
                <Button variant="outline" size="sm" type="button">
                  Choose File
                </Button>
              </label>
            </div>
          )}

          <div>
            <label className="block text-xs font-mono text-muted-foreground mb-2">
              OPTIONAL NOTES FOR EVALUATOR
            </label>
            <textarea
              rows={3}
              placeholder="Mention special instructions, architecture decisions, or test command (e.g. npm test)..."
              value={codeNotes}
              onChange={(e) => setCodeNotes(e.target.value)}
              className="w-full p-3 rounded-xl bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <div className="flex justify-between pt-4">
            <Button variant="ghost" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button
              variant="primary"
              disabled={submissionType === 'github' ? (!repoPreview || !repoPreview.valid) : !file}
              onClick={() => setStep(3)}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Review & Submit
            </Button>
          </div>
        </Card>
      )}

      {/* STEP 3: REVIEW & CONFIRM */}
      {step === 3 && (
        <Card className="p-8 space-y-6">
          <div className="space-y-1">
            <h3 className="text-xl font-bold font-display text-foreground">Final Review</h3>
            <p className="text-xs text-muted-foreground">
              Confirm your submission details before triggering the Azure OpenAI evaluation engine.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-surface-secondary border border-border space-y-3 font-mono text-xs">
            <div className="flex justify-between py-1 border-b border-border">
              <span className="text-muted-foreground">Target Task:</span>
              <span className="text-foreground font-bold">{task.title}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-border">
              <span className="text-muted-foreground">Submission Type:</span>
              <span className="text-accent uppercase">{submissionType}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-border">
              <span className="text-muted-foreground">Source:</span>
              <span className="text-foreground">{submissionType === 'github' ? githubUrl : file?.name}</span>
            </div>
            {codeNotes && (
              <div className="py-1">
                <span className="text-muted-foreground block mb-1">Notes:</span>
                <span className="text-foreground font-sans">{codeNotes}</span>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-accent/10 border border-accent/30 text-xs text-foreground space-y-1">
            <p className="font-bold flex items-center gap-1.5 text-accent font-mono">
              <Sparkles className="w-4 h-4" />
              Evaluation SLA: ~30-45 seconds
            </p>
            <p className="text-muted-foreground">
              Your solution will be assessed across 7 dimensions (Correctness, Security, Error Handling, Concurrency, etc.) and generate an immutable verified proof token.
            </p>
          </div>

          <div className="flex justify-between pt-4">
            <Button variant="ghost" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button
              variant="primary"
              loading={submitting}
              onClick={handleSubmit}
              className="shadow-glow-accent"
              icon={<FileCheck className="w-4 h-4" />}
            >
              {submitting ? 'Queuing Azure Evaluation...' : 'Submit Code for Verification'}
            </Button>
          </div>
        </Card>
      )}

    </div>
  );
};

export default SubmissionForm;

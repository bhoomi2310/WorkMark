import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { recruiterService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { 
  ArrowLeft, 
  Award, 
  ShieldCheck, 
  ExternalLink, 
  CheckCircle2, 
  Mail, 
  FileText,
  Download
} from 'lucide-react';
import { toast } from 'sonner';

const StudentProfile = () => {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, [id]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await recruiterService.getStudentProfile(id);
      setProfile(data);
    } catch (err) {
      toast.error('Failed to load candidate profile');
    } finally {
      setLoading(false);
    }
  };

  const downloadCandidateSummary = async () => {
    try {
      const summary = await recruiterService.getStudentSummary(id);
      const blob = new Blob([JSON.stringify(summary, null, 2)], {
        type: 'application/json',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `skillguard-${id}-summary.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Downloaded candidate summary JSON');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to download candidate summary');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
        <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        <p className="font-mono text-xs text-muted-foreground">Loading candidate profile...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold font-display text-foreground">Candidate Not Found</h2>
        <Link to="/recruiter/search">
          <Button variant="outline">Back to Search</Button>
        </Link>
      </div>
    );
  }

  const { student, verifications, submissions, skillStatistics } = profile;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Back button */}
      <Link to="/recruiter/search" className="inline-flex items-center gap-2 text-xs font-mono text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Candidate Search</span>
      </Link>

      {/* Header Profile Card */}
      <Card className="p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-border">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-xs font-mono bg-accent text-accent-foreground font-bold">
                VERIFIED TALENT
              </span>
              <span className="text-xs font-mono text-muted-foreground">{student.profile?.institution || 'Student'}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold font-display text-foreground">
              {student.name}
            </h1>
            <p className="text-xs font-mono text-muted-foreground flex items-center gap-2">
              <Mail className="w-3.5 h-3.5" />
              <span>{student.email}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={downloadCandidateSummary}
              icon={<Download className="w-3.5 h-3.5" />}
            >
              Export JSON Summary
            </Button>
            <a href={`mailto:${student.email}`}>
              <Button variant="primary" size="sm" icon={<Mail className="w-3.5 h-3.5" />}>
                Contact Candidate
              </Button>
            </a>
          </div>
        </div>

        {student.profile?.bio && (
          <p className="text-sm text-muted-foreground leading-relaxed">
            {student.profile.bio}
          </p>
        )}

        {/* Skill Statistics */}
        <div className="space-y-3 pt-2">
          <span className="text-xs font-mono text-muted-foreground uppercase">Verified Skill Portfolio</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {skillStatistics?.map((s, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-surface-secondary border border-border">
                <span className="text-xs font-mono text-foreground font-medium block">{s.skill}</span>
                <span className="text-2xl font-bold font-mono text-accent">{Math.round(s.averageScore)}%</span>
                <span className="text-[10px] font-mono text-muted-foreground block mt-0.5">
                  {s.verificationCount} task(s)
                </span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Verified Task History */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold font-display text-foreground">Verified Task Performance</h2>
        <div className="space-y-4">
          {verifications?.map((v) => (
            <Card key={v._id} className="p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold font-display text-lg text-foreground">{v.taskId?.title}</h3>
                  <span className="text-xs font-mono text-muted-foreground">
                    Verified on {new Date(v.verifiedAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-bold font-mono text-accent">{v.overallScore}</span>
                  <span className="text-xs font-mono text-muted-foreground">/100</span>
                </div>
              </div>

              {v.resumeBullet && (
                <div className="p-3.5 rounded-xl bg-surface-secondary border border-border text-xs text-foreground italic">
                  "{v.resumeBullet}"
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <span className="font-bold text-emerald-400 font-mono">Strengths:</span>
                  <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                    {v.strengths?.slice(0, 3).map((st, i) => <li key={i}>{st}</li>)}
                  </ul>
                </div>
                <div className="space-y-1">
                  <span className="font-bold text-amber-400 font-mono">Areas to improve:</span>
                  <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                    {v.weaknesses?.slice(0, 3).map((wk, i) => <li key={i}>{wk}</li>)}
                  </ul>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

    </div>
  );
};

export default StudentProfile;

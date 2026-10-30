import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { 
  Users, 
  Search, 
  ArrowRight, 
  Award, 
  ShieldCheck, 
  Briefcase,
  FileSpreadsheet
} from 'lucide-react';

const RecruiterDashboard = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div>
          <span className="text-xs font-mono text-accent uppercase font-bold tracking-wider">RECRUITER SUITE</span>
          <h1 className="text-3xl font-bold font-display text-foreground mt-1">Recruiter Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Access verified candidate scores, benchmark skill radar profiles, and review factual resume bullets.
          </p>
        </div>
        <Link to="/recruiter/search">
          <Button variant="primary" icon={<Search className="w-4 h-4" />}>
            Search Candidates
          </Button>
        </Link>
      </div>

      {/* Quick Access Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <Link to="/recruiter/search">
          <Card spotlight={true} className="p-8 space-y-4 hover:border-accent/40 group h-full">
            <div className="w-12 h-12 rounded-2xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold font-display text-foreground group-hover:text-accent transition-colors">
              Talent Search & Filtering
            </h3>
            <p className="text-sm text-muted-foreground">
              Search by verified skills, minimum score thresholds, university, and compare candidates head-to-head.
            </p>
            <div className="pt-4 flex items-center gap-1.5 text-xs font-mono text-accent font-bold">
              <span>Launch Search</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Card>
        </Link>

        <Link to="/tasks">
          <Card spotlight={true} className="p-8 space-y-4 hover:border-accent/40 group h-full">
            <div className="w-12 h-12 rounded-2xl bg-surface-secondary border border-border flex items-center justify-center text-foreground">
              <Briefcase className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold font-display text-foreground group-hover:text-accent transition-colors">
              Browse Active Tasks
            </h3>
            <p className="text-sm text-muted-foreground">
              Inspect current coding challenges and task instructions that students are actively solving.
            </p>
            <div className="pt-4 flex items-center gap-1.5 text-xs font-mono text-foreground font-bold">
              <span>View Tasks</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Card>
        </Link>

        <Card spotlight={true} className="p-8 space-y-4 h-full">
          <div className="w-12 h-12 rounded-2xl bg-surface-secondary border border-border flex items-center justify-center text-foreground">
            <ShieldCheck className="w-6 h-6 text-accent" />
          </div>
          <h3 className="text-2xl font-bold font-display text-foreground">
            High-Signal Verification
          </h3>
          <p className="text-sm text-muted-foreground">
            Every candidate listed on SkillGuard has executed real code evaluated against Azure OpenAI strict rubrics.
          </p>
          <div className="pt-4 text-xs font-mono text-accent">
            ● 100% Deterministic Evaluations
          </div>
        </Card>

      </div>

    </div>
  );
};

export default RecruiterDashboard;

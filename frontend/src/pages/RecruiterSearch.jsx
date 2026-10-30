import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { recruiterService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { 
  Search, 
  Filter, 
  Users, 
  Award, 
  ExternalLink, 
  Download, 
  CheckSquare, 
  Square, 
  X, 
  Sparkles,
  ArrowUpDown,
  FileSpreadsheet
} from 'lucide-react';
import { toast } from 'sonner';

const RecruiterSearch = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [skills, setSkills] = useState('');
  const [minScore, setMinScore] = useState('75');
  const [institution, setInstitution] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Comparison & Shortlist state
  const [selectedForCompare, setSelectedForCompare] = useState([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [shortlist, setShortlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('skillguard_shortlist') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    fetchCandidates();
  }, [minScore]);

  const fetchCandidates = async () => {
    try {
      setLoading(true);
      const params = {};
      if (skills) params.skills = skills;
      if (minScore) params.minScore = minScore;
      if (institution) params.institution = institution;
      const data = await recruiterService.searchStudents(params);
      setStudents(data);
    } catch (err) {
      toast.error('Failed to load candidate profiles');
    } finally {
      setLoading(false);
    }
  };

  const toggleSelectForCompare = (student) => {
    if (selectedForCompare.some(s => s._id === student._id)) {
      setSelectedForCompare(selectedForCompare.filter(s => s._id !== student._id));
    } else {
      if (selectedForCompare.length >= 2) {
        toast.info('Comparison limited to 2 candidates simultaneously');
        setSelectedForCompare([selectedForCompare[1], student]);
      } else {
        setSelectedForCompare([...selectedForCompare, student]);
      }
    }
  };

  const toggleShortlist = (student) => {
    let updated;
    if (shortlist.some(s => s._id === student._id)) {
      updated = shortlist.filter(s => s._id !== student._id);
      toast.info('Removed from shortlist');
    } else {
      updated = [...shortlist, { _id: student._id, name: student.name, email: student.email, skills: student.verifiedSkills }];
      toast.success('Added to shortlist');
    }
    setShortlist(updated);
    localStorage.setItem('skillguard_shortlist', JSON.stringify(updated));
  };

  const exportShortlistCsv = () => {
    if (shortlist.length === 0) {
      toast.error('Shortlist is empty');
      return;
    }
    const headers = "ID,Name,Email,Verified Skills\n";
    const rows = shortlist.map(s => {
      const skillsStr = (s.skills || []).map(vs => `${vs.skill}(${vs.score})`).join('; ');
      return `"${s._id}","${s.name}","${s.email}","${skillsStr}"`;
    }).join("\n");

    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SkillGuard-Shortlist-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    toast.success('Shortlist exported as CSV');
  };

  const filteredStudents = students.filter(s => {
    if (!searchQuery) return true;
    return (
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.profile?.institution || '').toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div>
          <span className="text-xs font-mono text-accent uppercase font-bold tracking-wider">RECRUITER TERMINAL</span>
          <h1 className="text-3xl font-bold font-display text-foreground mt-1">Verified Talent Search</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Filter candidates by verified deterministic scores, compare candidates side-by-side, and export shortlists.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {selectedForCompare.length === 2 && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setCompareModalOpen(true)}
              icon={<ArrowUpDown className="w-3.5 h-3.5" />}
            >
              Compare (2) Side-by-Side
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={exportShortlistCsv}
            icon={<FileSpreadsheet className="w-3.5 h-3.5" />}
          >
            Export Shortlist ({shortlist.length})
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-surface border border-border shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by student name, email, or institution..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <div>
            <select
              value={minScore}
              onChange={(e) => setMinScore(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-surface-secondary border border-border text-sm text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="0">Min Score: Any</option>
              <option value="75">Min Score: 75+</option>
              <option value="85">Min Score: 85+ (High Signal)</option>
              <option value="90">Min Score: 90+ (Top Tier)</option>
            </select>
          </div>

          <div>
            <Button variant="secondary" className="w-full" onClick={fetchCandidates}>
              Apply Filters
            </Button>
          </div>

        </div>
      </div>

      {/* Candidate Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <p className="font-mono text-xs text-muted-foreground">Searching verified candidates...</p>
        </div>
      ) : filteredStudents.length === 0 ? (
        <Card className="p-16 text-center space-y-3">
          <Users className="w-12 h-12 text-muted-foreground mx-auto" />
          <h3 className="text-xl font-bold font-display text-foreground">No verified candidates found</h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            Try lowering the minimum score or clearing search criteria.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredStudents.map((candidate) => {
            const isCompared = selectedForCompare.some(s => s._id === candidate._id);
            const isShortlisted = shortlist.some(s => s._id === candidate._id);
            const verifiedSkills = candidate.verifiedSkills || [];
            const avgCandidateScore = verifiedSkills.length > 0
              ? Math.round(verifiedSkills.reduce((a, b) => a + b.score, 0) / verifiedSkills.length)
              : 85;

            return (
              <Card key={candidate._id} className="p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  
                  {/* Top row */}
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold font-display text-lg text-foreground">
                        {candidate.name}
                      </h3>
                      <p className="text-xs font-mono text-muted-foreground">
                        {candidate.profile?.institution || 'Verified Student'}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-2xl font-bold font-mono text-accent">
                        {avgCandidateScore}
                      </span>
                      <span className="text-[11px] font-mono text-muted-foreground">/100</span>
                    </div>
                  </div>

                  {/* Verified Skills list */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-mono text-muted-foreground uppercase">Verified Skills</span>
                    <div className="flex flex-wrap gap-1.5">
                      {verifiedSkills.slice(0, 4).map((vs, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded bg-surface-secondary border border-border text-[11px] font-mono flex items-center gap-1.5">
                          <span className="text-foreground">{vs.skill}</span>
                          <span className="text-accent font-bold">{vs.score}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Candidate Bio / Snippet */}
                  {candidate.profile?.bio && (
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {candidate.profile.bio}
                    </p>
                  )}
                </div>

                {/* Actions row */}
                <div className="pt-4 border-t border-border space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <button
                      onClick={() => toggleSelectForCompare(candidate)}
                      className={`flex items-center gap-1.5 font-mono transition-colors ${
                        isCompared ? 'text-accent font-bold' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {isCompared ? <CheckSquare className="w-3.5 h-3.5 text-accent" /> : <Square className="w-3.5 h-3.5" />}
                      <span>{isCompared ? 'Selected for Compare' : 'Compare'}</span>
                    </button>

                    <button
                      onClick={() => toggleShortlist(candidate)}
                      className={`font-mono transition-colors ${
                        isShortlisted ? 'text-accent font-bold' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {isShortlisted ? '★ Shortlisted' : '+ Shortlist'}
                    </button>
                  </div>

                  <Link to={`/recruiter/student/${candidate._id}`} className="block">
                    <Button variant="outline" size="sm" className="w-full" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                      View Complete Profile
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* SIDE-BY-SIDE CANDIDATE COMPARISON MODAL */}
      {compareModalOpen && selectedForCompare.length === 2 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-4xl bg-surface border border-border rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div>
                <span className="text-xs font-mono text-accent uppercase font-bold tracking-wider">HEAD-TO-HEAD</span>
                <h2 className="text-2xl font-bold font-display text-foreground">Candidate Comparison</h2>
              </div>
              <button
                onClick={() => setCompareModalOpen(false)}
                className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-surface-secondary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-6">
              {selectedForCompare.map((c, i) => {
                const skills = c.verifiedSkills || [];
                const avg = skills.length > 0
                  ? Math.round(skills.reduce((a, b) => a + b.score, 0) / skills.length)
                  : 85;

                return (
                  <div key={c._id} className="p-5 rounded-2xl bg-surface-secondary border border-border space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold font-display text-lg text-foreground">{c.name}</h3>
                        <p className="text-xs font-mono text-muted-foreground">{c.profile?.institution || 'Student'}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-bold font-mono text-accent">{avg}</span>
                        <span className="text-xs font-mono text-muted-foreground">/100</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-mono text-muted-foreground uppercase">Verified Skills</span>
                      <div className="space-y-1.5">
                        {skills.map((vs, idx) => (
                          <div key={idx} className="flex justify-between text-xs font-mono">
                            <span className="text-foreground">{vs.skill}</span>
                            <span className="text-accent font-bold">{vs.score}%</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <Link to={`/recruiter/student/${c._id}`} target="_blank">
                      <Button variant="outline" size="sm" className="w-full mt-2">
                        Inspect Evidence
                      </Button>
                    </Link>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-4 border-t border-border">
              <Button variant="secondary" onClick={() => setCompareModalOpen(false)}>
                Close Comparison
              </Button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default RecruiterSearch;

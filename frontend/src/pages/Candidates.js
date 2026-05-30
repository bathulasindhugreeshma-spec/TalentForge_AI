import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { candidatesAPI, jobsAPI, aiAPI } from '../lib/api';
import { Search, Filter, ArrowUpDown, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

const getScoreBadge = (score) => {
  if (score >= 9) return { label: 'Excellent', color: 'bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-400' };
  if (score >= 8) return { label: 'Strong', color: 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400' };
  if (score >= 6) return { label: 'Moderate', color: 'bg-yellow-100 dark:bg-yellow-950 text-yellow-700 dark:text-yellow-400' };
  return { label: 'Weak', color: 'bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-400' };
};

const Candidates = () => {
  const navigate = useNavigate();
  const [candidates, setCandidates] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [selectedJob, setSelectedJob] = useState('');
  const [showScoreDialog, setShowScoreDialog] = useState(false);
  const [scoring, setScoring] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [candidateToReject, setCandidateToReject] = useState(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [candidateToDelete, setCandidateToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const fetchData = async () => {
    try {
      const [candidatesRes, jobsRes] = await Promise.all([
        candidatesAPI.getAll(statusFilter === 'all' ? null : statusFilter),
        jobsAPI.getAll()
      ]);
      setCandidates(candidatesRes.data);
      setJobs(jobsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRejectClick = (candidate, e) => {
    e.stopPropagation();
    setCandidateToReject(candidate);
    setShowRejectDialog(true);
  };

  const handleRejectConfirm = async () => {
    if (!candidateToReject) return;
    
    try {
      await candidatesAPI.updateStatus(candidateToReject.candidate_id, 'Rejected');
      toast.success('Candidate rejected');
      setShowRejectDialog(false);
      setCandidateToReject(null);
      fetchData();
    } catch (error) {
      toast.error('Failed to reject candidate');
    }
  };

  const handleDeleteClick = (candidate, e) => {
    e.stopPropagation();
    setCandidateToDelete(candidate);
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    if (!candidateToDelete) return;
    setDeleting(true);
    try {
      await candidatesAPI.delete(candidateToDelete.candidate_id);
      toast.success(`${candidateToDelete.name} and all associated data deleted`);
      setShowDeleteDialog(false);
      setCandidateToDelete(null);
      fetchData();
    } catch (error) {
      toast.error('Failed to delete candidate');
    } finally {
      setDeleting(false);
    }
  };

  const handleAnalyzeComplete = async () => {
    if (!selectedJob) {
      toast.error('Please select a job');
      return;
    }
    setAnalyzing(true);
    try {
      await aiAPI.analyzeComplete(selectedCandidate.candidate_id, selectedJob);
      toast.success('Complete AI analysis finished! Score, questions, and salary generated.');
      setShowScoreDialog(false);
      fetchData();
    } catch (error) {
      toast.error('Failed to complete analysis');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleScoreCandidate = async () => {
    if (!selectedJob) {
      toast.error('Please select a job');
      return;
    }
    setScoring(true);
    try {
      await aiAPI.scoreResume(selectedCandidate.candidate_id, selectedJob);
      toast.success('Resume scored successfully');
      setShowScoreDialog(false);
      fetchData();
    } catch (error) {
      toast.error('Failed to score resume');
    } finally {
      setScoring(false);
    }
  };

  const filteredCandidates = candidates.filter(candidate =>
    candidate.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    candidate.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    candidate.skills.some(skill => skill.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <MainLayout>
      <div className="space-y-4 sm:space-y-6" data-testid="candidates-page">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-heading font-bold tracking-tight">Candidates</h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">View and manage candidate applications</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search candidates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="search-candidates"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[200px]" data-testid="status-filter">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="Applied">Applied</SelectItem>
              <SelectItem value="AI Reviewed">AI Reviewed</SelectItem>
              <SelectItem value="Interview Scheduled">Interview Scheduled</SelectItem>
              <SelectItem value="Selected">Selected</SelectItem>
              <SelectItem value="Rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filteredCandidates.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-muted-foreground">No candidates found. Upload resumes to get started!</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredCandidates.map(candidate => (
              <Card 
                key={candidate.candidate_id} 
                className="p-4 sm:p-6 hover:shadow-lg transition-all cursor-pointer"
                onClick={() => navigate(`/candidates/${candidate.candidate_id}`)}
                data-testid={`candidate-card-${candidate.candidate_id}`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="flex-1 space-y-3 min-w-0">
                    <div className="flex items-start gap-3 sm:gap-4">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm sm:text-lg font-semibold text-primary">
                          {candidate.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-base sm:text-lg font-heading font-semibold truncate">{candidate.name}</h3>
                        <p className="text-xs sm:text-sm text-muted-foreground truncate">{candidate.email}</p>
                        {candidate.current_company && (
                          <p className="text-xs sm:text-sm text-muted-foreground mt-1 truncate">
                            {candidate.current_designation} at {candidate.current_company}
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {candidate.skills.slice(0, 5).map((skill, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {skill}
                        </Badge>
                      ))}
                      {candidate.skills.length > 5 && (
                        <Badge variant="outline" className="text-xs">
                          +{candidate.skills.length - 5} more
                        </Badge>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 text-xs sm:text-sm">
                      <span className="text-muted-foreground">Experience:</span>
                      <span className="font-medium">{candidate.experience || 'Not specified'}</span>
                    </div>
                  </div>

                  <div className="flex lg:flex-col items-center lg:items-end gap-3 flex-wrap">
                    {candidate.top_score && (
                      <div className="text-center px-2.5 py-1.5 sm:px-3 sm:py-2 bg-gradient-to-br from-primary/10 to-purple-500/10 rounded-lg border border-primary/20">
                        <div className="text-base sm:text-lg font-heading font-bold text-primary">{candidate.top_score}/10</div>
                        <div className="text-xs text-muted-foreground">Score</div>
                      </div>
                    )}
                    
                    <Badge className={`${
                      candidate.status === 'Selected' ? 'bg-green-500' :
                      candidate.status === 'Interview Scheduled' ? 'bg-blue-500' :
                      candidate.status === 'AI Reviewed' ? 'bg-purple-500' :
                      candidate.status === 'Rejected' ? 'bg-red-500' :
                      'bg-gray-500'
                    } text-white text-xs sm:text-sm whitespace-nowrap`}>
                      {candidate.status}
                    </Badge>
                    
                    <div className="flex flex-wrap gap-2 w-full lg:w-auto">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 lg:flex-none text-xs sm:text-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCandidate(candidate);
                          setShowScoreDialog(true);
                        }}
                        data-testid={`score-candidate-${candidate.candidate_id}`}
                      >
                        {candidate.top_score ? 'Re-analyze' : 'AI Analysis'}
                      </Button>
                      
                      {candidate.status !== 'Rejected' && candidate.status !== 'Selected' && (
                        <Button
                          size="sm"
                          variant="destructive"
                          className="flex-1 lg:flex-none text-xs sm:text-sm"
                          onClick={(e) => handleRejectClick(candidate, e)}
                          data-testid={`reject-candidate-${candidate.candidate_id}`}
                        >
                          Reject
                        </Button>
                      )}

                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 lg:flex-none text-xs sm:text-sm border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950"
                        onClick={(e) => handleDeleteClick(candidate, e)}
                        data-testid={`delete-candidate-${candidate.candidate_id}`}
                      >
                        <Trash2 className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={showScoreDialog} onOpenChange={setShowScoreDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>AI Analysis</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Select Job to Analyze Against</Label>
                <Select value={selectedJob} onValueChange={setSelectedJob}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a job" />
                  </SelectTrigger>
                  <SelectContent>
                    {jobs.map(job => (
                      <SelectItem key={job.job_id} value={job.job_id}>
                        {job.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-sm text-muted-foreground">
                This will generate: Resume Score, Interview Questions (with coding challenges), and Salary Insights
              </p>
              <Button
                onClick={handleAnalyzeComplete}
                disabled={!selectedJob || analyzing}
                className="w-full"
              >
                {analyzing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Analyzing...
                  </>
                ) : (
                  'Start Complete AI Analysis'
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Candidate</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {candidateToReject && (
                <p className="text-sm text-muted-foreground">
                  Are you sure you want to reject <strong>{candidateToReject.name}</strong>? This action will update their status to "Rejected".
                </p>
              )}
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowRejectDialog(false)}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={handleRejectConfirm}>
                  Reject Candidate
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <DialogContent data-testid="delete-candidate-dialog">
            <DialogHeader>
              <DialogTitle className="text-red-600 dark:text-red-400">Delete Candidate Permanently</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {candidateToDelete && (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Are you sure you want to permanently delete <strong>{candidateToDelete.name}</strong>?
                  </p>
                  <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs sm:text-sm text-red-700 dark:text-red-300">
                    <p className="font-medium mb-1">This will permanently remove:</p>
                    <ul className="list-disc pl-5 space-y-0.5">
                      <li>Profile, resume files, and parsed data</li>
                      <li>All AI scores, interview questions, and salary insights</li>
                      <li>All scheduled interviews and communication history</li>
                    </ul>
                    <p className="mt-2 font-medium">Analytics and dashboard counts will update automatically. This action cannot be undone.</p>
                  </div>
                </div>
              )}
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowDeleteDialog(false)} disabled={deleting} data-testid="cancel-delete-candidate">
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDeleteConfirm}
                  disabled={deleting}
                  data-testid="confirm-delete-candidate"
                >
                  {deleting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Permanently
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default Candidates;

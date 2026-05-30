import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { interviewsAPI, candidatesAPI } from '../lib/api';
import { Calendar, Clock, Video, UserCheck, UserX, Eye, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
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
} from '../components/ui/dialog';
import { toast } from 'sonner';

const Interviews = () => {
  const navigate = useNavigate();
  const [interviews, setInterviews] = useState([]);
  const [candidates, setCandidates] = useState({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [candidateToReject, setCandidateToReject] = useState(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [candidateToDelete, setCandidateToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchInterviews();
  }, []);

  const fetchInterviews = async () => {
    try {
      setLoading(true);
      const [interviewsRes, candidatesRes] = await Promise.all([
        interviewsAPI.getAll(),
        candidatesAPI.getAll()
      ]);
      
      setInterviews(interviewsRes.data);
      
      const candidateMap = {};
      candidatesRes.data.forEach(c => {
        candidateMap[c.candidate_id] = c;
      });
      setCandidates(candidateMap);
    } catch (error) {
      console.error('Error fetching interviews:', error);
      toast.error('Failed to load interviews');
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = async (candidateId) => {
    try {
      await candidatesAPI.updateStatus(candidateId, 'Selected');
      toast.success('Candidate selected - View in Selected filter');
      // Wait a bit for DB to update
      await new Promise(resolve => setTimeout(resolve, 500));
      await fetchInterviews();
      // Optionally switch to selected filter to show the result
      setStatusFilter('selected');
    } catch (error) {
      toast.error('Failed to select candidate');
      console.error('Select error:', error);
    }
  };

  const handleRejectClick = (candidateId) => {
    setCandidateToReject(candidateId);
    setShowRejectDialog(true);
  };

  const handleRejectConfirm = async () => {
    if (!candidateToReject) return;
    
    try {
      await candidatesAPI.updateStatus(candidateToReject, 'Rejected');
      toast.success('Candidate rejected - View in Rejected filter');
      setShowRejectDialog(false);
      setCandidateToReject(null);
      // Wait a bit for DB to update
      await new Promise(resolve => setTimeout(resolve, 500));
      await fetchInterviews();
      // Optionally switch to rejected filter to show the result
      setStatusFilter('rejected');
    } catch (error) {
      toast.error('Failed to reject candidate');
      console.error('Reject error:', error);
    }
  };

  const handleDeleteClick = (candidateId) => {
    setCandidateToDelete(candidateId);
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    if (!candidateToDelete) return;
    setDeleting(true);
    try {
      const candidateName = candidates[candidateToDelete]?.name || 'Candidate';
      await candidatesAPI.delete(candidateToDelete);
      toast.success(`${candidateName} and all associated data deleted`);
      setShowDeleteDialog(false);
      setCandidateToDelete(null);
      await new Promise(resolve => setTimeout(resolve, 300));
      await fetchInterviews();
    } catch (error) {
      toast.error('Failed to delete candidate');
    } finally {
      setDeleting(false);
    }
  };

  const filteredInterviews = interviews.filter(interview => {
    const candidate = candidates[interview.candidate_id];
    
    if (statusFilter === 'all') return true;
    if (statusFilter === 'scheduled') return interview.status === 'Scheduled' && candidate?.status === 'Interview Scheduled';
    if (statusFilter === 'selected') return candidate?.status === 'Selected';
    if (statusFilter === 'rejected') return candidate?.status === 'Rejected';
    
    return true;
  });

  return (
    <MainLayout>
      <div className="space-y-6" data-testid="interviews-page">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl sm:text-4xl font-heading font-bold tracking-tight">Interviews</h1>
            <p className="text-muted-foreground mt-1">Manage scheduled interviews and candidate decisions</p>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Interviews</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="selected">Selected</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filteredInterviews.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-muted-foreground">No interviews scheduled yet. Generate invitations from candidate profiles!</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredInterviews.map(interview => {
              const candidate = candidates[interview.candidate_id];
              return (
                <Card key={interview.interview_id} className="p-4 sm:p-6 hover:shadow-lg transition-shadow">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div className="flex-1 space-y-3 min-w-0">
                      <div className="flex items-start gap-3 sm:gap-4">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <span className="text-sm sm:text-lg font-semibold text-primary">
                            {candidate?.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'NA'}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-base sm:text-lg font-heading font-semibold truncate">{candidate?.name || 'Unknown'}</h3>
                          <p className="text-xs sm:text-sm text-muted-foreground truncate">{candidate?.email || ''}</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 text-xs sm:text-sm">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <span className="truncate">{interview.interview_date}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <span className="truncate">{interview.interview_time}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Video className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <a href={interview.meeting_link} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline truncate">
                            Meeting Link
                          </a>
                        </div>
                      </div>
                    </div>

                    <div className="flex lg:flex-col items-center lg:items-end gap-3 flex-wrap">
                      <Badge className={`${
                        candidate?.status === 'Selected' ? 'bg-green-500' :
                        candidate?.status === 'Rejected' ? 'bg-red-500' :
                        interview.status === 'Scheduled' ? 'bg-blue-500' :
                        'bg-gray-500'
                      } text-white text-xs sm:text-sm whitespace-nowrap`}>
                        {candidate?.status || interview.status}
                      </Badge>
                      
                      <div className="flex flex-wrap gap-2 w-full lg:w-auto">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 lg:flex-none text-xs sm:text-sm"
                          onClick={() => navigate(`/candidates/${interview.candidate_id}`)}
                        >
                          <Eye className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                          View
                        </Button>
                        {candidate?.status !== 'Selected' && candidate?.status !== 'Rejected' && (
                          <>
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700 flex-1 lg:flex-none text-xs sm:text-sm"
                              onClick={() => handleSelect(interview.candidate_id)}
                              data-testid={`select-candidate-${interview.candidate_id}`}
                            >
                              <UserCheck className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                              Select
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              className="flex-1 lg:flex-none text-xs sm:text-sm"
                              onClick={() => handleRejectClick(interview.candidate_id)}
                              data-testid={`reject-candidate-${interview.candidate_id}`}
                            >
                              <UserX className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                              Reject
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 lg:flex-none text-xs sm:text-sm border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950"
                          onClick={() => handleDeleteClick(interview.candidate_id)}
                          data-testid={`delete-candidate-interview-${interview.candidate_id}`}
                        >
                          <Trash2 className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Candidate</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Are you sure you want to reject this candidate? This action will update their status to "Rejected".
            </p>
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
        <DialogContent data-testid="delete-candidate-interview-dialog">
          <DialogHeader>
            <DialogTitle className="text-red-600 dark:text-red-400">Delete Candidate Permanently</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {candidateToDelete && (
              <p className="text-sm text-muted-foreground">
                Are you sure you want to permanently delete <strong>{candidates[candidateToDelete]?.name || 'this candidate'}</strong>?
              </p>
            )}
            <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs sm:text-sm text-red-700 dark:text-red-300">
              <p className="font-medium mb-1">This will permanently remove:</p>
              <ul className="list-disc pl-5 space-y-0.5">
                <li>Profile, resume files, and parsed data</li>
                <li>All AI scores, interview questions, and salary insights</li>
                <li>All scheduled interviews and communication history</li>
              </ul>
              <p className="mt-2 font-medium">Analytics and dashboard counts will update automatically. This action cannot be undone.</p>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowDeleteDialog(false)} disabled={deleting} data-testid="cancel-delete-interview">
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteConfirm}
                disabled={deleting}
                data-testid="confirm-delete-interview"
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
    </MainLayout>
  );
};

export default Interviews;

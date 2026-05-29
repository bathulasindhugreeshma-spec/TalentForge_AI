import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { interviewsAPI, candidatesAPI } from '../lib/api';
import { Calendar, Clock, Video, UserCheck, UserX, Eye } from 'lucide-react';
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
                <Card key={interview.interview_id} className="p-6 hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <span className="text-lg font-semibold text-primary">
                            {candidate?.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'NA'}
                          </span>
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-heading font-semibold">{candidate?.name || 'Unknown'}</h3>
                          <p className="text-sm text-muted-foreground">{candidate?.email || ''}</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4 text-sm">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>{interview.interview_date}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span>{interview.interview_time}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Video className="h-4 w-4 text-muted-foreground" />
                          <a href={interview.meeting_link} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                            Meeting Link
                          </a>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-3">
                      <Badge className={`${
                        candidate?.status === 'Selected' ? 'bg-green-500' :
                        candidate?.status === 'Rejected' ? 'bg-red-500' :
                        interview.status === 'Scheduled' ? 'bg-blue-500' :
                        'bg-gray-500'
                      } text-white`}>
                        {candidate?.status || interview.status}
                      </Badge>
                      
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/candidates/${interview.candidate_id}`)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        {candidate?.status !== 'Selected' && candidate?.status !== 'Rejected' && (
                          <>
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => handleSelect(interview.candidate_id)}
                              data-testid={`select-candidate-${interview.candidate_id}`}
                            >
                              <UserCheck className="h-4 w-4 mr-1" />
                              Select
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleRejectClick(interview.candidate_id)}
                              data-testid={`reject-candidate-${interview.candidate_id}`}
                            >
                              <UserX className="h-4 w-4 mr-1" />
                              Reject
                            </Button>
                          </>
                        )}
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
    </MainLayout>
  );
};

export default Interviews;

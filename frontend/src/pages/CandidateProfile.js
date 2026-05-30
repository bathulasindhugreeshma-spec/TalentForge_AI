import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { candidatesAPI, aiAPI, interviewsAPI, jobsAPI, communicationsAPI } from '../lib/api';
import { ArrowLeft, Sparkles, BriefcaseIcon, Mail, Phone, Building, Award, Code, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Label } from '../components/ui/label';

const CandidateProfile = () => {
  const { candidateId } = useParams();
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [score, setScore] = useState(null);
  const [questions, setQuestions] = useState(null);
  const [salary, setSalary] = useState(null);
  const [communications, setCommunications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState('');
  const [showInvitationDialog, setShowInvitationDialog] = useState(false);
  const [invitation, setInvitation] = useState(null);
  const [generatingInvitation, setGeneratingInvitation] = useState(false);
  const [editableInvitation, setEditableInvitation] = useState({ subject: '', body: '' });
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchData();
  }, [candidateId]);

  const fetchData = async () => {
    try {
      const [candidateRes, jobsRes, commsRes] = await Promise.all([
        candidatesAPI.getOne(candidateId),
        jobsAPI.getAll(),
        communicationsAPI.getForCandidate(candidateId)
      ]);
      setCandidate(candidateRes.data);
      setJobs(jobsRes.data);
      setCommunications(commsRes.data);
      
      if (jobsRes.data.length > 0) {
        const firstJob = jobsRes.data[0].job_id;
        setSelectedJob(firstJob);
        loadAIData(firstJob);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load candidate profile');
    } finally {
      setLoading(false);
    }
  };

  const loadAIData = async (jobId) => {
    try {
      const [scoreRes, questionsRes, salaryRes] = await Promise.allSettled([
        aiAPI.getResumeScore(candidateId, jobId),
        aiAPI.getQuestions(candidateId, jobId),
        aiAPI.getSalary(candidateId, jobId)
      ]);
      
      if (scoreRes.status === 'fulfilled') setScore(scoreRes.value.data);
      if (questionsRes.status === 'fulfilled') setQuestions(questionsRes.value.data);
      if (salaryRes.status === 'fulfilled') setSalary(salaryRes.value.data);
    } catch (error) {
      console.log('Some AI data not available yet');
    }
  };

  const handleGenerateQuestions = async () => {
    if (!selectedJob) return;
    try {
      const res = await aiAPI.generateQuestions(candidateId, selectedJob);
      setQuestions(res.data);
      toast.success('Interview questions generated');
    } catch (error) {
      toast.error('Failed to generate questions');
    }
  };

  const handleGenerateSalary = async () => {
    if (!selectedJob) return;
    try {
      const res = await aiAPI.generateSalary(candidateId, selectedJob);
      setSalary(res.data);
      toast.success('Salary recommendation generated');
    } catch (error) {
      toast.error('Failed to generate salary recommendation');
    }
  };

  const handleGenerateInvitation = async () => {
    if (!selectedJob) {
      toast.error('Please select a job');
      return;
    }
    setGeneratingInvitation(true);
    try {
      const res = await interviewsAPI.generateInvitation(candidateId, selectedJob);
      setInvitation(res.data);
      setEditableInvitation({
        subject: res.data.invitation_content.subject,
        body: res.data.invitation_content.body
      });
      setShowInvitationDialog(true);
      toast.success('Interview invitation generated');
    } catch (error) {
      toast.error('Failed to generate invitation');
    } finally {
      setGeneratingInvitation(false);
    }
  };

  const handleMarkSent = async () => {
    if (!invitation?.interview_id) return;
    try {
      await interviewsAPI.markSent(invitation.interview_id);
      toast.success('Invitation marked as sent');
      setShowInvitationDialog(false);
      fetchData();
    } catch (error) {
      toast.error('Failed to mark invitation as sent');
    }
  };

  const handleDeleteCandidate = async () => {
    setDeleting(true);
    try {
      await candidatesAPI.delete(candidateId);
      toast.success(`${candidate.name} and all associated data deleted`);
      setShowDeleteDialog(false);
      navigate('/candidates');
    } catch (error) {
      toast.error('Failed to delete candidate');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="animate-pulse space-y-6">
          <div className="h-32 bg-muted rounded-xl" />
          <div className="h-96 bg-muted rounded-xl" />
        </div>
      </MainLayout>
    );
  }

  if (!candidate) {
    return (
      <MainLayout>
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">Candidate not found</p>
        </Card>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6" data-testid="candidate-profile-page">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <Button variant="ghost" onClick={() => navigate('/candidates')} data-testid="back-to-candidates" className="self-start">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Candidates
          </Button>
          <Button
            variant="outline"
            className="self-start sm:self-auto border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950"
            onClick={() => setShowDeleteDialog(true)}
            data-testid="delete-candidate-profile-btn"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Candidate
          </Button>
        </div>

        <Card className="p-4 sm:p-6 md:p-8">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 flex-1 min-w-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mx-auto sm:mx-0">
                <span className="text-2xl sm:text-3xl font-bold text-primary">
                  {candidate.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                </span>
              </div>
              <div className="space-y-3 flex-1 min-w-0 text-center sm:text-left">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-heading font-bold truncate">{candidate.name}</h1>
                  {candidate.current_designation && candidate.current_company && (
                    <p className="text-base sm:text-lg text-muted-foreground mt-1 truncate">
                      {candidate.current_designation} at {candidate.current_company}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-3 sm:gap-4 text-xs sm:text-sm justify-center sm:justify-start">
                  {candidate.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <span className="truncate">{candidate.email}</span>
                    </div>
                  )}
                  {candidate.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <span>{candidate.phone}</span>
                    </div>
                  )}
                  {candidate.experience && (
                    <div className="flex items-center gap-2">
                      <BriefcaseIcon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <span>{candidate.experience}</span>
                    </div>
                  )}
                </div>
                <Badge className={`${
                  candidate.status === 'Selected' ? 'bg-green-500' :
                  candidate.status === 'Interview Scheduled' ? 'bg-blue-500' :
                  candidate.status === 'Shortlisted' ? 'bg-amber-500' :
                  'bg-gray-500'
                } text-white inline-flex`}>
                  {candidate.status}
                </Badge>
              </div>
            </div>
            
            {score && (
              <div className="text-center p-4 sm:p-6 bg-gradient-to-br from-primary/10 to-purple-500/10 rounded-xl border border-primary/20 flex-shrink-0">
                <div className="text-3xl sm:text-4xl font-heading font-bold text-primary">{score.overall_score}/10</div>
                <div className="text-xs sm:text-sm text-muted-foreground mt-1">Match Score</div>
              </div>
            )}
          </div>
        </Card>

        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="flex-1">
            <Label>Select Job for Analysis</Label>
            <Select value={selectedJob} onValueChange={(value) => {
              setSelectedJob(value);
              loadAIData(value);
            }}>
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
          <Button 
            onClick={handleGenerateInvitation} 
            disabled={!selectedJob || generatingInvitation}
            className="mt-0 sm:mt-6 w-full sm:w-auto whitespace-nowrap"
            data-testid="generate-invitation-button"
          >
            {generatingInvitation ? 'Generating...' : 'Generate Interview Invitation'}
          </Button>
        </div>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1 sm:gap-0 h-auto">
            <TabsTrigger value="overview" className="text-xs sm:text-sm px-2 sm:px-4 py-2" data-testid="tab-overview">Overview</TabsTrigger>
            <TabsTrigger value="ai-analysis" className="text-xs sm:text-sm px-2 sm:px-4 py-2" data-testid="tab-ai-analysis">AI Analysis</TabsTrigger>
            <TabsTrigger value="questions" className="text-xs sm:text-sm px-2 sm:px-4 py-2" data-testid="tab-questions">Questions</TabsTrigger>
            <TabsTrigger value="salary" className="text-xs sm:text-sm px-2 sm:px-4 py-2" data-testid="tab-salary">Salary</TabsTrigger>
            <TabsTrigger value="communications" className="text-xs sm:text-sm px-2 sm:px-4 py-2" data-testid="tab-communications">Comms</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4 sm:space-y-6">
            <Card className="p-4 sm:p-6">
              <h3 className="text-lg sm:text-xl font-heading font-semibold mb-4 flex items-center gap-2">
                <Code className="h-4 w-4 sm:h-5 sm:w-5" />
                Skills
              </h3>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {candidate.skills.map((skill, i) => (
                  <Badge key={i} variant="secondary" className="text-xs sm:text-sm">{skill}</Badge>
                ))}
              </div>
            </Card>

            {candidate.education && (
              <Card className="p-4 sm:p-6">
                <h3 className="text-lg sm:text-xl font-heading font-semibold mb-4 flex items-center gap-2">
                  <Award className="h-4 w-4 sm:h-5 sm:w-5" />
                  Education
                </h3>
                <p className="text-sm sm:text-base">{candidate.education}</p>
              </Card>
            )}

            {candidate.certifications.length > 0 && (
              <Card className="p-4 sm:p-6">
                <h3 className="text-lg sm:text-xl font-heading font-semibold mb-4">Certifications</h3>
                <ul className="space-y-2">
                  {candidate.certifications.map((cert, i) => (
                    <li key={i} className="text-xs sm:text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary mt-1">✓</span>
                      <span>{cert}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="ai-analysis" className="space-y-4 sm:space-y-6">
            {score ? (
              <>
                <Card className="p-4 sm:p-6">
                  <h3 className="text-lg sm:text-xl font-heading font-semibold mb-4">Match Breakdown</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm sm:text-base">
                      <span>Skills Match</span>
                      <span className="font-bold">{score.skills_score}/10</span>
                    </div>
                    <div className="flex items-center justify-between text-sm sm:text-base">
                      <span>Experience Match</span>
                      <span className="font-bold">{score.experience_score}/10</span>
                    </div>
                    <div className="flex items-center justify-between text-sm sm:text-base">
                      <span>Education Match</span>
                      <span className="font-bold">{score.education_score}/10</span>
                    </div>
                  </div>
                </Card>

                <Card className="p-4 sm:p-6 border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-950/20">
                  <h3 className="text-lg sm:text-xl font-heading font-semibold mb-4 text-green-700 dark:text-green-400">Strengths</h3>
                  <ul className="space-y-2">
                    {score.strengths.map((strength, i) => (
                      <li key={i} className="text-xs sm:text-sm flex items-start gap-2">
                        <span className="text-green-600 mt-1 font-bold">+</span>
                        <span>{strength}</span>
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card className="p-4 sm:p-6 border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
                  <h3 className="text-lg sm:text-xl font-heading font-semibold mb-4 text-amber-700 dark:text-amber-400">Weaknesses</h3>
                  <ul className="space-y-2">
                    {score.weaknesses.map((weakness, i) => (
                      <li key={i} className="text-xs sm:text-sm flex items-start gap-2">
                        <span className="text-amber-600 mt-1">!</span>
                        <span>{weakness}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </>
            ) : (
              <Card className="p-8 sm:p-12 text-center">
                <p className="text-sm sm:text-base text-muted-foreground mb-4">No AI analysis available yet</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Score this candidate from the Candidates page</p>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="questions" className="space-y-4 sm:space-y-6">
            {questions ? (
              <>
                <Card className="p-6">
                  <h3 className="text-xl font-heading font-semibold mb-4">Basic Questions</h3>
                  <div className="space-y-4">
                    {questions.basic_questions.map((q, i) => (
                      <div key={i} className="p-4 border border-border rounded-lg">
                        <p className="font-medium mb-2">{i + 1}. {q.question}</p>
                        <p className="text-sm text-muted-foreground">Expected: {q.expected_answer}</p>
                      </div>
                    ))}
                  </div>
                </Card>
                <Card className="p-6">
                  <h3 className="text-xl font-heading font-semibold mb-4">Medium Questions</h3>
                  <div className="space-y-4">
                    {questions.medium_questions.slice(0, 5).map((q, i) => (
                      <div key={i} className="p-4 border border-border rounded-lg">
                        <p className="font-medium mb-2">{i + 1}. {q.question}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              </>
            ) : (
              <Card className="p-12 text-center">
                <p className="text-muted-foreground mb-4">No interview questions generated yet</p>
                <Button onClick={handleGenerateQuestions} disabled={!selectedJob}>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate Questions
                </Button>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="salary" className="space-y-6">
            {salary ? (
              <>
                <Card className="p-6">
                  <h3 className="text-xl font-heading font-semibold mb-4">Salary Recommendation (INR)</h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Market Range (Indian Market)</p>
                      <p className="text-2xl font-bold">
                        ₹{(salary.market_salary_range.min / 100000).toFixed(1)}L - ₹{(salary.market_salary_range.max / 100000).toFixed(1)}L
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Recommended Offer</p>
                      <p className="text-3xl font-bold text-primary">₹{(salary.suggested_offer / 100000).toFixed(2)} LPA</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">Reasoning</p>
                      <p className="text-sm">{salary.reasoning}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Confidence:</span>
                      <Badge variant={salary.confidence_level === 'High' ? 'default' : 'secondary'}>
                        {salary.confidence_level}
                      </Badge>
                    </div>
                  </div>
                </Card>
              </>
            ) : (
              <Card className="p-12 text-center">
                <p className="text-muted-foreground mb-4">No salary recommendation generated yet</p>
                <Button onClick={handleGenerateSalary} disabled={!selectedJob}>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate Salary Recommendation
                </Button>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="communications" className="space-y-4">
            {communications.length > 0 ? (
              communications.map((comm) => (
                <Card key={comm.comm_id} className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <Badge>{comm.type}</Badge>
                      <p className="text-sm text-muted-foreground">
                        {new Date(comm.created_at).toLocaleDateString()} at {new Date(comm.created_at).toLocaleTimeString()}
                      </p>
                      {comm.content.subject && (
                        <p className="font-medium">{comm.content.subject}</p>
                      )}
                    </div>
                    <Badge variant={comm.status === 'Sent' ? 'default' : 'secondary'}>
                      {comm.status}
                    </Badge>
                  </div>
                </Card>
              ))
            ) : (
              <Card className="p-12 text-center">
                <p className="text-muted-foreground">No communications yet</p>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        <Dialog open={showInvitationDialog} onOpenChange={setShowInvitationDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Interview Invitation Preview</DialogTitle>
            </DialogHeader>
            {invitation && (
              <div className="space-y-4">
                <div>
                  <Label>Subject (Editable)</Label>
                  <Input 
                    value={editableInvitation.subject} 
                    onChange={(e) => setEditableInvitation({...editableInvitation, subject: e.target.value})}
                    className="font-medium"
                  />
                </div>
                <div>
                  <Label>Email Body (Editable)</Label>
                  <textarea
                    className="w-full min-h-[300px] p-4 bg-muted rounded-lg text-sm font-mono"
                    value={editableInvitation.body}
                    onChange={(e) => setEditableInvitation({...editableInvitation, body: e.target.value})}
                  />
                </div>
                <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                  <p className="text-sm text-blue-700 dark:text-blue-400">
                    <strong>Note:</strong> No actual email will be sent. This is a preview that will be marked as "Sent" in the system.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleMarkSent} className="flex-1">
                    Mark as Sent
                  </Button>
                  <Button variant="outline" onClick={() => {
                    navigator.clipboard.writeText(`Subject: ${editableInvitation.subject}\n\n${editableInvitation.body}`);
                    toast.success('Copied to clipboard');
                  }}>
                    Copy
                  </Button>
                  <Button variant="outline" onClick={() => setShowInvitationDialog(false)}>
                    Close
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <DialogContent data-testid="delete-candidate-profile-dialog">
            <DialogHeader>
              <DialogTitle className="text-red-600 dark:text-red-400">Delete Candidate Permanently</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Are you sure you want to permanently delete <strong>{candidate.name}</strong>?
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
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowDeleteDialog(false)} disabled={deleting} data-testid="cancel-delete-profile">
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDeleteCandidate}
                  disabled={deleting}
                  data-testid="confirm-delete-profile"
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

export default CandidateProfile;

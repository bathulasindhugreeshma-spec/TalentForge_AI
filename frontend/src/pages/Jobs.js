import React, { useState, useEffect } from 'react';
import { MainLayout } from '../components/layout/MainLayout';
import { jobsAPI } from '../lib/api';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

const Jobs = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    experience_required: '',
    required_skills: '',
    preferred_skills: '',
    responsibilities: '',
    qualifications: '',
    location: '',
    employment_type: 'Full-time'
  });

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const response = await jobsAPI.getAll();
      setJobs(response.data);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        required_skills: formData.required_skills.split(',').map(s => s.trim()),
        preferred_skills: formData.preferred_skills.split(',').map(s => s.trim()).filter(Boolean),
        responsibilities: formData.responsibilities.split('\n').filter(Boolean),
        qualifications: formData.qualifications.split('\n').filter(Boolean),
      };
      await jobsAPI.create(data);
      toast.success('Job created successfully');
      setShowDialog(false);
      fetchJobs();
      setFormData({
        title: '',
        experience_required: '',
        required_skills: '',
        preferred_skills: '',
        responsibilities: '',
        qualifications: '',
        location: '',
        employment_type: 'Full-time'
      });
    } catch (error) {
      toast.error('Failed to create job');
    }
  };

  const handleDelete = async (jobId) => {
    if (!window.confirm('Are you sure you want to delete this job?')) return;
    try {
      await jobsAPI.delete(jobId);
      toast.success('Job deleted successfully');
      fetchJobs();
    } catch (error) {
      toast.error('Failed to delete job');
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6" data-testid="jobs-page">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl sm:text-4xl font-heading font-bold tracking-tight">Job Descriptions</h1>
            <p className="text-muted-foreground mt-1">Manage your open positions</p>
          </div>
          <Dialog open={showDialog} onOpenChange={setShowDialog}>
            <DialogTrigger asChild>
              <Button data-testid="create-job-button">
                <Plus className="mr-2 h-4 w-4" />
                Create Job
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Job Description</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>Job Title</Label>
                  <Input value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} required />
                </div>
                <div>
                  <Label>Experience Required</Label>
                  <Input value={formData.experience_required} onChange={(e) => setFormData({...formData, experience_required: e.target.value})} placeholder="e.g., 3-5 years" required />
                </div>
                <div>
                  <Label>Required Skills (comma-separated)</Label>
                  <Input value={formData.required_skills} onChange={(e) => setFormData({...formData, required_skills: e.target.value})} placeholder="React, Node.js, MongoDB" required />
                </div>
                <div>
                  <Label>Preferred Skills (comma-separated)</Label>
                  <Input value={formData.preferred_skills} onChange={(e) => setFormData({...formData, preferred_skills: e.target.value})} placeholder="AWS, Docker" />
                </div>
                <div>
                  <Label>Responsibilities (one per line)</Label>
                  <textarea 
                    className="w-full min-h-[80px] px-3 py-2 rounded-md border border-input bg-background text-sm"
                    value={formData.responsibilities} 
                    onChange={(e) => setFormData({...formData, responsibilities: e.target.value})} 
                    placeholder="Design and develop features&#10;Conduct code reviews&#10;Mentor junior developers"
                    required 
                  />
                </div>
                <div>
                  <Label>Qualifications (one per line)</Label>
                  <textarea 
                    className="w-full min-h-[80px] px-3 py-2 rounded-md border border-input bg-background text-sm"
                    value={formData.qualifications} 
                    onChange={(e) => setFormData({...formData, qualifications: e.target.value})} 
                    placeholder="Bachelor's degree in Computer Science&#10;5+ years of experience&#10;Strong problem-solving skills"
                    required 
                  />
                </div>
                <div>
                  <Label>Location</Label>
                  <Input value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} required />
                </div>
                <Button type="submit" className="w-full">Create Job</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-48 bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-muted-foreground">No jobs yet. Create your first job posting!</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map(job => (
              <Card key={job.job_id} className="p-6 hover:shadow-lg transition-shadow" data-testid={`job-card-${job.job_id}`}>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xl font-heading font-semibold">{job.title}</h3>
                    <p className="text-sm text-muted-foreground">{job.location} • {job.employment_type}</p>
                  </div>
                  <div className="space-y-2">
                    <div className="text-sm">
                      <span className="font-medium">Experience: </span>
                      <span className="text-muted-foreground">{job.experience_required}</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {job.required_skills.slice(0, 3).map((skill, i) => (
                        <span key={i} className="px-2 py-1 bg-primary/10 text-primary rounded text-xs">{skill}</span>
                      ))}
                      {job.required_skills.length > 3 && (
                        <span className="px-2 py-1 bg-muted text-muted-foreground rounded text-xs">+{job.required_skills.length - 3}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(job.job_id)} data-testid={`delete-job-${job.job_id}`}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default Jobs;
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { candidatesAPI, communicationsAPI } from '../lib/api';
import { Mail, Clock, User } from 'lucide-react';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';

const Communications = () => {
  const navigate = useNavigate();
  const [communications, setCommunications] = useState([]);
  const [candidates, setCandidates] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCommunications();
  }, []);

  const fetchCommunications = async () => {
    try {
      const candidatesRes = await candidatesAPI.getAll();
      const candidateMap = {};
      candidatesRes.data.forEach(c => {
        candidateMap[c.candidate_id] = c;
      });
      setCandidates(candidateMap);

      // Fetch communications for all candidates
      const allComms = [];
      for (const candidate of candidatesRes.data) {
        try {
          const commsRes = await communicationsAPI.getForCandidate(candidate.candidate_id);
          allComms.push(...commsRes.data.map(comm => ({ ...comm, candidate_id: candidate.candidate_id })));
        } catch (error) {
          // Skip if no communications
        }
      }
      
      // Sort by date descending
      allComms.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setCommunications(allComms);
    } catch (error) {
      console.error('Error fetching communications:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6" data-testid="communications-page">
        <div>
          <h1 className="text-3xl sm:text-4xl font-heading font-bold tracking-tight">Communications</h1>
          <p className="text-muted-foreground mt-1">Track all candidate communications and invitations</p>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : communications.length === 0 ? (
          <Card className="p-12 text-center">
            <Mail className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No communications yet. Generate interview invitations to start tracking!</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {communications.map(comm => {
              const candidate = candidates[comm.candidate_id];
              return (
                <Card key={comm.comm_id} className="p-6 hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-heading font-semibold">{candidate?.name || 'Unknown'}</h3>
                          <p className="text-sm text-muted-foreground">{candidate?.email || ''}</p>
                        </div>
                      </div>
                      
                      <div className="pl-13">
                        <Badge variant="outline" className="mb-2">{comm.type}</Badge>
                        {comm.content.subject && (
                          <p className="font-medium text-sm mb-1">{comm.content.subject}</p>
                        )}
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{new Date(comm.created_at).toLocaleDateString()}</span>
                            <span>{new Date(comm.created_at).toLocaleTimeString()}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <Badge variant={comm.status === 'Sent' ? 'default' : 'secondary'}>
                        {comm.status}
                      </Badge>
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={() => navigate(`/candidates/${comm.candidate_id}`)}
                      >
                        View Candidate
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default Communications;

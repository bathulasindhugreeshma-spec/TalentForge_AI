import React, { useState, useEffect } from 'react';
import { MainLayout } from '../components/layout/MainLayout';
import { analyticsAPI } from '../lib/api';
import { TrendingUp, Users, Briefcase, Calendar } from 'lucide-react';
import { Card } from '../components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const KPICard = ({ title, value, icon: Icon, color }) => {
  return (
    <Card className="p-6">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <h3 className="text-3xl font-heading font-bold">{value}</h3>
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </Card>
  );
};

const Analytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await analyticsAPI.getDashboard();
      setAnalytics(response.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/3" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-muted rounded-xl" />
            ))}
          </div>
        </div>
      </MainLayout>
    );
  }

  const pipelineData = analytics?.candidates_by_status ? 
    Object.entries(analytics.candidates_by_status).map(([name, value]) => ({ name, value })) : [];

  const scoreData = analytics?.score_distribution ?
    Object.entries(analytics.score_distribution).map(([name, value]) => ({ name, value })) : [];

  const COLORS = {
    'Excellent': '#10b981',
    'Strong': '#3b82f6',
    'Moderate': '#f59e0b',
    'Weak': '#ef4444'
  };

  return (
    <MainLayout>
      <div className="space-y-8" data-testid="analytics-page">
        <div>
          <h1 className="text-3xl sm:text-4xl font-heading font-bold tracking-tight">Analytics</h1>
          <p className="text-muted-foreground mt-1">Deep insights into your recruitment pipeline</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <KPICard
            title="Total Candidates"
            value={analytics?.total_candidates || 0}
            icon={Users}
            color="bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400"
          />
          <KPICard
            title="Job Openings"
            value={analytics?.total_jobs || 0}
            icon={Briefcase}
            color="bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400"
          />
          <KPICard
            title="Interviews Scheduled"
            value={analytics?.total_interviews || 0}
            icon={Calendar}
            color="bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400"
          />
          <KPICard
            title="Shortlisted"
            value={analytics?.total_shortlisted || 0}
            icon={TrendingUp}
            color="bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h3 className="text-xl font-heading font-semibold mb-6">Hiring Pipeline</h3>
            {pipelineData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={pipelineData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-12">No pipeline data available</p>
            )}
          </Card>

          <Card className="p-6">
            <h3 className="text-xl font-heading font-semibold mb-6">Match Score Distribution</h3>
            {scoreData.length > 0 && scoreData.some(d => d.value > 0) ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={scoreData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {scoreData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[entry.name] || '#8884d8'} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-12">No score data available</p>
            )}
          </Card>
        </div>

        {analytics?.top_candidates && analytics.top_candidates.length > 0 && (
          <Card className="p-6">
            <h3 className="text-xl font-heading font-semibold mb-4">Top Performing Candidates</h3>
            <div className="space-y-3">
              {analytics.top_candidates.map((candidate, index) => (
                <div key={index} className="flex items-center justify-between p-4 rounded-lg bg-accent/50 hover:bg-accent transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="font-bold text-primary">{index + 1}</span>
                    </div>
                    <div>
                      <p className="font-medium">{candidate.candidate_name}</p>
                      <p className="text-sm text-muted-foreground">Overall Score: {candidate.overall_score}/10</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    candidate.overall_score >= 9 ? 'bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-400' :
                    candidate.overall_score >= 8 ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400' :
                    'bg-yellow-100 dark:bg-yellow-950 text-yellow-700 dark:text-yellow-400'
                  }`}>
                    {candidate.overall_score >= 9 ? 'Excellent Match' : candidate.overall_score >= 8 ? 'Strong Match' : 'Good Match'}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}

        <Card className="p-6">
          <h3 className="text-xl font-heading font-semibold mb-4">Conversion Metrics</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-primary">{analytics?.invitations_generated || 0}</p>
              <p className="text-sm text-muted-foreground mt-1">Invitations Generated</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-green-600">{analytics?.invitations_sent || 0}</p>
              <p className="text-sm text-muted-foreground mt-1">Invitations Sent</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-amber-600">
                {analytics?.invitations_generated > 0 
                  ? Math.round((analytics?.invitations_sent / analytics?.invitations_generated) * 100) 
                  : 0}%
              </p>
              <p className="text-sm text-muted-foreground mt-1">Conversion Rate</p>
            </div>
          </div>
        </Card>
      </div>
    </MainLayout>
  );
};

export default Analytics;

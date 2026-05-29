import React, { useEffect, useState } from 'react';
import { MainLayout } from '../components/layout/MainLayout';
import { analyticsAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { 
  Briefcase, Users, FileText, UserCheck, 
  Calendar, TrendingUp, ArrowUpRight, ArrowDownRight 
} from 'lucide-react';
import { Card } from '../components/ui/card';

const KPICard = ({ title, value, icon: Icon, trend, color, testId }) => {
  return (
    <Card className="p-6 hover:-translate-y-1 transition-transform duration-200" data-testid={testId}>
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-3xl font-heading font-bold">{value}</h3>
            {trend && (
              <span className={`text-xs flex items-center gap-1 ${
                trend > 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {trend > 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {Math.abs(trend)}%
              </span>
            )}
          </div>
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </Card>
  );
};

const Dashboard = () => {
  const { user } = useAuth();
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-muted rounded-xl" />
            ))}
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-8" data-testid="dashboard-page">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-heading font-bold tracking-tight">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Here's what's happening with your recruitment pipeline today.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <KPICard
            title="Job Openings"
            value={analytics?.total_jobs || 0}
            icon={Briefcase}
            color="bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400"
            testId="kpi-jobs"
          />
          <KPICard
            title="Total Candidates"
            value={analytics?.total_candidates || 0}
            icon={Users}
            color="bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400"
            testId="kpi-candidates"
          />
          <KPICard
            title="Resumes Uploaded"
            value={analytics?.total_resumes || 0}
            icon={FileText}
            color="bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400"
            testId="kpi-resumes"
          />
          <KPICard
            title="Selected"
            value={analytics?.total_shortlisted || 0}
            icon={UserCheck}
            color="bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400"
            testId="kpi-shortlisted"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <Card className="p-6">
            <h3 className="text-xl font-heading font-semibold mb-4">Hiring Pipeline</h3>
            <div className="space-y-3">
              {analytics?.candidates_by_status && Object.entries(analytics.candidates_by_status).map(([status, count]) => (
                <div key={status} className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{status}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary transition-all"
                        style={{ width: `${(count / (analytics.total_candidates || 1)) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium w-8 text-right">{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-xl font-heading font-semibold mb-4">Match Score Distribution</h3>
            <div className="space-y-3">
              {analytics?.score_distribution && Object.entries(analytics.score_distribution).map(([label, count]) => {
                const colors = {
                  'Excellent': 'bg-green-500',
                  'Strong': 'bg-blue-500',
                  'Moderate': 'bg-yellow-500',
                  'Weak': 'bg-red-500'
                };
                return (
                  <div key={label} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${colors[label]}`} />
                      <span className="text-sm text-muted-foreground">{label}</span>
                    </div>
                    <span className="text-sm font-medium">{count}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {analytics?.top_candidates && analytics.top_candidates.length > 0 && (
          <Card className="p-6">
            <h3 className="text-xl font-heading font-semibold mb-4">Top Ranked Candidates</h3>
            <div className="space-y-3">
              {analytics.top_candidates.map((candidate, index) => (
                <div key={index} className="flex items-center justify-between p-3 rounded-lg hover:bg-accent transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="font-bold text-primary">{index + 1}</span>
                    </div>
                    <div>
                      <p className="font-medium">{candidate.candidate_name}</p>
                      <p className="text-sm text-muted-foreground">Match Score: {candidate.overall_score}/10</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      candidate.overall_score >= 9 ? 'bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-400' :
                      candidate.overall_score >= 8 ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400' :
                      'bg-yellow-100 dark:bg-yellow-950 text-yellow-700 dark:text-yellow-400'
                    }`}>
                      {candidate.overall_score >= 9 ? 'Excellent' : candidate.overall_score >= 8 ? 'Strong' : 'Moderate'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </MainLayout>
  );
};

export default Dashboard;

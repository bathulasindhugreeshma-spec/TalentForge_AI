import React from 'react';
import { MainLayout } from '../components/layout/MainLayout';

const Analytics = () => {
  return (
    <MainLayout>
      <div className="space-y-6" data-testid="analytics-page">
        <h1 className="text-3xl sm:text-4xl font-heading font-bold tracking-tight">Analytics</h1>
        <p className="text-muted-foreground">Advanced analytics coming soon...</p>
      </div>
    </MainLayout>
  );
};

export default Analytics;
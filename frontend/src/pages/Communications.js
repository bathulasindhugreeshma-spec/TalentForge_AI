import React from 'react';
import { MainLayout } from '../components/layout/MainLayout';

const Communications = () => {
  return (
    <MainLayout>
      <div className="space-y-6" data-testid="communications-page">
        <h1 className="text-3xl sm:text-4xl font-heading font-bold tracking-tight">Communications</h1>
        <p className="text-muted-foreground">Communication history coming soon...</p>
      </div>
    </MainLayout>
  );
};

export default Communications;
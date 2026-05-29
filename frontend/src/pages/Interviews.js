import React from 'react';
import { MainLayout } from '../components/layout/MainLayout';

const Interviews = () => {
  return (
    <MainLayout>
      <div className="space-y-6" data-testid="interviews-page">
        <h1 className="text-3xl sm:text-4xl font-heading font-bold tracking-tight">Interviews</h1>
        <p className="text-muted-foreground">Interview management coming soon...</p>
      </div>
    </MainLayout>
  );
};

export default Interviews;
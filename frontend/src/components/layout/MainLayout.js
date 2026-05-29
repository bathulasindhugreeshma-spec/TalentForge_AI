import React from 'react';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';

export const MainLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div className="lg:pl-64 transition-all duration-300">
        <TopNav />
        <main className="p-4 sm:p-6 md:p-8 lg:p-12" data-testid="main-content">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
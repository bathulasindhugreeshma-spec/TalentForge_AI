import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, FileText, UploadCloud, Users, 
  CalendarDays, MessageSquare, BarChart3, Settings, 
  LogOut, ChevronLeft, ChevronRight, Zap, Menu, X 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/button';

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', testId: 'sidebar-dashboard' },
  { icon: FileText, label: 'Job Descriptions', path: '/jobs', testId: 'sidebar-jobs' },
  { icon: UploadCloud, label: 'Upload Resumes', path: '/upload', testId: 'sidebar-upload' },
  { icon: Users, label: 'Candidates', path: '/candidates', testId: 'sidebar-candidates' },
  { icon: CalendarDays, label: 'Interviews', path: '/interviews', testId: 'sidebar-interviews' },
  { icon: MessageSquare, label: 'Communications', path: '/communications', testId: 'sidebar-communications' },
  { icon: BarChart3, label: 'Analytics', path: '/analytics', testId: 'sidebar-analytics' },
];

export const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleNavigation = (path) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <>
      {/* Mobile Menu Button */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 lg:hidden"
        onClick={() => setMobileOpen(!mobileOpen)}
        data-testid="mobile-menu-toggle"
      >
        {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </Button>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`fixed left-0 top-0 h-full bg-card border-r border-border transition-all duration-300 z-40 ${
          collapsed ? 'w-20' : 'w-64'
        } ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        data-testid="sidebar"
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-6 border-b border-border">
            {!collapsed && (
              <div className="flex items-center gap-2">
                <Zap className="h-6 w-6 text-primary" />
                <div>
                  <h1 className="font-heading font-bold text-lg leading-none">TalentForge AI</h1>
                  <p className="text-xs text-muted-foreground mt-1">AI Recruitment Platform</p>
                </div>
              </div>
            )}
            {collapsed && <Zap className="h-6 w-6 text-primary mx-auto" />}
          </div>

          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <button
                  key={item.path}
                  onClick={() => handleNavigation(item.path)}
                  data-testid={item.testId}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                    isActive 
                      ? 'bg-gradient-to-r from-primary/10 to-transparent border-l-2 border-primary text-primary' 
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  }`}
                >
                  <Icon className={`h-5 w-5 flex-shrink-0 ${
                    isActive ? 'text-primary' : 'group-hover:text-foreground'
                  }`} />
                  {!collapsed && (
                    <span className="font-medium text-sm">{item.label}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-border space-y-2">
            <Button
              variant="ghost"
              className="w-full justify-start gap-3"
              onClick={handleLogout}
              data-testid="sidebar-logout"
            >
              <LogOut className="h-5 w-5" />
              {!collapsed && <span>Logout</span>}
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              className="w-full hidden lg:flex"
              onClick={() => setCollapsed(!collapsed)}
              data-testid="sidebar-toggle"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
};
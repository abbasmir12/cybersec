/**
 * Sidebar Navigation Component
 * Main navigation for the application
 */

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Plus, 
  History, 
  LogOut, 
  ShieldAlert,
  User
} from 'lucide-react';
import { useAuth } from '../lib/auth-context';
import { Button } from './ui/button';

export const Sidebar = () => {
  const location = useLocation();
  const { user, logout, isGuest } = useAuth();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/create-lab', label: 'Create Lab', icon: Plus },
    { path: '/history', label: 'Lab History', icon: History },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <aside className="w-64 bg-card border-r border-border h-screen fixed left-0 top-0 flex flex-col" data-testid="sidebar">
      {/* Logo */}
      <div className="p-6 border-b border-border">
        <Link to="/dashboard" className="flex items-center gap-3" data-testid="sidebar-logo">
          <ShieldAlert className="w-8 h-8 text-primary" />
          <div>
            <h1 className="font-heading font-bold text-lg tracking-tight text-white">CYBERSEC</h1>
            <p className="text-xs text-muted-foreground uppercase tracking-widest">Training Platform</p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-6">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`sidebar-link ${isActive(item.path) ? 'active' : ''}`}
                  data-testid={`nav-${item.path.slice(1)}`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User Section */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3 mb-4 px-2">
          <div className="w-8 h-8 rounded-sm bg-primary/20 flex items-center justify-center">
            <User className="w-4 h-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate" data-testid="user-name">
              {user?.username || 'User'}
            </p>
            <p className="text-xs text-muted-foreground">
              {isGuest ? 'Guest Account' : user?.email}
            </p>
          </div>
        </div>
        <Button 
          variant="ghost" 
          className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          onClick={logout}
          data-testid="logout-button"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
};

export default Sidebar;

/**
 * Dashboard Page
 * Shows lab overview, stats, and quick actions
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Plus, 
  Activity, 
  Target, 
  Clock, 
  Trophy,
  ArrowRight,
  ShieldAlert,
  Lock
} from 'lucide-react';
import { labsApi, historyApi } from '../lib/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import LabCard from '../components/LabCard';

export default function DashboardPage() {
  const [labs, setLabs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [labsData, statsData] = await Promise.all([
          labsApi.getAll(),
          historyApi.getStats()
        ]);
        setLabs(labsData);
        setStats(statsData);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const recentLabs = labs.slice(0, 4);
  const inProgressLabs = labs.filter(l => l.status === 'in_progress');

  return (
    <div className="p-6 fade-in" data-testid="dashboard-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading font-bold text-3xl text-white tracking-tight uppercase">
            Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Welcome back. Your training awaits.
          </p>
        </div>
        <Link to="/create-lab">
          <Button className="bg-primary text-black hover:bg-primary/90 btn-tactical glow-primary" data-testid="create-lab-btn">
            <Plus className="w-4 h-4 mr-2" />
            Create Lab
          </Button>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground uppercase tracking-wider">Total Labs</p>
                <p className="text-3xl font-heading font-bold text-white mt-1" data-testid="total-labs">
                  {stats?.total_labs || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-primary/10 rounded-sm flex items-center justify-center">
                <Target className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground uppercase tracking-wider">Completed</p>
                <p className="text-3xl font-heading font-bold text-white mt-1" data-testid="completed-labs">
                  {stats?.completed_labs || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-500/10 rounded-sm flex items-center justify-center">
                <Trophy className="w-6 h-6 text-green-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground uppercase tracking-wider">In Progress</p>
                <p className="text-3xl font-heading font-bold text-white mt-1" data-testid="in-progress-labs">
                  {stats?.in_progress_labs || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-yellow-500/10 rounded-sm flex items-center justify-center">
                <Activity className="w-6 h-6 text-yellow-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground uppercase tracking-wider">Avg Score</p>
                <p className="text-3xl font-heading font-bold text-white mt-1" data-testid="avg-score">
                  {stats?.average_score?.toFixed(0) || 0}%
                </p>
              </div>
              <div className="w-12 h-12 bg-secondary/10 rounded-sm flex items-center justify-center">
                <Clock className="w-6 h-6 text-secondary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Labs */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-semibold text-xl text-white">Recent Labs</h2>
            <Link to="/history" className="text-sm text-primary hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <Card key={i} className="bg-card border-border animate-pulse">
                  <CardContent className="p-6">
                    <div className="h-6 bg-muted rounded w-1/3 mb-4" />
                    <div className="h-4 bg-muted rounded w-2/3 mb-2" />
                    <div className="h-4 bg-muted rounded w-1/2" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : recentLabs.length > 0 ? (
            <div className="space-y-4">
              {recentLabs.map(lab => (
                <LabCard key={lab.id} lab={lab} showScore={false} />
              ))}
            </div>
          ) : (
            <Card className="bg-card border-border border-dashed">
              <CardContent className="p-12 text-center">
                <ShieldAlert className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-heading font-semibold text-lg text-white mb-2">No Labs Yet</h3>
                <p className="text-muted-foreground mb-4">
                  Create your first lab to start training
                </p>
                <Link to="/create-lab">
                  <Button className="bg-primary text-black hover:bg-primary/90" data-testid="create-first-lab-btn">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Lab
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* In Progress Labs */}
          {inProgressLabs.length > 0 && (
            <Card className="bg-card border-border border-yellow-500/30">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <Activity className="w-5 h-5 text-yellow-500" />
                  Continue Training
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {inProgressLabs.slice(0, 2).map(lab => (
                  <Link key={lab.id} to={`/lab/${lab.id}`}>
                    <div className="p-3 bg-muted rounded-sm hover:bg-accent transition-colors cursor-pointer">
                      <p className="font-medium text-white text-sm">{lab.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {lab.time_limit_minutes}m • {lab.objectives?.length || 0} objectives
                      </p>
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Vulnerability Breakdown */}
          {stats?.vulnerability_breakdown && Object.keys(stats.vulnerability_breakdown).length > 0 && (
            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <Lock className="w-5 h-5 text-primary" />
                  Vulnerability Progress
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(stats.vulnerability_breakdown).map(([type, data]) => {
                  const percentage = data.total > 0 ? (data.completed / data.total) * 100 : 0;
                  return (
                    <div key={type}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-muted-foreground capitalize">
                          {type.replace(/_/g, ' ')}
                        </span>
                        <span className="text-white">{data.completed}/{data.total}</span>
                      </div>
                      <Progress value={percentage} className="h-2" />
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* Quick Tips */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-heading">Quick Tips</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                <span className="text-primary font-medium">HTTP Request Smuggling:</span> Look for discrepancies between Content-Length and Transfer-Encoding headers.
              </p>
              <p>
                <span className="text-secondary font-medium">Auth Flaws:</span> Test for JWT algorithm confusion and weak signature verification.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

/**
 * Lab History Page
 * Shows all completed and past labs
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  History, 
  Filter,
  Search,
  Clock,
  Target,
  Trophy,
  ArrowUpDown
} from 'lucide-react';
import { historyApi } from '../lib/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';

const vulnTypeColors = {
  http_request_smuggling: 'bg-purple-500/20 text-purple-400',
  auth_flaws: 'bg-red-500/20 text-red-400',
  sql_injection: 'bg-orange-500/20 text-orange-400',
  xss: 'bg-yellow-500/20 text-yellow-400',
};

const statusColors = {
  created: 'text-muted-foreground',
  in_progress: 'text-yellow-500',
  submitted: 'text-secondary',
  completed: 'text-primary',
};

export default function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [filteredHistory, setFilteredHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [vulnFilter, setVulnFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date');

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await historyApi.getHistory();
        setHistory(data);
        setFilteredHistory(data);
      } catch (error) {
        console.error('Failed to fetch history:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  useEffect(() => {
    let result = [...history];

    // Search filter
    if (search) {
      result = result.filter(lab => 
        lab.title.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Vulnerability type filter
    if (vulnFilter !== 'all') {
      result = result.filter(lab => lab.vulnerability_type === vulnFilter);
    }

    // Sort
    if (sortBy === 'date') {
      result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else if (sortBy === 'score') {
      result.sort((a, b) => (b.score || 0) - (a.score || 0));
    } else if (sortBy === 'time') {
      result.sort((a, b) => (a.time_taken_minutes || 999) - (b.time_taken_minutes || 999));
    }

    setFilteredHistory(result);
  }, [history, search, vulnFilter, sortBy]);

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getScoreClass = (score, maxScore) => {
    if (!score) return '';
    const percentage = (score / maxScore) * 100;
    if (percentage >= 80) return 'text-primary';
    if (percentage >= 60) return 'text-secondary';
    if (percentage >= 40) return 'text-yellow-500';
    return 'text-destructive';
  };

  return (
    <div className="p-6 fade-in" data-testid="history-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading font-bold text-3xl text-white tracking-tight uppercase flex items-center gap-3">
            <History className="w-8 h-8 text-primary" />
            Lab History
          </h1>
          <p className="text-muted-foreground mt-1">
            Review your past labs and track your progress
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card className="bg-card border-border mb-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search labs..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 bg-muted/50 border-border"
                  data-testid="search-input"
                />
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <Select value={vulnFilter} onValueChange={setVulnFilter}>
                <SelectTrigger className="w-48 bg-muted/50 border-border" data-testid="vuln-filter">
                  <SelectValue placeholder="All Vulnerabilities" />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value="all">All Vulnerabilities</SelectItem>
                  <SelectItem value="http_request_smuggling">HTTP Request Smuggling</SelectItem>
                  <SelectItem value="auth_flaws">Auth Flaws</SelectItem>
                  <SelectItem value="sql_injection">SQL Injection</SelectItem>
                  <SelectItem value="xss">XSS</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-36 bg-muted/50 border-border" data-testid="sort-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value="date">By Date</SelectItem>
                  <SelectItem value="score">By Score</SelectItem>
                  <SelectItem value="time">By Time</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map(i => (
            <Card key={i} className="bg-card border-border animate-pulse">
              <CardContent className="p-4">
                <div className="h-6 bg-muted rounded w-1/3 mb-2" />
                <div className="h-4 bg-muted rounded w-1/4" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredHistory.length === 0 ? (
        <Card className="bg-card border-border border-dashed">
          <CardContent className="p-12 text-center">
            <History className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-heading font-semibold text-lg text-white mb-2">No Labs Found</h3>
            <p className="text-muted-foreground mb-4">
              {search || vulnFilter !== 'all' 
                ? 'Try adjusting your filters'
                : 'Complete some labs to see your history'}
            </p>
            <Link to="/create-lab">
              <Button className="bg-primary text-black hover:bg-primary/90">
                Create Your First Lab
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-card border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">Lab</TableHead>
                <TableHead className="text-muted-foreground">Type</TableHead>
                <TableHead className="text-muted-foreground">Difficulty</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="text-muted-foreground text-right">Score</TableHead>
                <TableHead className="text-muted-foreground text-right">Time</TableHead>
                <TableHead className="text-muted-foreground text-right">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredHistory.map((lab) => (
                <TableRow 
                  key={lab.id} 
                  className="border-border hover:bg-muted/50 cursor-pointer"
                  data-testid={`history-row-${lab.id}`}
                >
                  <TableCell>
                    <Link to={`/lab/${lab.id}`} className="hover:text-primary transition-colors">
                      <span className="font-medium text-white">{lab.title}</span>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant="outline" 
                      className={`${vulnTypeColors[lab.vulnerability_type] || 'bg-muted text-white'} border-transparent text-xs`}
                    >
                      {lab.vulnerability_type.replace(/_/g, ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-muted-foreground capitalize text-sm">{lab.difficulty}</span>
                  </TableCell>
                  <TableCell>
                    <span className={`text-sm capitalize ${statusColors[lab.status]}`}>
                      {lab.status.replace(/_/g, ' ')}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    {lab.score !== null ? (
                      <span className={`font-mono font-medium ${getScoreClass(lab.score, lab.max_score)}`}>
                        {lab.score}/{lab.max_score}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {lab.time_taken_minutes ? (
                      <span className="text-muted-foreground">{lab.time_taken_minutes}m</span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-muted-foreground text-sm">{formatDate(lab.created_at)}</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Summary Stats */}
      {!loading && filteredHistory.length > 0 && (
        <div className="grid grid-cols-3 gap-4 mt-6">
          <Card className="bg-card/50 border-border">
            <CardContent className="p-4 flex items-center gap-3">
              <Target className="w-8 h-8 text-primary" />
              <div>
                <p className="text-2xl font-heading font-bold text-white">
                  {filteredHistory.length}
                </p>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Labs</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card/50 border-border">
            <CardContent className="p-4 flex items-center gap-3">
              <Trophy className="w-8 h-8 text-yellow-500" />
              <div>
                <p className="text-2xl font-heading font-bold text-white">
                  {filteredHistory.filter(l => l.status === 'completed').length}
                </p>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Completed</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card/50 border-border">
            <CardContent className="p-4 flex items-center gap-3">
              <Clock className="w-8 h-8 text-secondary" />
              <div>
                <p className="text-2xl font-heading font-bold text-white">
                  {Math.round(
                    filteredHistory
                      .filter(l => l.time_taken_minutes)
                      .reduce((sum, l) => sum + l.time_taken_minutes, 0) / 
                    (filteredHistory.filter(l => l.time_taken_minutes).length || 1)
                  )}m
                </p>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Avg Time</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

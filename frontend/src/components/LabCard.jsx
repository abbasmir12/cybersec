/**
 * Lab Card Component
 * Displays lab summary with metadata
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Target, Zap, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';

const vulnTypeStyles = {
  http_request_smuggling: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  auth_flaws: 'bg-red-500/20 text-red-400 border-red-500/30',
  sql_injection: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  xss: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  idor: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  ssrf: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
};

const difficultyStyles = {
  beginner: 'bg-green-500/20 text-green-400',
  intermediate: 'bg-yellow-500/20 text-yellow-400',
  advanced: 'bg-orange-500/20 text-orange-400',
  expert: 'bg-red-500/20 text-red-400',
};

const statusStyles = {
  created: { color: 'text-muted-foreground', label: 'Not Started' },
  in_progress: { color: 'text-yellow-400', label: 'In Progress' },
  submitted: { color: 'text-secondary', label: 'Submitted' },
  evaluated: { color: 'text-primary', label: 'Evaluated' },
  completed: { color: 'text-primary', label: 'Completed' },
};

export const LabCard = ({ lab, showScore = true }) => {
  const vulnStyle = vulnTypeStyles[lab.vulnerability_type] || vulnTypeStyles.auth_flaws;
  const diffStyle = difficultyStyles[lab.difficulty] || difficultyStyles.intermediate;
  const status = statusStyles[lab.status] || statusStyles.created;

  const formatVulnType = (type) => {
    return type.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  const getScoreClass = (score, maxScore) => {
    const percentage = (score / maxScore) * 100;
    if (percentage >= 80) return 'excellent';
    if (percentage >= 60) return 'good';
    if (percentage >= 40) return 'average';
    return 'poor';
  };

  return (
    <Link to={`/lab/${lab.id}`} data-testid={`lab-card-${lab.id}`}>
      <Card className="bg-card border-border hover:border-primary/30 hover:bg-accent/50 transition-colors cursor-pointer group">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-4">
            <CardTitle className="text-lg font-heading font-semibold text-white group-hover:text-primary transition-colors">
              {lab.title}
            </CardTitle>
            <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0" />
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            <Badge variant="outline" className={`${vulnStyle} border text-xs uppercase tracking-wider`}>
              {formatVulnType(lab.vulnerability_type)}
            </Badge>
            <Badge variant="outline" className={`${diffStyle} border-transparent text-xs uppercase tracking-wider`}>
              {lab.difficulty}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
            {lab.description}
          </p>
          
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1 text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>{lab.time_limit_minutes}m</span>
              </div>
              <div className="flex items-center gap-1 text-muted-foreground">
                <Target className="w-4 h-4" />
                <span>{lab.objectives?.length || 0} objectives</span>
              </div>
              <div className="flex items-center gap-1 text-muted-foreground">
                <Zap className="w-4 h-4" />
                <span>{lab.attempts} attempts</span>
              </div>
            </div>
            
            {showScore && lab.score !== null && lab.score !== undefined && (
              <div className={`score-badge ${getScoreClass(lab.score, lab.max_score)}`} data-testid="lab-score">
                {lab.score}/{lab.max_score}
              </div>
            )}
            
            {!showScore && (
              <span className={`text-xs font-medium ${status.color}`}>
                {status.label}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};

export default LabCard;

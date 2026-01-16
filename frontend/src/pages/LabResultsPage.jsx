/**
 * Lab Results Page
 * Displays evaluation results and detailed feedback
 */

import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  Trophy, 
  Target, 
  Clock, 
  Zap,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  RefreshCw,
  Home,
  AlertCircle
} from 'lucide-react';
import { labsApi } from '../lib/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Separator } from '../components/ui/separator';

export default function LabResultsPage() {
  const { labId } = useParams();
  const [lab, setLab] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const [labData, evalData] = await Promise.all([
          labsApi.getById(labId),
          labsApi.getEvaluation(labId)
        ]);
        setLab(labData);
        setEvaluation(evalData);
      } catch (err) {
        setError('Failed to load results');
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [labId]);

  const getScoreGrade = (percentage) => {
    if (percentage >= 90) return { grade: 'A+', color: 'text-primary', bg: 'bg-primary/20' };
    if (percentage >= 80) return { grade: 'A', color: 'text-primary', bg: 'bg-primary/20' };
    if (percentage >= 70) return { grade: 'B', color: 'text-secondary', bg: 'bg-secondary/20' };
    if (percentage >= 60) return { grade: 'C', color: 'text-yellow-500', bg: 'bg-yellow-500/20' };
    if (percentage >= 50) return { grade: 'D', color: 'text-orange-500', bg: 'bg-orange-500/20' };
    return { grade: 'F', color: 'text-destructive', bg: 'bg-destructive/20' };
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center" data-testid="results-loading">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading results...</p>
        </div>
      </div>
    );
  }

  if (error || !evaluation) {
    return (
      <div className="p-6" data-testid="results-error">
        <Alert variant="destructive" className="bg-destructive/10 border-destructive/30">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error || 'Results not found'}</AlertDescription>
        </Alert>
        <Link to="/dashboard" className="mt-4 inline-block">
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  const scoreInfo = getScoreGrade(evaluation.percentage);

  return (
    <div className="p-6 max-w-4xl mx-auto fade-in" data-testid="results-page">
      {/* Back Navigation */}
      <Link to="/dashboard" className="inline-flex items-center text-muted-foreground hover:text-white mb-6">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Dashboard
      </Link>

      {/* Header with Score */}
      <Card className="bg-card border-border mb-6">
        <CardContent className="p-8">
          <div className="flex items-center gap-8">
            {/* Score Circle */}
            <div className={`relative w-32 h-32 ${scoreInfo.bg} rounded-sm flex items-center justify-center`}>
              <div className="text-center">
                <p className={`text-4xl font-heading font-bold ${scoreInfo.color}`} data-testid="score-grade">
                  {scoreInfo.grade}
                </p>
                <p className="text-sm text-muted-foreground">Grade</p>
              </div>
            </div>

            {/* Score Details */}
            <div className="flex-1">
              <h1 className="font-heading font-bold text-2xl text-white mb-2">
                {lab?.title || 'Lab Completed'}
              </h1>
              <div className="flex items-center gap-6 mb-4">
                <div className="flex items-center gap-2">
                  <Trophy className={`w-5 h-5 ${scoreInfo.color}`} />
                  <span className="text-xl font-heading font-bold text-white" data-testid="total-score">
                    {evaluation.total_score}/{evaluation.max_score}
                  </span>
                </div>
                <div className="text-2xl font-heading font-bold text-muted-foreground">
                  {evaluation.percentage.toFixed(0)}%
                </div>
              </div>
              <Progress value={evaluation.percentage} className="h-3" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Score Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="bg-card border-border">
          <CardContent className="p-6 text-center">
            <Target className="w-8 h-8 text-primary mx-auto mb-2" />
            <p className="text-2xl font-heading font-bold text-white" data-testid="methodology-score">
              {evaluation.methodology_score}/25
            </p>
            <p className="text-sm text-muted-foreground uppercase tracking-wider">Methodology</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6 text-center">
            <Zap className="w-8 h-8 text-secondary mx-auto mb-2" />
            <p className="text-2xl font-heading font-bold text-white" data-testid="payload-score">
              {evaluation.payload_effectiveness}/50
            </p>
            <p className="text-sm text-muted-foreground uppercase tracking-wider">Payload Effectiveness</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6 text-center">
            <Clock className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
            <p className="text-2xl font-heading font-bold text-white" data-testid="timing-score">
              {evaluation.timing_bonus}/25
            </p>
            <p className="text-sm text-muted-foreground uppercase tracking-wider">Timing Bonus</p>
          </CardContent>
        </Card>
      </div>

      {/* Objectives Completed */}
      {evaluation.objectives_completed && evaluation.objectives_completed.length > 0 && (
        <Card className="bg-card border-border mb-6">
          <CardHeader>
            <CardTitle className="font-heading flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              Objectives
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {evaluation.objectives_completed.map((obj, index) => (
              <div 
                key={index} 
                className={`flex items-start gap-3 p-3 rounded-sm ${
                  obj.completed ? 'bg-primary/5 border border-primary/20' : 'bg-muted/50 border border-border'
                }`}
              >
                {obj.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className="text-sm text-white">{obj.description}</p>
                  {obj.feedback && (
                    <p className="text-xs text-muted-foreground mt-1">{obj.feedback}</p>
                  )}
                </div>
                <span className={`text-sm font-mono ${obj.completed ? 'text-primary' : 'text-muted-foreground'}`}>
                  +{obj.points_earned || 0}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Feedback */}
      <Card className="bg-card border-border mb-6">
        <CardHeader>
          <CardTitle className="font-heading">Feedback</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="text-sm text-muted-foreground uppercase tracking-wider mb-2">Summary</h4>
            <p className="text-white" data-testid="feedback-summary">{evaluation.feedback}</p>
          </div>
          
          <Separator className="bg-border" />
          
          <div>
            <h4 className="text-sm text-muted-foreground uppercase tracking-wider mb-2">Detailed Analysis</h4>
            <p className="text-muted-foreground" data-testid="detailed-analysis">{evaluation.detailed_analysis}</p>
          </div>
        </CardContent>
      </Card>

      {/* Recommendations */}
      {evaluation.recommendations && evaluation.recommendations.length > 0 && (
        <Card className="bg-card border-border mb-6">
          <CardHeader>
            <CardTitle className="font-heading">Recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {evaluation.recommendations.map((rec, index) => (
                <li key={index} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <span className="text-primary">→</span>
                  {rec}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex items-center gap-4">
        <Link to={`/lab/${labId}`}>
          <Button variant="outline" className="border-border hover:bg-muted" data-testid="retry-lab-btn">
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
        </Link>
        <Link to="/dashboard">
          <Button className="bg-primary text-black hover:bg-primary/90" data-testid="back-dashboard-btn">
            <Home className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}

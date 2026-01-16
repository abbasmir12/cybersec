/**
 * Lab Workspace Page
 * Main lab environment with terminal and submission interface
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Play, 
  AlertCircle, 
  ChevronRight,
  Target,
  Lightbulb,
  FileCode,
  CheckCircle2,
  Circle
} from 'lucide-react';
import { labsApi } from '../lib/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../components/ui/accordion';
import Terminal from '../components/Terminal';
import Timer from '../components/Timer';
import SubmissionPanel from '../components/SubmissionPanel';

const difficultyColors = {
  beginner: 'bg-green-500/20 text-green-400',
  intermediate: 'bg-yellow-500/20 text-yellow-400',
  advanced: 'bg-orange-500/20 text-orange-400',
  expert: 'bg-red-500/20 text-red-400',
};

export default function LabWorkspacePage() {
  const { labId } = useParams();
  const navigate = useNavigate();
  
  const [lab, setLab] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasSubmissions, setHasSubmissions] = useState(false);
  const [activeTab, setActiveTab] = useState('objectives');

  const fetchLab = useCallback(async () => {
    try {
      const data = await labsApi.getById(labId);
      setLab(data);
    } catch (err) {
      setError('Failed to load lab');
    } finally {
      setLoading(false);
    }
  }, [labId]);

  useEffect(() => {
    fetchLab();
  }, [fetchLab]);

  const handleStartLab = async () => {
    try {
      const result = await labsApi.start(labId);
      setLab(result.lab);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to start lab');
    }
  };

  const handleSendRequest = async (payload) => {
    const response = await labsApi.sendRequest(labId, payload);
    return response;
  };

  const handleSubmit = async (methodology, notes) => {
    // Get the last request from terminal (simplified - in production would track this better)
    const payload = {
      method: 'POST',
      path: lab?.scenario?.vulnerable_endpoint || '/',
      headers: {},
      body: ''
    };
    
    await labsApi.submit(labId, payload, methodology, notes);
    setHasSubmissions(true);
  };

  const handleEvaluate = async () => {
    try {
      await labsApi.evaluate(labId);
      navigate(`/lab/${labId}/results`);
    } catch (err) {
      throw new Error(err.response?.data?.detail || 'Evaluation failed');
    }
  };

  const handleTimeUp = () => {
    // Auto-evaluate when time is up
    handleEvaluate().catch(console.error);
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center" data-testid="lab-loading">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading lab environment...</p>
        </div>
      </div>
    );
  }

  if (error || !lab) {
    return (
      <div className="p-6" data-testid="lab-error">
        <Alert variant="destructive" className="bg-destructive/10 border-destructive/30">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error || 'Lab not found'}</AlertDescription>
        </Alert>
      </div>
    );
  }

  // Show start screen if lab is not started
  if (lab.status === 'created' || lab.status === 'completed') {
    return (
      <div className="p-6 max-w-3xl mx-auto fade-in" data-testid="lab-start-screen">
        <Card className="bg-card border-border">
          <CardHeader>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-primary/10 rounded-sm flex items-center justify-center">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <CardTitle className="font-heading text-2xl">{lab.title}</CardTitle>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="outline" className={`${difficultyColors[lab.difficulty]} border-transparent`}>
                    {lab.difficulty}
                  </Badge>
                  <Badge variant="outline" className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                    {lab.vulnerability_type.replace(/_/g, ' ')}
                  </Badge>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-muted-foreground">{lab.description}</p>
            
            <div className="grid grid-cols-3 gap-4 p-4 bg-muted/50 rounded-sm">
              <div className="text-center">
                <p className="text-2xl font-heading font-bold text-white">{lab.time_limit_minutes}m</p>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Time Limit</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-heading font-bold text-white">{lab.objectives?.length || 0}</p>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Objectives</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-heading font-bold text-white">{lab.max_score}</p>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Max Score</p>
              </div>
            </div>

            {lab.objectives && lab.objectives.length > 0 && (
              <div>
                <h3 className="font-heading font-semibold text-white mb-3">Objectives</h3>
                <ul className="space-y-2">
                  {lab.objectives.map((obj, index) => (
                    <li key={obj.id} className="flex items-start gap-3 text-sm">
                      <span className="text-primary font-mono">{index + 1}.</span>
                      <span className="text-muted-foreground">{obj.description}</span>
                      <span className="text-xs text-muted-foreground ml-auto">+{obj.points}pts</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Button
              onClick={handleStartLab}
              className="w-full bg-primary text-black hover:bg-primary/90 btn-tactical glow-primary text-lg py-6"
              data-testid="start-lab-btn"
            >
              <Play className="w-5 h-5 mr-2" />
              {lab.status === 'completed' ? 'Restart Lab' : 'Start Lab'}
            </Button>

            {lab.attempts > 0 && (
              <p className="text-xs text-muted-foreground text-center">
                Previous attempts: {lab.attempts}
                {lab.score !== null && ` • Best score: ${lab.score}/${lab.max_score}`}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Active lab workspace
  return (
    <div className="h-[calc(100vh-4rem)] flex overflow-hidden" data-testid="lab-workspace">
      {/* Left Panel - Info & Submission */}
      <div className="w-1/3 border-r border-border bg-surface overflow-y-auto custom-scrollbar">
        {/* Header */}
        <div className="p-4 border-b border-border sticky top-0 bg-surface z-10">
          <div className="flex items-center justify-between mb-2">
            <h1 className="font-heading font-bold text-lg text-white truncate pr-4">
              {lab.title}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={`${difficultyColors[lab.difficulty]} border-transparent text-xs`}>
              {lab.difficulty}
            </Badge>
            <Timer 
              startTime={lab.time_started} 
              timeLimitMinutes={lab.time_limit_minutes}
              onTimeUp={handleTimeUp}
            />
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="p-4">
          <TabsList className="grid w-full grid-cols-3 bg-muted">
            <TabsTrigger value="objectives" className="text-xs">Objectives</TabsTrigger>
            <TabsTrigger value="scenario" className="text-xs">Scenario</TabsTrigger>
            <TabsTrigger value="hints" className="text-xs">Hints</TabsTrigger>
          </TabsList>

          <TabsContent value="objectives" className="mt-4 space-y-3">
            {lab.objectives?.map((obj, index) => (
              <div 
                key={obj.id} 
                className={`objective-item ${obj.completed ? 'completed' : ''}`}
              >
                <div className="flex-shrink-0 mt-0.5">
                  {obj.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-primary" />
                  ) : (
                    <Circle className="w-5 h-5 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm text-white">{obj.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">+{obj.points} points</p>
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="scenario" className="mt-4 space-y-4">
            {lab.scenario && (
              <>
                <div>
                  <h4 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Tech Stack</h4>
                  <p className="text-sm text-white font-mono bg-muted/50 p-2 rounded-sm">
                    {lab.scenario.tech_stack}
                  </p>
                </div>
                
                <div>
                  <h4 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Attack Surface</h4>
                  <p className="text-sm text-muted-foreground">
                    {lab.scenario.attack_surface}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Misconfigurations</h4>
                  <ul className="space-y-1">
                    {lab.scenario.misconfigurations?.map((m, i) => (
                      <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                        <ChevronRight className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                        {m}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Vulnerable Endpoint</h4>
                  <code className="text-sm text-secondary bg-muted/50 p-2 rounded-sm block">
                    {lab.scenario.vulnerable_endpoint}
                  </code>
                </div>

                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="sample-request" className="border-border">
                    <AccordionTrigger className="text-sm text-muted-foreground hover:text-white">
                      <div className="flex items-center gap-2">
                        <FileCode className="w-4 h-4" />
                        Sample Request
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <pre className="text-xs font-mono bg-black/50 p-3 rounded-sm overflow-x-auto whitespace-pre-wrap">
                        {lab.scenario.sample_request}
                      </pre>
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="sample-response" className="border-border">
                    <AccordionTrigger className="text-sm text-muted-foreground hover:text-white">
                      <div className="flex items-center gap-2">
                        <FileCode className="w-4 h-4" />
                        Sample Response
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <pre className="text-xs font-mono bg-black/50 p-3 rounded-sm overflow-x-auto whitespace-pre-wrap">
                        {lab.scenario.sample_response}
                      </pre>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </>
            )}
          </TabsContent>

          <TabsContent value="hints" className="mt-4 space-y-3">
            {lab.scenario?.hints?.map((hint, index) => (
              <Accordion key={index} type="single" collapsible>
                <AccordionItem value={`hint-${index}`} className="border-border bg-muted/30 rounded-sm">
                  <AccordionTrigger className="px-3 py-2 text-sm hover:no-underline">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-yellow-500" />
                      <span className="text-muted-foreground">Hint {index + 1}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-3 pb-3">
                    <p className="text-sm text-white">{hint}</p>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            ))}
          </TabsContent>
        </Tabs>

        {/* Submission Panel */}
        <div className="p-4 border-t border-border">
          <SubmissionPanel
            onSubmit={handleSubmit}
            onEvaluate={handleEvaluate}
            disabled={lab.status !== 'in_progress'}
            hasSubmissions={hasSubmissions}
          />
        </div>
      </div>

      {/* Right Panel - Terminal */}
      <div className="flex-1 bg-black">
        <Terminal 
          onSendRequest={handleSendRequest}
          disabled={lab.status !== 'in_progress'}
        />
      </div>
    </div>
  );
}

/**
 * Create Lab Page
 * Natural language lab creation interface
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Zap, 
  AlertCircle,
  ArrowRight,
  Sparkles,
  Clock,
  Target,
  ShieldAlert,
  Lock
} from 'lucide-react';
import { labsApi } from '../lib/api';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Alert, AlertDescription } from '../components/ui/alert';

const EXAMPLE_INTENTS = [
  {
    icon: ShieldAlert,
    title: 'HTTP Request Smuggling',
    intent: 'I want to practice HTTP request smuggling attacks on a web application with a reverse proxy setup',
    color: 'text-purple-400',
  },
  {
    icon: Lock,
    title: 'JWT Authentication Bypass',
    intent: 'Create a lab for exploiting JWT authentication flaws, specifically algorithm confusion vulnerabilities',
    color: 'text-red-400',
  },
  {
    icon: Target,
    title: 'Session Management Flaws',
    intent: 'I need to practice attacking weak session management and cookie-based authentication',
    color: 'text-yellow-400',
  },
];

export default function CreateLabPage() {
  const navigate = useNavigate();
  const [intent, setIntent] = useState('');
  const [difficulty, setDifficulty] = useState('intermediate');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleCreate = async () => {
    if (!intent.trim()) {
      setError('Please describe what you want to practice');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const lab = await labsApi.create(intent, difficulty);
      navigate(`/lab/${lab.id}`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create lab. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleExampleClick = (exampleIntent) => {
    setIntent(exampleIntent);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto fade-in" data-testid="create-lab-page">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-heading font-bold text-3xl text-white tracking-tight uppercase">
          Create New Lab
        </h1>
        <p className="text-muted-foreground mt-1">
          Describe what you want to practice and AI will generate a custom lab
        </p>
      </div>

      {/* Main Form */}
      <Card className="bg-card border-border mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-heading">
            <Sparkles className="w-5 h-5 text-primary" />
            Lab Intent
          </CardTitle>
          <CardDescription>
            Use natural language to describe the vulnerability or attack technique you want to practice
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive" className="bg-destructive/10 border-destructive/30">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div>
            <Textarea
              value={intent}
              onChange={(e) => setIntent(e.target.value)}
              placeholder="Example: I want to practice HTTP request smuggling on a system with nginx as a reverse proxy and a Node.js backend..."
              className="h-32 bg-muted/50 border-border font-body text-base resize-none"
              data-testid="lab-intent-input"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Be specific about the vulnerability type, tech stack, or attack scenario you want to explore
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="text-sm text-muted-foreground mb-2 block">Difficulty Level</label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger className="bg-muted/50 border-border" data-testid="difficulty-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value="beginner">Beginner - Clear hints, simple scenarios</SelectItem>
                  <SelectItem value="intermediate">Intermediate - Moderate complexity</SelectItem>
                  <SelectItem value="advanced">Advanced - Realistic scenarios, minimal hints</SelectItem>
                  <SelectItem value="expert">Expert - Complex multi-step exploits</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="pt-6">
              <Button
                onClick={handleCreate}
                disabled={loading || !intent.trim()}
                className="bg-primary text-black hover:bg-primary/90 btn-tactical glow-primary min-w-40"
                data-testid="generate-lab-btn"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin mr-2" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 mr-2" />
                    Generate Lab
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Example Templates */}
      <div>
        <h2 className="font-heading font-semibold text-lg text-white mb-4">
          Quick Start Templates
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {EXAMPLE_INTENTS.map((example, index) => {
            const Icon = example.icon;
            return (
              <Card 
                key={index}
                className="bg-card border-border hover:border-primary/30 cursor-pointer transition-colors group"
                onClick={() => handleExampleClick(example.intent)}
                data-testid={`example-template-${index}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 bg-muted rounded-sm flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`w-5 h-5 ${example.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-white group-hover:text-primary transition-colors">
                        {example.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {example.intent}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Info Section */}
      <Card className="bg-card/50 border-border border-dashed mt-8">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-secondary/10 rounded-sm flex items-center justify-center flex-shrink-0">
              <Clock className="w-5 h-5 text-secondary" />
            </div>
            <div>
              <h3 className="font-medium text-white mb-1">How it works</h3>
              <p className="text-sm text-muted-foreground">
                Gemini AI analyzes your intent and creates a custom vulnerable application scenario. 
                Each lab includes specific objectives, a simulated environment, hints based on difficulty, 
                and AI-powered evaluation of your solutions. Labs typically take 15-30 minutes to complete.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

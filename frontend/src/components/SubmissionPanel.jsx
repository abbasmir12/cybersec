/**
 * Submission Panel Component
 * Interface for submitting payloads and methodology
 */

import React, { useState } from 'react';
import { Send, FileText, AlertCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';

export const SubmissionPanel = ({ 
  onSubmit, 
  onEvaluate,
  disabled = false,
  hasSubmissions = false
}) => {
  const [methodology, setMethodology] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async () => {
    if (!methodology.trim()) {
      setError('Please describe your methodology');
      return;
    }
    
    setIsSubmitting(true);
    setError(null);
    
    try {
      await onSubmit(methodology, notes);
      setMethodology('');
      setNotes('');
    } catch (err) {
      setError(err.message || 'Submission failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEvaluate = async () => {
    setIsEvaluating(true);
    setError(null);
    
    try {
      await onEvaluate();
    } catch (err) {
      setError(err.message || 'Evaluation failed');
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <Card className="bg-card border-border" data-testid="submission-panel">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-heading flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          Submit Solution
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive" className="bg-destructive/10 border-destructive/30">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        
        <div>
          <label className="text-sm text-muted-foreground mb-2 block">
            Methodology <span className="text-destructive">*</span>
          </label>
          <Textarea
            value={methodology}
            onChange={(e) => setMethodology(e.target.value)}
            placeholder="Describe your approach, what vulnerability you identified, and how your payload exploits it..."
            className="h-32 bg-muted/50 border-border font-body resize-none"
            disabled={disabled}
            data-testid="methodology-input"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Explain your reasoning. This contributes to your methodology score.
          </p>
        </div>

        <div>
          <label className="text-sm text-muted-foreground mb-2 block">
            Additional Notes (optional)
          </label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any additional observations, alternative approaches, or things you tried..."
            className="h-20 bg-muted/50 border-border font-body resize-none"
            disabled={disabled}
            data-testid="notes-input"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <Button
            onClick={handleSubmit}
            disabled={disabled || isSubmitting || !methodology.trim()}
            className="flex-1 bg-secondary text-black hover:bg-secondary/90 btn-tactical"
            data-testid="submit-solution-btn"
          >
            {isSubmitting ? (
              <>Submitting...</>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Submit Solution
              </>
            )}
          </Button>
          
          <Button
            onClick={handleEvaluate}
            disabled={disabled || isEvaluating || !hasSubmissions}
            className="flex-1 bg-primary text-black hover:bg-primary/90 btn-tactical glow-primary"
            data-testid="evaluate-btn"
          >
            {isEvaluating ? (
              <>Evaluating...</>
            ) : (
              <>Check & End Lab</>
            )}
          </Button>
        </div>

        {!hasSubmissions && (
          <p className="text-xs text-muted-foreground text-center">
            Submit at least one solution before evaluating
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default SubmissionPanel;

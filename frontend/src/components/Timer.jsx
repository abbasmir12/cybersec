/**
 * Timer Component
 * Countdown timer for timed lab challenges
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

export const Timer = ({ 
  startTime, 
  timeLimitMinutes, 
  onTimeUp,
  paused = false 
}) => {
  const [timeRemaining, setTimeRemaining] = useState(null);

  const calculateTimeRemaining = useCallback(() => {
    if (!startTime) return timeLimitMinutes * 60;
    
    const start = new Date(startTime);
    const now = new Date();
    const elapsed = Math.floor((now - start) / 1000);
    const remaining = (timeLimitMinutes * 60) - elapsed;
    
    return Math.max(0, remaining);
  }, [startTime, timeLimitMinutes]);

  useEffect(() => {
    setTimeRemaining(calculateTimeRemaining());
    
    if (paused) return;

    const interval = setInterval(() => {
      const remaining = calculateTimeRemaining();
      setTimeRemaining(remaining);
      
      if (remaining <= 0 && onTimeUp) {
        onTimeUp();
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [calculateTimeRemaining, onTimeUp, paused]);

  const formatTime = (seconds) => {
    if (seconds === null) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimeClass = () => {
    if (timeRemaining === null) return '';
    if (timeRemaining <= 60) return 'critical';
    if (timeRemaining <= 300) return 'warning';
    return '';
  };

  const percentage = timeRemaining !== null 
    ? (timeRemaining / (timeLimitMinutes * 60)) * 100 
    : 100;

  return (
    <div className="flex items-center gap-3" data-testid="timer">
      <div className={`flex items-center gap-2 ${getTimeClass() === 'critical' ? 'text-destructive' : getTimeClass() === 'warning' ? 'text-yellow-500' : 'text-white'}`}>
        {getTimeClass() === 'critical' ? (
          <AlertTriangle className="w-5 h-5 animate-pulse" />
        ) : (
          <Clock className="w-5 h-5" />
        )}
        <span className={`timer-display ${getTimeClass()}`} data-testid="timer-display">
          {formatTime(timeRemaining)}
        </span>
      </div>
      
      {/* Progress bar */}
      <div className="w-32 h-2 bg-muted rounded-sm overflow-hidden">
        <div 
          className={`h-full transition-all duration-1000 ${
            getTimeClass() === 'critical' ? 'bg-destructive' :
            getTimeClass() === 'warning' ? 'bg-yellow-500' :
            'bg-primary'
          }`}
          style={{ width: `${percentage}%` }}
          data-testid="timer-progress"
        />
      </div>
    </div>
  );
};

export default Timer;

/**
 * Terminal Component
 * Simulated request/response terminal for lab workspace
 */

import React, { useState, useRef, useEffect } from 'react';
import { Send, Trash2, Copy, Check } from 'lucide-react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

export const Terminal = ({ onSendRequest, disabled = false }) => {
  const [method, setMethod] = useState('GET');
  const [path, setPath] = useState('/');
  const [headers, setHeaders] = useState('Host: target.com\nContent-Type: application/json');
  const [body, setBody] = useState('');
  const [history, setHistory] = useState([]);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const historyRef = useRef(null);

  useEffect(() => {
    if (historyRef.current) {
      historyRef.current.scrollTop = historyRef.current.scrollHeight;
    }
  }, [history]);

  const parseHeaders = (headerStr) => {
    const result = {};
    headerStr.split('\n').forEach(line => {
      const [key, ...valueParts] = line.split(':');
      if (key && valueParts.length) {
        result[key.trim()] = valueParts.join(':').trim();
      }
    });
    return result;
  };

  const formatRequest = () => {
    return `${method} ${path} HTTP/1.1\n${headers}${body ? '\n\n' + body : ''}`;
  };

  const formatResponse = (response) => {
    const headerStr = Object.entries(response.headers || {})
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n');
    return `HTTP/1.1 ${response.status_code}\n${headerStr}\n\n${response.body}`;
  };

  const handleSend = async () => {
    if (disabled) return;
    
    const payload = {
      method,
      path,
      headers: parseHeaders(headers),
      body,
    };

    const requestStr = formatRequest();
    
    // Add request to history
    setHistory(prev => [...prev, { type: 'request', content: requestStr, timestamp: new Date() }]);

    try {
      const response = await onSendRequest(payload);
      const responseStr = formatResponse(response);
      
      setHistory(prev => [...prev, { 
        type: 'response', 
        content: responseStr, 
        timestamp: new Date(),
        isExploited: response.is_exploited,
        indicators: response.exploit_indicators
      }]);
    } catch (error) {
      setHistory(prev => [...prev, { 
        type: 'error', 
        content: `Error: ${error.message}`, 
        timestamp: new Date() 
      }]);
    }
  };

  const clearHistory = () => {
    setHistory([]);
  };

  const copyToClipboard = async (content, index) => {
    await navigator.clipboard.writeText(content);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="h-full flex flex-col bg-[#0c0c0c]" data-testid="terminal">
      {/* Request Builder */}
      <div className="border-b border-white/10 p-4 space-y-3">
        <div className="flex items-center gap-3">
          <Select value={method} onValueChange={setMethod} disabled={disabled}>
            <SelectTrigger className="w-28 bg-black border-white/10 text-white font-mono" data-testid="method-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              <SelectItem value="GET">GET</SelectItem>
              <SelectItem value="POST">POST</SelectItem>
              <SelectItem value="PUT">PUT</SelectItem>
              <SelectItem value="DELETE">DELETE</SelectItem>
              <SelectItem value="PATCH">PATCH</SelectItem>
              <SelectItem value="OPTIONS">OPTIONS</SelectItem>
            </SelectContent>
          </Select>
          
          <input
            type="text"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            className="flex-1 bg-black border border-white/10 rounded-sm px-3 py-2 font-mono text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary"
            placeholder="/api/endpoint"
            disabled={disabled}
            data-testid="path-input"
          />
          
          <Button 
            onClick={handleSend} 
            disabled={disabled}
            className="bg-primary text-black hover:bg-primary/90 glow-primary"
            data-testid="send-request-btn"
          >
            <Send className="w-4 h-4 mr-2" />
            Send
          </Button>
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Headers</label>
            <Textarea
              value={headers}
              onChange={(e) => setHeaders(e.target.value)}
              className="bg-black border-white/10 font-mono text-sm h-24 resize-none custom-scrollbar"
              placeholder="Header-Name: value"
              disabled={disabled}
              data-testid="headers-input"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Body</label>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="bg-black border-white/10 font-mono text-sm h-24 resize-none custom-scrollbar"
              placeholder='{"key": "value"}'
              disabled={disabled}
              data-testid="body-input"
            />
          </div>
        </div>
      </div>

      {/* Response History */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-4 py-2 border-b border-white/10">
          <span className="text-xs text-muted-foreground uppercase tracking-wider">History</span>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={clearHistory}
            className="text-muted-foreground hover:text-white h-7"
            data-testid="clear-history-btn"
          >
            <Trash2 className="w-3 h-3 mr-1" />
            Clear
          </Button>
        </div>
        
        <div 
          ref={historyRef}
          className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4"
          data-testid="terminal-history"
        >
          {history.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <p className="text-sm">No requests yet</p>
              <p className="text-xs mt-1">Send a request to see the response</p>
            </div>
          ) : (
            history.map((item, index) => (
              <div key={index} className="relative group">
                <div className={`text-xs uppercase tracking-wider mb-1 flex items-center gap-2 ${
                  item.type === 'request' ? 'text-secondary' : 
                  item.type === 'error' ? 'text-destructive' : 
                  item.isExploited ? 'text-primary' : 'text-muted-foreground'
                }`}>
                  {item.type === 'request' ? '→ Request' : 
                   item.type === 'error' ? '✕ Error' : '← Response'}
                  {item.isExploited && (
                    <span className="px-2 py-0.5 bg-primary/20 text-primary text-xs rounded-sm">
                      EXPLOITED
                    </span>
                  )}
                  <span className="text-muted-foreground/50 ml-auto">
                    {item.timestamp.toLocaleTimeString()}
                  </span>
                </div>
                <pre className={`font-mono text-xs p-3 rounded-sm overflow-x-auto whitespace-pre-wrap break-all ${
                  item.type === 'error' ? 'bg-destructive/10 text-destructive' :
                  item.isExploited ? 'bg-primary/5 text-white border border-primary/20' :
                  'bg-black/50 text-gray-300'
                }`}>
                  {item.content}
                </pre>
                {item.indicators && item.indicators.length > 0 && (
                  <div className="mt-2 text-xs text-primary">
                    <span className="text-muted-foreground">Indicators: </span>
                    {item.indicators.join(', ')}
                  </div>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute top-6 right-2 opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6 p-0"
                  onClick={() => copyToClipboard(item.content, index)}
                >
                  {copiedIndex === index ? (
                    <Check className="w-3 h-3 text-primary" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Terminal;

import React, { useState, useRef, useEffect } from 'react';
import {
  Brain,
  Send,
  User,
  Sparkles,
  Wand2,
  Languages,
  Image,
  Mic,
  Copy,
  ThumbsUp,
  ThumbsDown,
  Loader2,
} from 'lucide-react';

const AICopilot = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'ai',
      text: 'Hi! I\'m your SignBridge AI assistant. I can help you with sign language translations, practice exercises, or answer any questions about communication. How can I help you today?',
      suggestions: ['Translate a phrase', 'Practice signs', 'Banking phrases', 'Medical terms'],
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (!inputText.trim()) return;

    const userMessage = {
      id: messages.length + 1,
      role: 'user',
      text: inputText,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          id: prev.length + 1,
          role: 'ai',
          text: `I can help you with "${inputText}". Here's the sign language translation and some context to help you communicate effectively.`,
          suggestions: ['Show me the sign', 'More examples', 'Save to favorites'],
        },
      ]);
    }, 1500);
  };

  const handleSuggestion = (suggestion) => {
    setInputText(suggestion);
  };

  return (
    <div className="page-enter flex flex-col h-[calc(100vh-120px)]">
      {/* Header */}
      <div className="px-5 pt-6 pb-4 flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-glow-purple shadow-lg">
          <Brain className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">AI Copilot</h1>
          <div className="flex items-center gap-1.5">
            <div className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
            <p className="text-sm text-[var(--text-secondary)]">Online</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 scrollbar-hide">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] ${msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}`}>
              {msg.role === 'ai' && (
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="h-4 w-4 text-violet-400" />
                  <span className="text-xs font-medium text-violet-400">AI Assistant</span>
                </div>
              )}
              <p className="text-sm leading-relaxed">{msg.text}</p>
              {msg.suggestions && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {msg.suggestions.map((suggestion, i) => (
                    <button
                      key={i}
                      onClick={() => handleSuggestion(suggestion)}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium bg-white/10 text-[var(--text-secondary)] hover:bg-white/20 transition"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
              {msg.role === 'ai' && (
                <div className="flex items-center gap-2 mt-3 pt-2 border-t border-white/10">
                  <button className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-white/10 transition">
                    <Copy className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
                  </button>
                  <button className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-white/10 transition">
                    <ThumbsUp className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
                  </button>
                  <button className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-white/10 transition">
                    <ThumbsDown className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="chat-bubble-ai flex items-center gap-2 py-3">
              <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
              <span className="text-sm text-[var(--text-secondary)]">AI is thinking...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Actions */}
      <div className="px-5 py-2 flex gap-2 overflow-x-auto horizontal-scroll">
        <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium glass-card whitespace-nowrap">
          <Languages className="h-3.5 w-3.5" />
          Translate
        </button>
        <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium glass-card whitespace-nowrap">
          <Image className="h-3.5 w-3.5" />
          Describe Image
        </button>
        <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium glass-card whitespace-nowrap">
          <Wand2 className="h-3.5 w-3.5" />
          Practice
        </button>
        <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium glass-card whitespace-nowrap">
          <Mic className="h-3.5 w-3.5" />
          Voice Input
        </button>
      </div>

      {/* Input */}
      <div className="px-5 py-4">
        <div className="glass-card p-2 flex items-center gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask me anything..."
            className="flex-1 bg-transparent outline-none text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] px-3 py-2"
          />
          <button
            onClick={handleSend}
            disabled={!inputText.trim()}
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-glow-purple shadow-lg transition hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AICopilot;

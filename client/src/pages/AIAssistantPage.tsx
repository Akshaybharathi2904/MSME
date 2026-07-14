import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, User, Sparkles, RefreshCw, Copy, Check, Zap } from 'lucide-react';
import { aiService } from '../services';

interface Message { role: 'user' | 'assistant'; content: string; timestamp: Date; }

const SUGGESTIONS = [
  { text: 'What GST compliances apply to my business?', icon: '📋' },
  { text: 'How do I renew my trade license?', icon: '🔄' },
  { text: 'What documents do I need for EPF registration?', icon: '📄' },
  { text: 'Explain GST filing deadlines', icon: '📅' },
  { text: 'What is FSSAI license and who needs it?', icon: '🏭' },
  { text: 'Penalties for late GST filing?', icon: '⚠️' },
];

const formatMessage = (text: string) => {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br/>');
};

const TypingIndicator = () => (
  <div className="flex gap-3">
    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center flex-shrink-0 shadow-md shadow-indigo-500/20">
      <Bot size={15} className="text-white" />
    </div>
    <div className="chat-bubble-ai flex items-center gap-1 px-4 py-3">
      {[0, 1, 2].map(i => (
        <div key={i} className="w-2 h-2 bg-gray-400 dark:bg-slate-500 rounded-full animate-bounce"
          style={{ animationDelay: `${i * 0.15}s` }} />
      ))}
    </div>
  </div>
);

const CopyButton = ({ text }: { text: string }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={handleCopy}
      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-400 hover:text-gray-600 dark:hover:text-slate-300">
      {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
    </button>
  );
};

export const AIAssistantPage = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hello! I'm your **MSME Compliance Assistant** powered by AI. I can help you with:\n\n• GST filing and registration\n• Labor law compliance\n• License renewals and applications\n• Tax deadlines and penalties\n• Industry-specific regulations\n\nWhat would you like to know?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text?: string) => {
    const messageText = text || input.trim();
    if (!messageText || loading) return;

    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setMessages(prev => [...prev, { role: 'user', content: messageText, timestamp: new Date() }]);
    setLoading(true);

    try {
      const { data } = await aiService.chat(messageText);
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply, timestamp: new Date() }]);
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  const clearChat = () => setMessages([{
    role: 'assistant',
    content: "Chat cleared. How can I help you with compliance today?",
    timestamp: new Date()
  }]);

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4 flex-shrink-0">
        <div className="w-11 h-11 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
          <Bot size={20} className="text-white" />
        </div>
        <div className="flex-1">
          <h1 className="page-title">AI Compliance Assistant</h1>
          <div className="flex items-center gap-2 mt-0.5">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            <p className="text-xs text-gray-500 dark:text-slate-400">Powered by Gemini AI • MSME compliance expert</p>
          </div>
        </div>
        <button
          onClick={clearChat}
          className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors text-gray-400 hover:text-gray-600 dark:hover:text-slate-300"
          title="Clear chat"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Chat container */}
      <div className="flex-1 card overflow-hidden flex flex-col min-h-0">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-fade-in-up`}>
              {/* Avatar */}
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                msg.role === 'assistant'
                  ? 'bg-gradient-to-br from-indigo-500 to-violet-600 shadow-md shadow-indigo-500/20'
                  : 'bg-gray-200 dark:bg-slate-700'
              }`}>
                {msg.role === 'assistant'
                  ? <Bot size={15} className="text-white" />
                  : <User size={15} className="text-gray-600 dark:text-slate-300" />
                }
              </div>

              {/* Bubble */}
              <div className={`max-w-[80%] group ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                <div className={msg.role === 'assistant' ? 'chat-bubble-ai' : 'chat-bubble-user'}>
                  <p
                    className={`text-sm leading-relaxed ${msg.role === 'user' ? 'text-white' : 'text-gray-800 dark:text-slate-200'}`}
                    dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }}
                  />
                </div>
                <div className={`flex items-center gap-1.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <span className="text-[10px] text-gray-400 dark:text-slate-500">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {msg.role === 'assistant' && <CopyButton text={msg.content} />}
                </div>
              </div>
            </div>
          ))}

          {loading && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions */}
        {messages.length <= 1 && (
          <div className="px-5 pb-4 border-t border-gray-100 dark:border-slate-700/60 pt-4">
            <div className="flex items-center gap-1.5 mb-3">
              <Sparkles size={13} className="text-indigo-500" />
              <p className="text-xs font-semibold text-gray-500 dark:text-slate-400">Suggested questions</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SUGGESTIONS.map(s => (
                <button
                  key={s.text}
                  onClick={() => sendMessage(s.text)}
                  className="flex items-center gap-2.5 text-left text-xs px-3 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:border-indigo-300 dark:hover:border-indigo-600 hover:bg-indigo-50/50 dark:hover:bg-indigo-500/5 transition-all"
                >
                  <span className="text-base flex-shrink-0">{s.icon}</span>
                  <span className="line-clamp-1">{s.text}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input area */}
        <div className="p-4 border-t border-gray-200 dark:border-slate-700/60 flex-shrink-0">
          <div className="flex gap-3 items-end">
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={handleTextareaChange}
                onKeyDown={handleKeyDown}
                placeholder="Ask about compliance, licenses, GST filing..."
                className="input resize-none w-full pr-4 py-3 min-h-[44px] max-h-[120px]"
                rows={1}
              />
            </div>
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              className="w-11 h-11 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl flex items-center justify-center transition-all flex-shrink-0 shadow-sm hover:shadow-indigo-500/25 hover:shadow-md"
            >
              <Send size={16} />
            </button>
          </div>
          <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-2 flex items-center gap-1">
            <Zap size={9} /> Press Enter to send • Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
};

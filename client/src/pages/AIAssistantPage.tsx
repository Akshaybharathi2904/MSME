import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, User, Sparkles, RefreshCw, Copy, Check, Zap, Mic, MicOff, Volume2, VolumeX, Globe } from 'lucide-react';
import { aiService } from '../services';
import { useLang } from '../context/LanguageContext';

interface Message { role: 'user' | 'assistant'; content: string; timestamp: Date; }

const SUGGESTIONS_EN = [
  { text: 'What GST compliances apply to my business?', icon: '📋' },
  { text: 'How do I renew my trade license?', icon: '🔄' },
  { text: 'What documents do I need for EPF registration?', icon: '📄' },
  { text: 'Explain GST filing deadlines', icon: '📅' },
  { text: 'What is FSSAI license and who needs it?', icon: '🏭' },
  { text: 'Show my overdue compliances', icon: '⚠️' },
];

const SUGGESTIONS_TA = [
  { text: 'என் வணிகத்திற்கு என்ன GST இணக்கங்கள் பொருந்தும்?', icon: '📋' },
  { text: 'வர்த்தக உரிமத்தை எவ்வாறு புதுப்பிப்பது?', icon: '🔄' },
  { text: 'EPF பதிவிற்கு என்ன ஆவணங்கள் தேவை?', icon: '📄' },
  { text: 'GST தாக்கல் காலக்கெடுவை விளக்கவும்', icon: '📅' },
  { text: 'FSSAI உரிமம் என்ன, யாருக்கு தேவை?', icon: '🏭' },
  { text: 'என் தாமதமான இணக்கங்களை காட்டு', icon: '⚠️' },
];

const formatMessage = (text: string) =>
  text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\*(.*?)\*/g, '<em>$1</em>').replace(/\n/g, '<br/>');

const TypingIndicator = () => (
  <div className="flex gap-3">
    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center flex-shrink-0">
      <Bot size={15} className="text-white" />
    </div>
    <div className="chat-bubble-ai flex items-center gap-1 px-4 py-3">
      {[0, 1, 2].map(i => (
        <div key={i} className="w-2 h-2 bg-gray-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
      ))}
    </div>
  </div>
);

// Browser Speech Recognition
const useSpeechRecognition = (lang: string) => {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const recognitionRef = useRef<any>(null);

  const start = (onResult: (text: string) => void) => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const rec = new SpeechRecognition();
    rec.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e: any) => {
      const text = e.results[0][0].transcript;
      setTranscript(text);
      onResult(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  };

  const stop = () => { recognitionRef.current?.stop(); setListening(false); };

  return { listening, transcript, start, stop };
};

const speak = (text: string, lang: string) => {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const plain = text.replace(/<[^>]+>/g, '').replace(/\*\*/g, '').replace(/\*/g, '');
  const utt = new SpeechSynthesisUtterance(plain);
  utt.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
  utt.rate = 0.9;
  window.speechSynthesis.speak(utt);
};

export const AIAssistantPage = () => {
  const { lang, setLang, t } = useLang();
  const [messages, setMessages] = useState<Message[]>([{
    role: 'assistant',
    content: lang === 'ta'
      ? 'வணக்கம்! நான் உங்கள் **MSME இணக்க உதவியாளர்**. GST, EPF, ESI, உரிமங்கள் மற்றும் ஆவணங்கள் பற்றி கேளுங்கள்.'
      : "Hello! I'm your **MSME Compliance Assistant**. Ask me about GST, EPF, ESI, licenses, documents, due dates, and your compliance status.",
    timestamp: new Date(),
  }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopy = (content: string, index: number) => {
    navigator.clipboard.writeText(content);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 1500);
  };
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { listening, start, stop } = useSpeechRecognition(lang);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const sendMessage = async (text?: string) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setMessages(prev => [...prev, { role: 'user', content: msg, timestamp: new Date() }]);
    setLoading(true);
    try {
      const { data } = await aiService.chat(msg, lang);
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply, timestamp: new Date() }]);
      if (voiceEnabled) speak(data.reply, lang);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.', timestamp: new Date() }]);
    } finally { setLoading(false); }
  };

  const handleVoice = () => {
    if (listening) { stop(); return; }
    start((text) => { setInput(text); setTimeout(() => sendMessage(text), 300); });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  const clearChat = () => {
    window.speechSynthesis?.cancel();
    setMessages([{
      role: 'assistant',
      content: lang === 'ta' ? 'அரட்டை அழிக்கப்பட்டது. எப்படி உதவலாம்?' : 'Chat cleared. How can I help you with compliance today?',
      timestamp: new Date(),
    }]);
  };

  const suggestions = lang === 'ta' ? SUGGESTIONS_TA : SUGGESTIONS_EN;
  const hasSpeechSupport = !!(window as any).SpeechRecognition || !!(window as any).webkitSpeechRecognition;

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4 flex-shrink-0">
        <div className="w-11 h-11 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
          <Bot size={20} className="text-white" />
        </div>
        <div className="flex-1">
          <h1 className="page-title">{t('aiTitle')}</h1>
          <div className="flex items-center gap-2 mt-0.5">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            <p className="text-xs text-gray-500 dark:text-slate-400">Powered by Gemini AI · MSME compliance expert</p>
          </div>
        </div>

        {/* Language toggle */}
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-slate-800 rounded-xl p-1">
          <Globe size={13} className="text-gray-400 ml-1" />
          {(['en', 'ta'] as const).map(l => (
            <button
              key={l}
              onClick={() => setLang(l)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                lang === l ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-gray-500 dark:text-slate-400'
              }`}
            >
              {l === 'en' ? 'EN' : 'தமிழ்'}
            </button>
          ))}
        </div>

        {/* Voice output toggle */}
        <button
          onClick={() => { setVoiceEnabled(!voiceEnabled); window.speechSynthesis?.cancel(); }}
          className={`p-2 rounded-xl transition-colors ${voiceEnabled ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400' : 'hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400'}`}
          title={voiceEnabled ? 'Disable voice response' : 'Enable voice response'}
        >
          {voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>

        <button onClick={clearChat} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors text-gray-400" title="Clear chat">
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Chat container */}
      <div className="flex-1 card overflow-hidden flex flex-col min-h-0">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-gray-50/50 dark:bg-slate-900/30">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-fade-in-up`}>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                msg.role === 'assistant' ? 'bg-gradient-to-br from-indigo-500 to-violet-600 shadow-md shadow-indigo-500/20' : 'bg-gray-200 dark:bg-slate-700'
              }`}>
                {msg.role === 'assistant' ? <Bot size={15} className="text-white" /> : <User size={15} className="text-gray-600 dark:text-slate-300" />}
              </div>
              <div className={`max-w-[80%] group ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                <div className={msg.role === 'assistant' ? 'chat-bubble-ai' : 'chat-bubble-user'}>
                  <p
                    className={`text-sm leading-relaxed ${msg.role === 'user' ? 'text-white' : 'text-gray-900 dark:text-slate-100'}`}
                    dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }}
                  />
                </div>
                <div className={`flex items-center gap-1.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <span className="text-[10px] text-gray-400 dark:text-slate-500">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {msg.role === 'assistant' && (
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                      <button
                        onClick={() => speak(msg.content, lang)}
                        className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-slate-800 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 transition-colors"
                        title="Read aloud"
                      >
                        <Volume2 size={11} />
                      </button>
                      <button
                        onClick={() => handleCopy(msg.content, i)}
                        className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-slate-800 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 transition-colors"
                        title="Copy answer"
                      >
                        {copiedIndex === i ? <Check size={11} className="text-green-500" /> : <Copy size={11} />}
                      </button>
                    </div>
                  )}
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
              {suggestions.map(s => (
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
          <div className="flex gap-2 items-end">
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={handleTextareaChange}
                onKeyDown={handleKeyDown}
                placeholder={t('typeMessage')}
                className="input resize-none w-full pr-4 py-3 min-h-[44px] max-h-[120px]"
                rows={1}
              />
            </div>

            {/* Voice input button */}
            {hasSpeechSupport && (
              <button
                onClick={handleVoice}
                className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all flex-shrink-0 ${
                  listening
                    ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse shadow-lg shadow-red-500/30'
                    : 'bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-600 dark:text-slate-400'
                }`}
                title={listening ? 'Stop listening' : `Speak in ${lang === 'ta' ? 'Tamil' : 'English'}`}
              >
                {listening ? <MicOff size={16} /> : <Mic size={16} />}
              </button>
            )}

            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              className="w-11 h-11 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl flex items-center justify-center transition-all flex-shrink-0 shadow-sm hover:shadow-indigo-500/25 hover:shadow-md"
            >
              <Send size={16} />
            </button>
          </div>
          <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-2 flex items-center gap-2">
            <span className="flex items-center gap-1"><Zap size={9} /> Enter to send</span>
            {hasSpeechSupport && <span className="flex items-center gap-1"><Mic size={9} /> {listening ? 'Listening...' : `Voice: ${lang === 'ta' ? 'Tamil' : 'English'}`}</span>}
          </p>
        </div>
      </div>
    </div>
  );
};

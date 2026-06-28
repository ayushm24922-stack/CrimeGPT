import React, { useState, useEffect, useRef } from 'react';
import api from '../utils/api';
import { MessageSquare, X, Send, Bot, User } from 'lucide-react';

export default function CaseChatbot({ caseId }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'model',
      text: 'Hello! I am your AI Legal Assistant. You can ask me questions about this case, relevant sections of the IPC or BNS, criminal procedures, investigation guidelines, or evidence collection standards.'
    }
  ]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!query.trim() || loading) return;

    const userText = query;
    setQuery('');
    setMessages((prev) => [...prev, { role: 'user', text: userText }]);
    setLoading(true);

    try {
      // Map message history to ChatRequest schema
      const historyPayload = messages.map((m) => ({
        role: m.role,
        text: m.text
      }));

      const response = await api.post('/api/ai/chat', {
        case_id: caseId,
        query: userText,
        history: historyPayload
      });

      setMessages((prev) => [
        ...prev,
        { role: 'model', text: response.data.response }
      ]);
    } catch (error) {
      console.error('Chat error:', error);
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: 'Sorry, I encountered an issue connecting to the AI helper. Please check your network or try again later.'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 print:hidden">
      {/* Floating Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-500 theme-text flex items-center justify-center shadow-xl shadow-blue-500/20 transition-all hover:scale-105 active:scale-95 cursor-pointer border border-blue-400/20"
        >
          <MessageSquare size={24} />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="w-[380px] sm:w-[400px] h-[500px] rounded-2xl glass-panel shadow-2xl flex flex-col overflow-hidden border border-slate-200 dark:border-white/10">
          {/* Header */}
          <div className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-white/10 px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Bot className="text-blue-400" size={20} />
              <div>
                <h4 className="font-bold text-sm text-white">AI Legal Assistant</h4>
                <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Active Case Context
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="theme-text-secondary hover:theme-text transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950/40">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex gap-3 max-w-[85%] ${
                  m.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs shrink-0 ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-blue-400 border border-blue-500/20'
                  }`}
                >
                  {m.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                </div>

                <div
                  className={`p-3 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-blue-600 theme-text rounded-tr-none'
                      : 'bg-slate-50 dark:bg-slate-900 theme-text-secondary border border-slate-200 dark:border-white/5 rounded-tl-none'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-3 max-w-[85%] mr-auto">
                <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-blue-400 border border-blue-500/20 flex items-center justify-center">
                  <Bot size={14} />
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 theme-text-secondary border border-slate-200 dark:border-white/5 rounded-tl-none flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick FAQ / Prompt suggestions */}
          {messages.length === 1 && (
            <div className="px-4 py-2 border-t border-slate-200 dark:border-white/5 bg-slate-950/20 flex gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
              <button
                onClick={() => setQuery('What BNS sections are relevant here?')}
                className="px-2.5 py-1 rounded bg-slate-850 hover:bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/5 text-[10px] theme-text-secondary transition cursor-pointer"
              >
                Explain BNS Sections
              </button>
              <button
                onClick={() => setQuery('What evidence should I collect next?')}
                className="px-2.5 py-1 rounded bg-slate-850 hover:bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/5 text-[10px] theme-text-secondary transition cursor-pointer"
              >
                Evidence Checklist
              </button>
            </div>
          )}

          {/* Form */}
          <form
            onSubmit={handleSend}
            className="p-3 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 flex gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask legal chatbot..."
              className="flex-grow px-3 py-2 rounded-lg glass-input text-xs text-white"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="w-8 h-8 rounded-lg bg-blue-600 hover:bg-blue-500 theme-text flex items-center justify-center transition disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

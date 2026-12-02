import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Bot,
  User,
  Sparkles,
  RotateCcw,
  AlertCircle,
  Database,
  Upload,
} from 'lucide-react';
import { useDataset } from '../hooks/useDataset';
import { SUGGESTED_CHAT_QUESTIONS } from '../services/mockData';

export function ChatbotPage({ onNavigate }) {
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef(null);

  const {
    datasetMeta,
    chatMessages,
    chatLoading,
    chatError,
    askChatbot,
    resetChat,
  } = useDataset();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inputValue.trim() || chatLoading) return;
    const text = inputValue;
    setInputValue('');
    await askChatbot(text);
  };

  const handleSuggestedClick = async (question) => {
    if (chatLoading) return;
    await askChatbot(question);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-8.5rem)] min-h-[540px]">
      {/* Left Panel: Dataset Context & Suggested Questions */}
      <aside className="lg:col-span-1 flex flex-col gap-4 order-2 lg:order-1">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-card">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-2">
            <Database className="w-4 h-4 text-indigo-600" />
            <span>Chat Context</span>
          </div>
          {datasetMeta ? (
            <div className="space-y-2">
              <p className="text-xs text-slate-600 leading-relaxed">
                Answering using your active dataset:
              </p>
              <div className="p-2.5 rounded-lg bg-indigo-50/70 border border-indigo-100">
                <p className="text-xs font-semibold text-indigo-950 truncate" title={datasetMeta.filename}>
                  {datasetMeta.filename}
                </p>
                <p className="text-[11px] text-indigo-700 mt-0.5">
                  ID: <code className="font-mono">{datasetMeta.dataset_id}</code>
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-600 leading-relaxed">
                No dataset uploaded yet. I can answer general small-business questions, or you can
                upload data for tailored insights.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('analyzer')}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Dataset
              </button>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-card flex-1 overflow-y-auto">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-3">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Suggested Questions</span>
          </div>
          <div className="space-y-2">
            {SUGGESTED_CHAT_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                disabled={chatLoading}
                onClick={() => handleSuggestedClick(question)}
                className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-800 text-xs font-medium text-slate-700 transition-colors disabled:opacity-50"
              >
                {question}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Chat Container */}
      <section className="lg:col-span-3 bg-white rounded-xl border border-slate-200 shadow-card flex flex-col overflow-hidden order-1 lg:order-2">
        {/* Chat Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">AI Business Advisor</h2>
              <p className="text-[11px] text-slate-500">
                {datasetMeta
                  ? `Connected to ${datasetMeta.filename}`
                  : 'General small-business mode'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={resetChat}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
            title="Clear chat history"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Chat
          </button>
        </div>

        {/* Message History */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {chatMessages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    isUser
                      ? 'bg-slate-900 text-white'
                      : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div className={`max-w-[82%] space-y-2 ${isUser ? 'items-end flex flex-col' : ''}`}>
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-indigo-600 text-white rounded-tr-sm'
                        : 'bg-slate-100 text-slate-800 rounded-tl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.content}</p>
                  </div>

                  {/* Follow-up suggestions from API response */}
                  {!isUser && msg.suggestions && msg.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.suggestions.map((sug, idx) => (
                        <button
                          key={`${msg.id}-sug-${idx}`}
                          type="button"
                          disabled={chatLoading}
                          onClick={() => handleSuggestedClick(sug)}
                          className="px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-[11px] font-medium text-slate-600 hover:text-indigo-700 transition-colors disabled:opacity-50"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Loading Indicator */}
          {chatLoading && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-3 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" />
                <span
                  className="w-2 h-2 rounded-full bg-slate-400 animate-bounce"
                  style={{ animationDelay: '150ms' }}
                />
                <span
                  className="w-2 h-2 rounded-full bg-slate-400 animate-bounce"
                  style={{ animationDelay: '300ms' }}
                />
              </div>
            </div>
          )}

          {/* Error Notice */}
          {chatError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{chatError}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="p-3 sm:p-4 border-t border-slate-200 bg-white">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={
                datasetMeta
                  ? `Ask a question about ${datasetMeta.filename}...`
                  : 'Ask a small business question (or upload data first)...'
              }
              disabled={chatLoading}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || chatLoading}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

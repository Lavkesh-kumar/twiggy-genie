import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Bot, User, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ToolCallTrace from './ToolCallTrace';
import { API_BASE, getToken } from '../lib/api';

const SUGGESTIONS = [
  'Show me veg restaurants in my city',
  'Order something spicy under ₹300',
  'I want jain food for lunch',
  'Find chicken biryani near me',
];

export default function ChatWindow({ onCartUpdate, initialPrompt = '', onInitialPromptUsed }) {
  const [messages, setMessages] = useState([{
    id: '0', role: 'assistant',
    content: "Hi! I'm **Genie** 🧞, your Twiggy food assistant. Tell me what you'd like to eat and I'll find it, add it to your cart, and place your order. What are you craving?",
  }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const handledPrompt = useRef('');

  const scrollToBottom = useCallback(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), []);
  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  async function sendMessage(text) {
    if (!text.trim() || loading) return;

    const token = getToken();
    if (!token) {
      setMessages(prev => [...prev, { id: String(Date.now()), role: 'assistant', content: 'Please log in first to use Genie.' }]);
      return;
    }

    const history = messages.map(m => ({ role: m.role, content: m.content }));
    setMessages(prev => [...prev, { id: String(Date.now()), role: 'user', content: text }]);
    setInput('');
    setLoading(true);

    const assistantId = String(Date.now() + 1);
    setMessages(prev => [...prev, { id: assistantId, role: 'assistant', content: '', streaming: true, toolCalls: [] }]);

    try {
      const res = await fetch(`${API_BASE}/agent/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: text, history }),
      });
      if (!res.ok || !res.body) {
        const response = await res.json().catch(() => null);
        throw new Error(response?.error || `Agent error: ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') continue;
          try {
            const ev = JSON.parse(data);
            if (ev.type === 'text' && ev.content) {
              setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: m.content + ev.content } : m));
            } else if (ev.type === 'tool_call' && ev.tool) {
              setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, toolCalls: [...(m.toolCalls || []), ev.tool] } : m));
            } else if (ev.type === 'tool_result') {
              setMessages(prev => prev.map(m => m.id === assistantId
                ? { ...m, toolCalls: (m.toolCalls || []).map(tc => tc.id === ev.tool_id ? { ...tc, result: ev.result, status: ev.status || 'done' } : tc) }
                : m));
              onCartUpdate?.();
            }
          } catch {}
        }
      }
      setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, streaming: false } : m));
    } catch (err) {
      setMessages(prev => prev.map(m => m.id === assistantId
        ? { ...m, content: `Sorry, something went wrong: ${err.message}`, streaming: false } : m));
    } finally {
      setLoading(false);
      onCartUpdate?.();
    }
  }

  useEffect(() => {
    if (!initialPrompt || handledPrompt.current === initialPrompt) return;
    handledPrompt.current = initialPrompt;
    sendMessage(initialPrompt);
    onInitialPromptUsed?.();
  }, [initialPrompt]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto scrollbar-hide space-y-4 p-4">
        {messages.map(msg => (
          <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white ${msg.role === 'assistant' ? 'bg-brand-500' : 'bg-gray-700'}`}>
              {msg.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
            </div>
            <div className="max-w-[80%] flex flex-col gap-1">
              <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${msg.role === 'user' ? 'bg-brand-500 text-white rounded-tr-sm' : 'bg-gray-800 text-gray-100 rounded-tl-sm'}`}>
                {msg.role === 'assistant'
                  ? (
                    <ReactMarkdown
                      className="prose prose-invert prose-sm max-w-none break-words"
                      remarkPlugins={[remarkGfm]}
                      components={{
                        table: ({ node, ...props }) => (
                          <div className="max-w-full overflow-x-auto">
                            <table {...props} />
                          </div>
                        ),
                      }}
                    >
                      {msg.content || (msg.streaming ? '' : '…')}
                    </ReactMarkdown>
                  )
                  : msg.content}
                {msg.streaming && <span className="inline-block w-2 h-4 bg-brand-400 ml-1 animate-pulse rounded-sm" />}
              </div>
              {msg.toolCalls?.length > 0 && <ToolCallTrace calls={msg.toolCalls} />}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {messages.length === 1 && (
        <div className="px-4 pb-2 flex flex-wrap gap-2">
          {SUGGESTIONS.map(s => (
            <button key={s} onClick={() => sendMessage(s)}
              className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-full border border-gray-700 transition-colors">
              {s}
            </button>
          ))}
        </div>
      )}

      <div className="p-4 border-t border-gray-800">
        <div className="flex gap-2 items-center bg-gray-800 rounded-xl px-4 py-2 focus-within:ring-2 focus-within:ring-brand-500">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
            placeholder="What would you like to eat?"
            disabled={loading}
            className="flex-1 bg-transparent text-white placeholder-gray-500 text-sm focus:outline-none"
          />
          <button onClick={() => sendMessage(input)} disabled={loading || !input.trim()} className="text-brand-400 hover:text-brand-300 disabled:text-gray-600">
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}

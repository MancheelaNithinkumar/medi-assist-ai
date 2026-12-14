import React, { useState, useRef, useEffect } from 'react';
import DashboardLayout from '../components/common/DashboardLayout';
import api from '../services/api';
import { Send, Copy, Check, Plus } from 'lucide-react';

interface Source {
  content: string;
  source: string;
  page: number;
  heading?: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
}

interface ConversationItem {
  conversation_id: string;
  updated_at: string;
  last_message: string;
}

const WELCOME_MSG: Message = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Hello! I am your MediAssist AI Assistant. Ask me about medication details, dosing schedules, drug or food interactions, or side effects.',
};

const AIChat: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MSG]);
  const [input, setInput] = useState<string>('');
  const [generating, setGenerating] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeConvoId, setActiveConvoId] = useState<string>('');
  const [conversationsList, setConversationsList] = useState<ConversationItem[]>([]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const suggestions = [
    'What are the common side effects of Metformin?',
    'How should I take Amoxicillin?',
    'Is Lisinopril safe with Ibuprofen?',
    'Can you explain food interactions for Statins?',
  ];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, generating]);

  const fetchConversationsList = async () => {
    try {
      const res = await api.get('/ai/conversations');
      setConversationsList(res.data);
    } catch (err) {
      console.error('Failed to load conversations list', err);
    }
  };

  useEffect(() => {
    fetchConversationsList();
    const savedConvoId = localStorage.getItem('mediassist_active_convo_id');
    if (savedConvoId) {
      setActiveConvoId(savedConvoId);
      loadConversationHistory(savedConvoId);
    } else {
      startNewConversation();
    }
  }, []);

  const startNewConversation = () => {
    const newId = `convo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    setActiveConvoId(newId);
    localStorage.setItem('mediassist_active_convo_id', newId);
    setMessages([WELCOME_MSG]);
  };

  const loadConversationHistory = async (convoId: string) => {
    try {
      setGenerating(true);
      const res = await api.get(`/ai/conversations/${convoId}`);
      if (res.data && res.data.messages) {
        const loadedMessages: Message[] = res.data.messages.map((m: any, idx: number) => ({
          id: `msg-history-${idx}`,
          role: m.role,
          content: m.content,
        }));
        setMessages([WELCOME_MSG, ...loadedMessages]);
      }
    } catch {
      setMessages([WELCOME_MSG]);
    } finally {
      setGenerating(false);
    }
  };

  const selectConversation = (convoId: string) => {
    if (convoId === activeConvoId) return;
    setActiveConvoId(convoId);
    localStorage.setItem('mediassist_active_convo_id', convoId);
    loadConversationHistory(convoId);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || generating) return;

    const userMessageId = `msg-user-${Date.now()}`;
    const assistantMessageId = `msg-ai-${Date.now()}`;

    const newMessages: Message[] = [
      ...messages,
      { id: userMessageId, role: 'user', content: textToSend },
    ];
    setMessages(newMessages);
    setInput('');
    setGenerating(true);

    const historyPayload = newMessages
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [
      ...prev,
      { id: assistantMessageId, role: 'assistant', content: '', sources: [] },
    ]);

    try {
      const token = localStorage.getItem('mediassist_token');
      const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${apiBase}/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          prompt: textToSend,
          history: historyPayload.slice(0, -1),
          conversation_id: activeConvoId,
        }),
      });

      if (!response.ok) throw new Error('Failed to connect to AI stream');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder('utf-8');
      if (!reader) throw new Error('No readable stream');

      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data:')) continue;
          const dataStr = trimmed.slice(5).trim();
          if (dataStr === '[DONE]') continue;

          try {
            const parsed = JSON.parse(dataStr);
            if (parsed.event === 'token' && parsed.data) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMessageId
                    ? { ...m, content: m.content + parsed.data }
                    : m
                )
              );
            } else if (parsed.event === 'context' && parsed.data) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMessageId ? { ...m, sources: parsed.data } : m
                )
              );
            } else if (parsed.event === 'error') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMessageId
                    ? { ...m, content: `Error: ${parsed.data || 'Failed to generate response.'}` }
                    : m
                )
              );
            }
          } catch {
            // ignore partial JSON chunks
          }
        }
      }
      fetchConversationsList();
    } catch (err) {
      console.error(err);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMessageId
            ? { ...m, content: 'Unable to reach the AI assistant right now. Please try again.' }
            : m
        )
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-8rem)]">
        {/* Conversation History Sidebar */}
        <aside className="hidden lg:flex lg:w-60 flex-col bg-[#F8F9FB] border border-[#EAEAEA] rounded-lg p-3 shrink-0">
          <button
            type="button"
            onClick={startNewConversation}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-white border border-[#EAEAEA] hover:bg-[#F5F5F5] text-xs font-medium text-[#171717] transition-colors cursor-pointer mb-3"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Chat</span>
          </button>

          <div className="flex-1 overflow-y-auto space-y-1">
            {conversationsList.map((c) => (
              <button
                key={c.conversation_id}
                type="button"
                onClick={() => selectConversation(c.conversation_id)}
                className={`w-full text-left px-2.5 py-2 rounded-md text-xs truncate transition-colors cursor-pointer ${
                  c.conversation_id === activeConvoId
                    ? 'bg-white border border-[#EAEAEA] text-[#171717] font-medium'
                    : 'text-[#737373] hover:text-[#171717] hover:bg-[#F5F5F5]'
                }`}
              >
                {c.last_message || 'Conversation'}
              </button>
            ))}
          </div>
        </aside>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-white border border-[#EAEAEA] rounded-lg overflow-hidden min-w-0">
          <div className="px-5 py-3.5 border-b border-[#EAEAEA] flex items-center justify-between">
            <div>
              <h1 className="text-sm font-semibold text-[#171717]">AI Medication Assistant</h1>
              <p className="text-xs text-[#737373]">Ask about dosages, interactions, and safety</p>
            </div>
            <button
              type="button"
              onClick={startNewConversation}
              className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#EAEAEA] text-xs font-medium text-[#171717]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-lg px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-[#F8F9FB] border border-[#EAEAEA] text-[#171717]'
                  }`}
                >
                  {msg.content || (generating && msg.role === 'assistant' ? 'Thinking...' : '')}
                </div>

                {msg.role === 'assistant' && msg.content && msg.id !== 'welcome' && (
                  <button
                    type="button"
                    onClick={() => handleCopy(msg.content, msg.id)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#737373] hover:text-[#171717] cursor-pointer"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="w-3 h-3 text-[#0F766E]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Suggestions */}
          {messages.length === 1 && (
            <div className="px-5 pb-3 flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSend(s)}
                  className="px-3 py-1.5 rounded-md bg-[#F8F9FB] border border-[#EAEAEA] hover:bg-[#F5F5F5] text-xs text-[#525252] transition-colors cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="p-3 border-t border-[#EAEAEA] bg-[#F8F9FB] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question about your medications..."
              disabled={generating}
              className="flex-1 px-3 py-2 rounded-md bg-white border border-[#EAEAEA] text-sm text-[#171717] placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
            />
            <button
              type="submit"
              disabled={generating || !input.trim()}
              aria-label="Send message"
              className="p-2 rounded-md bg-[#0F766E] hover:bg-[#115E59] text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AIChat;

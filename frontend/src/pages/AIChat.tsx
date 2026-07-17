import React, { useState, useRef, useEffect } from 'react';
import DashboardLayout from '../components/common/DashboardLayout';
import api from '../services/api';
import { 
  Send, 
  Bot, 
  User as UserIcon, 
  Copy, 
  RefreshCw, 
  Sparkles, 
  ChevronRight,
  FileText,
  Check,
  Plus,
  MessageSquare
} from 'lucide-react';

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

const AIChat: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Hello! I am your **MediAssist AI Assistant**. You can ask me about medication details, dosing schedules, drug/food interactions, or side effects.\n\n*Please note: I only focus on medicines and health routine information.*",
    }
  ]);
  const [input, setInput] = useState<string>('');
  const [generating, setGenerating] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeConvoId, setActiveConvoId] = useState<string>('');
  const [conversationsList, setConversationsList] = useState<ConversationItem[]>([]);
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Suggestions dispatches
  const suggestions = [
    "What are the common side effects of Metformin?",
    "How should I take Amoxicillin?",
    "Is Lisinopril safe with Ibuprofen?",
    "Can you explain food interactions for Statins?"
  ];

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, generating]);

  // Load conversations list and initialize conversation ID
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
    
    // Check local storage for active convo ID, otherwise start a new one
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
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: "Hello! I am your **MediAssist AI Assistant**. You can ask me about medication details, dosing schedules, drug/food interactions, or side effects.\n\n*Please note: I only focus on medicines and health routine information.*",
      }
    ]);
  };

  const loadConversationHistory = async (convoId: string) => {
    try {
      setGenerating(true);
      const res = await api.get(`/ai/conversations/${convoId}`);
      if (res.data && res.data.messages) {
        const loadedMessages: Message[] = res.data.messages.map((m: any, idx: number) => ({
          id: `msg-history-${idx}`,
          role: m.role,
          content: m.content
        }));
        setMessages([
          {
            id: 'welcome',
            role: 'assistant',
            content: "Hello! I am your **MediAssist AI Assistant**. You can ask me about medication details, dosing schedules, drug/food interactions, or side effects.\n\n*Please note: I only focus on medicines and health routine information.*",
          },
          ...loadedMessages
        ]);
      }
    } catch (err) {
      console.error('Failed to load conversation history', err);
      // If conversation doesn't exist on server yet, that is fine (it is new)
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: "Hello! I am your **MediAssist AI Assistant**. You can ask me about medication details, dosing schedules, drug/food interactions, or side effects.\n\n*Please note: I only focus on medicines and health routine information.*",
        }
      ]);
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
    
    // Add user message
    const newMessages: Message[] = [
      ...messages,
      { id: userMessageId, role: 'user', content: textToSend }
    ];
    setMessages(newMessages);
    setInput('');
    setGenerating(true);

    // Prepare history payload (excluding welcome)
    const historyPayload = newMessages
      .filter(m => m.id !== 'welcome')
      .map(m => ({ role: m.role, content: m.content }));

    // Setup placeholder AI message
    setMessages(prev => [
      ...prev,
      { id: assistantMessageId, role: 'assistant', content: '', sources: [] }
    ]);

    try {
      const token = localStorage.getItem('mediassist_token');
      const response = await fetch('http://localhost:8000/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          prompt: textToSend,
          history: historyPayload.slice(0, -1), // Exclude the user message we just sent as it's the prompt
          conversation_id: activeConvoId
        })
      });

      if (!response.body) {
        throw new Error('ReadableStream not supported.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let done = false;
      let streamedResponse = '';
      let retrievedSources: Source[] = [];

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          
          // Split SSE data packets
          const lines = chunk.split('\n');
          for (const line of lines) {
            const cleanLine = line.trim();
            if (cleanLine.startsWith('data: ')) {
              const content = cleanLine.substring(6).trim();
              if (content === '[DONE]') {
                done = true;
                break;
              }
              
              try {
                const parsed = JSON.parse(content);
                if (parsed.event === 'context') {
                  retrievedSources = parsed.data;
                } else if (parsed.event === 'token') {
                  streamedResponse += parsed.data;
                  // Update message state live
                  setMessages(prev => 
                    prev.map(m => 
                      m.id === assistantMessageId 
                        ? { ...m, content: streamedResponse, sources: retrievedSources }
                        : m
                    )
                  );
                } else if (parsed.event === 'error') {
                  streamedResponse = `[Error]: ${parsed.data}`;
                  done = true;
                }
              } catch (e) {
                // Ignore incomplete JSON buffers
              }
            }
          }
        }
      }
      
      // Refresh the history sidebar list
      await fetchConversationsList();
    } catch (err: any) {
      console.error(err);
      setMessages(prev => 
        prev.map(m => 
          m.id === assistantMessageId 
            ? { ...m, content: 'Connection error. Please verify the backend is running.' }
            : m
        )
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerate = (index: number) => {
    // Find last user message before the target index
    const messageToRegen = messages[index - 1];
    if (messageToRegen && messageToRegen.role === 'user') {
      // Slice messages up to the user query
      setMessages(messages.slice(0, index));
      handleSend(messageToRegen.content);
    }
  };

  const parseMarkdown = (text: string) => {
    // Basic bold parser: **text**
    let formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    // Basic italic parser: *text*
    formatted = formatted.replace(/\*(.*?)\*/g, '<em>$1</em>');
    // Bullet points: \n- or \n*
    formatted = formatted.replace(/\n\s*-\s*(.*?)/g, '<br/>• $1');
    // Line breaks
    formatted = formatted.replace(/\n/g, '<br/>');
    return <span dangerouslySetInnerHTML={{ __html: formatted }} />;
  };

  return (
    <DashboardLayout>
      <div className="flex h-[calc(100vh-140px)] gap-6">
        
        {/* Left Sidebar for Conversations History */}
        <div className="w-80 hidden md:flex flex-col glass-panel rounded-3xl overflow-hidden shadow-xl border border-slate-800 bg-slate-900/10">
          <div className="p-4 sm:p-5 border-b border-slate-800/80 bg-slate-900/50 flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-teal-400" />
              <span>Chat History</span>
            </h3>
            <button
              onClick={startNewConversation}
              className="p-1.5 bg-slate-900 border border-slate-800 rounded-xl text-[10px] uppercase font-bold tracking-wider text-teal-400 hover:bg-slate-800 hover:text-teal-300 flex items-center gap-1 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>New</span>
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {conversationsList.map((convo) => (
              <button
                key={convo.conversation_id}
                onClick={() => selectConversation(convo.conversation_id)}
                className={`w-full p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 group relative overflow-hidden
                  ${activeConvoId === convo.conversation_id
                    ? 'bg-slate-900/80 border-teal-500/30 text-teal-400 shadow-lg'
                    : 'bg-slate-900/30 border-slate-850 text-slate-400 hover:border-slate-800 hover:bg-slate-900/50 hover:text-slate-200'
                  }
                `}
              >
                {activeConvoId === convo.conversation_id && (
                  <div className="absolute top-0 left-0 bottom-0 w-1 bg-gradient-to-b from-teal-400 to-emerald-400" />
                )}
                <div className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">
                  {new Date(convo.updated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </div>
                <div className="text-xs font-semibold truncate max-w-full leading-normal">
                  {convo.last_message || 'New Chat Session'}
                </div>
              </button>
            ))}
            {conversationsList.length === 0 && (
              <div className="text-center text-xs text-slate-650 mt-10">
                No past sessions saved. Start chatting!
              </div>
            )}
          </div>
        </div>

        {/* Main Chat Interface */}
        <div className="flex-1 flex flex-col justify-between glass-panel rounded-3xl overflow-hidden shadow-xl border border-slate-800">
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-900/50 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-500 to-emerald-400 flex items-center justify-center shadow-lg shadow-teal-500/10">
              <Bot className="w-5 h-5 text-slate-950 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="font-bold text-slate-200">AI Medical Assistant</h2>
              <span className="text-[10px] text-teal-400 font-semibold uppercase tracking-wider">Retrieval-Augmented Generation (RAG)</span>
            </div>
          </div>

          {/* Messages list */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {messages.map((msg, index) => (
              <div 
                key={msg.id}
                className={`flex gap-4 max-w-3xl ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
              >
                {/* Avatar */}
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 border ${msg.role === 'user' ? 'bg-slate-800 border-slate-700' : 'bg-teal-500/10 border-teal-500/20'}`}>
                  {msg.role === 'user' ? (
                    <UserIcon className="w-4 h-4 text-slate-300" />
                  ) : (
                    <Bot className="w-4 h-4 text-teal-400" />
                  )}
                </div>

                {/* Message bubble */}
                <div className="space-y-3 flex-1 min-w-0">
                  <div className={`p-4 rounded-2xl text-sm leading-relaxed text-slate-200 ${msg.role === 'user' ? 'bg-slate-800 rounded-tr-none' : 'bg-slate-900 rounded-tl-none border border-slate-850'}`}>
                    {parseMarkdown(msg.content)}
                  </div>

                  {/* RAG Sources references */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                        <FileText className="w-3 h-3" />
                        <span>Sources:</span>
                      </span>
                      {msg.sources.map((src, i) => (
                        <span 
                          key={i}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-400"
                          title={src.content}
                        >
                          {src.source}{src.heading ? ` - ${src.heading}` : ` (p. ${src.page})`}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Actions (Copy/Regen) */}
                  {msg.role === 'assistant' && msg.id !== 'welcome' && (
                    <div className="flex items-center gap-3 text-slate-500 text-xs pl-1">
                      <button
                        onClick={() => handleCopy(msg.content, msg.id)}
                        className="hover:text-slate-300 flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => handleRegenerate(index)}
                        disabled={generating}
                        className="hover:text-slate-300 flex items-center gap-1 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Regenerate</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {/* Generating Loading State */}
            {generating && messages[messages.length - 1].content === '' && (
              <div className="flex gap-4 max-w-3xl">
                <div className="w-9 h-9 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-teal-400 animate-pulse" />
                </div>
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-850 rounded-tl-none flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-600 animate-bounce"></span>
                  <span className="w-2 h-2 rounded-full bg-slate-600 animate-bounce delay-150"></span>
                  <span className="w-2 h-2 rounded-full bg-slate-600 animate-bounce delay-300"></span>
                </div>
              </div>
            )}
            
            <div ref={chatEndRef} />
          </div>

          {/* Form and Prompt inputs */}
          <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-900/30 space-y-4">
            
            {/* Suggested prompts list (render only if chat is small) */}
            {messages.length === 1 && (
              <div className="space-y-2">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                  <span>Suggested Prompts</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {suggestions.map((s, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSend(s)}
                      className="text-left px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 hover:border-teal-500/30 hover:text-teal-400 transition-all flex items-center justify-between group cursor-pointer"
                    >
                      <span className="truncate pr-2">{s}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input elements */}
            <form 
              onSubmit={(e) => { e.preventDefault(); handleSend(input); }}
              className="flex gap-2.5 items-center bg-slate-950 p-1.5 rounded-2xl border border-slate-800 focus-within:border-teal-500 transition-colors"
            >
              <input
                type="text"
                placeholder="Ask your medication assistant..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={generating}
                className="w-full bg-transparent border-none text-slate-200 placeholder-slate-600 focus:outline-none text-sm px-3.5"
              />
              <button
                type="submit"
                disabled={!input.trim() || generating}
                className="p-3 bg-gradient-to-tr from-teal-500 to-emerald-400 hover:shadow-teal-500/20 shadow-md rounded-xl text-slate-950 transition-all cursor-pointer disabled:opacity-40 disabled:shadow-none"
              >
                <Send className="w-4 h-4 stroke-[2.5]" />
              </button>
            </form>
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default AIChat;

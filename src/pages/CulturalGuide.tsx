import React, { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { CulturalEntry, ChatMessage } from '../types';
import { GoogleGenAI } from '@google/genai';
import { motion, AnimatePresence } from 'motion/react';
import { Book, Utensils, Languages, Info, Sparkles, Send, X, Bot, User, Loader2 } from 'lucide-react';

const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({ apiKey: GEMINI_KEY });

export default function CulturalGuide() {
  const [entries, setEntries] = useState<CulturalEntry[]>([]);
  const [activeTab, setActiveTab] = useState<'Tradition' | 'Food' | 'Language' | 'Etiquette'>('Tradition');
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      const snap = await getDocs(collection(db, 'culturalGuide'));
      setEntries(snap.docs.map(doc => doc.data() as CulturalEntry));
      setLoading(false);
    }
    fetchData();
  }, []);

  const tabs = [
    { id: 'Tradition', icon: Book, label: 'Tradition' },
    { id: 'Food', icon: Utensils, label: 'Food' },
    { id: 'Language', icon: Languages, label: 'Language' },
    { id: 'Etiquette', icon: Info, label: 'Etiquette' },
  ];

  const filteredEntries = entries.filter(e => e.category === activeTab);

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20">
      <header className="text-center space-y-6">
        <div className="inline-flex items-center gap-2 bg-white/40 text-[#F9A825] px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-white/40 shadow-sm">
          <Sparkles className="w-3 h-3" /> Cultural Wisdom
        </div>
        <h1 className="text-4xl md:text-6xl font-sans font-black text-slate-800 tracking-tight leading-tight">
          Explore the Soul of <span className="text-[#2E7D32]">Karnataka</span>
        </h1>
        <p className="text-slate-500 font-medium max-w-xl mx-auto text-lg leading-relaxed">
          Deepen your travel experience by understanding the rich heritage, culinary secrets, and local customs of our villages.
        </p>
      </header>

      {/* Custom Tabs */}
      <div className="flex flex-wrap justify-center gap-2 p-2 frosted-glass rounded-[2rem] sticky top-4 z-30 border-white/40">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all ${
              activeTab === tab.id 
                ? 'bg-[#2E7D32] text-white shadow-lg shadow-[#2E7D32]/20' 
                : 'text-[#8E9299] hover:bg-[#FAFAF5] hover:text-[#2E7D32]'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <motion.div 
        layout
        className="grid grid-cols-1 md:grid-cols-2 gap-6"
      >
        <AnimatePresence mode="popLayout">
          {filteredEntries.map((e) => (
            <motion.div
              key={e.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="frosted-glass rounded-[40px] p-8 space-y-4 group hover:border-white transition-all duration-500 hover:shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#F9A825] bg-white/40 border border-white/20 px-3 py-1.5 rounded-lg shadow-sm">
                  {e.region}
                </span>
                <div className="w-12 h-12 rounded-2xl frosted-glass flex items-center justify-center text-[#2E7D32] border-white/40">
                   {activeTab === 'Food' ? <Utensils className="w-6 h-6"/> : <Book className="w-6 h-6"/>}
                </div>
              </div>
              <h3 className="text-2xl font-black text-slate-800 group-hover:text-[#2E7D32] transition-colors font-sans">{e.title}</h3>
              <p className="text-slate-500 font-medium leading-relaxed italic text-lg line-clamp-4">"{e.content}"</p>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>

      {/* Floating AI FAQ */}
      <div className="fixed bottom-8 right-8 z-50">
        <button 
          onClick={() => setIsAiOpen(true)}
          className="w-16 h-16 bg-[#F9A825] text-white rounded-2xl shadow-xl shadow-[#F9A825]/40 flex items-center justify-center hover:scale-110 active:scale-95 transition-all group overflow-hidden"
        >
          <div className="absolute inset-0 bg-white/20 translate-x-full group-hover:translate-x-0 transition-transform skew-x-12" />
          <Sparkles className="w-8 h-8 relative z-10" />
        </button>
      </div>

      <AnimatePresence>
        {isAiOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAiOpen(false)}
              className="absolute inset-0 bg-[#000000]/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.95 }}
              className="relative w-full max-w-xl frosted-glass-deep border-white/40 rounded-[40px] shadow-2xl overflow-hidden flex flex-col h-[80vh]"
            >
              <AiChat onX={() => setIsAiOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AiChat({ onX }: { onX: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        config: {
          systemInstruction: "You are a cultural expert for rural Karnataka, India. Answer questions about traditions, food, language, and customs. Be warm, respectful, and use local analogies where possible. Keep answers under 100 words."
        },
        contents: [
          ...messages.map(m => ({ role: m.role, parts: [{ text: m.text }] })),
          { role: 'user', parts: [{ text: input }] }
        ]
      });
      const botMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: 'model', text: response.text, timestamp: Date.now() };
      setMessages(prev => [...prev, botMsg]);
    } catch (e) {
      setMessages(prev => [...prev, { id: 'err', role: 'model', text: "Namaskara! I'm resting my voice. Try again in a bit?", timestamp: Date.now() }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-8 bg-slate-900 shadow-xl text-white flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center border border-white/20">
            <Bot className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-2xl font-black font-sans tracking-tight leading-tight">Cultural AI</h3>
            <p className="text-[10px] text-blue-400 font-black tracking-[0.2em] uppercase">Grama Heritage Expert</p>
          </div>
        </div>
        <button onClick={onX} className="p-2 hover:bg-white/10 rounded-full transition-colors border border-white/10">
          <X className="w-6 h-6" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-8 bg-white/20 backdrop-blur-3xl">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-60">
             <Bot className="w-20 h-20 text-[#2E7D32] animate-pulse" />
             <p className="font-sans font-extrabold text-xl text-slate-800">Ask about Karnataka's secrets!</p>
             <div className="flex flex-wrap justify-center gap-3 max-w-sm">
                {["What is Ragi Mudde?", "How to greet elders?", "Ugadi significance"].map(q => (
                  <button 
                    key={q} 
                    onClick={() => { setInput(q); }}
                    className="text-[11px] uppercase tracking-[0.15em] bg-white/60 border border-white rounded-2xl px-5 py-2.5 font-black text-[#2E7D32] hover:bg-[#2E7D32] hover:text-white transition-all transform hover:-translate-y-1 shadow-sm"
                  >
                    {q}
                  </button>
                ))}
             </div>
          </div>
        )}
        {messages.map(m => (
          <div key={m.id} className={`flex gap-4 ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
            <div className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center shadow-lg ${m.role === 'user' ? 'bg-[#2E7D32]' : 'bg-[#F9A825]'}`}>
              {m.role === 'user' ? <User className="w-6 h-6 text-white" /> : <Bot className="w-6 h-6 text-white" />}
            </div>
            <div className={`p-5 rounded-3xl text-base leading-relaxed shadow-lg ${
              m.role === 'user' 
                ? 'bg-[#2E7D32] text-white rounded-tr-none' 
                : 'bg-white/80 border border-white/40 text-slate-800 rounded-tl-none'
            }`}>
              {m.text}
            </div>
          </div>
        ))}
      </div>

      <div className="p-8 bg-white/40 border-t border-white/20 backdrop-blur-md">
        <div className="flex gap-4">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask a question..."
            className="flex-1 frosted-glass border-white/40 rounded-[24px] px-8 py-5 text-lg font-bold outline-none focus:ring-8 focus:ring-[#2E7D32]/5 placeholder:text-slate-400 text-slate-800"
          />
          <button
            onClick={handleSend}
            disabled={isTyping}
            className="w-16 h-16 bg-slate-900 text-white rounded-2xl flex items-center justify-center hover:bg-[#2E7D32] disabled:opacity-50 transition-all transform hover:scale-105 active:scale-95 shadow-xl shrink-0"
          >
            {isTyping ? <Loader2 className="w-8 h-8 animate-spin" /> : <Send className="w-8 h-8" />}
          </button>
        </div>
      </div>
    </div>
  );
}

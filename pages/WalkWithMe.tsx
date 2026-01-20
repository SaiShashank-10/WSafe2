import React, { useState, useEffect, useRef } from 'react';
import { AppMode } from '../types';
import { ChevronLeft, Send, Mic, Shield, Navigation, AlertTriangle } from 'lucide-react';
import { getCompanionResponse } from '../services/geminiService';

interface WalkWithMeProps {
  goBack: () => void;
  setAppMode: (mode: AppMode) => void;
}

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export const WalkWithMe: React.FC<WalkWithMeProps> = ({ goBack, setAppMode }) => {
  const [messages, setMessages] = useState<Message[]>([
      { id: '1', role: 'model', text: "I'm watching over you. Where are we heading?" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [safetyTimer, setSafetyTimer] = useState(120); // 2 minutes check-in
  const [showCheckIn, setShowCheckIn] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Safety Timer Logic
  useEffect(() => {
    if (showCheckIn) return;
    
    const timer = setInterval(() => {
        setSafetyTimer(prev => {
            if (prev <= 1) {
                setShowCheckIn(true);
                return 0;
            }
            return prev - 1;
        });
    }, 1000);

    return () => clearInterval(timer);
  }, [showCheckIn]);

  useEffect(() => {
      if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
  }, [messages]);

  const handleSend = async () => {
      if (!input.trim()) return;
      
      const userText = input;
      const newMsg: Message = { id: Date.now().toString(), role: 'user', text: userText };
      
      setMessages(prev => [...prev, newMsg]);
      setInput('');
      setLoading(true);
      
      // Reset safety timer on user interaction
      setSafetyTimer(120); 

      try {
          const history = messages.map(m => ({ role: m.role, text: m.text }));
          const response = await getCompanionResponse(userText, history);
          setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: response }]);
      } catch (e) {
          setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "I'm having trouble responding, but tracking is active." }]);
      } finally {
          setLoading(false);
      }
  };

  const confirmSafe = () => {
      setShowCheckIn(false);
      setSafetyTimer(120);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "Glad you're okay. I'll keep the timer running." }]);
  };

  const triggerSOS = () => {
      setAppMode(AppMode.EMERGENCY);
  };

  return (
    <div className="h-full bg-gray-900 text-white flex flex-col relative overflow-hidden">
        {/* Background Animation */}
        <div className="absolute inset-0 z-0">
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-indigo-900/40 to-black"></div>
            <div className="absolute bottom-[-100px] left-[-100px] w-96 h-96 bg-brand-500/10 rounded-full blur-3xl animate-pulse"></div>
        </div>

        {/* Header */}
        <div className="relative z-10 px-6 py-4 flex items-center justify-between border-b border-white/10 bg-black/20 backdrop-blur-md">
            <div className="flex items-center space-x-3">
                <button onClick={goBack} className="p-2 -ml-2 rounded-full hover:bg-white/10 transition-colors">
                    <ChevronLeft size={24} />
                </button>
                <div>
                    <h1 className="font-bold text-lg flex items-center gap-2">
                        Walk with Me 
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                    </h1>
                    <p className="text-xs text-gray-400">AI Companion Active</p>
                </div>
            </div>
            <div className="flex items-center space-x-2 bg-white/5 px-3 py-1.5 rounded-full border border-white/10">
                <Shield size={14} className="text-brand-400" />
                <span className="text-xs font-mono font-bold">{Math.floor(safetyTimer / 60)}:{(safetyTimer % 60).toString().padStart(2, '0')}</span>
            </div>
        </div>

        {/* Chat Area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 relative z-10">
            {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div 
                        className={`max-w-[85%] px-5 py-3 rounded-2xl text-sm leading-relaxed backdrop-blur-sm ${
                            msg.role === 'user' 
                            ? 'bg-brand-600/90 text-white rounded-br-none border border-brand-500/50' 
                            : 'bg-gray-800/80 text-gray-200 rounded-bl-none border border-white/10'
                        }`}
                    >
                        {msg.text}
                    </div>
                </div>
            ))}
            {loading && (
                 <div className="flex justify-start">
                    <div className="bg-gray-800/50 px-4 py-3 rounded-2xl rounded-bl-none border border-white/5 flex space-x-1.5 items-center">
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.4s'}}></div>
                    </div>
                 </div>
            )}
        </div>

        {/* Check-In Modal Overlay */}
        {showCheckIn && (
            <div className="absolute inset-0 z-50 bg-red-900/90 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center animate-fade-in">
                <div className="w-24 h-24 bg-white/10 rounded-full flex items-center justify-center mb-6 animate-pulse">
                    <AlertTriangle size={48} className="text-white" />
                </div>
                <h2 className="text-3xl font-bold mb-2">Are you there?</h2>
                <p className="text-red-200 mb-8">Safety check expires in 30 seconds. SOS will be triggered.</p>
                
                <button 
                    onClick={confirmSafe}
                    className="w-full bg-white text-red-900 font-bold py-4 rounded-2xl text-lg shadow-xl mb-4 active:scale-95 transition-transform"
                >
                    I AM SAFE
                </button>
                <button 
                    onClick={triggerSOS}
                    className="w-full bg-red-600 text-white font-bold py-4 rounded-2xl text-lg shadow-xl active:scale-95 transition-transform border border-red-400"
                >
                    SOS NOW
                </button>
            </div>
        )}

        {/* Input Area */}
        <div className="p-4 bg-black/40 backdrop-blur-md border-t border-white/10 relative z-20 pb-safe">
            <form 
                onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                className="flex items-center space-x-3"
            >
                <button type="button" className="p-3 bg-white/10 rounded-full text-white hover:bg-white/20 transition-colors">
                    <Mic size={20} />
                </button>
                <input 
                    type="text" 
                    className="flex-1 bg-white/10 border border-white/10 rounded-full px-5 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                    placeholder="Type message..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                />
                <button 
                    type="submit"
                    disabled={!input.trim()}
                    className="p-3 bg-brand-600 rounded-full text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-brand-500 transition-colors shadow-lg shadow-brand-600/20"
                >
                    <Send size={20} />
                </button>
            </form>
        </div>
    </div>
  );
};

import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, Send, Stethoscope, AlertCircle, Phone, Heart, Activity, Flame, Droplets } from 'lucide-react';
import { getFirstAidAdvice } from '../services/geminiService';

interface FirstAidProps {
  goBack: () => void;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isEmergency?: boolean;
}

export const FirstAid: React.FC<FirstAidProps> = ({ goBack }) => {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>([
      { id: '1', role: 'assistant', text: 'I am the Aura First Aid Assistant. I can guide you through medical emergencies. What is happening?' }
  ]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (text: string) => {
      if (!text.trim()) return;

      const userMsg: Message = { id: Date.now().toString(), role: 'user', text };
      setMessages(prev => [...prev, userMsg]);
      setQuery('');
      setLoading(true);

      try {
          const response = await getFirstAidAdvice(text);
          const aiMsg: Message = { 
              id: (Date.now() + 1).toString(), 
              role: 'assistant', 
              text: response,
              isEmergency: true 
          };
          setMessages(prev => [...prev, aiMsg]);
      } catch (e) {
          setMessages(prev => [...prev, { id: Date.now().toString(), role: 'assistant', text: 'Connection failed. Please call 911 directly.' }]);
      } finally {
          setLoading(false);
      }
  };

  const QuickButton = ({ icon: Icon, label, prompt }: { icon: any, label: string, prompt: string }) => (
      <button 
        onClick={() => handleSend(prompt)}
        className="flex flex-col items-center justify-center p-3 bg-white dark:bg-dark-800 border border-red-100 dark:border-red-900/30 rounded-xl shadow-sm active:scale-95 transition-transform"
      >
          <div className="p-2 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-full mb-1">
              <Icon size={20} />
          </div>
          <span className="text-xs font-bold text-gray-700 dark:text-gray-200">{label}</span>
      </button>
  );

  return (
    <div className="h-full bg-gray-50 dark:bg-dark-950 flex flex-col animate-fade-in">
      {/* Header */}
      <div className="bg-white dark:bg-dark-900 px-6 py-4 border-b border-gray-100 dark:border-dark-800 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center space-x-3">
            <button onClick={goBack} className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-dark-800 rounded-full text-gray-600 dark:text-white">
                <ChevronLeft size={24} />
            </button>
            <div>
                <h1 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
                    First Aid AI
                    <span className="ml-2 px-2 py-0.5 bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 text-[10px] uppercase font-bold rounded-full">Beta</span>
                </h1>
            </div>
        </div>
        <button onClick={() => window.open('tel:911')} className="bg-red-600 text-white p-2 rounded-full shadow-lg shadow-red-600/30 animate-pulse">
            <Phone size={20} />
        </button>
      </div>

      {/* Quick Actions Grid */}
      <div className="p-4 grid grid-cols-4 gap-2 border-b border-gray-100 dark:border-dark-800 bg-gray-50 dark:bg-dark-900">
          <QuickButton icon={Heart} label="CPR" prompt="How to perform CPR on an adult?" />
          <QuickButton icon={Droplets} label="Bleeding" prompt="How to stop heavy bleeding?" />
          <QuickButton icon={Flame} label="Burns" prompt="How to treat a severe burn?" />
          <QuickButton icon={Activity} label="Choking" prompt="What to do if someone is choking?" />
      </div>

      {/* Chat Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div 
                    className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm ${
                        msg.role === 'user' 
                        ? 'bg-brand-600 text-white rounded-br-none' 
                        : 'bg-white dark:bg-dark-800 text-gray-800 dark:text-gray-200 border border-gray-100 dark:border-dark-700 rounded-bl-none'
                    }`}
                  >
                      {msg.role === 'assistant' && (
                          <div className="flex items-center space-x-2 mb-2 text-red-500 font-bold border-b border-gray-100 dark:border-dark-700 pb-2">
                              <Stethoscope size={16} />
                              <span className="text-xs uppercase">Medical Protocol</span>
                          </div>
                      )}
                      <div className="whitespace-pre-wrap">{msg.text}</div>
                  </div>
              </div>
          ))}
          {loading && (
              <div className="flex justify-start">
                  <div className="bg-white dark:bg-dark-800 p-4 rounded-2xl rounded-bl-none shadow-sm border border-gray-100 dark:border-dark-700 flex space-x-2">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.4s'}}></div>
                  </div>
              </div>
          )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white dark:bg-dark-900 border-t border-gray-100 dark:border-dark-800">
           <form 
             onSubmit={(e) => { e.preventDefault(); handleSend(query); }}
             className="flex items-center space-x-2"
           >
               <input 
                  type="text" 
                  className="flex-1 bg-gray-100 dark:bg-dark-800 border-none rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none"
                  placeholder="Describe the emergency..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
               />
               <button 
                 type="submit"
                 disabled={!query.trim() || loading}
                 className="p-3 bg-brand-600 disabled:opacity-50 text-white rounded-xl active:scale-95 transition-transform"
               >
                   <Send size={20} />
               </button>
           </form>
      </div>
    </div>
  );
};

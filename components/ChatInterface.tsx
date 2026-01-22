import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Send, Phone, Video, MoreVertical, Paperclip, Mic, Image as ImageIcon, Smile, Check, CheckCheck } from 'lucide-react';
import { MonitoredUser, Message } from '../types';

import { chatService } from '../services/chatService';

interface ChatUser {
    id: string;
    name: string;
    avatar?: string;
}

interface ChatInterfaceProps {
    currentUser: ChatUser; // The person we are chatting WITH
    myId: string; // The current logged-in user's ID
    onClose: () => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ currentUser, myId, onClose }) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    // Real-time subscription
    useEffect(() => {
        const unsubscribe = chatService.subscribe(myId, currentUser.id, (msgs) => {
            setMessages([...msgs]);
        });
        return unsubscribe;
    }, [myId, currentUser.id]);

    useEffect(scrollToBottom, [messages]);

    const handleSend = () => {
        if (!newMessage.trim()) return;

        chatService.sendMessage(myId, currentUser.id, newMessage, 'text');
        setNewMessage('');

        // Simulate "typing" only if the OTHER person hasn't replied instantly (optional demo logic)
        // For real-time sync, we don't need manual state updates here, the subscription handles it.
    };

    const handleMediaClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const msg: Message = {
                id: Date.now().toString(),
                senderId: 'me',
                text: '📷 Photo sent',
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                isRead: false,
                type: 'image'
            };
            setMessages([...messages, msg]);
        }
    };

    return (
        <div className="absolute inset-0 z-50 bg-gray-100 dark:bg-slate-950 flex flex-col animate-in slide-in-from-right duration-300">
            <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileChange} accept="image/*" />

            {/* Header */}
            <div className="bg-white dark:bg-slate-900 px-4 py-3 flex items-center justify-between shadow-sm border-b border-gray-200 dark:border-slate-800">
                <div className="flex items-center space-x-3">
                    <button onClick={onClose} className="text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 p-2 rounded-full transition-colors">
                        <ArrowLeft size={20} />
                    </button>
                    <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center overflow-hidden">
                            {currentUser.avatar ? (
                                <img src={currentUser.avatar} alt={currentUser.name} className="w-full h-full object-cover" />
                            ) : (
                                <span className="text-sm font-bold text-slate-500 dark:text-slate-300">{currentUser.name.charAt(0)}</span>
                            )}
                        </div>
                        {true && <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white dark:border-slate-900 rounded-full"></span>}
                    </div>
                    <div>
                        <h3 className="font-bold text-gray-900 dark:text-white leading-tight">{currentUser.name}</h3>
                        <p className="text-xs text-green-600 dark:text-green-400 font-medium">Online</p>
                    </div>
                </div>
                <div className="flex items-center space-x-4 text-brand-600 dark:text-brand-400">
                    <button className="hover:bg-gray-50 dark:hover:bg-slate-800 p-2 rounded-full transition-colors"><Video size={22} /></button>
                    <button className="hover:bg-gray-50 dark:hover:bg-slate-800 p-2 rounded-full transition-colors"><Phone size={20} /></button>
                    <button className="hover:bg-gray-50 dark:hover:bg-slate-800 p-2 rounded-full transition-colors"><MoreVertical size={20} /></button>
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#e5ded8] dark:bg-slate-950 bg-opacity-30 dark:bg-opacity-100" style={{ backgroundImage: "url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')" }}>
                {messages.map((msg) => {
                    const isMe = msg.senderId === myId;
                    return (
                        <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[75%] rounded-2xl px-4 py-2 shadow-sm relative group ${isMe
                                ? 'bg-brand-600 text-white rounded-tr-none'
                                : 'bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-tl-none'
                                }`}>
                                <p className="text-sm leading-relaxed">{msg.text}</p>
                                <div className={`flex items-center justify-end space-x-1 mt-1 ${isMe ? 'text-brand-100' : 'text-gray-400'}`}>
                                    <span className="text-[10px]">{msg.timestamp}</span>
                                    {isMe && (
                                        <span>
                                            {msg.isRead ? <CheckCheck size={14} /> : <Check size={14} />}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
                {isTyping && (
                    <div className="flex justify-start">
                        <div className="bg-white dark:bg-slate-800 rounded-2xl rounded-tl-none px-4 py-3 shadow-sm flex items-center space-x-1">
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="bg-white dark:bg-slate-900 p-3 flex items-end space-x-2 border-t border-gray-100 dark:border-slate-800">
                <button className="p-3 text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                    <Smile size={24} />
                </button>
                <div className="flex-1 bg-gray-100 dark:bg-slate-800 rounded-2xl flex items-center px-4 py-2">
                    <input
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Message..."
                        className="bg-transparent border-none outline-none flex-1 text-gray-900 dark:text-white placeholder-gray-500 max-h-24 py-1"
                    />
                    <button onClick={handleMediaClick} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 ml-2">
                        <Paperclip size={20} />
                    </button>
                    {!newMessage && (
                        <button onClick={handleMediaClick} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 ml-3">
                            <ImageIcon size={20} />
                        </button>
                    )}
                </div>
                <button
                    onClick={newMessage ? handleSend : undefined}
                    className={`p-3 rounded-full shadow-lg transition-transform active:scale-95 flex items-center justify-center ${newMessage
                        ? 'bg-brand-600 text-white hover:bg-brand-700'
                        : 'bg-brand-600 text-white hover:bg-brand-700'
                        }`}
                >
                    {newMessage ? <Send size={20} className="ml-0.5" /> : <Mic size={20} />}
                </button>
            </div>
        </div>
    );
};

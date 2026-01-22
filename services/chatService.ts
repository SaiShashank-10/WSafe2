import { Message } from '../types';

// Simple in-memory storage for demo purposes
// In a real production app, this would be a backend database (Firebase/Postgres)
class ChatService {
    private messages: Record<string, Message[]> = {};
    private listeners: Record<string, ((messages: Message[]) => void)[]> = {};

    // Generate a unique chat ID between two users (e.g., "u1_g1")
    private getChatId(user1Id: string, user2Id: string) {
        return [user1Id, user2Id].sort().join('_');
    }

    getMessages(user1Id: string, user2Id: string): Message[] {
        const chatId = this.getChatId(user1Id, user2Id);
        return this.messages[chatId] || [];
    }

    sendMessage(senderId: string, receiverId: string, text: string, type: 'text' | 'image' | 'audio' = 'text') {
        const chatId = this.getChatId(senderId, receiverId);

        const newMessage: Message = {
            id: Date.now().toString(),
            senderId,
            text,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isRead: false,
            type
        };

        if (!this.messages[chatId]) {
            this.messages[chatId] = [];
        }

        this.messages[chatId].push(newMessage);
        this.notifyListeners(chatId);

        // Simulate Local Storage Persistence
        localStorage.setItem('chat_storage', JSON.stringify(this.messages));
    }

    // Subscribe to real-time updates for a specific chat
    subscribe(user1Id: string, user2Id: string, callback: (messages: Message[]) => void) {
        const chatId = this.getChatId(user1Id, user2Id);
        if (!this.listeners[chatId]) {
            this.listeners[chatId] = [];
        }
        this.listeners[chatId].push(callback);

        // Initial call
        callback(this.getMessages(user1Id, user2Id));

        // Return unsubscribe function
        return () => {
            this.listeners[chatId] = this.listeners[chatId].filter(cb => cb !== callback);
        };
    }

    private notifyListeners(chatId: string) {
        if (this.listeners[chatId]) {
            const msgs = this.messages[chatId];
            this.listeners[chatId].forEach(cb => cb(msgs));
        }
    }

    // Load from local storage on init
    constructor() {
        const stored = localStorage.getItem('chat_storage');
        if (stored) {
            this.messages = JSON.parse(stored);
        }
    }
}

export const chatService = new ChatService();

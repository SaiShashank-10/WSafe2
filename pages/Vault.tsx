import React, { useState } from 'react';
import { Lock, Cloud, Calendar, Play, Pause, Share2, MoreVertical, FileText, Trash2, X } from 'lucide-react';
import { IncidentReport } from '../types';

interface VaultProps {
    incidents: IncidentReport[];
    onDelete: (id: string) => void;
}

export const Vault: React.FC<VaultProps> = ({ incidents, onDelete }) => {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const togglePlay = (id: string) => {
      if (playingId === id) {
          setPlayingId(null);
      } else {
          setPlayingId(id);
      }
  };

  return (
    <div className="p-6 pt-8 space-y-6">
        <header>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Evidence Vault</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1 flex items-center">
                <Lock size={14} className="mr-1" /> End-to-end encrypted storage
            </p>
        </header>

        {/* Storage Status */}
        <div className="bg-gray-100 dark:bg-dark-800 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
                <div className="p-2 bg-brand-100 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 rounded-lg">
                    <Cloud size={20} />
                </div>
                <div>
                    <h3 className="font-bold text-gray-900 dark:text-gray-100 text-sm">Cloud Sync Active</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Last backup: Just now</p>
                </div>
            </div>
            <div className="text-xs font-bold text-brand-600 dark:text-brand-400">{Math.min(100, 24 + (incidents.length * 2))}% Used</div>
        </div>

        {/* Filters */}
        <div className="flex space-x-3 overflow-x-auto pb-2">
            <button className="px-4 py-2 bg-brand-600 text-white rounded-full text-sm font-medium whitespace-nowrap">All Items</button>
            <button className="px-4 py-2 bg-white dark:bg-dark-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-dark-700 rounded-full text-sm font-medium whitespace-nowrap">Recordings</button>
            <button className="px-4 py-2 bg-white dark:bg-dark-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-dark-700 rounded-full text-sm font-medium whitespace-nowrap">Location Logs</button>
        </div>

        {/* Incident List */}
        <div className="space-y-4 pb-12">
            {incidents.length === 0 ? (
                <div className="text-center text-gray-400 py-10 flex flex-col items-center">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-dark-800 rounded-full flex items-center justify-center mb-4">
                        <FileText size={24} className="opacity-50" />
                    </div>
                    <p>No incidents recorded. Stay safe!</p>
                </div>
            ) : incidents.map(item => (
                <div key={item.id} className="bg-white dark:bg-dark-800 border border-gray-100 dark:border-dark-700 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow animate-fade-in relative overflow-hidden">
                    
                    {/* Delete Confirmation Overlay */}
                    {deleteConfirm === item.id && (
                        <div className="absolute inset-0 bg-red-50 dark:bg-red-900/90 z-10 flex items-center justify-between px-6 animate-fade-in backdrop-blur-sm">
                            <span className="font-bold text-red-700 dark:text-red-100">Delete this record?</span>
                            <div className="flex space-x-3">
                                <button onClick={() => setDeleteConfirm(null)} className="p-2 bg-white dark:bg-dark-800 rounded-full text-gray-600">
                                    <X size={18} />
                                </button>
                                <button onClick={() => onDelete(item.id)} className="p-2 bg-red-600 rounded-full text-white">
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center space-x-2">
                             <div className="p-2 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-lg">
                                 <FileText size={18} />
                             </div>
                             <div>
                                 <h4 className="font-bold text-gray-900 dark:text-gray-100">{item.type} Alert</h4>
                                 <p className="text-xs text-gray-500 dark:text-gray-400">{item.location}</p>
                             </div>
                        </div>
                        <button 
                            onClick={() => setDeleteConfirm(item.id)}
                            className="text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                        >
                            <Trash2 size={18} />
                        </button>
                    </div>

                    {/* Metadata */}
                    <div className="flex items-center space-x-4 text-xs text-gray-500 dark:text-gray-400 mb-4 border-b border-gray-100 dark:border-dark-700 pb-3">
                        <span className="flex items-center"><Calendar size={12} className="mr-1" /> {item.date}</span>
                        <span>{item.time}</span>
                        <span>{item.duration}</span>
                    </div>

                    {/* Actions */}
                    <div className="flex space-x-2">
                        <button 
                            onClick={() => togglePlay(item.id)}
                            className={`flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center space-x-2 transition-colors ${playingId === item.id ? 'bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-300' : 'bg-gray-50 dark:bg-dark-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-dark-600'}`}
                        >
                            {playingId === item.id ? <Pause size={16} /> : <Play size={16} />} 
                            <span>{playingId === item.id ? 'Playing...' : 'Play Audio'}</span>
                        </button>
                        <button className="flex-1 bg-gray-50 dark:bg-dark-700 text-gray-700 dark:text-gray-200 py-2 rounded-lg text-sm font-medium flex items-center justify-center space-x-2 hover:bg-gray-100 dark:hover:bg-dark-600">
                            <Share2 size={16} /> <span>Share</span>
                        </button>
                    </div>
                </div>
            ))}
        </div>
    </div>
  );
};
import React, { useState } from 'react';
import { User, Plus, Phone, MessageSquare, ShieldCheck, Trash2, X } from 'lucide-react';
import { Contact } from '../types';

interface ContactsProps {
  contacts: Contact[];
  onAdd: (contact: Contact) => void;
  onRemove: (id: string) => void;
}

export const Contacts: React.FC<ContactsProps> = ({ contacts, onAdd, onRemove }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [isGuardian, setIsGuardian] = useState(false);

  const handleAdd = () => {
    if (!newContactName || !newContactPhone) return;
    const newContact: Contact = {
        id: Date.now().toString(),
        name: newContactName,
        phone: newContactPhone,
        relationship: 'Friend', // Simplified for demo
        isGuardian: isGuardian
    };
    onAdd(newContact);
    setShowAddModal(false);
    setNewContactName('');
    setNewContactPhone('');
  };

  return (
    <div className="p-6 pb-24 pt-8 relative min-h-full">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Trusted Circle</h2>
        <button 
            onClick={() => setShowAddModal(true)}
            className="p-3 bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 rounded-full hover:bg-brand-100 dark:hover:bg-brand-900/50 transition-colors"
        >
          <Plus size={24} />
        </button>
      </div>

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/30 p-5 rounded-2xl mb-8">
        <div className="flex items-start space-x-3">
            <ShieldCheck className="text-blue-600 dark:text-blue-400 flex-shrink-0" size={24} />
            <div>
                <h3 className="font-bold text-blue-900 dark:text-blue-100">Guardian Mode</h3>
                <p className="text-sm text-blue-700 dark:text-blue-300 mt-1 leading-relaxed">
                    Guardians receive immediate alerts, live tracking, and evidence access when SOS is triggered.
                </p>
            </div>
        </div>
      </div>

      <div className="space-y-4">
        {contacts.map((contact) => (
          <div key={contact.id} className="bg-white dark:bg-dark-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-dark-700 flex items-center justify-between transition-colors group">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gray-100 dark:bg-dark-700 rounded-full flex items-center justify-center text-gray-500 dark:text-gray-400 font-bold text-lg">
                {contact.name.charAt(0)}
              </div>
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white">{contact.name}</h3>
                <div className="flex items-center space-x-2">
                    <span className="text-xs text-gray-500 dark:text-gray-400">{contact.relationship}</span>
                    {contact.isGuardian && (
                        <span className="text-[10px] bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 px-2 py-0.5 rounded-full font-bold">Guardian</span>
                    )}
                </div>
              </div>
            </div>
            <div className="flex space-x-2">
                <button 
                    onClick={() => window.open(`tel:${contact.phone}`)}
                    className="p-2.5 text-gray-400 hover:text-green-600 dark:hover:text-green-400 bg-gray-50 dark:bg-dark-700 rounded-xl transition-colors"
                >
                    <Phone size={18} />
                </button>
                <button 
                    onClick={() => onRemove(contact.id)}
                    className="p-2.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 bg-gray-50 dark:bg-dark-700 rounded-xl transition-colors"
                >
                    <Trash2 size={18} />
                </button>
            </div>
          </div>
        ))}
      </div>

      {/* Simple Modal */}
      {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-6">
              <div className="bg-white dark:bg-dark-900 w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-fade-in">
                  <div className="flex justify-between items-center mb-6">
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white">Add Contact</h3>
                      <button onClick={() => setShowAddModal(false)} className="text-gray-500"><X size={24} /></button>
                  </div>
                  <div className="space-y-4">
                      <input 
                        className="w-full p-4 bg-gray-50 dark:bg-dark-800 rounded-xl outline-none text-gray-900 dark:text-white border border-gray-100 dark:border-dark-700" 
                        placeholder="Name" 
                        value={newContactName}
                        onChange={e => setNewContactName(e.target.value)}
                      />
                      <input 
                        className="w-full p-4 bg-gray-50 dark:bg-dark-800 rounded-xl outline-none text-gray-900 dark:text-white border border-gray-100 dark:border-dark-700" 
                        placeholder="Phone Number" 
                        type="tel"
                        value={newContactPhone}
                        onChange={e => setNewContactPhone(e.target.value)}
                      />
                      <div className="flex items-center space-x-3 p-2">
                          <input 
                            type="checkbox" 
                            id="guardian" 
                            checked={isGuardian} 
                            onChange={e => setIsGuardian(e.target.checked)}
                            className="w-5 h-5 accent-brand-600"
                          />
                          <label htmlFor="guardian" className="text-gray-700 dark:text-gray-300 font-medium">Set as Guardian</label>
                      </div>
                      <button 
                        onClick={handleAdd}
                        className="w-full bg-brand-600 text-white font-bold py-4 rounded-xl"
                      >
                          Save Contact
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};
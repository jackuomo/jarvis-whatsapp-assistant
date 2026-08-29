import React, { useState } from 'react';
import { X, Search, Users, UserPlus, Sparkles, Check } from 'lucide-react';
import { Contact, Chat } from '../../types';
import { Avatar } from '../common/Avatar';

interface NewChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableContacts: Contact[];
  onCreateChat: (newChat: Chat) => void;
}

export const NewChatModal: React.FC<NewChatModalProps> = ({
  isOpen,
  onClose,
  availableContacts,
  onCreateChat,
}) => {
  const [mode, setMode] = useState<'direct' | 'group'>('direct');
  const [search, setSearch] = useState('');
  const [groupName, setGroupName] = useState('');
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);

  if (!isOpen) return null;

  const filteredContacts = availableContacts.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search)
  );

  const handleStartDirectChat = (contact: Contact) => {
    const newChat: Chat = {
      id: `chat-${contact.id}-${Date.now()}`,
      type: contact.isBot ? 'bot' : 'direct',
      name: contact.name,
      avatar: contact.avatar,
      participants: [contact],
      messages: [
        {
          id: `m-init-${Date.now()}`,
          senderId: contact.isBot ? contact.id : 'system',
          senderName: contact.name,
          text: contact.isBot
            ? '👋 Hi there! I am your Gemini Copilot. How can I help you text friends, schedule appointments, or summarize chats today?'
            : `Chat created with ${contact.name}. Say hi! 👋`,
          timestamp: 'Just now',
          status: 'delivered',
          type: 'text',
        },
      ],
      unreadCount: 0,
      createdAt: new Date().toISOString(),
    };
    onCreateChat(newChat);
    onClose();
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || selectedContactIds.length === 0) return;

    const participants = availableContacts.filter((c) => selectedContactIds.includes(c.id));
    const newChat: Chat = {
      id: `group-${Date.now()}`,
      type: 'group',
      name: groupName.trim(),
      avatar: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=150&auto=format&fit=crop&q=80',
      participants,
      groupDescription: 'Group created in WhatsGemini',
      messages: [
        {
          id: `m-init-${Date.now()}`,
          senderId: 'system',
          senderName: 'System',
          text: `Group "${groupName.trim()}" created with ${participants.map((p) => p.name).join(', ')}. ✨ Gemini Copilot is available to summarize threads and extract appointments!`,
          timestamp: 'Just now',
          status: 'read',
          type: 'system',
        },
      ],
      unreadCount: 0,
      createdAt: new Date().toISOString(),
    };
    onCreateChat(newChat);
    onClose();
  };

  const toggleSelectContact = (id: string) => {
    setSelectedContactIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white dark:bg-[#1f2c34] w-full max-w-md rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-700 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-emerald-700 text-white flex items-center justify-between">
          <h3 className="font-bold text-base">New Conversation</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full hover:bg-white/10 text-white/80 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode selector */}
        <div className="flex border-b border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#111b21]">
          <button
            type="button"
            onClick={() => setMode('direct')}
            className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              mode === 'direct'
                ? 'text-emerald-600 dark:text-emerald-400 border-b-2 border-emerald-600 bg-white dark:bg-[#1f2c34]'
                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Direct Message</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('group')}
            className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              mode === 'group'
                ? 'text-emerald-600 dark:text-emerald-400 border-b-2 border-emerald-600 bg-white dark:bg-[#1f2c34]'
                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>New Group</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1">
          {mode === 'group' && (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                Group Subject / Name *
              </label>
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g. Weekend Hiking Squad 🏔️"
                className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
          )}

          {/* Search Contacts */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-neutral-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contacts by name or phone..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-neutral-50 dark:bg-[#111b21] border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          {/* Contacts List */}
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 block mb-1">
              Contacts on WhatsGemini
            </span>

            {filteredContacts.map((contact) => {
              const isSelected = selectedContactIds.includes(contact.id);
              return (
                <div
                  key={contact.id}
                  onClick={() => {
                    if (mode === 'direct') {
                      handleStartDirectChat(contact);
                    } else {
                      toggleSelectContact(contact.id);
                    }
                  }}
                  className={`flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700'
                      : 'hover:bg-neutral-100 dark:hover:bg-neutral-800/60 border border-transparent'
                  }`}
                >
                  <Avatar
                    name={contact.name}
                    src={contact.avatar}
                    size="sm"
                    isBot={contact.isBot}
                    isOnline={contact.isOnline}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="font-semibold text-xs text-neutral-900 dark:text-neutral-100 truncate">
                        {contact.name}
                      </h4>
                      {contact.isBot && (
                        <span className="text-[9px] px-1.5 py-0.2 bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 rounded-full font-bold">
                          AI
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                      {contact.statusMessage}
                    </p>
                  </div>

                  {mode === 'group' && (
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${
                        isSelected
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-neutral-300 dark:border-neutral-600'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer for Group creation */}
        {mode === 'group' && (
          <div className="px-6 py-3 bg-neutral-50 dark:bg-[#111b21] border-t border-neutral-200 dark:border-neutral-700 flex items-center justify-between">
            <span className="text-xs text-neutral-500">
              {selectedContactIds.length} participant{selectedContactIds.length === 1 ? '' : 's'} selected
            </span>
            <button
              type="button"
              onClick={handleCreateGroup}
              disabled={!groupName.trim() || selectedContactIds.length === 0}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white transition-all shadow-xs"
            >
              Create Group Chat
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

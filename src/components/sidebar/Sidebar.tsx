import React from 'react';
import { Sparkles, Calendar, Plus, MessageSquare, Moon, Sun, Search, CheckCheck, Bot, Filter } from 'lucide-react';
import { Contact, Chat } from '../../types';
import { Avatar } from '../common/Avatar';

interface SidebarProps {
  chats: Chat[];
  activeChatId: string;
  onSelectChat: (chatId: string) => void;
  onOpenNewChat: () => void;
  onOpenAppointments: () => void;
  isAppointmentsActive: boolean;
  onOpenDraftAssistant: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenPhoneModal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  chats,
  activeChatId,
  onSelectChat,
  onOpenNewChat,
  onOpenAppointments,
  isAppointmentsActive,
  onOpenDraftAssistant,
  isDarkMode,
  onToggleDarkMode,
  onOpenPhoneModal,
}) => {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filter, setFilter] = React.useState<'all' | 'unread' | 'groups' | 'bot'>('all');

  const filteredChats = chats.filter((chat) => {
    const matchesSearch =
      chat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      chat.messages.some((m) => m.text.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (filter === 'unread') return chat.unreadCount > 0;
    if (filter === 'groups') return chat.type === 'group';
    if (filter === 'bot') return chat.type === 'bot';
    return true;
  });

  const getLatestMessage = (chat: Chat) => {
    if (chat.messages.length === 0) return { text: 'No messages yet', time: '' };
    const last = chat.messages[chat.messages.length - 1];
    return {
      text: last.type === 'appointment' ? '📅 [Event Invitation]' : last.type === 'voice' ? '🎤 Voice message' : last.text,
      time: last.timestamp,
      isMe: last.senderId === 'me',
      status: last.status,
    };
  };

  return (
    <aside className="w-full sm:w-[360px] md:w-[400px] lg:w-[420px] flex-shrink-0 flex flex-col h-full bg-white dark:bg-[#111b21] border-r border-neutral-200 dark:border-neutral-800 select-none">
      {/* Top Header */}
      <div className="h-16 px-4 bg-[#f0f2f5] dark:bg-[#202c33] flex items-center justify-between border-b border-black/5 dark:border-white/5">
        <button
          type="button"
          onClick={onOpenPhoneModal}
          title="Click to view Real Phone WhatsApp Webhook & Connection Status"
          className="flex items-center gap-3 text-left hover:opacity-80 transition-opacity group cursor-pointer"
        >
          <Avatar
            name="Jack Chow"
            src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80"
            size="md"
            isOnline={true}
          />
          <div>
            <span className="font-bold text-sm text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5 leading-none">
              Jack Chow
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-600 text-white leading-none">
                PA Active
              </span>
            </span>
            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-0.5 block group-hover:underline">
              📱 +601137327302 (Jarvis)
            </span>
          </div>
        </button>

        <div className="flex items-center gap-1">
          {/* Quick AI Sparks Button */}
          <button
            type="button"
            onClick={onOpenDraftAssistant}
            title="Gemini AI Message Drafter"
            className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-emerald-700 dark:text-emerald-400 transition-transform active:scale-95"
          >
            <Sparkles className="w-5 h-5" />
          </button>

          {/* Appointments Calendar */}
          <button
            type="button"
            onClick={onOpenAppointments}
            title="Appointments & Calendar"
            className={`p-2 rounded-full transition-all ${
              isAppointmentsActive
                ? 'bg-emerald-600 text-white'
                : 'hover:bg-black/5 dark:hover:bg-white/10 text-neutral-600 dark:text-neutral-300'
            }`}
          >
            <Calendar className="w-5 h-5" />
          </button>

          {/* New Chat */}
          <button
            type="button"
            onClick={onOpenNewChat}
            title="Start New Chat"
            className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-600 dark:text-neutral-300 transition-colors"
          >
            <Plus className="w-5 h-5" />
          </button>

          {/* Dark Mode Toggle */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-600 dark:text-neutral-300 transition-colors"
          >
            {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-neutral-700" />}
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="p-3 space-y-2 border-b border-black/5 dark:border-white/5 bg-white dark:bg-[#111b21]">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-neutral-400 dark:text-neutral-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search or start new chat"
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#f0f2f5] dark:bg-[#202c33] border-none text-xs font-normal text-neutral-900 dark:text-neutral-100 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'unread', label: 'Unread' },
              { id: 'groups', label: 'Groups' },
              { id: 'bot', label: '🤖 Gemini Bot' },
            ] as const
          ).map((item) => {
            const isSelected = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-[#f0f2f5] dark:bg-[#202c33] text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800/40">
        {filteredChats.length === 0 ? (
          <div className="py-12 text-center text-xs text-neutral-400 dark:text-neutral-500 px-4">
            No chats matching your filter.
          </div>
        ) : (
          filteredChats.map((chat) => {
            const isSelected = !isAppointmentsActive && activeChatId === chat.id;
            const latest = getLatestMessage(chat);
            const isBot = chat.type === 'bot';

            return (
              <div
                key={chat.id}
                onClick={() => onSelectChat(chat.id)}
                className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors relative ${
                  isSelected
                    ? 'bg-[#f0f2f5] dark:bg-[#2a3942]'
                    : 'hover:bg-[#f5f6f6] dark:hover:bg-[#202c33]/70'
                }`}
              >
                <Avatar
                  name={chat.name}
                  src={chat.avatar}
                  size="md"
                  isBot={isBot}
                  isOnline={chat.type === 'direct' ? chat.participants[0]?.isOnline : false}
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <h4 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 truncate flex items-center gap-1.5">
                      {chat.name}
                      {chat.pinned && (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400" title="Pinned Chat">
                          📌
                        </span>
                      )}
                    </h4>
                    <span className="text-[11px] text-neutral-400 dark:text-neutral-500 font-normal">
                      {latest.time}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400 truncate flex-1">
                      {chat.isTyping ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium italic flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" />
                          {chat.typingUser ? `${chat.typingUser} is typing...` : 'typing...'}
                        </span>
                      ) : (
                        <>
                          {latest.isMe && (
                            <CheckCheck className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400 flex-shrink-0" />
                          )}
                          <span className="truncate">{latest.text}</span>
                        </>
                      )}
                    </div>

                    {chat.unreadCount > 0 && (
                      <span className="min-w-4 h-4 px-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0 shadow-xs">
                        {chat.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};

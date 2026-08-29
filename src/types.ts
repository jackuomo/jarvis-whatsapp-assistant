export interface Contact {
  id: string;
  name: string;
  avatar: string;
  statusMessage: string;
  phone: string;
  isOnline: boolean;
  lastSeen?: string;
  isBot?: boolean;
  role?: string;
}

export interface Appointment {
  id: string;
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm format, e.g. "15:00"
  durationMinutes: number;
  location?: string;
  participants: string[]; // names or contact IDs
  status: 'confirmed' | 'pending' | 'cancelled';
  sourceChatId?: string;
  sourceChatName?: string;
  category: 'work' | 'social' | 'health' | 'personal' | 'travel';
  reminderMinutesBefore?: number;
  createdAt: string;
  googleEventId?: string;
  googleHtmlLink?: string;
  isGoogleSynced?: boolean;
}

export interface MorningRoutineBriefing {
  date: string;
  greeting: string;
  weatherSummary: string;
  agendaItems: {
    time: string;
    title: string;
    location?: string;
    category: string;
    prepTip?: string;
  }[];
  travelAlert?: string;
  mindfulFocusTip: string;
  dinnerSuggestion?: string;
  formattedWhatsAppText: string;
}

export interface DinnerPlanOption {
  restaurantName: string;
  cuisine: string;
  location: string;
  suggestedDate: string;
  suggestedTime: string;
  estimatedPrice: string;
  vibes: string;
  friendsInvited: string[];
  calendarSlotStatus: 'available' | 'busy' | 'tentative';
  draftInviteText: string;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  text: string;
  timestamp: string; // e.g. "10:45 AM"
  status: 'sending' | 'sent' | 'delivered' | 'read';
  type: 'text' | 'voice' | 'image' | 'appointment' | 'system' | 'summary';
  audioDuration?: number;
  audioUrl?: string;
  imageUrl?: string;
  caption?: string;
  appointmentData?: Appointment;
  reactions?: Record<string, string[]>; // emoji -> array of names
  isAiGenerated?: boolean;
  aiPrompt?: string;
  replyTo?: {
    id: string;
    text: string;
    senderName: string;
  };
}

export interface Chat {
  id: string;
  type: 'direct' | 'group' | 'bot';
  name: string;
  avatar: string;
  participants: Contact[];
  messages: Message[];
  unreadCount: number;
  pinned?: boolean;
  isTyping?: boolean;
  typingUser?: string;
  groupDescription?: string;
  createdAt: string;
}

export interface ThreadSummary {
  chatId: string;
  chatName: string;
  tldr: string;
  keyDecisions: string[];
  actionItems: {
    task: string;
    assignee?: string;
    due?: string;
    status?: 'pending' | 'done';
  }[];
  appointmentsDetected: {
    title: string;
    date?: string;
    time?: string;
    location?: string;
    participants?: string[];
  }[];
  overallSentiment: 'positive' | 'collaborative' | 'urgent' | 'casual' | 'neutral';
  keyTopics: string[];
  timestamp: string;
}

export type MessageTone = 'friendly' | 'casual' | 'professional' | 'witty' | 'empathetic' | 'concise' | 'enthusiastic';

export interface DraftOptions {
  intent: string;
  tone: MessageTone;
  language: string;
  length: 'short' | 'medium' | 'detailed';
  replyContext?: string;
}

export interface SmartReplySuggestion {
  text: string;
  tone: string;
  emoji?: string;
}

export interface DelegationTask {
  id: string;
  targetContactName: string;
  targetContactId: string;
  targetChatId: string;
  actionType: 'dinner' | 'lunch' | 'coffee' | 'meeting' | 'reschedule' | 'general';
  promptIntent: string;
  status: 'reaching_out' | 'contact_replied' | 'confirmed' | 'cancelled';
  proposedTime?: string;
  proposedDate?: string;
  proposedLocation?: string;
  contactReplyText?: string;
  createdAt: string;
}

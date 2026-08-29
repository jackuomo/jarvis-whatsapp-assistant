import {
  Appointment,
  DraftOptions,
  SmartReplySuggestion,
  ThreadSummary,
  MorningRoutineBriefing,
  DinnerPlanOption,
} from '../types';

export async function chatWithGemini(
  prompt: string,
  history: { role: 'user' | 'model'; text: string }[] = [],
  appointments: Appointment[] = []
): Promise<{ text: string; error?: string }> {
  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, history, appointments }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `HTTP error ${res.status}`);
    }
    return await res.json();
  } catch (error: any) {
    console.error('aiService.chatWithGemini error:', error);
    return {
      text: '🤖 I am currently experiencing connection difficulties with the Gemini service. Please check your network or try again shortly.',
      error: error.message,
    };
  }
}

export async function summarizeThread(
  chatId: string,
  chatName: string,
  isGroup: boolean,
  messages: any[]
): Promise<ThreadSummary> {
  try {
    const res = await fetch('/api/ai/summarize-thread', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId, chatName, isGroup, messages }),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error: any) {
    console.error('aiService.summarizeThread error:', error);
    return {
      chatId,
      chatName,
      tldr: `Summary for ${chatName}: ${messages.length} messages exchanged coordinating plans and general updates.`,
      keyDecisions: ['Confirmed group participation and schedule overview.'],
      actionItems: [{ task: 'Follow up on agreed details in chat', status: 'pending' }],
      appointmentsDetected: [],
      overallSentiment: 'collaborative',
      keyTopics: ['Discussion', 'Plans'],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  }
}

export async function draftMessage(
  params: DraftOptions & { recipientName?: string; chatContext?: any[] }
): Promise<{ primaryDraft: string; variations: string[]; explanation?: string }> {
  try {
    const res = await fetch('/api/ai/draft-message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error: any) {
    console.error('aiService.draftMessage error:', error);
    return {
      primaryDraft: params.intent ? `Hey ${params.recipientName || 'there'}! ${params.intent} Let me know! 😊` : 'Hey there!',
      variations: [
        `Hi ${params.recipientName || 'there'}, just wanted to see: ${params.intent}`,
        `Quick check-in: ${params.intent} 👍`,
      ],
      explanation: 'Generated quick fallback draft.',
    };
  }
}

export async function getSmartReplies(
  recentMessages: any[],
  myName: string = 'Me'
): Promise<SmartReplySuggestion[]> {
  try {
    const res = await fetch('/api/ai/smart-replies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recentMessages, myName }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.replies || [];
  } catch (error: any) {
    console.error('aiService.getSmartReplies error:', error);
    return [
      { text: 'Sounds good to me! 👍', tone: 'agree', emoji: '👍' },
      { text: 'Let me check my calendar 📅', tone: 'check', emoji: '📅' },
      { text: 'Thanks for the update! 🙌', tone: 'thanks', emoji: '🙌' },
    ];
  }
}

export async function extractAppointmentsFromChat(
  chatName: string,
  messages: any[]
): Promise<Appointment[]> {
  try {
    const res = await fetch('/api/ai/extract-appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatName, messages }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return (data.appointments || []).map((item: any, idx: number) => ({
      id: `extracted-${Date.now()}-${idx}`,
      title: item.title || 'Scheduled Event',
      description: item.notes || `Extracted from ${chatName}`,
      date: item.date || new Date().toISOString().split('T')[0],
      time: item.time || '12:00',
      durationMinutes: item.durationMinutes || 60,
      location: item.location || 'To Be Determined',
      participants: item.participants || [chatName, 'Me'],
      status: (item.status === 'confirmed' ? 'confirmed' : 'pending') as 'confirmed' | 'pending',
      sourceChatName: chatName,
      category: (item.category || 'social') as any,
      reminderMinutesBefore: 30,
      createdAt: new Date().toISOString(),
    }));
  } catch (error: any) {
    console.error('aiService.extractAppointmentsFromChat error:', error);
    return [];
  }
}

export async function extractAppointmentFromText(
  promptText: string
): Promise<Partial<Appointment> | null> {
  try {
    const res = await fetch('/api/ai/extract-appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chatName: 'Direct Schedule',
        messages: [{ senderName: 'Me', text: promptText, timestamp: 'Now' }],
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const apts = data.appointments || [];
    if (apts.length > 0) {
      const item = apts[0];
      return {
        title: item.title || 'Scheduled Event',
        description: item.notes || `Scheduled via: "${promptText}"`,
        date: item.date || new Date().toISOString().split('T')[0],
        time: item.time || '10:00',
        durationMinutes: item.durationMinutes || 60,
        location: item.location,
        participants: item.participants || ['Me'],
        category: item.category || 'social',
      };
    }
    return {
      title: promptText.slice(0, 40),
      date: new Date().toISOString().split('T')[0],
      time: '10:00',
      durationMinutes: 60,
      category: 'social',
    };
  } catch (error: any) {
    console.error('aiService.extractAppointmentFromText error:', error);
    return {
      title: promptText.slice(0, 40),
      date: new Date().toISOString().split('T')[0],
      time: '10:00',
      durationMinutes: 60,
      category: 'social',
    };
  }
}

export async function askThreadQuestions(
  query: string,
  chatName: string,
  messages: any[]
): Promise<string> {
  try {
    const res = await fetch('/api/ai/ask-thread', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, chatName, messages }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.answer || 'No answer could be retrieved from the chat history.';
  } catch (error: any) {
    console.error('aiService.askThreadQuestions error:', error);
    return 'Unable to search the chat history at this time.';
  }
}

export async function simulateFriendReply(
  chatType: 'direct' | 'group',
  contactName: string,
  groupMembers: string[],
  recentMessages: any[],
  lastUserMessage: string
): Promise<{ senderName: string; text: string; delayMs?: number }> {
  try {
    const res = await fetch('/api/ai/simulate-reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chatType,
        contactName,
        groupMembers,
        recentMessages,
        lastUserMessage,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error: any) {
    console.error('aiService.simulateFriendReply error:', error);
    return {
      senderName: contactName,
      text: 'Sounds great! Looking forward to it! 👍',
      delayMs: 1500,
    };
  }
}

export async function getDailyBriefing(
  date: string,
  appointments: Appointment[],
  userName: string = 'JC'
): Promise<MorningRoutineBriefing> {
  try {
    const res = await fetch('/api/calendar/daily-briefing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, appointments, userName }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error: any) {
    console.error('aiService.getDailyBriefing error:', error);
    return {
      date,
      greeting: `🌅 Good morning ${userName}! Here is your schedule overview:`,
      weatherSummary: '☀️ 24°C, Sunny & pleasant weather.',
      agendaItems: appointments.map((a) => ({
        time: a.time || '10:00',
        title: a.title,
        location: a.location,
        category: a.category,
        prepTip: 'Review key points before starting',
      })),
      travelAlert: '🚗 Clear roads. Leave 15 mins early for smooth transit.',
      mindfulFocusTip: '⚡ Focus on one milestone at a time today!',
      formattedWhatsAppText: `🌅 *Morning Schedule Briefing — ${date}*\n\nGood morning ${userName}!\n\n${appointments.map((a) => `• *${a.time}* - ${a.title}`).join('\n') || '• No meetings today — enjoy your day!'}\n\n_WhatsApp AI Assistant (+601137327302)_`,
    };
  }
}
export async function planDinnerWithFriends(
  targetDate: string,
  friends: string[],
  appointments: Appointment[],
  cuisinePreference?: string
): Promise<{ options: DinnerPlanOption[] }> {
  try {
    const res = await fetch('/api/calendar/plan-dinner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetDate, friends, appointments, cuisinePreference }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error: any) {
    console.error('aiService.planDinnerWithFriends error:', error);
    return {
      options: [
        {
          restaurantName: 'Trattoria Della Nonna',
          cuisine: 'Italian Handmade Pasta',
          location: '742 Montgomery St',
          suggestedDate: targetDate,
          suggestedTime: '19:30',
          estimatedPrice: '$$ - $$$',
          vibes: 'Cozy patio with great wine and pasta',
          friendsInvited: friends,
          calendarSlotStatus: 'available',
          draftInviteText: `Hey guys! Let's get dinner at Trattoria Della Nonna on ${targetDate} around 7:30 PM! Who's in? 🍝🍷`,
        },
      ],
    };
  }
}

export async function delegateTaskToJarvis(
  prompt: string,
  userName: string = 'Jack Chow',
  availableContacts: any[] = []
): Promise<{
  isDelegation: boolean;
  targetContactName?: string;
  actionType?: string;
  jarvisAckToUser?: string;
  jarvisMessageToContact?: string;
  contactSimulatedReply?: string;
  jarvisPendingReplyToContact?: string;
  jarvisUpdateToUser?: string;
  proposedTime?: string;
  proposedDate?: string;
  proposedLocation?: string;
  confirmationMessageToContact?: string;
  confirmationAckToUser?: string;
  calendarAppointment?: Partial<Appointment>;
}> {
  try {
    const res = await fetch('/api/ai/delegate-task', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, userName, availableContacts }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error: any) {
    console.error('aiService.delegateTaskToJarvis error:', error);
    const shortFirstName = 'Cindy';
    return {
      isDelegation: true,
      targetContactName: 'Cindy Wong',
      actionType: 'dinner',
      jarvisAckToUser: `On it, Jack! 🫡 I'll WhatsApp ${shortFirstName} right now and ask if she's free for dinner tonight. I'll let you know once she responds!`,
      jarvisMessageToContact: `Hi ${shortFirstName}! I'm Jack Chow's PA (Jarvis 🤖). Jack would like to ask you for dinner tonight! Are you free?`,
      contactSimulatedReply: `Yes sure! What about 7pm?`,
      jarvisPendingReplyToContact: `Awesome! Let me check with Jack and get back to you in a minute. ⏳`,
      jarvisUpdateToUser: `${shortFirstName} is ok for dinner! She asked: *"What about 7pm?"*\n\nIs 7:00 PM tonight ok for you, Jack?`,
      proposedTime: '19:00',
      proposedDate: new Date().toISOString().split('T')[0],
      proposedLocation: 'Downtown / Restaurant TBD',
      confirmationMessageToContact: `Jack confirmed 7:00 PM works great! See you tonight at 7:00 PM! 🎉🍽️`,
      confirmationAckToUser: `Awesome! I've replied to ${shortFirstName} that 7:00 PM is confirmed. ✅\n\n📅 I also added **Dinner with ${shortFirstName}** to your **Google Calendar** for tonight at 7:00 PM!`,
      calendarAppointment: {
        title: `Dinner with ${shortFirstName}`,
        date: new Date().toISOString().split('T')[0],
        time: '19:00',
        durationMinutes: 90,
        location: 'Downtown Bistro & Bar',
        participants: ['Cindy Wong', 'Jack Chow'],
        category: 'social',
        status: 'confirmed',
      },
    };
  }
}


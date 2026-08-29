import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/sidebar/Sidebar';
import { ChatHeader } from './components/chat/ChatHeader';
import { MessageList } from './components/chat/MessageList';
import { MessageInput } from './components/chat/MessageInput';
import { ChatInfoDrawer } from './components/chat/ChatInfoDrawer';
import { ThreadSummaryModal } from './components/ai/ThreadSummaryModal';
import { SmartDraftModal } from './components/ai/SmartDraftModal';
import { AppointmentsView } from './components/appointments/AppointmentsView';
import { NewChatModal } from './components/sidebar/NewChatModal';
import { CallModal } from './components/chat/CallModal';
import { PhoneConnectionModal } from './components/webhook/PhoneConnectionModal';
import { INITIAL_CHATS, INITIAL_CONTACTS, INITIAL_APPOINTMENTS } from './data/initialData';
import { Chat, Message, Appointment, SmartReplySuggestion } from './types';
import {
  chatWithGemini,
  getSmartReplies,
  extractAppointmentsFromChat,
  simulateFriendReply,
  delegateTaskToJarvis,
} from './services/aiService';
import { Sparkles, Calendar, MessageSquare, ShieldCheck, CheckCheck, BellRing, X, ArrowRight } from 'lucide-react';

export default function App() {
  // Theme state
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return (
      localStorage.getItem('wg_dark_mode') === 'true' ||
      window.matchMedia('(prefers-color-scheme: dark)').matches
    );
  });

  // Core App State
  const [chats, setChats] = useState<Chat[]>(() => {
    const saved = localStorage.getItem('wg_chats');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved chats:', e);
      }
    }
    return INITIAL_CHATS;
  });

  const [appointments, setAppointments] = useState<Appointment[]>(() => {
    const saved = localStorage.getItem('wg_appointments');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved appointments:', e);
      }
    }
    return INITIAL_APPOINTMENTS;
  });

  const [activeChatId, setActiveChatId] = useState<string>('chat-gemini');
  const [isAppointmentsView, setIsAppointmentsView] = useState<boolean>(false);
  const [showInfoDrawer, setShowInfoDrawer] = useState<boolean>(false);
  const [showNewChatModal, setShowNewChatModal] = useState<boolean>(false);
  const [showSummaryModal, setShowSummaryModal] = useState<boolean>(false);
  const [showDraftModal, setShowDraftModal] = useState<boolean>(false);
  const [showPhoneModal, setShowPhoneModal] = useState<boolean>(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);

  // Jarvis Autonomous Delegation State
  const [pendingDelegation, setPendingDelegation] = useState<{
    task: any;
    targetChatId: string;
    targetContactName: string;
  } | null>(null);

  // Toast Notification for background agent actions
  const [toastNotification, setToastNotification] = useState<{
    title: string;
    message: string;
    chatId: string;
  } | null>(null);

  // Call simulation state
  const [activeCall, setActiveCall] = useState<{ isVideo: boolean } | null>(null);

  // Smart replies state for active chat
  const [smartReplies, setSmartReplies] = useState<SmartReplySuggestion[]>([]);
  const [isLoadingSmartReplies, setIsLoadingSmartReplies] = useState<boolean>(false);

  // Sync dark mode class
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('wg_dark_mode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('wg_dark_mode', 'false');
    }
  }, [isDarkMode]);

  // Persist state
  useEffect(() => {
    localStorage.setItem('wg_chats', JSON.stringify(chats));
  }, [chats]);

  useEffect(() => {
    localStorage.setItem('wg_appointments', JSON.stringify(appointments));
  }, [appointments]);

  const activeChat = chats.find((c) => c.id === activeChatId) || chats[0];

  // Refresh smart replies whenever active chat changes or its last message changes
  useEffect(() => {
    if (!activeChat || activeChat.type === 'bot' || isAppointmentsView) {
      setSmartReplies([]);
      return;
    }

    const lastMessage = activeChat.messages[activeChat.messages.length - 1];
    if (lastMessage && lastMessage.senderId !== 'me') {
      fetchSmartReplies(activeChat);
    } else {
      setSmartReplies([
        { text: 'Sounds like a plan! 👍', tone: 'affirmative' },
        { text: 'Let me know the details 📝', tone: 'details' },
        { text: 'Catch you later! 👋', tone: 'farewell' },
      ]);
    }
  }, [activeChatId, activeChat?.messages?.length, isAppointmentsView]);

  const fetchSmartReplies = async (chat: Chat) => {
    setIsLoadingSmartReplies(true);
    try {
      const suggestions = await getSmartReplies(chat.messages.slice(-5), 'Me');
      setSmartReplies(suggestions);
    } catch (e) {
      console.error('Failed to load smart replies:', e);
    } finally {
      setIsLoadingSmartReplies(false);
    }
  };

  const handleConfirmDelegation = (delegation: {
    task: any;
    targetChatId: string;
    targetContactName: string;
  }) => {
    if (!delegation) return;
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const shortName = delegation.targetContactName.split(' ')[0] || delegation.targetContactName;

    // 1. Post confirmation message in friend's chat (e.g. Cindy's chat)
    const friendConfirmMsg: Message = {
      id: `msg-friend-conf-${Date.now()}`,
      senderId: 'gemini-bot',
      senderName: "Jarvis (Jack's PA)",
      senderAvatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
      text: delegation.task.confirmationMessageToContact || `Jack said ${delegation.task.proposedTime || '7:00 PM'} works perfectly! See you tonight at 7:00 PM! 🎉🍽️`,
      timestamp: timeStr,
      status: 'read',
      type: 'text',
      isAiGenerated: true,
    };

    // 2. Create calendar appointment
    const newApt: Appointment = {
      id: `apt-dinner-${Date.now()}`,
      title: delegation.task.calendarAppointment?.title || `Dinner with ${shortName}`,
      description: `Arranged via Jarvis WhatsApp PA (+601137327302)`,
      date: delegation.task.calendarAppointment?.date || new Date().toISOString().split('T')[0],
      time: delegation.task.calendarAppointment?.time || delegation.task.proposedTime || '19:00',
      durationMinutes: delegation.task.calendarAppointment?.durationMinutes || 90,
      location: delegation.task.calendarAppointment?.location || 'Downtown Bistro',
      participants: [delegation.targetContactName, 'Jack Chow'],
      status: 'confirmed',
      category: 'social',
      sourceChatId: delegation.targetChatId,
      sourceChatName: delegation.targetContactName,
      isGoogleSynced: true,
      createdAt: new Date().toISOString(),
    };

    setAppointments((prev) => [newApt, ...prev]);

    // 3. Post confirmation in Jarvis's chat with rich appointment card
    const jarvisFinalMsg: Message = {
      id: `msg-jarvis-final-${Date.now()}`,
      senderId: 'gemini-bot',
      senderName: "Jarvis (Jack's PA • +601137327302)",
      senderAvatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
      text: delegation.task.confirmationAckToUser || `All set Jack! I've replied to ${shortName} confirming ${delegation.task.proposedTime || '7:00 PM'}. ✅\n\n📅 I also scheduled **${newApt.title}** on your **Google Calendar** for tonight at ${delegation.task.proposedTime || '7:00 PM'}!`,
      timestamp: timeStr,
      status: 'read',
      type: 'appointment',
      appointmentData: newApt,
      isAiGenerated: true,
    };

    setChats((prev) =>
      prev.map((c) => {
        if (c.id === delegation.targetChatId) {
          return {
            ...c,
            messages: [...c.messages, friendConfirmMsg],
          };
        }
        if (c.id === 'chat-gemini') {
          return {
            ...c,
            messages: [...c.messages, jarvisFinalMsg],
          };
        }
        return c;
      })
    );

    setPendingDelegation(null);
    setToastNotification({
      title: '📅 Appointment Scheduled & Synced',
      message: `Dinner with ${shortName} confirmed for ${delegation.task.proposedTime || '7:00 PM'} tonight!`,
      chatId: 'chat-gemini',
    });
  };

  const handleCancelDelegation = () => {
    setPendingDelegation(null);
  };

  const handleSendMessage = async (text: string, isAiPrompt: boolean = false) => {
    if (!text.trim() || !activeChat) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMessageId = `msg-${Date.now()}`;

    const userMessage: Message = {
      id: userMessageId,
      senderId: 'me',
      senderName: 'Me',
      text,
      timestamp: timeStr,
      status: 'sent',
      type: 'text',
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text,
            senderName: replyingTo.senderName,
          }
        : undefined,
    };

    setReplyingTo(null);

    // Append user message immediately
    setChats((prev) =>
      prev.map((c) => {
        if (c.id === activeChat.id) {
          return {
            ...c,
            messages: [...c.messages, userMessage],
            unreadCount: 0,
          };
        }
        return c;
      })
    );

    // Update status to delivered after 300ms
    setTimeout(() => {
      setChats((prev) =>
        prev.map((c) => {
          if (c.id === activeChat.id) {
            return {
              ...c,
              messages: c.messages.map((m) =>
                m.id === userMessageId ? { ...m, status: 'delivered' } : m
              ),
            };
          }
          return c;
        })
      );
    }, 300);

    // Check if sending to Gemini Bot directly OR using @gemini prompt trigger
    const isDirectBot = activeChat.type === 'bot';
    const isGeminiMention = text.toLowerCase().startsWith('@gemini');

    if (isDirectBot || isGeminiMention) {
      const promptToGemini = isGeminiMention
        ? text.replace(/^@gemini\s*/i, '').trim()
        : text;

      // Case 1: If pending delegation exists and user confirms (e.g. "yes", "sure", "ok", "7pm is good")
      if (
        pendingDelegation &&
        (/^(yes|yeah|sure|ok|okay|confirm|yep|sounds good|7pm|7:00|good|fine|proceed|alright)/i.test(
          promptToGemini.trim()
        ) ||
          promptToGemini.toLowerCase().includes('yes') ||
          promptToGemini.toLowerCase().includes('ok') ||
          promptToGemini.toLowerCase().includes('confirm') ||
          promptToGemini.toLowerCase().includes('good'))
      ) {
        handleConfirmDelegation(pendingDelegation);
        return;
      }

      // Set typing indicator
      setChats((prev) =>
        prev.map((c) =>
          c.id === activeChat.id
            ? { ...c, isTyping: true, typingUser: "Jarvis (Jack's PA)" }
            : c
        )
      );

      // Check if user is delegating a task to text a friend / organize dinner / lunch / coffee
      const isDelegationIntent =
        /(ask|tell|text|message|check with|invite|dinner|lunch|coffee|meet with|schedule with)/i.test(
          promptToGemini
        );

      if (isDelegationIntent) {
        try {
          const delegationResult = await delegateTaskToJarvis(
            promptToGemini,
            'Jack Chow',
            INITIAL_CONTACTS
          );

          if (delegationResult.isDelegation) {
            // Find or create the target chat for this friend
            const targetContactName = delegationResult.targetContactName || 'Cindy Wong';
            const matchedChat = chats.find(
              (c) =>
                c.name.toLowerCase().includes(targetContactName.toLowerCase()) ||
                c.participants.some((p) =>
                  p.name.toLowerCase().includes(targetContactName.toLowerCase())
                )
            );
            const targetChatId = matchedChat ? matchedChat.id : 'chat-cindy';

            // Step 1: Immediate Jarvis ack to Jack in chat-gemini
            const ackMsg: Message = {
              id: `msg-jarvis-ack-${Date.now()}`,
              senderId: 'gemini-bot',
              senderName: "Jarvis (Jack's PA • +601137327302)",
              senderAvatar:
                'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
              text: delegationResult.jarvisAckToUser,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              status: 'read',
              type: 'text',
              isAiGenerated: true,
            };

            setChats((prev) =>
              prev.map((c) => {
                if (c.id === activeChat.id) {
                  return {
                    ...c,
                    isTyping: false,
                    messages: [...c.messages, ackMsg],
                  };
                }
                return c;
              })
            );

            // Step 2: (After 900ms) Jarvis sends WhatsApp message to the friend
            setTimeout(() => {
              const botMsgToContact: Message = {
                id: `msg-pa-contact-${Date.now()}`,
                senderId: 'gemini-bot',
                senderName: "Jarvis (Jack Chow's PA)",
                senderAvatar:
                  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
                text: delegationResult.jarvisMessageToContact,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                status: 'read',
                type: 'text',
                isAiGenerated: true,
              };

              setChats((prev) =>
                prev.map((c) => {
                  if (c.id === targetChatId) {
                    return {
                      ...c,
                      isTyping: true,
                      typingUser: targetContactName.split(' ')[0],
                      messages: [...c.messages, botMsgToContact],
                      unreadCount: c.id !== activeChatId ? c.unreadCount + 1 : 0,
                    };
                  }
                  return c;
                })
              );
            }, 900);

            // Step 3: (After 2400ms) Friend types and sends simulated reply
            setTimeout(() => {
              const friendReplyMsg: Message = {
                id: `msg-friend-reply-${Date.now()}`,
                senderId: 'user-cindy',
                senderName: targetContactName,
                senderAvatar:
                  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
                text: delegationResult.contactSimulatedReply,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                status: 'read',
                type: 'text',
              };

              setChats((prev) =>
                prev.map((c) => {
                  if (c.id === targetChatId) {
                    return {
                      ...c,
                      isTyping: false,
                      messages: [...c.messages, friendReplyMsg],
                      unreadCount: c.id !== activeChatId ? c.unreadCount + 1 : 0,
                    };
                  }
                  return c;
                })
              );
            }, 2400);

            // Step 4: (After 3400ms) Jarvis replies to friend: "Let me get back to you in a minute."
            setTimeout(() => {
              const jarvisPendingMsg: Message = {
                id: `msg-pa-pending-${Date.now()}`,
                senderId: 'gemini-bot',
                senderName: "Jarvis (Jack Chow's PA)",
                senderAvatar:
                  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
                text: delegationResult.jarvisPendingReplyToContact,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                status: 'read',
                type: 'text',
                isAiGenerated: true,
              };

              setChats((prev) =>
                prev.map((c) => {
                  if (c.id === targetChatId) {
                    return {
                      ...c,
                      messages: [...c.messages, jarvisPendingMsg],
                    };
                  }
                  return c;
                })
              );
            }, 3400);

            // Step 5: (After 4400ms) Jarvis messages Jack in chat-gemini with Cindy's reply & time proposal
            setTimeout(() => {
              const jarvisUpdateMsg: Message = {
                id: `msg-pa-update-${Date.now()}`,
                senderId: 'gemini-bot',
                senderName: "Jarvis (Jack's PA • +601137327302)",
                senderAvatar:
                  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
                text: delegationResult.jarvisUpdateToUser,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                status: 'read',
                type: 'text',
                isAiGenerated: true,
              };

              setPendingDelegation({
                task: delegationResult,
                targetChatId,
                targetContactName,
              });

              setChats((prev) =>
                prev.map((c) => {
                  if (c.id === 'chat-gemini') {
                    return {
                      ...c,
                      messages: [...c.messages, jarvisUpdateMsg],
                      unreadCount: activeChatId !== 'chat-gemini' ? c.unreadCount + 1 : 0,
                    };
                  }
                  return c;
                })
              );

              setToastNotification({
                title: `💬 ${targetContactName.split(' ')[0]} Replied to Jarvis!`,
                message: `"${delegationResult.contactSimulatedReply}" — Confirm with Jarvis to set on calendar.`,
                chatId: 'chat-gemini',
              });
            }, 4400);

            return;
          }
        } catch (err) {
          console.error('Delegation flow error:', err);
        }
      }

      // Normal chat with Gemini Assistant
      const formattedHistory = activeChat.messages.slice(-8).map((m) => ({
        role: (m.senderId === 'me' ? 'user' : 'model') as 'user' | 'model',
        text: m.text,
      }));

      const botResponse = await chatWithGemini(promptToGemini, formattedHistory, appointments);

      setChats((prev) =>
        prev.map((c) => {
          if (c.id === activeChat.id) {
            const aiMessage: Message = {
              id: `msg-gemini-${Date.now()}`,
              senderId: 'gemini-bot',
              senderName: "Jarvis (Jack's PA • +601137327302)",
              senderAvatar:
                'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
              text: botResponse.text,
              timestamp: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
              status: 'read',
              type: 'text',
              isAiGenerated: true,
            };

            return {
              ...c,
              isTyping: false,
              typingUser: undefined,
              messages: [
                ...c.messages.map((m) =>
                  m.id === userMessageId ? { ...m, status: 'read' as const } : m
                ),
                aiMessage,
              ],
            };
          }
          return c;
        })
      );
      return;
    }

    // Realistic Friend / Group simulated response
    const currentChatId = activeChat.id;
    const isGroup = activeChat.type === 'group';
    const contactName = isGroup ? activeChat.name : activeChat.participants[0]?.name || 'Friend';
    const groupMemberNames = isGroup ? activeChat.participants.map((p) => p.name) : [];

    // Set typing state after a brief delay
    setTimeout(() => {
      setChats((prev) =>
        prev.map((c) =>
          c.id === currentChatId
            ? {
                ...c,
                isTyping: true,
                typingUser: isGroup ? activeChat.participants[0]?.name || 'Friend' : contactName,
              }
            : c
        )
      );
    }, 800);

    // Call simulated reply API
    const simulated = await simulateFriendReply(
      activeChat.type,
      contactName,
      groupMemberNames,
      activeChat.messages,
      text
    );

    const delay = simulated.delayMs || 2200;

    setTimeout(() => {
      setChats((prev) =>
        prev.map((c) => {
          if (c.id === currentChatId) {
            const senderPerson = c.participants.find((p) => p.name === simulated.senderName) || c.participants[0];
            const incomingMsg: Message = {
              id: `msg-in-${Date.now()}`,
              senderId: senderPerson?.id || 'contact',
              senderName: simulated.senderName || contactName,
              senderAvatar: senderPerson?.avatar,
              text: simulated.text,
              timestamp: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
              status: 'read',
              type: 'text',
            };

            return {
              ...c,
              isTyping: false,
              typingUser: undefined,
              messages: [
                ...c.messages.map((m) =>
                  m.id === userMessageId ? { ...m, status: 'read' as const } : m
                ),
                incomingMsg,
              ],
            };
          }
          return c;
        })
      );
    }, delay);
  };

  const handleSendVoiceNote = (duration: number) => {
    if (!activeChat) return;
    const voiceMsg: Message = {
      id: `msg-voice-${Date.now()}`,
      senderId: 'me',
      senderName: 'Me',
      text: 'Voice note',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'delivered',
      type: 'voice',
      audioDuration: duration,
    };

    setChats((prev) =>
      prev.map((c) =>
        c.id === activeChat.id
          ? { ...c, messages: [...c.messages, voiceMsg] }
          : c
      )
    );
  };

  const handleSendAppointmentCard = (apt: Appointment, targetChatId?: string) => {
    const destChatId = targetChatId || activeChat.id;
    const aptMessage: Message = {
      id: `msg-apt-${Date.now()}`,
      senderId: 'me',
      senderName: 'Me',
      text: `📅 Invitation: ${apt.title}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'delivered',
      type: 'appointment',
      appointmentData: apt,
    };

    setChats((prev) =>
      prev.map((c) =>
        c.id === destChatId
          ? { ...c, messages: [...c.messages, aptMessage] }
          : c
      )
    );
  };

  const handleAddAppointment = (newApt: Appointment) => {
    setAppointments((prev) => {
      if (prev.some((a) => a.id === newApt.id)) return prev;
      return [...prev, newApt];
    });
  };

  const handleDeleteAppointment = (id: string) => {
    setAppointments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleAddReaction = (messageId: string, emoji: string) => {
    if (!activeChat) return;
    setChats((prev) =>
      prev.map((c) => {
        if (c.id === activeChat.id) {
          return {
            ...c,
            messages: c.messages.map((m) => {
              if (m.id === messageId) {
                const reactions = { ...(m.reactions || {}) };
                if (reactions[emoji]) {
                  if (!reactions[emoji].includes('Me')) {
                    reactions[emoji] = [...reactions[emoji], 'Me'];
                  }
                } else {
                  reactions[emoji] = ['Me'];
                }
                return { ...m, reactions };
              }
              return m;
            }),
          };
        }
        return c;
      })
    );
  };

  const handleDetectAppointmentsFromChat = async () => {
    if (!activeChat) return;
    const extracted = await extractAppointmentsFromChat(activeChat.name, activeChat.messages);
    if (extracted && extracted.length > 0) {
      for (const apt of extracted) {
        handleAddAppointment(apt);
      }
      setIsAppointmentsView(true);
    } else {
      setIsAppointmentsView(true);
    }
  };

  const handleShareSummaryToChat = (summaryText: string) => {
    handleSendMessage(summaryText, false);
  };

  const handleSendRoutineOrDinnerToBot = (text: string) => {
    const botChat = chats.find((c) => c.id === 'chat-gemini' || c.type === 'bot');
    const targetId = botChat ? botChat.id : activeChatId;

    const botMessage: Message = {
      id: `msg-bot-brief-${Date.now()}`,
      senderId: 'gemini-bot',
      senderName: 'WhatsApp AI Assistant (+601137327302)',
      senderAvatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'read',
      type: 'text',
      isAiGenerated: true,
    };

    setChats((prev) =>
      prev.map((c) =>
        c.id === targetId
          ? {
              ...c,
              messages: [...c.messages, botMessage],
              unreadCount: 0,
            }
          : c
      )
    );

    setActiveChatId(targetId);
    setIsAppointmentsView(false);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#efeae2] dark:bg-[#0c1317] text-neutral-900 dark:text-neutral-100 font-sans">
      {/* Sidebar List */}
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={(id) => {
          setActiveChatId(id);
          setIsAppointmentsView(false);
          // mark as read
          setChats((prev) =>
            prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
          );
        }}
        onOpenNewChat={() => setShowNewChatModal(true)}
        onOpenAppointments={() => setIsAppointmentsView(true)}
        isAppointmentsActive={isAppointmentsView}
        onOpenDraftAssistant={() => setShowDraftModal(true)}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
        onOpenPhoneModal={() => setShowPhoneModal(true)}
      />

      {/* Main Content View (Appointments Hub OR Active Chat) */}
      <main className="flex-1 flex flex-col h-full min-w-0 bg-[#efeae2] dark:bg-[#0c1317] relative">
        {isAppointmentsView ? (
          /* Appointments & Calendar Hub */
          <AppointmentsView
            appointments={appointments}
            chats={chats}
            onAddAppointment={handleAddAppointment}
            onDeleteAppointment={handleDeleteAppointment}
            onSendWhatsAppMessage={handleSendRoutineOrDinnerToBot}
            onShareToChat={(apt, targetChatId) => {
              handleSendAppointmentCard(apt, targetChatId);
              setIsAppointmentsView(false);
              setActiveChatId(targetChatId);
            }}
            onClose={() => setIsAppointmentsView(false)}
          />
        ) : activeChat ? (
          /* Active Chat Thread */
          <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
            {/* WhatsApp Top Header */}
            <ChatHeader
              chat={activeChat}
              onOpenSummary={() => setShowSummaryModal(true)}
              onOpenDraft={() => setShowDraftModal(true)}
              onDetectAppointments={handleDetectAppointmentsFromChat}
              onToggleInfoDrawer={() => setShowInfoDrawer(!showInfoDrawer)}
              onStartCall={(isVideo) => setActiveCall({ isVideo })}
              onOpenPhoneModal={() => setShowPhoneModal(true)}
            />

            {/* Message Stream */}
            <MessageList
              messages={activeChat.messages}
              isGroup={activeChat.type === 'group'}
              onAddAppointment={handleAddAppointment}
              onViewAppointment={() => setIsAppointmentsView(true)}
              onReaction={handleAddReaction}
              onReply={(m) => setReplyingTo(m)}
              smartReplies={smartReplies}
              isLoadingSmartReplies={isLoadingSmartReplies}
              onSelectSmartReply={(replyText) => handleSendMessage(replyText, false)}
              onRefreshSmartReplies={() => fetchSmartReplies(activeChat)}
              isBotChat={activeChat.type === 'bot'}
              pendingDelegation={pendingDelegation}
              onConfirmDelegation={handleConfirmDelegation}
              onCancelDelegation={handleCancelDelegation}
            />

            {/* Message Input Bar */}
            <MessageInput
              onSendMessage={handleSendMessage}
              onSendVoiceNote={handleSendVoiceNote}
              onOpenDraftAssistant={() => setShowDraftModal(true)}
              onOpenAppointmentPicker={() => setIsAppointmentsView(true)}
              replyingTo={replyingTo}
              onCancelReply={() => setReplyingTo(null)}
              isBotChat={activeChat.type === 'bot'}
            />
          </div>
        ) : (
          /* Empty / Welcome screen */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center select-none bg-[#f0f2f5] dark:bg-[#111b21]">
            <div className="w-16 h-16 rounded-2xl bg-emerald-600/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-200">
              Jarvis WhatsApp PA (+601137327302)
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-sm mt-1">
              Select Jarvis or a contact to coordinate appointments, text friends on your behalf, and sync to Google Calendar.
            </p>
          </div>
        )}

        {/* Global Toast Notification for PA Delegations */}
        {toastNotification && (
          <div className="absolute top-4 right-4 z-50 max-w-sm bg-white dark:bg-[#202c33] border border-emerald-500/40 rounded-xl p-3.5 shadow-xl flex items-start gap-3 animate-fadeIn">
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0 mt-0.5">
              <BellRing className="w-4 h-4 animate-bounce" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                {toastNotification.title}
              </h4>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5 leading-relaxed">
                {toastNotification.message}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveChatId(toastNotification.chatId);
                    setIsAppointmentsView(false);
                    setToastNotification(null);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  <span>Open Chat</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setToastNotification(null)}
              className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </main>

      {/* Right-side Contact/Group Info Drawer */}
      {showInfoDrawer && activeChat && !isAppointmentsView && (
        <ChatInfoDrawer
          chat={activeChat}
          appointments={appointments}
          onClose={() => setShowInfoDrawer(false)}
          onOpenSummary={() => setShowSummaryModal(true)}
          onOpenDraft={() => setShowDraftModal(true)}
          onDetectAppointments={handleDetectAppointmentsFromChat}
          onAddAppointment={handleAddAppointment}
          onStartCall={(isVideo) => setActiveCall({ isVideo })}
        />
      )}

      {/* Thread Summarizer Modal */}
      {showSummaryModal && activeChat && (
        <ThreadSummaryModal
          isOpen={showSummaryModal}
          onClose={() => setShowSummaryModal(false)}
          chatId={activeChat.id}
          chatName={activeChat.name}
          isGroup={activeChat.type === 'group'}
          messages={activeChat.messages}
          onAddAppointment={handleAddAppointment}
          onShareSummaryToChat={handleShareSummaryToChat}
        />
      )}

      {/* AI Smart Draft Assistant Modal */}
      {showDraftModal && activeChat && (
        <SmartDraftModal
          isOpen={showDraftModal}
          onClose={() => setShowDraftModal(false)}
          recipientName={activeChat.name}
          chatContext={activeChat.messages}
          onApplyDraft={(text, sendImmediately) => {
            if (sendImmediately) {
              handleSendMessage(text, false);
            } else {
              handleSendMessage(text, false);
            }
          }}
        />
      )}

      {/* New Conversation Modal */}
      {showNewChatModal && (
        <NewChatModal
          isOpen={showNewChatModal}
          onClose={() => setShowNewChatModal(false)}
          availableContacts={INITIAL_CONTACTS}
          onCreateChat={(newChat) => {
            setChats((prev) => [newChat, ...prev]);
            setActiveChatId(newChat.id);
            setIsAppointmentsView(false);
          }}
        />
      )}

      {/* Interactive Voice/Video Call Modal */}
      {activeCall && activeChat && (
        <CallModal
          isOpen={Boolean(activeCall)}
          isVideo={activeCall.isVideo}
          chat={activeChat}
          onEndCall={() => setActiveCall(null)}
        />
      )}

      {/* Real Phone WhatsApp Connection & Webhook Modal */}
      <PhoneConnectionModal
        isOpen={showPhoneModal}
        onClose={() => setShowPhoneModal(false)}
        botNumber="+601137327302"
      />

      {/* Persistent Floating QR Code & Pairing Button */}
      <div className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-40">
        <button
          type="button"
          onClick={() => setShowPhoneModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-full shadow-2xl border-2 border-white/20 text-xs font-bold transition-all"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-300 animate-ping" />
          <span>📱 Scan QR / Link Phone</span>
        </button>
      </div>
    </div>
  );
}

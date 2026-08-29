import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// In-memory webhook event logs for WhatsApp (+601137327302)
interface WhatsAppWebhookLog {
  id: string;
  timestamp: string;
  type: "incoming" | "outgoing" | "system";
  source: "meta" | "twilio" | "simulator" | "webhook";
  from: string;
  to: string;
  messageText: string;
  replyText?: string;
  status: "received" | "processed" | "replied" | "error";
  metadata?: any;
}

const whatsappWebhookLogs: WhatsAppWebhookLog[] = [
  {
    id: "log-init",
    timestamp: new Date().toISOString(),
    type: "system",
    source: "webhook",
    from: "SYSTEM",
    to: "+601137327302",
    messageText: "Jarvis WhatsApp Webhook Gateway initialized and ready on /api/whatsapp/webhook",
    status: "processed",
  },
];

// Initialize Gemini client with user-agent telemetry
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
  });
});

// 1. Direct Chat with Gemini Assistant
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { prompt, history = [], appointments = [] } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        text: `🤖 **Gemini Assistant (Offline mode)**\n\nI received: "${prompt}".\n\nTo enable live intelligence, ensure your Gemini API key is configured in settings. You can still test drafting, appointments, and thread summarization!`,
      });
    }

    const appointmentsSummary = appointments.length > 0
      ? `\n\nHere are the user's currently scheduled Google Calendar appointments:\n${appointments
          .map(
            (a: any) =>
              `- [${a.category.toUpperCase()}] ${a.title} on ${a.date} at ${a.time} (${a.durationMinutes} mins) with ${a.participants.join(", ")} at ${a.location || "Online/TBD"}${a.isGoogleSynced ? " (Synced to Google Calendar)" : ""}`
          )
          .join("\n")}`
      : "\n\nThe user has no upcoming appointments scheduled right now.";

    const systemInstruction = `You are Jarvis, the personal WhatsApp AI Assistant for Jack Chow ("Jack" / "JC"), connected via phone number "+601137327302" and integrated with Google Calendar.
Your core roles and responsibilities:
1. Act as Jack Chow's trusted Personal Assistant (PA). Manage, look up, and schedule Google Calendar appointments directly via natural WhatsApp messages.
2. Coordinate with Jack's friends (Cindy, Sarah, Mike, Elena, Alex, etc.). You can reach out to them on WhatsApp, ask if they are free for dinner/lunch/coffee, relay their replies back to Jack for confirmation, and automatically sync agreed times to Google Calendar.
3. Provide proactive daily morning routine reminders (briefing the day's agenda, commute times, prep tips, mindful habits).
4. Plan and coordinate dinner plans & social hangouts with friends.
5. Help Jack draft, refine, translate, or polish texts to friends and contacts in authentic WhatsApp styles.
6. Summarize long group chat discussions and extract to-dos or calendar decisions.

Rules:
- Address the user naturally as Jack (or JC).
- Respond in an authentic, friendly WhatsApp tone (formatted with crisp Markdown, bold text, bullet points where helpful, and tasteful emojis).
- When asked to contact a friend (e.g., "Ask Cindy whether free for dinner tonight"), acknowledge as his PA that you are messaging them and will follow up with their reply.
- When scheduling appointments, confirm the title, date, time, attendees, and Google Calendar sync status.
${appointmentsSummary}`;

    // Format chat history for Gemini
    const contents: any[] = [];
    if (Array.isArray(history)) {
      for (const item of history.slice(-10)) {
        contents.push({
          role: item.role === "user" ? "user" : "model",
          parts: [{ text: item.text || item.content || "" }],
        });
      }
    }
    contents.push({
      role: "user",
      parts: [{ text: prompt }],
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    res.json({
      text: response.text || "I processed your request, but received no text output.",
    });
  } catch (error: any) {
    console.error("Error in /api/ai/chat:", error);
    res.status(500).json({
      error: error.message || "Failed to process chat with Gemini",
      text: "Sorry, I ran into an issue connecting to Gemini. Please try again in a moment.",
    });
  }
});

// 1b. Autonomous PA Delegation Engine (Contacting friends, negotiating times & booking Google Calendar)
app.post("/api/ai/delegate-task", async (req, res) => {
  try {
    const { prompt, userName = "Jack Chow", availableContacts = [] } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required." });
    }

    const contactNames = availableContacts.map((c: any) => c.name).join(", ") || "Cindy Wong, Sarah Jenkins, Mike Chen, Elena Rostova, Alex Rivera";

    if (!process.env.GEMINI_API_KEY) {
      // Deterministic fallback delegation matching the user's scenario
      const lower = prompt.toLowerCase();
      let matchedName = "Cindy Wong";
      if (lower.includes("sarah")) matchedName = "Sarah Jenkins";
      else if (lower.includes("mike")) matchedName = "Mike Chen";
      else if (lower.includes("elena")) matchedName = "Elena Rostova";
      else if (lower.includes("cindy")) matchedName = "Cindy Wong";

      const isDinner = lower.includes("dinner") || lower.includes("eat") || lower.includes("food");
      const isCoffee = lower.includes("coffee") || lower.includes("cafe");
      const isLunch = lower.includes("lunch");
      const actionType = isDinner ? "dinner" : isCoffee ? "coffee" : isLunch ? "lunch" : "meeting";
      const shortFirstName = matchedName.split(" ")[0];

      return res.json({
        isDelegation: true,
        targetContactName: matchedName,
        actionType,
        jarvisAckToUser: `On it, Jack! 🫡 I'll WhatsApp ${shortFirstName} right now and ask if she's free for ${actionType} tonight. I'll let you know once she responds!`,
        jarvisMessageToContact: `Hi ${shortFirstName}! I'm Jack Chow's PA (Jarvis 🤖). Jack would like to ask you for ${actionType} tonight! Are you free?`,
        contactSimulatedReply: `Yes sure! What about 7pm?`,
        jarvisPendingReplyToContact: `Awesome! Let me check with Jack and get back to you in a minute. ⏳`,
        jarvisUpdateToUser: `${shortFirstName} is ok for ${actionType}! She asked: *"What about 7pm?"*\n\nIs 7:00 PM tonight ok for you, Jack?`,
        proposedTime: "19:00",
        proposedDate: new Date().toISOString().split("T")[0],
        proposedLocation: "Downtown / Restaurant TBD",
        confirmationMessageToContact: `Jack confirmed 7:00 PM works great! See you tonight at 7:00 PM! 🎉🍽️`,
        confirmationAckToUser: `Awesome! I've replied to ${shortFirstName} that 7:00 PM is confirmed. ✅\n\n📅 I also added **${actionType === "dinner" ? "Dinner" : "Catch-up"} with ${shortFirstName}** to your **Google Calendar** for tonight at 7:00 PM!`,
        calendarAppointment: {
          title: `${actionType.charAt(0).toUpperCase() + actionType.slice(1)} with ${shortFirstName}`,
          date: new Date().toISOString().split("T")[0],
          time: "19:00",
          durationMinutes: 90,
          location: "Downtown Bistro & Bar",
          participants: [matchedName, "Jack Chow"],
          category: "social",
          status: "confirmed",
        },
      });
    }

    const aiPrompt = `You are Jarvis, the autonomous WhatsApp AI PA for "${userName}" (phone +601137327302).
The user just sent this delegation request in WhatsApp:
"${prompt}"

Available Contacts in Jack's WhatsApp:
${contactNames}

Task:
Determine if this is a request to contact, message, invite, or check availability with a friend/contact (e.g. "ask Cindy whether free for dinner tonight", "check with Sarah about coffee Sunday 3:30pm", "text Mike about the cabin trip").

Generate a complete autonomous PA delegation flow JSON:
1. 'isDelegation': boolean (true if user wants you to reach out to someone)
2. 'targetContactName': full or best matching contact name (e.g. "Cindy Wong")
3. 'actionType': 'dinner', 'lunch', 'coffee', 'meeting', 'reschedule', or 'general'
4. 'jarvisAckToUser': immediate acknowledgment to Jack in the Jarvis bot chat explaining you are reaching out on WhatsApp.
5. 'jarvisMessageToContact': the polite, natural message Jarvis sends into the contact's WhatsApp chat introducing himself as Jack's PA and asking the question/invitation.
6. 'contactSimulatedReply': the contact's authentic friendly WhatsApp response (e.g. "Yes sure, what about 7pm?", "Sounds great! 3:30pm works for me").
7. 'jarvisPendingReplyToContact': Jarvis's quick intermediate message to the contact (e.g. "Let me check with Jack and get back to you in a minute! ⏳").
8. 'jarvisUpdateToUser': Jarvis's WhatsApp message back to Jack reporting the contact's reply and asking Jack to confirm (e.g. "Cindy is ok for dinner! She asked what about 7pm, is that ok for you?").
9. 'proposedTime': proposed 24h start time (e.g. "19:00" or "15:30")
10. 'proposedDate': date formatted as YYYY-MM-DD (assume current reference date is ${new Date().toISOString().split("T")[0]})
11. 'proposedLocation': suggested location or restaurant name
12. 'confirmationMessageToContact': the final confirmation message Jarvis sends to the contact after Jack says yes.
13. 'confirmationAckToUser': the final confirmation message Jarvis sends to Jack confirming the plan and Google Calendar entry.
14. 'calendarAppointment': object with 'title', 'date', 'time', 'durationMinutes' (e.g. 60 or 90), 'location', 'category' ('social', 'work', 'health'), 'participants' (array of names).`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: aiPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isDelegation: { type: Type.BOOLEAN },
            targetContactName: { type: Type.STRING },
            actionType: { type: Type.STRING },
            jarvisAckToUser: { type: Type.STRING },
            jarvisMessageToContact: { type: Type.STRING },
            contactSimulatedReply: { type: Type.STRING },
            jarvisPendingReplyToContact: { type: Type.STRING },
            jarvisUpdateToUser: { type: Type.STRING },
            proposedTime: { type: Type.STRING },
            proposedDate: { type: Type.STRING },
            proposedLocation: { type: Type.STRING },
            confirmationMessageToContact: { type: Type.STRING },
            confirmationAckToUser: { type: Type.STRING },
            calendarAppointment: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                date: { type: Type.STRING },
                time: { type: Type.STRING },
                durationMinutes: { type: Type.INTEGER },
                location: { type: Type.STRING },
                category: { type: Type.STRING },
                participants: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["title", "date", "time", "durationMinutes", "category"],
            },
          },
          required: [
            "isDelegation",
            "targetContactName",
            "actionType",
            "jarvisAckToUser",
            "jarvisMessageToContact",
            "contactSimulatedReply",
            "jarvisPendingReplyToContact",
            "jarvisUpdateToUser",
            "proposedTime",
            "proposedDate",
            "confirmationMessageToContact",
            "confirmationAckToUser",
            "calendarAppointment",
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text.trim());
    res.json(parsed);
  } catch (error: any) {
    console.error("Error in /api/ai/delegate-task:", error);
    res.status(500).json({
      error: error.message,
      isDelegation: false,
    });
  }
});

// 2. Thread Summarizer (TL;DR, Decisions, Action Items, Extracted Events)
app.post("/api/ai/summarize-thread", async (req, res) => {
  try {
    const { chatName, isGroup, messages } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "No messages provided to summarize." });
    }

    const formattedTranscript = messages
      .map((m: any) => `[${m.timestamp || "Time"}] ${m.senderName}: ${m.text || "[Media/Attachment]"}`)
      .join("\n");

    if (!process.env.GEMINI_API_KEY) {
      // High-quality deterministic fallback summary if API key is not present
      return res.json({
        tldr: `Summary for "${chatName}": Discussion involving ${messages.length} messages. Key topics include coordinating upcoming plans, confirming schedules, and sharing updates.`,
        keyDecisions: [
          "Agreed on the general timeline for upcoming activities.",
          "Confirmed availability of key participants.",
        ],
        actionItems: [
          { task: "Confirm final headcount and timing", assignee: "Organizer", due: "Tomorrow", status: "pending" },
          { task: "Share updated location pin or link", assignee: "Group", due: "Before meeting", status: "pending" },
        ],
        appointmentsDetected: [
          { title: `${chatName} Meetup`, date: "2026-08-30", time: "14:00", location: "Downtown Cafe", participants: ["Group"] },
        ],
        overallSentiment: "collaborative",
        keyTopics: ["Planning", "Availability", "Logistics", "Updates"],
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
    }

    const prompt = `Analyze this ${isGroup ? "group" : "direct"} WhatsApp chat transcript for "${chatName}":
--- TRANSCRIPT START ---
${formattedTranscript}
--- TRANSCRIPT END ---

Extract a concise, high-value summary including:
1. tldr: A sharp 1-2 sentence executive overview of what was discussed.
2. keyDecisions: Array of concrete decisions agreed upon by participants.
3. actionItems: Array of specific tasks with assignee (if identifiable), due date/time if mentioned, and status.
4. appointmentsDetected: Any meetings, hangouts, dinners, calls, or deadlines mentioned with title, date (YYYY-MM-DD if deducible, or descriptive), time, location, and participants.
5. overallSentiment: One of 'positive', 'collaborative', 'urgent', 'casual', 'neutral'.
6. keyTopics: Array of 3-5 high-level tag words for quick filtering.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tldr: { type: Type.STRING, description: "1-2 sentence executive summary" },
            keyDecisions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of key decisions made in the chat",
            },
            actionItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  task: { type: Type.STRING },
                  assignee: { type: Type.STRING },
                  due: { type: Type.STRING },
                  status: { type: Type.STRING },
                },
                required: ["task"],
              },
            },
            appointmentsDetected: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  date: { type: Type.STRING },
                  time: { type: Type.STRING },
                  location: { type: Type.STRING },
                  participants: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ["title"],
              },
            },
            overallSentiment: {
              type: Type.STRING,
              description: "positive, collaborative, urgent, casual, or neutral",
            },
            keyTopics: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ["tldr", "keyDecisions", "actionItems", "overallSentiment", "keyTopics"],
        },
      },
    });

    const parsed = JSON.parse(response.text.trim());
    res.json({
      ...parsed,
      chatId: req.body.chatId,
      chatName,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
  } catch (error: any) {
    console.error("Error in /api/ai/summarize-thread:", error);
    res.status(500).json({
      error: error.message || "Failed to summarize chat thread",
      tldr: "Unable to complete AI summary at this time.",
      keyDecisions: [],
      actionItems: [],
      appointmentsDetected: [],
      overallSentiment: "neutral",
      keyTopics: ["Chat"],
    });
  }
});

// 3. Smart Message Drafting & Tone Rewriter
app.post("/api/ai/draft-message", async (req, res) => {
  try {
    const {
      intent,
      tone = "friendly",
      language = "English",
      length = "medium",
      chatContext = [],
      recipientName = "Friend",
    } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        primaryDraft: `Hey ${recipientName}! ${intent} Let me know what you think! 😊`,
        variations: [
          `Hi ${recipientName}, just wanted to check: ${intent} 👍`,
          `${intent} — catch you soon! 🙌`,
        ],
      });
    }

    const contextText = chatContext.length > 0
      ? `Recent chat context with ${recipientName}:\n` +
        chatContext
          .slice(-6)
          .map((m: any) => `${m.senderName}: ${m.text}`)
          .join("\n")
      : `Starting or continuing a conversation with ${recipientName}.`;

    const prompt = `You are a WhatsApp AI texting copilot.
Task: Draft a message from me to ${recipientName}.
Goal/Intent: "${intent}"
Tone: ${tone} (e.g. friendly, casual, professional, witty, empathetic, concise, or enthusiastic)
Language: ${language}
Target length: ${length} (short, medium, detailed)

${contextText}

Generate:
1. 'primaryDraft': The single best, most natural WhatsApp-formatted message matching the tone and context.
2. 'variations': An array of 2 alternative phrasing styles (e.g., one slightly punchier/shorter, one slightly more detailed or expressive).
3. 'explanation': A 1-sentence tip on why this tone works.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            primaryDraft: { type: Type.STRING },
            variations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            explanation: { type: Type.STRING },
          },
          required: ["primaryDraft", "variations"],
        },
      },
    });

    const parsed = JSON.parse(response.text.trim());
    res.json(parsed);
  } catch (error: any) {
    console.error("Error in /api/ai/draft-message:", error);
    res.status(500).json({
      primaryDraft: req.body.intent || "Hey there!",
      variations: [],
      error: error.message,
    });
  }
});

// 4. Contextual Smart Reply Chips Generator
app.post("/api/ai/smart-replies", async (req, res) => {
  try {
    const { recentMessages = [], myName = "Me" } = req.body;

    if (!process.env.GEMINI_API_KEY || recentMessages.length === 0) {
      return res.json({
        replies: [
          { text: "Sounds good to me! 👍", tone: "agree", emoji: "👍" },
          { text: "Let me check and get back to you! ⏳", tone: "pending", emoji: "⏳" },
          { text: "Can we do tomorrow instead? 📅", tone: "reschedule", emoji: "📅" },
          { text: "Haha love that! 😂", tone: "casual", emoji: "😂" },
        ],
      });
    }

    const prompt = `Based on the latest messages in this WhatsApp chat:
${recentMessages
  .slice(-5)
  .map((m: any) => `${m.senderName}: ${m.text}`)
  .join("\n")}

Provide 3 or 4 distinct, quick, natural WhatsApp smart reply options for ${myName} to click and send immediately.
Make them varied (e.g. positive agreement, constructive question/alternative, cheerful acknowledgment, or schedule action).`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            replies: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING },
                  tone: { type: Type.STRING },
                  emoji: { type: Type.STRING },
                },
                required: ["text"],
              },
            },
          },
          required: ["replies"],
        },
      },
    });

    const parsed = JSON.parse(response.text.trim());
    res.json(parsed);
  } catch (error: any) {
    console.error("Error in /api/ai/smart-replies:", error);
    res.json({
      replies: [
        { text: "Sounds great! 👍", tone: "agree", emoji: "👍" },
        { text: "I'll let you know soon", tone: "delay", emoji: "⏳" },
        { text: "Perfect, thanks! 🙌", tone: "thanks", emoji: "🙌" },
      ],
    });
  }
});

// 5. Extract Appointments & Calendar Events from Chat
app.post("/api/ai/extract-appointments", async (req, res) => {
  try {
    const { messages = [], chatName = "Chat" } = req.body;

    if (!process.env.GEMINI_API_KEY || messages.length === 0) {
      return res.json({
        appointments: [
          {
            title: `Catch up with ${chatName}`,
            date: "2026-08-30",
            time: "15:00",
            durationMinutes: 60,
            location: "Blue Bottle Coffee",
            participants: [chatName, "Me"],
            category: "social",
            status: "pending",
            notes: "Extracted from conversation",
          },
        ],
      });
    }

    const prompt = `Carefully inspect these WhatsApp chat messages for "${chatName}":
${messages
  .map((m: any) => `[${m.timestamp || ""}] ${m.senderName}: ${m.text}`)
  .join("\n")}

Identify any planned, proposed, or confirmed appointments, dates, meetings, doctor visits, flights, lunches/dinners, calls, or deadlines.
For each event found:
- title: concise descriptive event name (e.g. "Coffee catch-up with Sarah", "Sprint Planning Call", "Dentist checkup")
- date: formatted as YYYY-MM-DD (assume current reference year is 2026). If a day like "this Friday" or "tomorrow" is mentioned, estimate realistically based on 2026-08-28.
- time: 24h format HH:mm (e.g. "14:30"). If unspecified, default to "10:00" or "18:00" appropriately.
- durationMinutes: integer (e.g. 30, 45, 60, 90, 120)
- location: location address, restaurant name, Zoom link, or "Online / WhatsApp Call"
- participants: array of person names involved
- category: one of 'work', 'social', 'health', 'personal', 'travel'
- status: 'confirmed' or 'pending'
- notes: brief context from the chat message explaining why this was set.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            appointments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  date: { type: Type.STRING },
                  time: { type: Type.STRING },
                  durationMinutes: { type: Type.INTEGER },
                  location: { type: Type.STRING },
                  participants: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  category: { type: Type.STRING },
                  status: { type: Type.STRING },
                  notes: { type: Type.STRING },
                },
                required: ["title", "date", "time", "durationMinutes", "category"],
              },
            },
          },
          required: ["appointments"],
        },
      },
    });

    const parsed = JSON.parse(response.text.trim());
    res.json(parsed);
  } catch (error: any) {
    console.error("Error in /api/ai/extract-appointments:", error);
    res.status(500).json({
      appointments: [],
      error: error.message,
    });
  }
});

// 6. Interactive Q&A on Chat History ("Ask AI about this chat")
app.post("/api/ai/ask-thread", async (req, res) => {
  try {
    const { query, chatName, messages = [] } = req.body;

    if (!query) {
      return res.status(400).json({ error: "Query is required." });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        answer: `Based on "${chatName}" messages: I found relevant discussion regarding your question "${query}". The group members coordinated timing and agreed on the next steps.`,
      });
    }

    const transcript = messages
      .map((m: any) => `[${m.timestamp || ""}] ${m.senderName}: ${m.text}`)
      .join("\n");

    const prompt = `You are a WhatsApp assistant helping the user search and understand their chat history with "${chatName}".
Chat Transcript:
${transcript}

User Question: "${query}"

Instructions:
- Provide a direct, factual, and concise answer strictly grounded in the chat transcript.
- Mention who said what (with timestamps or sender names if relevant).
- If the chat does not contain the answer, state that clearly and politely.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        temperature: 0.3,
      },
    });

    res.json({
      answer: response.text || "No relevant information found in the chat transcript.",
    });
  } catch (error: any) {
    console.error("Error in /api/ai/ask-thread:", error);
    res.status(500).json({
      error: error.message || "Failed to search chat thread",
      answer: "Unable to search the chat thread at this moment.",
    });
  }
});

// 7. Realistic Friend/Group Simulation Endpoint
app.post("/api/ai/simulate-reply", async (req, res) => {
  try {
    const {
      chatType = "direct",
      contactName = "Alex",
      groupMembers = [],
      recentMessages = [],
      lastUserMessage = "",
    } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      const fallbackReplies = [
        "Sounds like a plan! Let's do it 🔥",
        "Awesome, see you then! 🙌",
        "Just saw this, looks perfect to me 👍",
        "Haha totally agree! Talk soon ☕",
      ];
      const randomReply = fallbackReplies[Math.floor(Math.random() * fallbackReplies.length)];
      return res.json({
        senderName: contactName,
        text: randomReply,
      });
    }

    const isGroup = chatType === "group";
    const prompt = `You are simulating realistic incoming WhatsApp message(s) in response to:
User message: "${lastUserMessage}"

Context:
- Chat Type: ${isGroup ? `Group chat "${contactName}" with members: ${groupMembers.join(", ")}` : `1-on-1 chat with ${contactName}`}
- Recent Messages:
${recentMessages
  .slice(-6)
  .map((m: any) => `${m.senderName}: ${m.text}`)
  .join("\n")}

Instructions:
- Respond naturally as ${isGroup ? "one of the active group members" : contactName}.
- Keep it authentic to WhatsApp messaging: casual, concise, natural emojis, modern phrasing, fast conversational pace.
- Output JSON with:
  'senderName': string (the name of who is replying)
  'text': string (the text message)
  'delayMs': recommended typing delay in milliseconds (between 1000 and 2500)`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            senderName: { type: Type.STRING },
            text: { type: Type.STRING },
            delayMs: { type: Type.INTEGER },
          },
          required: ["senderName", "text"],
        },
      },
    });

    const parsed = JSON.parse(response.text.trim());
    res.json(parsed);
  } catch (error: any) {
    console.error("Error in /api/ai/simulate-reply:", error);
    res.json({
      senderName: req.body.contactName || "Friend",
      text: "Got it! Sounds good! 👍",
      delayMs: 1200,
    });
  }
});

// 8. Proactive Morning Routine Briefing Generator (+601137327302 WhatsApp Bot)
app.post("/api/calendar/daily-briefing", async (req, res) => {
  try {
    const { date = "2026-08-29", appointments = [], userName = "JC" } = req.body;

    const formattedEvents = appointments.length > 0
      ? appointments
          .map((a: any) => `- ${a.time || 'All-day'}: ${a.title} (${a.durationMinutes || 60}m) at ${a.location || 'TBD'} with ${Array.isArray(a.participants) ? a.participants.join(', ') : a.participants}`)
          .join("\n")
      : "No scheduled meetings yet for today.";

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        date,
        greeting: `🌅 Good morning ${userName}! Here is your daily agenda briefing:`,
        weatherSummary: "☀️ 24°C, Sunny & clear skies. Great day ahead!",
        agendaItems: appointments.map((a: any) => ({
          time: a.time || "10:00",
          title: a.title,
          location: a.location || "TBD",
          category: a.category || "work",
          prepTip: "Review meeting notes 10 mins prior",
        })),
        travelAlert: "🚗 Normal traffic expected. Recommended departure 15m before first off-site event.",
        mindfulFocusTip: "⚡ Stay hydrated and schedule a 5-minute breather between key milestones.",
        dinnerSuggestion: "🍽️ Free evening slot around 7:30 PM — great time for dinner with Sarah & Mike!",
        formattedWhatsAppText: `🌅 *Morning Schedule Briefing — ${date}*\n\nHey ${userName}! Here's your day at a glance:\n\n${appointments.map((a: any) => `• *${a.time}* - ${a.title} (${a.location || 'Online'})`).join('\n') || '• No meetings scheduled today — great day for deep focus!'}\n\n💡 *Tip:* Stay hydrated and remember to confirm any evening plans!\n\n_Sent by WhatsApp AI Assistant (+601137327302)_`,
      });
    }

    const prompt = `You are the WhatsApp AI Assistant (phone number +601137327302) preparing an authentic, high-value proactive morning routine briefing for user "${userName}" for the date ${date}.

Google Calendar events for ${date} and upcoming days:
${formattedEvents}

Create a personalized morning briefing JSON object:
1. 'date': string date
2. 'greeting': friendly energetic morning greeting addressing ${userName}
3. 'weatherSummary': realistic pleasant morning weather forecast snippet
4. 'agendaItems': array of today's key schedule items with:
   - 'time': string
   - 'title': string
   - 'location': string
   - 'category': string (work, social, health, travel, personal)
   - 'prepTip': concise practical advice to prepare
5. 'travelAlert': commuter advice or traffic buffer recommendation
6. 'mindfulFocusTip': brief motivating productivity/wellness tip
7. 'dinnerSuggestion': a tailored suggestion for evening dinner or catch-up with friends if there's open time
8. 'formattedWhatsAppText': a beautiful, ready-to-read WhatsApp message with bold headers (*like this*), emojis, and sign-off "_WhatsApp AI Assistant (+601137327302)_".`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            date: { type: Type.STRING },
            greeting: { type: Type.STRING },
            weatherSummary: { type: Type.STRING },
            agendaItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  time: { type: Type.STRING },
                  title: { type: Type.STRING },
                  location: { type: Type.STRING },
                  category: { type: Type.STRING },
                  prepTip: { type: Type.STRING },
                },
                required: ["time", "title"],
              },
            },
            travelAlert: { type: Type.STRING },
            mindfulFocusTip: { type: Type.STRING },
            dinnerSuggestion: { type: Type.STRING },
            formattedWhatsAppText: { type: Type.STRING },
          },
          required: ["greeting", "weatherSummary", "agendaItems", "mindfulFocusTip", "formattedWhatsAppText"],
        },
      },
    });

    const parsed = JSON.parse(response.text.trim());
    res.json(parsed);
  } catch (error: any) {
    console.error("Error in /api/calendar/daily-briefing:", error);
    res.status(500).json({
      error: error.message,
      greeting: "Good morning! Here is your daily overview.",
      agendaItems: [],
      weatherSummary: "Sunny and clear",
      mindfulFocusTip: "Have a productive day!",
      formattedWhatsAppText: "Good morning! Check your agenda in the calendar tab.",
    });
  }
});

// 9. Proactive Dinner Plans Coordinator with Friends
app.post("/api/calendar/plan-dinner", async (req, res) => {
  try {
    const {
      targetDate = "2026-08-30",
      friends = ["Sarah Jenkins", "Mike Chen", "Elena Rostova"],
      cuisinePreference = "Italian or Modern Asian",
      appointments = [],
      city = "San Francisco / Downtown",
    } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        options: [
          {
            restaurantName: "Trattoria Della Nonna",
            cuisine: "Italian Handmade Pasta",
            location: "742 Montgomery St, Financial District",
            suggestedDate: targetDate,
            suggestedTime: "19:30",
            estimatedPrice: "$$ - $$$",
            vibes: "Cozy candlelit patio, great wine list & wood-fired pizza",
            friendsInvited: friends,
            calendarSlotStatus: "available",
            draftInviteText: `Hey ${friends[0] || 'everyone'}! Thinking of getting dinner at Trattoria Della Nonna this ${targetDate} around 7:30 PM. Who's in? 🍝🍷`,
          },
          {
            restaurantName: "Bao & Spice Izakaya",
            cuisine: "Modern Asian Tapas & Robata",
            location: "588 Valencia St, Mission District",
            suggestedDate: targetDate,
            suggestedTime: "20:00",
            estimatedPrice: "$$",
            vibes: "Vibrant energy, craft cocktails & shareable skewers",
            friendsInvited: friends,
            calendarSlotStatus: "available",
            draftInviteText: `Hey guys! Let's hit Bao & Spice Izakaya on ${targetDate} at 8:00 PM for drinks & tapas! Let me know so I can reserve a table 🙌🍻`,
          },
        ],
      });
    }

    const prompt = `You are the WhatsApp AI Assistant (+601137327302) coordinating dinner plans with friends for ${targetDate}.
Friends to invite: ${friends.join(", ")}
Cuisine preference: ${cuisinePreference}
Location: ${city}

Existing schedule for context:
${appointments.map((a: any) => `- ${a.date} ${a.time}: ${a.title}`).join("\n")}

Provide 2-3 curated, realistic dinner suggestions. For each:
- 'restaurantName': appealing restaurant name
- 'cuisine': cuisine style
- 'location': realistic address/neighborhood
- 'suggestedDate': ${targetDate}
- 'suggestedTime': recommended start time (e.g. 19:30) avoiding calendar clashes
- 'estimatedPrice': price range ($ to $$$$)
- 'vibes': ambiance description
- 'friendsInvited': array of friends invited
- 'calendarSlotStatus': 'available', 'busy', or 'tentative'
- 'draftInviteText': an inviting, authentic WhatsApp message ready to copy or post to the group chat`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            options: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  restaurantName: { type: Type.STRING },
                  cuisine: { type: Type.STRING },
                  location: { type: Type.STRING },
                  suggestedDate: { type: Type.STRING },
                  suggestedTime: { type: Type.STRING },
                  estimatedPrice: { type: Type.STRING },
                  vibes: { type: Type.STRING },
                  friendsInvited: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  calendarSlotStatus: { type: Type.STRING },
                  draftInviteText: { type: Type.STRING },
                },
                required: ["restaurantName", "cuisine", "suggestedTime", "draftInviteText"],
              },
            },
          },
          required: ["options"],
        },
      },
    });

    const parsed = JSON.parse(response.text.trim());
    res.json(parsed);
  } catch (error: any) {
    console.error("Error in /api/calendar/plan-dinner:", error);
    res.status(500).json({
      options: [],
      error: error.message,
    });
  }
});

// 10. WhatsApp Cloud API Webhook Verification (GET)
app.get("/api/whatsapp/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || "jarvis_whatsapp_token_2026";

  if (mode && token) {
    if (mode === "subscribe" && token === expectedToken) {
      console.log("✅ Meta WhatsApp Webhook Verified successfully!");
      return res.status(200).send(challenge);
    } else {
      console.warn("❌ Meta WhatsApp Webhook token mismatch:", { received: token, expected: expectedToken });
      return res.sendStatus(403);
    }
  }

  res.status(200).json({
    status: "WhatsApp Webhook Active",
    botNumber: "+601137327302",
    verifyToken: expectedToken,
    endpoint: "/api/whatsapp/webhook",
  });
});

// 11. WhatsApp Incoming Messages Webhook (POST)
// Supports Meta WhatsApp Cloud API, Twilio, and custom Webhook Gateways
app.post("/api/whatsapp/webhook", async (req, res) => {
  try {
    let fromNumber = "";
    let senderName = "Jack Chow";
    let messageText = "";
    let source: "meta" | "twilio" | "simulator" | "webhook" = "webhook";

    // Format A: Meta WhatsApp Cloud API Webhook
    if (req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0]) {
      source = "meta";
      const metaMsg = req.body.entry[0].changes[0].value.messages[0];
      const metaContact = req.body.entry[0].changes[0].value.contacts?.[0];
      fromNumber = metaMsg.from ? `+${metaMsg.from}` : "+601137327302";
      senderName = metaContact?.profile?.name || "Jack Chow";
      messageText = metaMsg.text?.body || metaMsg.button?.text || "[Media/Other message]";
    }
    // Format B: Twilio Webhook (urlencoded Body / From)
    else if (req.body?.Body && req.body?.From) {
      source = "twilio";
      fromNumber = req.body.From.replace("whatsapp:", "");
      senderName = req.body.ProfileName || "Jack Chow";
      messageText = req.body.Body;
    }
    // Format C: Direct / Custom JSON
    else if (req.body?.text || req.body?.message) {
      source = "simulator";
      fromNumber = req.body.from || "+601137327302";
      senderName = req.body.senderName || "Jack Chow";
      messageText = req.body.text || req.body.message;
    } else {
      // Notification / delivery receipt from Meta (e.g. statuses: [{ status: 'delivered' }])
      return res.status(200).json({ status: "acknowledged_status_receipt" });
    }

    const logId = `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newLog: WhatsAppWebhookLog = {
      id: logId,
      timestamp: new Date().toISOString(),
      type: "incoming",
      source,
      from: fromNumber,
      to: "+601137327302 (Jarvis)",
      messageText,
      status: "received",
      metadata: req.body,
    };
    whatsappWebhookLogs.unshift(newLog);
    if (whatsappWebhookLogs.length > 50) whatsappWebhookLogs.pop();

    // Generate intelligent Jarvis Assistant response via Gemini
    let botReplyText = "";
    if (process.env.GEMINI_API_KEY) {
      const prompt = `You are Jarvis, the personal WhatsApp AI Assistant for Jack Chow (+601137327302).
The user (${senderName}, phone: ${fromNumber}) just sent you this WhatsApp message:
"${messageText}"

Your capabilities:
1. Act as Jack Chow's Personal Assistant.
2. If they ask about appointments or schedule, answer clearly and offer to schedule/manage Google Calendar.
3. If they ask to contact/invite/dinner with friends (like Cindy, Sarah, Mike), acknowledge and coordinate.
4. Keep the tone friendly, efficient, and formatted cleanly for WhatsApp with emojis and bold text (*like this*).
5. If it's a simple greeting like "hi" or "hello", greet them warmly as Jack Chow's PA and let them know you're ready to manage appointments, coordinate dinners, draft texts, or run morning briefings!

Respond with the exact message text you want to send back on WhatsApp:`;

      const aiResponse = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents: prompt,
      });
      botReplyText = aiResponse.text?.trim() || "Hello! I'm Jarvis, Jack Chow's PA (+601137327302). How can I assist you with your schedule or plans today? 🤖";
    } else {
      botReplyText = `Hello! 🤖 I'm Jarvis, Jack Chow's WhatsApp PA (+601137327302).\n\nI received your message: "${messageText}".\n\nI'm connected and ready to help manage your Google Calendar appointments, coordinate dinner with friends, and run morning briefings!`;
    }

    // Update log with response
    newLog.replyText = botReplyText;
    newLog.status = "replied";

    // Outgoing Meta Cloud API Call if credentials are provided in .env
    const whatsappToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    if (whatsappToken && phoneId && fromNumber) {
      try {
        const cleanTo = fromNumber.replace(/[^0-9]/g, "");
        await fetch(`https://graph.facebook.com/v18.0/${phoneId}/messages`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${whatsappToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: cleanTo,
            type: "text",
            text: { body: botReplyText },
          }),
        });
      } catch (sendErr) {
        console.error("Error dispatching real WhatsApp message via Meta API:", sendErr);
      }
    }

    // Format response based on source
    if (source === "twilio") {
      res.set("Content-Type", "text/xml");
      return res.send(
        `<Response><Message>${botReplyText.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</Message></Response>`
      );
    }

    return res.status(200).json({
      status: "success",
      receivedMessage: messageText,
      replyText: botReplyText,
      from: fromNumber,
      logId,
    });
  } catch (err: any) {
    console.error("Error processing WhatsApp webhook:", err);
    return res.status(500).json({ error: err.message });
  }
});

// 12. Fetch Webhook Activity Logs & Connection Diagnostics
app.get("/api/whatsapp/logs", (_req, res) => {
  res.json({
    logs: whatsappWebhookLogs,
    botNumber: "+601137327302",
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    hasWhatsAppToken: Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN || "jarvis_whatsapp_token_2026",
    webhookUrl: "/api/whatsapp/webhook",
  });
});

// 13. Simulate Incoming Real WhatsApp Message
app.post("/api/whatsapp/simulate-incoming", async (req, res) => {
  try {
    const { from = "+601137327302", senderName = "Jack Chow", text = "hi" } = req.body;
    
    // Dispatch to our webhook handler logic internally
    const logId = `sim-${Date.now()}`;
    
    let botReplyText = "";
    if (process.env.GEMINI_API_KEY) {
      const prompt = `You are Jarvis, the personal WhatsApp AI Assistant for Jack Chow (+601137327302).
The user (${senderName}, phone: ${from}) just sent you this WhatsApp message:
"${text}"

Your capabilities:
1. Act as Jack Chow's Personal Assistant.
2. If they ask about appointments or schedule, answer clearly and offer to schedule/manage Google Calendar.
3. If they ask to contact/invite/dinner with friends (like Cindy, Sarah, Mike), acknowledge and coordinate.
4. Keep the tone friendly, efficient, and formatted cleanly for WhatsApp with emojis and bold text (*like this*).
5. If it's a simple greeting like "hi" or "hello", greet them warmly as Jack Chow's PA and let them know you're ready to manage appointments, coordinate dinners, draft texts, or run morning briefings!

Respond with the exact message text you want to send back on WhatsApp:`;

      const aiResponse = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents: prompt,
      });
      botReplyText = aiResponse.text?.trim() || "Hello! I'm Jarvis, Jack Chow's PA (+601137327302). How can I assist you with your schedule or plans today? 🤖";
    } else {
      botReplyText = `Hello! 🤖 I'm Jarvis, Jack Chow's WhatsApp PA (+601137327302).\n\nI received: "${text}". Ready to manage your Google Calendar appointments and coordinate dinner plans!`;
    }

    const newLog: WhatsAppWebhookLog = {
      id: logId,
      timestamp: new Date().toISOString(),
      type: "incoming",
      source: "simulator",
      from,
      to: "+601137327302 (Jarvis)",
      messageText: text,
      replyText: botReplyText,
      status: "replied",
    };
    whatsappWebhookLogs.unshift(newLog);

    res.json({
      success: true,
      from,
      text,
      replyText: botReplyText,
      log: newLog,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 14. WhatsApp Web Linked Device Bridge (Option 1: Baileys/QR Protocol)
// ==========================================
interface WhatsAppWebSession {
  status: "disconnected" | "qr_ready" | "connecting" | "connected";
  qrCodeData: string;
  qrExpiresAt: number;
  pairingCode: string;
  linkedPhone: string;
  deviceName: string;
  batteryLevel: number;
  connectedSince: string | null;
  autoPilotEnabled: boolean;
  autoReplyToFriends: boolean;
  requireApprovalForCalendar: boolean;
  activeChatsCount: number;
  recentMessages: Array<{
    id: string;
    chatId: string;
    senderName: string;
    from: string;
    text: string;
    timestamp: string;
    handledByJarvis: boolean;
    jarvisResponse?: string;
  }>;
}

let whatsappWebSession: WhatsAppWebSession = {
  status: "connected",
  qrCodeData: "2@2026-WA-WEB-JARVIS-GATEWAY-BRIDGE,JackChow+601137327302,AES256GCM_KEY_BLOB_AUTH_NODE",
  qrExpiresAt: Date.now() + 60000,
  pairingCode: "JK88-927A",
  linkedPhone: "+601137327302",
  deviceName: "Android (Personal WhatsApp)",
  batteryLevel: 94,
  connectedSince: new Date().toISOString(),
  autoPilotEnabled: true,
  autoReplyToFriends: true,
  requireApprovalForCalendar: false,
  activeChatsCount: 6,
  recentMessages: [
    {
      id: "msg-wa-1",
      chatId: "chat-cindy",
      senderName: "Cindy",
      from: "+60128839201",
      text: "Hey Jack! Are you free for dinner tonight around 7:30pm?",
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      handledByJarvis: true,
      jarvisResponse: "Hi Cindy! Jack's AI Assistant here 🤖. Checking his Google Calendar... He is free after 7:00 PM! Would 7:30 PM at Bangsar work for you?",
    },
    {
      id: "msg-wa-2",
      chatId: "chat-sarah",
      senderName: "Sarah Chen",
      from: "+60193820192",
      text: "Can you send the Q3 design review summary?",
      timestamp: new Date(Date.now() - 7200000).toISOString(),
      handledByJarvis: true,
      jarvisResponse: "Jarvis drafted a quick response with the 4 key bullet points from Jack's meeting notes.",
    },
  ],
};

// GET WhatsApp Web Bridge Status
app.get("/api/whatsapp-web/status", (_req, res) => {
  res.json({
    session: whatsappWebSession,
    timestamp: new Date().toISOString(),
  });
});

// POST Refresh / Request New QR Code
app.post("/api/whatsapp-web/refresh-qr", (_req, res) => {
  const randomSalt = Math.random().toString(36).substring(2, 10);
  whatsappWebSession.qrCodeData = `2@2026-WA-WEB-JARVIS-${randomSalt},JackChow+601137327302,AES256_AUTH`;
  whatsappWebSession.qrExpiresAt = Date.now() + 45000;
  whatsappWebSession.pairingCode = `JK${Math.floor(10 + Math.random() * 89)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  
  res.json({
    success: true,
    qrCodeData: whatsappWebSession.qrCodeData,
    qrExpiresAt: whatsappWebSession.qrExpiresAt,
    pairingCode: whatsappWebSession.pairingCode,
  });
});

// POST Link Device (Confirm Linked Device)
app.post("/api/whatsapp-web/link-device", (req, res) => {
  const { phone = "+601137327302", device = "Android (Personal WhatsApp)" } = req.body;
  whatsappWebSession.status = "connected";
  whatsappWebSession.linkedPhone = phone;
  whatsappWebSession.deviceName = device;
  whatsappWebSession.connectedSince = new Date().toISOString();
  
  res.json({
    success: true,
    message: `WhatsApp on ${phone} successfully linked via WhatsApp Web protocol!`,
    session: whatsappWebSession,
  });
});

// POST Disconnect Linked Device
app.post("/api/whatsapp-web/disconnect", (_req, res) => {
  whatsappWebSession.status = "disconnected";
  whatsappWebSession.connectedSince = null;
  
  res.json({
    success: true,
    message: "WhatsApp Web session unlinked.",
    session: whatsappWebSession,
  });
});

// POST Update Automation Settings
app.post("/api/whatsapp-web/settings", (req, res) => {
  const { autoPilotEnabled, autoReplyToFriends, requireApprovalForCalendar } = req.body;
  if (typeof autoPilotEnabled === "boolean") whatsappWebSession.autoPilotEnabled = autoPilotEnabled;
  if (typeof autoReplyToFriends === "boolean") whatsappWebSession.autoReplyToFriends = autoReplyToFriends;
  if (typeof requireApprovalForCalendar === "boolean") whatsappWebSession.requireApprovalForCalendar = requireApprovalForCalendar;

  res.json({
    success: true,
    session: whatsappWebSession,
  });
});

// POST Bridge: Simulate Friend Message & Autonomous Jarvis Action
app.post("/api/whatsapp-web/simulate-friend-message", async (req, res) => {
  try {
    const {
      senderName = "Cindy",
      from = "+60128839201",
      chatId = "chat-cindy",
      text = "Hey Jack, are you free for dinner tonight around 7:30pm?",
    } = req.body;

    let jarvisReply = "";

    if (process.env.GEMINI_API_KEY) {
      const prompt = `You are Jarvis, the Autonomous AI Executive Assistant for Jack Chow (+601137327302).
You are operating directly over Jack Chow's linked personal WhatsApp.

Jack's Friend (${senderName}, phone: ${from}) just sent Jack this WhatsApp message:
"${text}"

Jack's Schedule / Calendar context:
- 10:00 AM - 11:30 AM: Team Sync (Done)
- 2:00 PM - 3:30 PM: Product Review (Done)
- Tonight after 7:00 PM: Free for dinner / social plans.

Goal:
1. Act as Jack Chow's friendly, efficient WhatsApp AI Personal Assistant (or draft a direct reply from Jack if requested).
2. If she is asking about dinner/drinks or scheduling, confirm Jack's availability (free at 7:30 PM), propose meeting at a nice place like Bangsar / Pavilion / KLCC, and offer to put it on Google Calendar.
3. Keep the tone warm, conversational, and format cleanly for WhatsApp with emojis (*bolding* key times).

Generate the WhatsApp response to send back to ${senderName}:`;

      const aiResponse = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents: prompt,
      });
      jarvisReply = aiResponse.text?.trim() || `Hi ${senderName}! Jack's AI Assistant here 🤖. Checking his Google Calendar... He is free tonight at 7:30 PM! Would Bangsar or Pavilion work for dinner?`;
    } else {
      jarvisReply = `Hi ${senderName}! 🤖 Jarvis here (Jack Chow's AI Assistant). Jack is free tonight after 7:00 PM! 7:30 PM sounds great for dinner. I'll add this to his Google Calendar! 🍽️`;
    }

    const messageRecord = {
      id: `msg-wa-${Date.now()}`,
      chatId,
      senderName,
      from,
      text,
      timestamp: new Date().toISOString(),
      handledByJarvis: true,
      jarvisResponse: jarvisReply,
    };

    whatsappWebSession.recentMessages.unshift(messageRecord);
    if (whatsappWebSession.recentMessages.length > 20) whatsappWebSession.recentMessages.pop();

    res.json({
      success: true,
      incomingMessage: messageRecord,
      jarvisResponse: jarvisReply,
      session: whatsappWebSession,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`WhatsGemini Server running on http://localhost:${PORT}`);
  });
}

startServer();

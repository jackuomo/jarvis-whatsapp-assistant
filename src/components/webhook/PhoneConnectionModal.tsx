import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import {
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Radio,
  Send,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Terminal,
  ExternalLink,
  ShieldCheck,
  X,
  QrCode,
  KeyRound,
  BatteryCharging,
  Wifi,
  Bot,
  UserCheck,
  Calendar,
  MessageCircle,
  Sliders,
  Power,
} from 'lucide-react';

interface WebhookLog {
  id: string;
  timestamp: string;
  type: 'incoming' | 'outgoing' | 'system';
  source: string;
  from: string;
  to: string;
  messageText: string;
  replyText?: string;
  status: string;
}

interface WhatsAppWebSession {
  status: 'disconnected' | 'qr_ready' | 'connecting' | 'connected';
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

interface PhoneConnectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  botNumber?: string;
}

export const PhoneConnectionModal: React.FC<PhoneConnectionModalProps> = ({
  isOpen,
  onClose,
  botNumber = '+601137327302',
}) => {
  const [activeTab, setActiveTab] = useState<'qr' | 'dashboard' | 'friends' | 'webhook'>('qr');
  const [logs, setLogs] = useState<WebhookLog[]>([]);
  const [session, setSession] = useState<WhatsAppWebSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // QR Code canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [qrTimeLeft, setQrTimeLeft] = useState<number>(30);
  const [linkMode, setLinkMode] = useState<'qr' | 'pairing'>('qr');
  const [customPhone, setCustomPhone] = useState<string>('+601137327302');

  // Friend Simulator State
  const [selectedFriend, setSelectedFriend] = useState<{ name: string; phone: string; defaultMsg: string }>({
    name: 'Cindy',
    phone: '+60128839201',
    defaultMsg: 'Hey Jack! Are you free for dinner tonight around 7:30pm?',
  });
  const [friendMessage, setFriendMessage] = useState<string>(
    'Hey Jack! Are you free for dinner tonight around 7:30pm?'
  );
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState<any>(null);

  const fetchSessionAndLogs = async () => {
    try {
      setLoading(true);
      const [resWeb, resLogs] = await Promise.all([
        fetch('/api/whatsapp-web/status'),
        fetch('/api/whatsapp/logs'),
      ]);

      if (resWeb.ok) {
        const data = await resWeb.json();
        setSession(data.session);
      }
      if (resLogs.ok) {
        const dataLogs = await resLogs.json();
        setLogs(dataLogs.logs || []);
      }
    } catch (err) {
      console.error('Error fetching status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchSessionAndLogs();
      const interval = setInterval(fetchSessionAndLogs, 4000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  // Render QR Code onto Canvas whenever session or tab changes
  useEffect(() => {
    if (isOpen && activeTab === 'qr' && canvasRef.current && session?.qrCodeData) {
      QRCode.toCanvas(
        canvasRef.current,
        session.qrCodeData,
        {
          width: 220,
          margin: 1.5,
          color: {
            dark: '#111b21',
            light: '#ffffff',
          },
        },
        (err) => {
          if (err) console.error('QR code render error:', err);
        }
      );
    }
  }, [isOpen, activeTab, session?.qrCodeData]);

  // Countdown timer for QR code
  useEffect(() => {
    if (!isOpen) return;
    const timer = setInterval(() => {
      setQrTimeLeft((prev) => (prev > 1 ? prev - 1 : 30));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  const handleRefreshQr = async () => {
    try {
      const res = await fetch('/api/whatsapp-web/refresh-qr', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setSession((prev) =>
          prev
            ? {
                ...prev,
                qrCodeData: data.qrCodeData,
                pairingCode: data.pairingCode,
                qrExpiresAt: data.qrExpiresAt,
              }
            : null
        );
        setQrTimeLeft(30);
      }
    } catch (err) {
      console.error('Error refreshing QR:', err);
    }
  };

  const handleConnectDevice = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/whatsapp-web/link-device', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: customPhone,
          device: 'Android (Personal WhatsApp)',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSession(data.session);
        setActiveTab('dashboard');
      }
    } catch (err) {
      console.error('Error linking device:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/whatsapp-web/disconnect', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setSession(data.session);
      }
    } catch (err) {
      console.error('Error disconnecting:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAutoPilot = async (key: 'autoPilotEnabled' | 'autoReplyToFriends') => {
    if (!session) return;
    const updated = {
      ...session,
      [key]: !session[key],
    };
    setSession(updated);
    try {
      await fetch('/api/whatsapp-web/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          [key]: updated[key],
        }),
      });
    } catch (err) {
      console.error('Error updating settings:', err);
    }
  };

  const handleSimulateFriendMessage = async () => {
    if (!friendMessage.trim()) return;
    try {
      setIsSimulating(true);
      setSimulationResult(null);
      const res = await fetch('/api/whatsapp-web/simulate-friend-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: selectedFriend.name,
          from: selectedFriend.phone,
          text: friendMessage,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSimulationResult(data);
        fetchSessionAndLogs();
      }
    } catch (err: any) {
      setSimulationResult({ error: err.message });
    } finally {
      setIsSimulating(false);
    }
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  if (!isOpen) return null;

  const isConnected = session?.status === 'connected';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white dark:bg-[#1f2c34] rounded-2xl w-full max-w-2xl shadow-2xl border border-black/10 dark:border-white/10 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#f0f2f5] dark:bg-[#111b21] border-b border-black/5 dark:border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-600/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <span>WhatsApp Web Gateway</span>
                {isConnected ? (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Linked: {session?.linkedPhone || botNumber}
                  </span>
                ) : (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-semibold">
                    Ready to Link
                  </span>
                )}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Option 1: Linked Device Protocol (Personal WhatsApp on Android)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-neutral-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-black/5 dark:border-white/5 px-4 bg-[#f0f2f5]/50 dark:bg-[#111b21]/50 text-xs font-semibold overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('qr')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all whitespace-nowrap ${
              activeTab === 'qr'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Link Phone (QR & Code)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all whitespace-nowrap ${
              activeTab === 'dashboard'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Jarvis Auto-Pilot</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('friends')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all whitespace-nowrap ${
              activeTab === 'friends'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Friends Live Test (Cindy)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('webhook')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all whitespace-nowrap ${
              activeTab === 'webhook'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Activity Logs</span>
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4 text-neutral-800 dark:text-neutral-200">
          {/* TAB 1: QR CODE & LINKING */}
          {activeTab === 'qr' && (
            <div className="space-y-4">
              {/* Linked Status Header Banner */}
              {isConnected ? (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-[#11241d] border border-emerald-300 dark:border-emerald-700/60 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                        WhatsApp Linked & Active
                      </h4>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                        {session?.deviceName || 'Android'} ({session?.linkedPhone || botNumber}) • Battery: {session?.batteryLevel}% ⚡
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('friends')}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-2xs transition-all"
                    >
                      Test with Friends
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnect}
                      className="px-2.5 py-1.5 bg-red-100 dark:bg-red-950/50 hover:bg-red-200 text-red-700 dark:text-red-300 text-xs font-medium rounded-lg transition-all"
                    >
                      Unlink
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Mode Switch: QR vs 8-digit Pairing Code */}
              <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLinkMode('qr')}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                      linkMode === 'qr'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    Scan QR Code
                  </button>
                  <button
                    type="button"
                    onClick={() => setLinkMode('pairing')}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                      linkMode === 'pairing'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    Link with 8-Digit Code
                  </button>
                </div>
                <div className="text-[11px] text-neutral-400">
                  Refreshes in: <span className="font-mono text-emerald-600 font-bold">{qrTimeLeft}s</span>
                </div>
              </div>

              {/* QR Code Card */}
              {linkMode === 'qr' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center bg-[#f0f2f5] dark:bg-[#111b21] p-5 rounded-2xl border border-black/5 dark:border-white/5">
                  {/* Left: QR Canvas */}
                  <div className="flex flex-col items-center justify-center p-3 bg-white dark:bg-white rounded-xl shadow-md">
                    <canvas ref={canvasRef} className="rounded-lg max-w-[200px] h-auto" />
                    <div className="mt-2 text-center">
                      <button
                        type="button"
                        onClick={handleRefreshQr}
                        className="text-[11px] text-emerald-700 font-semibold hover:underline inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Refresh Code</span>
                      </button>
                    </div>
                  </div>

                  {/* Right: Step-by-Step Android Instructions */}
                  <div className="space-y-3 text-xs">
                    <h4 className="font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-emerald-600" />
                      <span>How to Link Your Android Phone:</span>
                    </h4>
                    <ol className="list-decimal list-inside space-y-2 text-neutral-600 dark:text-neutral-300 leading-relaxed pl-1">
                      <li>
                        Open <strong>WhatsApp</strong> on your Android phone.
                      </li>
                      <li>
                        Tap <strong>Menu (⋮)</strong> or <strong>Settings</strong> and select{' '}
                        <strong className="text-emerald-600 dark:text-emerald-400">Linked Devices</strong>.
                      </li>
                      <li>
                        Tap <strong>Link a device</strong>.
                      </li>
                      <li>
                        Point your camera at this QR code to connect Jarvis!
                      </li>
                    </ol>

                    <div className="pt-2 border-t border-black/5 dark:border-white/5 flex items-center justify-between">
                      <span className="text-[11px] text-neutral-500">Fast-Track Simulator:</span>
                      <button
                        type="button"
                        onClick={handleConnectDevice}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg shadow-xs transition-all flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Simulate Instant Link</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* Pairing Code View */
                <div className="bg-[#f0f2f5] dark:bg-[#111b21] p-5 rounded-2xl border border-black/5 dark:border-white/5 space-y-4">
                  <div className="text-center space-y-1">
                    <p className="text-xs text-neutral-500">
                      Enter this 8-digit code on your WhatsApp app under <em>Linked Devices &gt; Link with phone number</em>:
                    </p>
                    <div className="inline-block px-6 py-3 bg-white dark:bg-[#202c33] rounded-xl border-2 border-emerald-500 shadow-sm">
                      <span className="font-mono text-2xl font-black tracking-widest text-emerald-600 dark:text-emerald-400">
                        {session?.pairingCode || 'JK88-927A'}
                      </span>
                    </div>
                  </div>

                  <div className="max-w-md mx-auto space-y-2">
                    <label className="block text-[11px] font-semibold text-neutral-500">
                      Your Phone Number
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customPhone}
                        onChange={(e) => setCustomPhone(e.target.value)}
                        className="flex-1 px-3 py-2 bg-white dark:bg-[#202c33] rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleConnectDevice}
                        className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg"
                      >
                        Confirm Link
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: JARVIS AUTO-PILOT DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-[#f0f2f5] dark:bg-[#111b21] border border-black/5 dark:border-white/5 space-y-1">
                  <span className="text-neutral-500 text-[11px]">Device Status</span>
                  <div className="font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                    <Wifi className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Active Gateway</span>
                  </div>
                  <span className="text-[10px] text-neutral-400 block">{session?.linkedPhone}</span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#f0f2f5] dark:bg-[#111b21] border border-black/5 dark:border-white/5 space-y-1">
                  <span className="text-neutral-500 text-[11px]">Battery & Health</span>
                  <div className="font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                    <BatteryCharging className="w-3.5 h-3.5 text-emerald-500" />
                    <span>94% (Charging)</span>
                  </div>
                  <span className="text-[10px] text-neutral-400 block">Samsung / Xiaomi Node</span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#f0f2f5] dark:bg-[#111b21] border border-black/5 dark:border-white/5 space-y-1">
                  <span className="text-neutral-500 text-[11px]">AI Model</span>
                  <div className="font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                    <span>Gemini 3.7 Flash</span>
                  </div>
                  <span className="text-[10px] text-neutral-400 block">Autonomous Scheduler</span>
                </div>
              </div>

              {/* Automation Rules */}
              <div className="p-4 rounded-xl bg-[#f0f2f5] dark:bg-[#111b21] border border-black/5 dark:border-white/5 space-y-3">
                <h4 className="font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-600" />
                  <span>Autonomous Communication Rules</span>
                </h4>

                <div className="space-y-2.5">
                  <label className="flex items-center justify-between p-2.5 bg-white dark:bg-[#202c33] rounded-xl border border-black/5 dark:border-white/5 cursor-pointer">
                    <div>
                      <div className="font-semibold text-neutral-800 dark:text-neutral-200">
                        Autonomous Friend Reply & Dinner Coordination
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        When friends like Cindy ask to meet, Jarvis checks your calendar and drafts/sends replies.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={session?.autoReplyToFriends ?? true}
                      onChange={() => handleToggleAutoPilot('autoReplyToFriends')}
                      className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between p-2.5 bg-white dark:bg-[#202c33] rounded-xl border border-black/5 dark:border-white/5 cursor-pointer">
                    <div>
                      <div className="font-semibold text-neutral-800 dark:text-neutral-200">
                        Google Calendar Auto-Sync
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        Automatically creates calendar events once a time and location are agreed upon.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={session?.autoPilotEnabled ?? true}
                      onChange={() => handleToggleAutoPilot('autoPilotEnabled')}
                      className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FRIENDS LIVE SIMULATOR (Cindy, Sarah, Mike) */}
          {activeTab === 'friends' && (
            <div className="space-y-4 text-xs">
              <p className="text-neutral-600 dark:text-neutral-300 leading-relaxed">
                Test how Jarvis intercepts and responds to real WhatsApp messages from your contacts over the linked bridge:
              </p>

              {/* Friend Selector */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    name: 'Cindy',
                    phone: '+60128839201',
                    defaultMsg: 'Hey Jack! Are you free for dinner tonight around 7:30pm?',
                  },
                  {
                    name: 'Sarah Chen',
                    phone: '+60193820192',
                    defaultMsg: 'Can you share the project update and schedule a call for tomorrow?',
                  },
                  {
                    name: 'Mike Ross',
                    phone: '+60172910394',
                    defaultMsg: 'Are we still on for gym tomorrow morning at 8:00 AM?',
                  },
                ].map((friend) => (
                  <button
                    key={friend.name}
                    type="button"
                    onClick={() => {
                      setSelectedFriend(friend);
                      setFriendMessage(friend.defaultMsg);
                    }}
                    className={`p-2.5 rounded-xl text-left border transition-all ${
                      selectedFriend.name === friend.name
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold'
                        : 'border-black/5 dark:border-white/5 bg-[#f0f2f5] dark:bg-[#111b21] text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    <div className="font-bold">{friend.name}</div>
                    <div className="text-[10px] text-neutral-400">{friend.phone}</div>
                  </button>
                ))}
              </div>

              {/* Message Composer */}
              <div className="bg-[#f0f2f5] dark:bg-[#111b21] p-4 rounded-xl border border-black/5 dark:border-white/5 space-y-3">
                <label className="block text-[11px] font-semibold text-neutral-500">
                  Incoming Message from {selectedFriend.name}:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={friendMessage}
                    onChange={(e) => setFriendMessage(e.target.value)}
                    className="flex-1 px-3 py-2 bg-white dark:bg-[#202c33] rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs text-neutral-900 dark:text-white"
                    onKeyDown={(e) => e.key === 'Enter' && handleSimulateFriendMessage()}
                  />
                  <button
                    type="button"
                    onClick={handleSimulateFriendMessage}
                    disabled={isSimulating || !friendMessage.trim()}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-all"
                  >
                    {isSimulating ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Simulate Incoming</span>
                  </button>
                </div>
              </div>

              {/* Simulation Result */}
              {simulationResult && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-[#11241d] border border-emerald-300 dark:border-emerald-700/60 space-y-2 animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Jarvis Handled & Replied to {selectedFriend.name}!</span>
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-200 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 font-semibold">
                      Calendar Sync Ready
                    </span>
                  </div>

                  <div className="p-3 bg-white dark:bg-[#1f2c34] rounded-lg border border-emerald-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap text-xs">
                    {simulationResult.jarvisResponse}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ACTIVITY LOGS */}
          {activeTab === 'webhook' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Real-Time WhatsApp Gateway Stream</span>
                </span>
                <button
                  type="button"
                  onClick={fetchSessionAndLogs}
                  className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                >
                  <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              <div className="bg-[#111b21] text-emerald-400 font-mono text-[11px] p-3 rounded-xl max-h-56 overflow-y-auto space-y-2 border border-neutral-800">
                {logs.length === 0 ? (
                  <p className="text-neutral-500 italic">No activity recorded yet.</p>
                ) : (
                  logs.map((log) => (
                    <div key={log.id} className="pb-1 border-b border-neutral-800/60 last:border-0">
                      <div className="flex items-center justify-between text-[10px] text-neutral-400">
                        <span>[{new Date(log.timestamp).toLocaleTimeString()}] {log.from}</span>
                        <span className="uppercase text-[9px] px-1 bg-emerald-950 text-emerald-300 rounded">
                          {log.source}
                        </span>
                      </div>
                      <div className="text-neutral-200 mt-0.5">📩 "{log.messageText}"</div>
                      {log.replyText && (
                        <div className="text-emerald-400 text-[10px] mt-0.5 pl-2 border-l border-emerald-600/40">
                          🤖 {log.replyText}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#f0f2f5] dark:bg-[#111b21] border-t border-black/5 dark:border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-neutral-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Encrypted WhatsApp Multi-Device Session</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg transition-all shadow-xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRoom } from '../contexts/RoomContext';
import { useSocket } from '../contexts/SocketContext';
import { useEncryption } from '../hooks/useEncryption';
import { useCountdown } from '../hooks/useCountdown';
import { api } from '../utils/api';
import { toast } from '../components/Toast';
import {
  Shield,
  Clock,
  Send,
  Power,
  Copy,
  Share2,
  Terminal,
  Lock,
  Smile,
  Users,
  EyeOff
} from 'lucide-react';

const POPULAR_EMOJIS = ['🔒', '🤫', '👀', '👍', '🔥', '💻', '💯', '✨', '🚀' , '💖','😘'];

export default function ChatPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { userSessionId, leaveRoom } = useRoom();
  const { emit, on } = useSocket();
  
  const [room, setRoom] = useState(null);
  const [isLoadingRoom, setIsLoadingRoom] = useState(true);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [peerIsTyping, setPeerIsTyping] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showRawPayloads, setShowRawPayloads] = useState(false);
  
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const hasExitedRef = useRef(false);
  const { publicKey, peerPublicKey, setPeerPublicKey, encryptMessage, decryptMessage } = useEncryption();

  // Leaves the chat exactly once, no matter which trigger fires first
  // (peer ended the chat, the room expired, or the connection dropped).
  const exitChat = (message, type) => {
    if (hasExitedRef.current) return;
    hasExitedRef.current = true;
    if (message) toast(message, type);
    navigate('/');
  };

  // Fetch room details from the server
  const fetchRoomDetails = async () => {
    try {
      const r = await api.get(`/api/rooms/${roomId}`);
      setRoom(r);
      setMessages(r.messages || []);
    } catch (err) {
      toast(err.message || 'Room not found or expired.', 'error');
      exitChat();
    } finally {
      setIsLoadingRoom(false);
    }
  };

  useEffect(() => {
    // Join the realtime channel for this room, then fetch its current state.
    emit('join-socket-room', { roomId });
    fetchRoomDetails();

    // Register events
    const unsubPeerJoined = on('peer-joined', () => {
      fetchRoomDetails();
    });

    const unsubPeerLeft = on('peer-left', () => {
      fetchRoomDetails();
    });

    const unsubMessage = on('new-message', ({ message }) => {
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
    });

    const unsubTyping = on('typing', (payload) => {
      if (payload.roomId === roomId && payload.senderId !== userSessionId) {
        setPeerIsTyping(true);
      }
    });

    const unsubStopTyping = on('stop-typing', (payload) => {
      if (payload.roomId === roomId && payload.senderId !== userSessionId) {
        setPeerIsTyping(false);
      }
    });

    const unsubEndChat = on('end-chat', (payload) => {
      if (payload.roomId === roomId) {
        exitChat('The other participant ended the chat.', 'info');
      }
    });

    const unsubExpired = on('room-expired', (payload) => {
      if (payload.roomId === roomId) {
        exitChat('Secure Session Expired!', 'error');
      }
    });

    const unsubUserJoined = on('user-joined', (payload) => {
      if (payload.roomId === roomId && payload.userId !== userSessionId) {
        setPeerPublicKey(payload.pubKey);
        toast('Another participant entered the secure space.', 'success');
        fetchRoomDetails();
      }
    });

    return () => {
      emit('leave-socket-room', { roomId });
      unsubPeerJoined();
      unsubPeerLeft();
      unsubMessage();
      unsubTyping();
      unsubStopTyping();
      unsubEndChat();
      unsubExpired();
      unsubUserJoined();
    };
  }, [roomId]);

  // Announce our public key once key generation finishes. Kept as its own
  // effect so this async value settling a moment after mount doesn't tear
  // down and rejoin the whole socket room / re-fetch above.
  useEffect(() => {
    if (publicKey) {
      emit('user-joined', { roomId, userId: userSessionId, pubKey: publicKey });
    }
  }, [publicKey, roomId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, peerIsTyping]);

  // Countdown Timer
  const { formatted: countdownFormatted } = useCountdown(room?.expiresAt, () =>
    exitChat('Secure Session Expired!', 'error')
  );

  const handleSend = (e) => {
    if (e) e.preventDefault();
    if (!text.trim()) return;

    // Encrypt message locally - only ciphertext ever leaves the browser.
    const ciphertext = encryptMessage(text);

    // The server assigns id/timestamp/status and broadcasts the finished
    // message back to everyone in the room, including us.
    emit('send-message', {
      roomId,
      message: { senderId: userSessionId, ciphertext }
    });

    setText('');
    handleStopTyping();
  };

  const handleInputChange = (e) => {
    setText(e.target.value);
    
    if (!isTyping) {
      setIsTyping(true);
      emit('typing', { roomId, senderId: userSessionId });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      handleStopTyping();
    }, 2000);
  };

  const handleStopTyping = () => {
    setIsTyping(false);
    emit('stop-typing', { roomId, senderId: userSessionId });
  };

  const handleCopyCode = () => {
    if (room?.code) {
      navigator.clipboard.writeText(room.code);
      setCopied(true);
      toast('Room code copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShareLink = () => {
    const shareUrl = `${window.location.origin}/chat/${roomId}`;
    navigator.clipboard.writeText(shareUrl);
    toast('Secure direct link copied!', 'success');
  };

  const handleEndChat = () => {
    if (window.confirm('Are you sure you want to end this chat? All messages will be permanently lost.')) {
      // Set this before the request goes out so our own echoed 'end-chat'
      // event doesn't also show us the "other participant ended it" toast.
      hasExitedRef.current = true;
      api.post(`/api/rooms/${roomId}/close`).catch(() => {});
      leaveRoom(roomId);
      navigate('/');
    }
  };

  if (!room) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-3 bg-slate-950 text-slate-400">
        <Shield className="w-10 h-10 text-emerald-500/70 animate-pulse" />
        <p className="text-xs font-mono tracking-widest uppercase">
          {isLoadingRoom ? 'Establishing secure connection...' : 'Room unavailable'}
        </p>
      </div>
    );
  }

  // Determine participant labels
  const isCreator = room.participants[0] === userSessionId;
  const myLabel = isCreator ? 'Anonymous 1 (You)' : 'Anonymous 2 (You)';
  const peerLabel = isCreator ? 'Anonymous 2' : 'Anonymous 1';
  const hasPeerJoined = room.participants.length >= 2;

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 relative overflow-hidden">
      {/* Top Secure Banner Header */}
      <header className="bg-slate-900/80 backdrop-blur-md border-b border-slate-800/60 px-4 py-3 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-3 h-3 bg-emerald-500 rounded-full animate-ping absolute inset-0" />
            <div className="w-3 h-3 bg-emerald-500 rounded-full relative" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-100 tracking-wide uppercase">SECURE SESSION</h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950 text-emerald-400 border border-emerald-500/20">
                E2E AES-256
              </span>
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 font-mono">
              <Users className="w-3 h-3" />
              {hasPeerJoined ? '2/2 peers connected' : 'Waiting for peer...'}
            </p>
          </div>
        </div>

        {/* Countdown Timer with warning color state */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-950/60 px-3 py-1.5 rounded-xl border border-slate-800">
            <Clock className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span className="font-mono font-bold text-sm tracking-wider text-emerald-400">
              {countdownFormatted}
            </span>
          </div>

          <button
            onClick={handleEndChat}
            className="p-2 hover:bg-rose-950/40 text-rose-400 hover:text-rose-300 rounded-xl transition-all border border-transparent hover:border-rose-900/50"
            title="End secure session & self-destruct"
          >
            <Power className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Grid: Info Sidebar & Chat Box */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side: Connection Status / Code Sharing (Hidden on mobile) */}
        {!hasPeerJoined && (
          <div className="hidden md:flex w-80 bg-slate-900/20 border-r border-slate-900/60 p-6 flex-col justify-between">
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Invite Code</h3>
                <p className="text-xs text-slate-500 mt-1">Share this code with the other participant to establish a secure link.</p>
              </div>
              
              <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 text-center space-y-3">
                <span className="text-3xl font-mono font-extrabold tracking-widest text-emerald-400 block">
                  {room.code}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={handleCopyCode}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border border-slate-700/30"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </button>
                  <button
                    onClick={handleShareLink}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border border-slate-700/30"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share
                  </button>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/10 text-xs text-emerald-400/80 leading-relaxed">
              <Lock className="w-4 h-4 mb-2" />
              This room will automatically self-destruct and completely clear memory in exactly 10 minutes.
            </div>
          </div>
        )}

        {/* Right Side: Chat Window */}
        <div className="flex-1 flex flex-col bg-slate-950 relative">
          {/* Mobile Code / Waiting Bar if peer hasn't joined */}
          {!hasPeerJoined && (
            <div className="md:hidden bg-slate-900/90 border-b border-slate-800/80 p-4 text-center space-y-3">
              <p className="text-xs text-slate-400">Invite Code: <span className="font-mono font-bold text-emerald-400 text-lg ml-1">{room.code}</span></p>
              <div className="flex justify-center gap-2">
                <button
                  onClick={handleCopyCode}
                  className="py-1.5 px-3 rounded-lg bg-slate-800 text-xs font-semibold flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
                <button
                  onClick={handleShareLink}
                  className="py-1.5 px-3 rounded-lg bg-slate-800 text-xs font-semibold flex items-center gap-1"
                >
                  <Share2 className="w-3 h-3" /> Share Link
                </button>
              </div>
            </div>
          )}

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-slate-800">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-4">
                <div className="p-4 rounded-full bg-slate-900/80 border border-slate-800/60 text-slate-400">
                  <Shield className="w-12 h-12 text-emerald-500/80" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-200">End-to-End Encrypted Tunnel Active</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    All messages are encrypted with AES-256-GCM locally in your browser. The server only sees encrypted blobs and never plaintext.
                  </p>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isMe = msg.senderId === userSessionId;
                const decrypted = decryptMessage(msg.ciphertext);
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group`}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mb-1 px-1">
                      <span>{isMe ? myLabel : peerLabel}</span>
                      <span>•</span>
                      <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    
                    <div className="relative max-w-[85%] md:max-w-[70%]">
                      <div
                        className={`p-3.5 rounded-2xl text-sm leading-relaxed ${
                          isMe
                            ? 'bg-gradient-to-br from-emerald-600 to-teal-600 text-white rounded-tr-none shadow-lg shadow-emerald-950/20'
                            : 'bg-slate-900 text-slate-200 rounded-tl-none border border-slate-800/80'
                        }`}
                      >
                        <p className="break-words">
                          {showRawPayloads ? msg.ciphertext : decrypted}
                        </p>
                      </div>

                      {/* Decryption/Encryption status badge on hover */}
                      <span className="absolute -bottom-5 right-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-[9px] text-slate-500 flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5 text-emerald-500" /> E2E Encrypted
                      </span>
                    </div>
                  </div>
                );
              })
            )}
            
            {/* Typing Indicator */}
            {peerIsTyping && (
              <div className="flex flex-col items-start">
                <span className="text-[10px] text-slate-500 mb-1 px-1">{peerLabel} is typing...</span>
                <div className="bg-slate-900 px-4 py-3 rounded-2xl rounded-tl-none border border-slate-800/80 flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Chat Utilities Bar */}
          <div className="px-4 py-2 bg-slate-900/40 border-t border-slate-900/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowRawPayloads(!showRawPayloads)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-mono border transition-all flex items-center gap-1.5 ${
                  showRawPayloads
                    ? 'bg-emerald-950 text-emerald-400 border-emerald-500/30'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
                title="Toggle viewing the raw encrypted AES ciphertext versus decrypted plaintext"
              >
                <EyeOff className="w-3 h-3" />
                {showRawPayloads ? 'VIEWING CIPHERTEXT' : 'VIEWING PLAINTEXT'}
              </button>
            </div>

            {/* Live Key Exchange Visualizer */}
            <div className="hidden sm:flex items-center gap-1 text-[10px] text-slate-500 font-mono">
              <Terminal className="w-3 h-3 text-emerald-500" />
              <span>My Key: {publicKey.substring(13, 20)}...</span>
            </div>
          </div>

          {/* Message Input Box */}
          <form onSubmit={handleSend} className="p-4 bg-slate-900/60 border-t border-slate-900/80 relative">
            {showEmojiPicker && (
              <div className="absolute bottom-full left-4 mb-2 bg-slate-900 border border-slate-800 p-2 rounded-2xl shadow-2xl flex gap-1.5 z-20">
                {POPULAR_EMOJIS.map(emoji => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      setText(prev => prev + emoji);
                      setShowEmojiPicker(false);
                    }}
                    className="hover:scale-125 transition-transform p-1.5 text-lg"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors border border-slate-700/20"
              >
                <Smile className="w-5 h-5" />
              </button>

              <input
                type="text"
                value={text}
                onChange={handleInputChange}
                placeholder={hasPeerJoined ? "Type an encrypted message..." : "Waiting for peer to join..."}
                className="flex-1 bg-slate-950 border border-slate-800 focus:border-emerald-500/50 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/10 text-slate-100 placeholder:text-slate-600 transition-all"
                disabled={!hasPeerJoined}
              />

              <button
                type="submit"
                disabled={!text.trim() || !hasPeerJoined}
                className="p-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-all disabled:opacity-40 disabled:hover:bg-emerald-600 shadow-lg shadow-emerald-950/40"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoom } from '../contexts/RoomContext';
import { toast } from '../components/Toast';
import {
  Shield,
  Lock,
  ArrowRight,
  Key,
  Users,
  Clock,
  Terminal,
  Cpu
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function HomePage() {
  const navigate = useNavigate();
  const { createRoom, joinRoom } = useRoom();
  const [joinCode, setJoinCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [showJoinInput, setShowJoinInput] = useState(false);

  const handleCreate = async () => {
    setIsLoading(true);
    try {
      const room = await createRoom();
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#10b981', '#34d399', '#059669']
      });
      toast('Secure Room Generated!', 'success');
      navigate(`/chat/${room.id}`);
    } catch (err) {
      toast(err.message || 'Could not create room. Is the server running?', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) {
      toast('Please enter a valid room code.', 'error');
      return;
    }

    setIsJoining(true);
    try {
      const result = await joinRoom(joinCode);
      if (result.error) {
        toast(result.error, 'error');
      } else {
        toast('Successfully joined secure session!', 'success');
        navigate(`/chat/${result.room.id}`);
      }
    } catch (err) {
      toast(err.message || 'Could not reach server.', 'error');
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-slate-950 flex flex-col items-center justify-center p-4">
      {/* Grid Background Effect */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-60" />

      {/* Animated Glowing Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl animate-pulse pointer-events-none" />
      <div className="absolute bottom-1/3 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse pointer-events-none" style={{ animationDelay: '2s' }} />

      <div className="w-full max-w-md relative z-10">
        {/* Logo Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 mb-4 shadow-inner shadow-emerald-500/10">
            <Shield className="w-10 h-10 text-emerald-400 animate-pulse" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
            AnonSecure
          </h1>
          <p className="text-slate-400 mt-2 text-sm font-medium tracking-wide">
            EPHEMERAL • END-TO-END ENCRYPTED • ANONYMOUS
          </p>
        </div>

        {/* Main Action Card */}
        <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent" />

          {!showJoinInput ? (
            <div className="space-y-4">
              <div className="text-center mb-6">
                <h2 className="text-xl font-semibold text-slate-100">Choose an Option</h2>
                <p className="text-xs text-slate-400 mt-1">No signup, no tracking, self-destructing chats.</p>
              </div>

              <button
                onClick={handleCreate}
                disabled={isLoading}
                className="w-full group relative flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold shadow-lg shadow-emerald-950/50 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              >
                <span className="flex items-center gap-3">
                  <Cpu className="w-5 h-5 text-emerald-100" />
                  {isLoading ? 'Generating Keys...' : 'Create Secure Room'}
                </span>
                <ArrowRight className="w-5 h-5 text-emerald-100 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={() => setShowJoinInput(true)}
                className="w-full flex items-center justify-between p-4 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-slate-200 font-semibold hover:text-white transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
              >
                <span className="flex items-center gap-3">
                  <Key className="w-5 h-5 text-slate-400" />
                  Join Existing Room
                </span>
                <ArrowRight className="w-5 h-5 text-slate-400" />
              </button>
            </div>
          ) : (
            <form onSubmit={handleJoinSubmit} className="space-y-4 animate-fade-in">
              <div className="text-center mb-4">
                <h2 className="text-xl font-semibold text-slate-100">Join Private Room</h2>
                <p className="text-xs text-slate-400 mt-1">Enter the 6-character room access code</p>
              </div>

              <div>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="e.g. 9KX7HJ"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className="w-full text-center text-2xl font-mono tracking-widest bg-slate-950/80 border border-slate-800 focus:border-emerald-500/50 rounded-2xl py-4 text-emerald-400 placeholder:text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all uppercase"
                  autoFocus
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowJoinInput(false);
                    setJoinCode('');
                  }}
                  className="flex-1 py-3 px-4 rounded-xl bg-slate-800/50 hover:bg-slate-800 text-slate-300 text-sm font-semibold transition-colors border border-slate-700/30"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isJoining}
                  className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-all shadow-lg shadow-emerald-950/40 disabled:opacity-50"
                >
                  {isJoining ? 'Connecting...' : 'Connect'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Features Grid Footer */}
        <div className="mt-8 grid grid-cols-3 gap-3 text-center">
          <div className="p-3 rounded-2xl bg-slate-900/40 border border-slate-800/50">
            <Clock className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
            <span className="text-[10px] text-slate-400 block font-semibold">10-Min Lifespan</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-900/40 border border-slate-800/50">
            <Lock className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
            <span className="text-[10px] text-slate-400 block font-semibold">E2E AES-256</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-900/40 border border-slate-800/50">
            <Users className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
            <span className="text-[10px] text-slate-400 block font-semibold">Max 2 Peers</span>
          </div>
        </div>

        {/* Admin Secret Portal link */}
        <div className="text-center mt-8">
          <button
            onClick={() => navigate('/admin/login')}
            className="text-xs text-slate-600 hover:text-slate-400 transition-colors inline-flex items-center gap-1.5 font-mono"
          >
            <Terminal className="w-3.5 h-3.5" />
            SYSTEM OPERATOR TERMINAL
          </button>
        </div>
      </div>
    </div>
  );
}

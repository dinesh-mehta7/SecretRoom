import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { toast } from '../components/Toast';
import { Terminal, Shield, ArrowLeft, Key, Mail } from 'lucide-react';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    setTimeout(() => {
      const success = login(email, password);
      setIsLoading(false);
      if (success) {
        toast('Access Granted. Operator session initialized.', 'success');
        navigate('/admin');
      } else {
        toast('Invalid operator credentials.', 'error');
      }
    }, 800);
  };

  return (
    <div className="min-h-screen relative bg-slate-950 flex flex-col items-center justify-center p-4">
      {/* Tech grid overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-30" />

      <div className="w-full max-w-md relative z-10">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-slate-200 transition-colors mb-6 font-mono"
        >
          <ArrowLeft className="w-4 h-4" />
          RETURN TO PUBLIC SECURE PORTAL
        </button>

        <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800/80 rounded-3xl p-8 shadow-2xl relative">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500 to-transparent" />
          
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center p-3 rounded-xl bg-cyan-950 text-cyan-400 border border-cyan-500/20 mb-4">
              <Terminal className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-bold tracking-wider font-mono text-slate-100">
              SECURE OPERATOR LOGIN
            </h1>
            <p className="text-xs text-slate-400 mt-1 font-mono">
              AUTHORIZED CRYPTO OPERATORS ONLY
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase tracking-widest mb-2">
                Operator ID / Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@crypto.chat"
                  className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 focus:border-cyan-500/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/10 text-slate-100 placeholder:text-slate-700 transition-all font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase tracking-widest mb-2">
                Secret Access Key
              </label>
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 focus:border-cyan-500/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/10 text-slate-100 placeholder:text-slate-700 transition-all font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-sm font-bold tracking-wider font-mono transition-all shadow-lg shadow-cyan-950/50 hover:scale-[1.01]"
            >
              {isLoading ? 'DECRYPTING ACCESS...' : 'INITIALIZE SESSION'}
            </button>
          </form>
          
          <div className="mt-6 p-3 rounded-lg bg-slate-950 border border-slate-800/80 text-[10px] text-slate-500 font-mono leading-relaxed">
            <Shield className="w-3.5 h-3.5 inline mr-1.5 text-cyan-500" />
            Demo Credentials: <span className="text-cyan-400">admin@crypto.chat</span> / <span className="text-cyan-400">dinesh.mehta123451</span>
          </div>
        </div>
      </div>
    </div>
  );
}
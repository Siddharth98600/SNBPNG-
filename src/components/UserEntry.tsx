import { useState } from 'react';
import { motion } from 'motion/react';
import { MessageSquare, ArrowRight, ShieldCheck, User, ShieldAlert } from 'lucide-react';
import { User as UserType } from '../types';

interface UserEntryProps {
  onJoin: (user: UserType) => void;
}

export default function UserEntry({ onJoin }: UserEntryProps) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (isAdmin) {
      if (password === '98600') { 
        onJoin({ name: name.trim(), isAdmin: true });
      } else {
        setError('Incorrect admin password.');
      }
    } else {
      onJoin({ name: name.trim(), isAdmin: false });
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className="flex-1 flex items-center justify-center p-4 bg-zinc-50"
    >
      <div className="w-full max-w-md space-y-8 bg-white border border-zinc-200/60 p-10 rounded-[2.5rem] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.06)]">
        <div className="text-center space-y-3">
          <div className="inline-flex p-4 rounded-[1.5rem] bg-blue-600/5 border border-blue-600/10 mb-4">
            <MessageSquare className="w-10 h-10 text-blue-600" />
          </div>
          <h1 className="text-5xl font-display font-bold tracking-tight text-zinc-900">
            SNBPNG
          </h1>
          <p className="text-zinc-500 font-medium">Enter the intelligent workspace.</p>
        </div>

        {/* User Type Selector */}
        <div className="flex p-1 bg-zinc-100 rounded-2xl">
          <button
            onClick={() => { setIsAdmin(false); setError(''); }}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all ${!isAdmin ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'}`}
          >
            <User className="w-4 h-4" />
            Standard User
          </button>
          <button
            onClick={() => { setIsAdmin(true); setError(''); }}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all ${isAdmin ? 'bg-white text-blue-600 shadow-sm' : 'text-zinc-500'}`}
          >
            <ShieldAlert className="w-4 h-4" />
            Admin
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="nickname" className="text-[10px] font-bold text-zinc-400 ml-2 uppercase tracking-[0.2em]">
                Display Name
              </label>
              <input
                id="nickname"
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex. Alex..."
                className="w-full h-14 bg-zinc-50 border border-zinc-200 rounded-xl px-5 outline-none focus:ring-4 focus:ring-blue-600/10 focus:border-blue-600 transition-all text-base font-medium"
              />
            </div>

            {isAdmin && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }} 
                animate={{ opacity: 1, height: 'auto' }}
                className="space-y-2"
              >
                <label className="text-[10px] font-bold text-zinc-400 ml-2 uppercase tracking-[0.2em]">
                  Admin Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-14 bg-zinc-50 border border-zinc-200 rounded-xl px-5 outline-none focus:ring-4 focus:ring-blue-600/10 focus:border-blue-600 transition-all text-base font-medium"
                />
              </motion.div>
            )}
          </div>

          {error && <p className="text-red-500 text-xs font-bold text-center">{error}</p>}

          <button
            id="join-btn"
            type="submit"
            disabled={!name.trim() || (isAdmin && !password.trim())}
            className="w-full h-16 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-[1.25rem] font-bold flex items-center justify-center gap-3 transition-all group active:scale-[0.98] shadow-xl"
          >
            Access Workspace
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </form>

        <div className="text-center">
          <p className="text-[9px] text-zinc-300 font-bold uppercase tracking-[0.2em]">
            PRiTHVI Security Protocols Enforced
          </p>
        </div>
      </div>
    </motion.div>
  );
}

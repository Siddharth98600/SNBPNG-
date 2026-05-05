import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, Settings, Sparkles, Shield, Menu, X, Globe, Hash, Zap, Trash2 } from 'lucide-react';
import { Message, User } from '../types';
import MessageItem from './MessageItem';
import ChatInput from './ChatInput';

interface ChatRoomProps {
  user: User;
  messages: Message[];
  typingUsers: string[];
  onSendMessage: (text: string, image?: string, file?: any) => void;
  onDeleteMessage: (id: string) => void;
  onEditMessage: (id: string, text: string) => void;
  onClearAll: () => void;
  onTyping: (isTyping: boolean) => void;
  onLogout: () => void;
}

export default function ChatRoom({ 
  user, 
  messages, 
  typingUsers, 
  onSendMessage, 
  onDeleteMessage,
  onEditMessage,
  onClearAll,
  onTyping,
  onLogout 
}: ChatRoomProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typingUsers]);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-row h-screen max-h-screen overflow-hidden bg-white"
    >
      {/* Sidebar */}
      <AnimatePresence mode="popLayout">
        {isSidebarOpen && (
          <motion.aside
            initial={{ x: -280, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -280, opacity: 0 }}
            className="w-72 border-r border-zinc-100 flex flex-col bg-zinc-50/50 z-20 shrink-0"
          >
            <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
              <span className="font-display font-bold text-xl tracking-tight text-zinc-900">SNBPNG</span>
              <button 
                onClick={() => setIsSidebarOpen(false)}
                className="p-1 px-2 rounded-lg hover:bg-zinc-200/50 lg:hidden"
              >
                <X className="w-4 h-4 text-zinc-500" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-4 space-y-8">
              <div className="space-y-1">
                <p className="px-3 text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">Workspace</p>
                <SidebarItem icon={<Globe className="w-4 h-4" />} label="Global Feed" active />
                <SidebarItem icon={<Hash className="w-4 h-4" />} label="Announcements" />
                <SidebarItem icon={<Zap className="w-4 h-4" />} label="AI Experiments" />
              </div>

              <div className="space-y-1">
                <p className="px-3 text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">Workspace Tools</p>
                <button 
                  onClick={() => { 
                    if (user.isAdmin) {
                      if(confirm('This will clear messages for EVERYONE. Continue?')) onClearAll();
                    } else {
                      if(confirm('Clear your local view?')) {
                        // We need a local clear function or just reload/emit
                        window.location.reload(); // Quick hack for local clear if server doesn't support persistent per-user clear
                      }
                    }
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition-all border border-transparent hover:border-red-100"
                >
                  <Trash2 className="w-4 h-4" />
                  {user.isAdmin ? 'Clear Global Feed' : 'Clear My View'}
                </button>
              </div>

              <div className="space-y-1">
                <p className="px-3 text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">Members Online</p>
                <div className="px-3 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${user.isAdmin ? 'bg-blue-600' : 'bg-emerald-500'}`} />
                    <span className="text-sm font-medium text-zinc-600">
                      {user.name} {user.isAdmin && <span className="text-[10px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded font-bold ml-1">ADMIN</span>}
                    </span>
                  </div>
                </div>
              </div>
            </nav>

            <div className="p-4 border-t border-zinc-100">
              <button 
                onClick={onLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-zinc-500 hover:text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Leave Workspace
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative bg-white">
        {/* Header */}
        <header className="h-16 border-b border-zinc-100 flex items-center justify-between px-6 bg-white/80 backdrop-blur-md z-10">
          <div className="flex items-center gap-4">
            {!isSidebarOpen && (
              <button 
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 -ml-2 rounded-xl hover:bg-zinc-100 transition-colors"
              >
                <Menu className="w-5 h-5 text-zinc-600" />
              </button>
            )}
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.4)]" />
              <h2 className="font-display font-bold text-sm tracking-tight text-zinc-900 flex items-center gap-2">
                Global Feed
                <span className="px-1.5 py-0.5 rounded-md bg-zinc-100 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Public</span>
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button className="p-2 rounded-xl text-zinc-500 hover:bg-zinc-100 transition-colors">
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Messages Container */}
        <main 
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-4 pt-12 pb-72 custom-scrollbar bg-gradient-to-b from-white via-white to-zinc-50/50"
        >
          <div className="max-w-3xl mx-auto flex flex-col justify-end min-h-full">
            <div className="flex-1" />
            
            <div className="space-y-4 pb-12">
              <div className="flex flex-col items-center justify-center py-12 space-y-4 opacity-20">
                <div className="p-4 rounded-[1.5rem] bg-zinc-100 border border-zinc-200">
                  <Shield className="w-6 h-6 text-zinc-900" />
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-bold text-zinc-900 tracking-[0.3em] uppercase">
                    SNBPNG Secure Workspace
                  </p>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: 'spring', damping: 25, stiffness: 500 }}
                  >
                    <MessageItem 
                      message={msg} 
                      isOwn={msg.sender === user.name} 
                      isAdmin={user.isAdmin}
                      onDelete={() => onDeleteMessage(msg.id)}
                      onEdit={(text) => onEditMessage(msg.id, text)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Typing Indicator */}
            {typingUsers.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 px-2"
              >
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-300 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-300 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-300 animate-bounce" />
                </div>
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                  {typingUsers.length === 1 
                    ? `${typingUsers[0]} is typing...` 
                    : `${typingUsers.length} members are typing...`}
                </span>
              </motion.div>
            )}
          </div>
        </main>

        {/* Floating Input */}
        <div className="absolute bottom-0 left-0 right-0 p-6 z-10 pointer-events-none">
          <div className="max-w-3xl mx-auto pointer-events-auto">
            <ChatInput 
              onSendMessage={onSendMessage} 
              onTyping={onTyping}
              messages={messages} 
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function SidebarItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <button className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
      active 
        ? 'bg-white text-blue-600 shadow-sm border border-zinc-100' 
        : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/50'
    }`}>
      <span className={active ? 'text-blue-600' : 'text-zinc-400'}>{icon}</span>
      {label}
    </button>
  );
}

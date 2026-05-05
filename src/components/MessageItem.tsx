import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { Sparkles, X, Loader2, Send, ShieldCheck, HelpCircle, Trash2, Edit2, FileText, CheckCircle2, AlertTriangle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Message } from '../types';
import { askAboutMessage, factCheckMessage, checkMessageSafety } from '../lib/gemini';

interface MessageItemProps {
  message: Message;
  isOwn: boolean;
  isAdmin: boolean;
  onDelete: () => void;
  onEdit: (text: string) => void;
}

export default function MessageItem({ message, isOwn, isAdmin, onDelete, onEdit }: MessageItemProps) {
  const [activeAIModule, setActiveAIModule] = useState<'question' | 'factcheck' | null>(null);
  const [aiInput, setAiInput] = useState('');
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [isAIThinking, setIsAIThinking] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.text);

  const formattedTime = format(new Date(message.timestamp), 'h:mm a');

  useEffect(() => {
    // Automatically trigger safety check if it's new
    if (message.safetyStatus === 'Analyzing...') {
      const runSafetyCheck = async () => {
        const result = await checkMessageSafety(message.text);
        // We emit this via socket normally, but since we are simple we'll just show it locally if we wanted
        // In a real app we'd let the server handle it and broadcast. 
        // For this demo, let's pretend message.safetyStatus is handled by the server logic we added.
      };
      runSafetyCheck();
    }
  }, [message.text]);

  const handleAIAction = async (type: 'question' | 'factcheck') => {
    setActiveAIModule(type);
    setAiResponse(null);
    setAiInput('');
    
    if (type === 'factcheck') {
      setIsAIThinking(true);
      const response = await factCheckMessage(message.text);
      setAiResponse(response);
      setIsAIThinking(false);
    }
  };

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    
    setIsAIThinking(true);
    const response = await askAboutMessage(message.text, aiInput);
    setAiResponse(response);
    setIsAIThinking(false);
  };

  const handleSaveEdit = () => {
    if (editText.trim() && editText !== message.text) {
      onEdit(editText.trim());
    }
    setIsEditing(false);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} ${isOwn ? 'ml-auto' : 'mr-auto'}`}
    >
      <div className={`flex items-center gap-2 mb-1.5 px-1 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
        <span className="text-[10px] font-bold text-zinc-900 uppercase tracking-wider">{isOwn ? 'You' : message.sender}</span>
        <span className="text-[10px] text-zinc-400 font-medium">{formattedTime}</span>
        {message.isEdited && <span className="text-[9px] text-zinc-400 italic">Edited</span>}
        
        {/* Safety Badge */}
        {message.safetyStatus && (
          <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase transition-colors ${
            message.safetyStatus === 'Appropriate' ? 'bg-emerald-50 text-emerald-600' : 
            message.safetyStatus === 'Inappropriate' ? 'bg-red-50 text-red-600' : 'bg-zinc-100 text-zinc-400'
          }`}>
            {message.safetyStatus === 'Appropriate' ? <CheckCircle2 className="w-2.5 h-2.5" /> : 
             message.safetyStatus === 'Inappropriate' ? <AlertTriangle className="w-2.5 h-2.5" /> : null}
            {message.safetyStatus}
          </div>
        )}
      </div>

      <div className={`relative group max-w-md flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
        {!isOwn && (
          <div className="flex items-center gap-2 mb-1.5 px-3">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isAdmin ? 'text-blue-600' : 'text-zinc-500'}`}>
              {message.sender} {isAdmin && '• ADMIN'}
            </span>
          </div>
        )}

        {isEditing ? (
          <div className="bg-white border border-blue-500 rounded-[1.5rem] p-4 chat-bubble-shadow min-w-[280px]">
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSaveEdit();
                }
                if (e.key === 'Escape') setIsEditing(false);
              }}
              className="w-full text-sm bg-transparent outline-none resize-none min-h-[80px]"
              autoFocus
            />
            <div className="flex justify-end gap-2 mt-2">
              <button 
                onClick={() => setIsEditing(false)} 
                className="px-3 py-1.5 text-[10px] font-bold text-zinc-400 uppercase hover:bg-zinc-50 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveEdit} 
                className="px-4 py-1.5 text-[10px] font-bold text-white bg-blue-600 uppercase rounded-lg shadow-sm hover:bg-blue-700 transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        ) : (
          <div 
            id={`msg-${message.id}`}
            className={`px-5 py-4 rounded-[1.75rem] text-sm leading-relaxed shadow-sm transition-all border ${
              isOwn 
                ? 'bg-zinc-900 border-zinc-800 text-white rounded-tr-none' 
                : 'bg-white border border-zinc-100 text-zinc-800 rounded-tl-none'
            }`}
          >
            {message.image && (
              <img src={message.image} alt="Shared" className="rounded-xl mb-3 max-w-full h-auto border border-zinc-100 shadow-sm" />
            )}
            
            {message.file && (
              <a 
                href={message.file.url} 
                download={message.file.name}
                className={`flex items-center gap-3 p-3 rounded-xl border mb-3 transition-colors ${
                  isOwn ? 'bg-white/10 border-white/20 hover:bg-white/20' : 'bg-zinc-50 border-zinc-200 hover:bg-zinc-100'
                }`}
              >
                <div className={`p-2 rounded-lg ${isOwn ? 'bg-white/20' : 'bg-blue-600/10'}`}>
                  <FileText className={`w-5 h-5 ${isOwn ? 'text-white' : 'text-blue-600'}`} />
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-bold truncate">{message.file.name}</p>
                  <p className="text-[9px] opacity-60 uppercase font-bold">{(message.file.size / 1024).toFixed(1)} KB • Download</p>
                </div>
              </a>
            )}

            <p className="whitespace-pre-wrap">{message.text}</p>
          </div>
        )}
        
        {/* Actions bar UI */}
        <div className={`flex flex-wrap items-center gap-2 mt-3 px-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
          {!isEditing && (
            <>
              <ActionButton 
                onClick={() => handleAIAction('factcheck')} 
                icon={<ShieldCheck className="w-3.5 h-3.5" />} 
                label="Fact Check" 
              />
              <ActionButton 
                onClick={() => handleAIAction('question')} 
                icon={<HelpCircle className="w-3.5 h-3.5" />} 
                label="Query AI" 
              />
              {isOwn && (
                <button 
                  onClick={() => { setIsEditing(true); setEditText(message.text); }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white bg-zinc-900 hover:bg-zinc-800 transition-all font-bold text-[9px] uppercase tracking-wider shadow-md group active:scale-95"
                >
                  <Edit2 className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                  Edit
                </button>
              )}
              <div className="flex-1 min-w-[20px]" />
              {(isOwn || isAdmin) && (
                <button 
                  onClick={onDelete}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white bg-red-600 hover:bg-red-700 transition-all font-bold text-[9px] uppercase tracking-wider shadow-md group active:scale-95"
                >
                  <Trash2 className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                  Delete
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <AnimatePresence>
        {activeAIModule && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className={`w-full max-w-sm mt-4 bg-white border border-zinc-200 rounded-2xl p-4 shadow-xl z-20 overflow-hidden ${isOwn ? 'self-end' : 'self-start'}`}
          >
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <span className="text-[11px] font-bold text-zinc-900 uppercase tracking-widest">
                  PRiTHVI {activeAIModule === 'factcheck' ? 'Fact Check' : 'Consultant'}
                </span>
              </div>
              <button 
                onClick={() => { setActiveAIModule(null); setAiResponse(null); }} 
                className="p-1 rounded-md hover:bg-zinc-100 text-zinc-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {isAIThinking ? (
              <div className="flex flex-col items-center justify-center py-6 gap-3">
                <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-tighter">PRiTHVI is analyzing...</span>
              </div>
            ) : aiResponse ? (
              <div className="text-[13px] text-zinc-600 leading-relaxed max-h-60 overflow-y-auto custom-scrollbar pr-2">
                <ReactMarkdown>{aiResponse}</ReactMarkdown>
                {activeAIModule === 'question' && (
                  <button 
                    onClick={() => setAiResponse(null)}
                    className="mt-4 text-[10px] font-bold text-blue-600 uppercase tracking-widest hover:underline"
                  >
                    Ask something else
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleAskQuestion} className="space-y-3">
                <p className="text-[11px] text-zinc-500 italic">How can I help you understand this message?</p>
                <div className="flex gap-2">
                  <input
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="Type your question..."
                    autoFocus
                    className="flex-1 h-9 bg-zinc-50 border border-zinc-200 rounded-xl px-3 text-xs outline-none focus:ring-2 focus:ring-blue-600/10 focus:border-blue-600"
                  />
                  <button 
                    type="submit"
                    className="w-9 h-9 flex items-center justify-center bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between">
              <span className="text-[9px] font-bold text-zinc-300 uppercase tracking-widest">Workspace Agent Loop</span>
              <div className="flex items-center gap-1">
                <div className="w-1 h-1 rounded-full bg-emerald-500" />
                <span className="text-[9px] font-bold text-emerald-600/70 uppercase">Private</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function ActionButton({ icon, label, onClick }: { icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-white bg-zinc-900 hover:bg-zinc-800 transition-all font-bold text-[9px] uppercase tracking-wider shadow-sm group"
    >
      <div className="transition-transform group-hover:rotate-12">{icon}</div>
      {label}
    </button>
  );
}

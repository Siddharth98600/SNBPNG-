import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Sparkles, Wand2, Loader2, ArrowUp, Image as ImageIcon, X, FileUp, Paperclip, Zap } from 'lucide-react';
import { Message } from '../types';
import { getSmartReplies, autoCorrectMessage } from '../lib/gemini';

interface ChatInputProps {
  onSendMessage: (text: string, image?: string, file?: any) => void;
  onTyping: (isTyping: boolean) => void;
  messages: Message[];
}

export default function ChatInput({ onSendMessage, onTyping, messages }: ChatInputProps) {
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [file, setFile] = useState<{ name: string; url: string; type: string; size: number } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isCorrecting, setIsCorrecting] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [text]);

  // Generate smart replies when new messages arrive
  useEffect(() => {
    if (messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      const context = messages.slice(-5).map(m => `${m.sender}: ${m.text}`).join('\n');
      
      const updateSuggestions = async () => {
        const replies = await getSmartReplies(context, lastMsg.text);
        setSuggestions(replies);
      };

      updateSuggestions();
    }
  }, [messages]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    
    // Typing logic
    onTyping(true);
    if (typingTimeout) clearTimeout(typingTimeout);
    
    const timeout = setTimeout(() => {
      onTyping(false);
    }, 2000);
    setTypingTimeout(timeout);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (text.trim() || image || file) {
      onSendMessage(text.trim(), image || undefined, file || undefined);
      setText('');
      setImage(null);
      setFile(null);
      setSuggestions([]);
      onTyping(false);
      if (typingTimeout) clearTimeout(typingTimeout);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (uploadedFile) {
      setIsProcessing(true);
      const reader = new FileReader();
      reader.onloadend = () => {
        if (uploadedFile.type.startsWith('image/')) {
          setImage(reader.result as string);
        } else {
          setFile({
            name: uploadedFile.name,
            url: reader.result as string,
            type: uploadedFile.type,
            size: uploadedFile.size
          });
        }
        setIsProcessing(false);
      };
      reader.readAsDataURL(uploadedFile);
    }
  };

  const handleAutoCorrect = async () => {
    if (!text.trim() || isCorrecting) return;
    setIsCorrecting(true);
    try {
      console.log("Auto-correcting text:", text);
      const corrected = await autoCorrectMessage(text);
      console.log("Corrected text received:", corrected);
      if (corrected && corrected !== text) {
        setText(corrected);
        if (textareaRef.current) {
          textareaRef.current.focus();
        }
      }
    } catch (err) {
      console.error("Auto-correct failed:", err);
    } finally {
      setIsCorrecting(false);
    }
  };

  return (
    <div className="relative">
      {/* Smart Reply Suggestions - Floating above input */}
      <AnimatePresence>
        {suggestions.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="flex flex-wrap gap-2 mb-3 px-4"
          >
            {suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => { setText(s); handleSubmit(); }}
                className="px-4 py-2 rounded-xl bg-white/90 backdrop-blur-sm border border-zinc-200 text-[10px] font-bold text-zinc-600 hover:text-blue-600 hover:border-blue-600/30 transition-all shadow-sm active:scale-95 whitespace-nowrap"
              >
                {s}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="px-4 pb-4 max-w-4xl mx-auto">
        {/* File & Image Previews */}
        <AnimatePresence>
          {(image || file) && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex flex-wrap gap-3 mb-3 px-2"
            >
              {image && (
                <div className="relative group">
                  <img src={image} alt="Preview" className="w-16 h-16 object-cover rounded-xl border border-zinc-100 shadow-sm" />
                  <button 
                    onClick={() => setImage(null)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-zinc-900 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-zinc-800"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              )}
              {file && (
                <div className="flex items-center gap-2 bg-white border border-zinc-200 px-3 py-2 rounded-xl relative group shadow-sm">
                  <Paperclip className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="text-[10px] font-bold text-zinc-600 max-w-[150px] truncate">{file.name}</span>
                  <button onClick={() => setFile(null)} className="ml-1 text-zinc-400 hover:text-red-500">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact WhatsApp-style Input Area */}
        <div className="bg-white border border-zinc-200 rounded-[2.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] focus-within:ring-4 focus-within:ring-blue-600/5 focus-within:border-blue-600/30 transition-all">
          <div className="flex items-end gap-2 px-4 py-3">
            <label className="p-2.5 rounded-full text-zinc-400 hover:text-zinc-900 hover:bg-zinc-50 transition-all cursor-pointer mb-0.5 group">
              <Paperclip className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <input type="file" className="hidden" onChange={handleFileUpload} />
            </label>

            <textarea
              ref={textareaRef}
              id="chat-input"
              rows={1}
              value={text}
              onChange={handleInputChange}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder={image || file ? "Add a specific context..." : "Message PRiTHVI..."}
              className="flex-1 bg-transparent py-3 text-sm font-medium outline-none resize-none min-h-[44px] max-h-[160px] placeholder:text-zinc-300 custom-scrollbar"
            />

            <div className="flex items-center gap-1 mb-0.5">
              <button
                type="button"
                onClick={handleAutoCorrect}
                disabled={isCorrecting || !text.trim()}
                className={`p-2.5 rounded-full transition-all group ${isCorrecting ? 'bg-blue-600 text-white animate-pulse' : 'text-zinc-400 hover:text-blue-600 hover:bg-blue-50'}`}
                title="Format with PRiTHVI"
              >
                {isCorrecting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5 group-hover:scale-110 transition-transform" />}
              </button>
              
              <button
                onClick={() => handleSubmit()}
                disabled={!text.trim() && !image && !file}
                className="w-11 h-11 rounded-full bg-zinc-900 text-white flex items-center justify-center hover:bg-zinc-800 disabled:opacity-20 transition-all shadow-lg active:scale-90 group"
              >
                <ArrowUp className="w-5 h-5 group-hover:translate-y-[-2px] transition-transform" />
              </button>
            </div>
          </div>

          <div className="px-8 py-2 flex items-center justify-between border-t border-zinc-50 bg-zinc-50/50">
            <div className="flex items-center gap-4">
              <button className="flex items-center gap-1.5 text-zinc-400 hover:text-purple-600 transition-colors uppercase font-bold text-[8px] tracking-[0.2em]">
                <Sparkles className="w-3 h-3" />
                Quick AI
              </button>
              <div className="w-px h-2.5 bg-zinc-200" />
              <p className="text-[8px] text-zinc-300 font-bold uppercase tracking-[0.3em]">Encrypted Session</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[8px] text-zinc-400 font-bold uppercase tracking-widest leading-none">PRiTHVI Active</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

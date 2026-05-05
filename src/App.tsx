/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { io, Socket } from 'socket.io-client';
import { Message, User } from './types';
import ChatRoom from './components/ChatRoom';
import UserEntry from './components/UserEntry';

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('chat_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [socket, setSocket] = useState<Socket | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);

  useEffect(() => {
    const newSocket = io();
    setSocket(newSocket);

    if (user) {
      newSocket.emit('join', user.name);
    }

    newSocket.on('initial_messages', (initialMessages: Message[]) => {
      setMessages(initialMessages);
    });

    newSocket.on('new_message', (message: Message) => {
      setMessages((prev) => [...prev, message]);
      
      // Auto-trigger safety check for others' messages (or all)
      if (message.safetyStatus === 'Analyzing...') {
        import('./lib/gemini').then(({ checkMessageSafety }) => {
          checkMessageSafety(message.text).then(status => {
            newSocket.emit('update_safety', { id: message.id, status });
          });
        });
      }
    });

    newSocket.on('message_updated', (updatedMsg: Message) => {
      setMessages((prev) => prev.map(m => m.id === updatedMsg.id ? updatedMsg : m));
    });

    newSocket.on('message_deleted', (messageId: string) => {
      setMessages((prev) => prev.filter(m => m.id !== messageId));
    });

    newSocket.on('typing_update', (users: string[]) => {
      setTypingUsers(users.filter(u => user ? u !== user.name : true));
    });

    return () => {
      newSocket.close();
    };
  }, [user]);

  const handleJoin = (userData: User) => {
    setUser(userData);
    localStorage.setItem('chat_user', JSON.stringify(userData));
    socket?.emit('join', userData.name);
  };

  const handleSendMessage = (text: string, image?: string, file?: any) => {
    if (socket && user) {
      socket.emit('send_message', { text, sender: user.name, image, file });
    }
  };

  const handleEditMessage = (id: string, text: string) => {
    if (socket) {
      socket.emit('edit_message', { id, text });
    }
  };

  const handleDeleteMessage = (messageId: string) => {
    if (socket) {
      socket.emit('delete_message', messageId);
    }
  };

  const handleClearAll = () => {
    if (socket && user?.isAdmin) {
      socket.emit('clear_all_messages');
    }
  };

  const handleTyping = (isTyping: boolean) => {
    if (socket) {
      socket.emit('typing', isTyping);
    }
  };

  return (
    <div id="app-container" className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900 selection:bg-blue-500/10">
      <AnimatePresence mode="wait">
        {!user ? (
          <UserEntry key="user-entry" onJoin={handleJoin} />
        ) : (
          <ChatRoom 
            key="chat-room" 
            user={user} 
            messages={messages} 
            typingUsers={typingUsers}
            onSendMessage={handleSendMessage} 
            onDeleteMessage={handleDeleteMessage}
            onEditMessage={handleEditMessage}
            onClearAll={handleClearAll}
            onTyping={handleTyping}
            onLogout={() => {
              setUser(null);
              localStorage.removeItem('chat_user');
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

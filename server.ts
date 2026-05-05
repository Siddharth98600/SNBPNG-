import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const server = createServer(app);
  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  const PORT = 3000;

  // In-memory state
  const messages: any[] = [];
  const typingUsers = new Set<string>();

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);
    let currentUsername = '';

    // Send existing messages to new user
    socket.emit('initial_messages', messages);

    socket.on('join', (username) => {
      currentUsername = username;
    });

    socket.on('typing', (isTyping) => {
      if (!currentUsername) return;
      if (isTyping) {
        typingUsers.add(currentUsername);
      } else {
        typingUsers.delete(currentUsername);
      }
      io.emit('typing_update', Array.from(typingUsers));
    });

    socket.on('send_message', (data) => {
      const newMessage = {
        id: Math.random().toString(36).substr(2, 9),
        text: data.text,
        sender: data.sender,
        image: data.image,
        file: data.file,
        timestamp: new Date().toISOString(),
        safetyStatus: 'Analyzing...'
      };
      messages.push(newMessage);
      
      // Stop typing on send
      typingUsers.delete(data.sender);
      io.emit('typing_update', Array.from(typingUsers));
      
      // Keep only last 100 messages to prevent memory overflow
      if (messages.length > 100) messages.shift();

      io.emit('new_message', newMessage);
    });

    socket.on('edit_message', ({ id, text }) => {
      const msg = messages.find(m => m.id === id);
      if (msg) {
        msg.text = text;
        msg.isEdited = true;
        io.emit('message_updated', msg);
      }
    });

    socket.on('update_safety', ({ id, status }) => {
      const msg = messages.find(m => m.id === id);
      if (msg) {
        msg.safetyStatus = status;
        io.emit('message_updated', msg);
      }
    });

    socket.on('delete_message', (messageId) => {
      const index = messages.findIndex(m => m.id === messageId);
      if (index !== -1) {
        messages.splice(index, 1);
        io.emit('message_deleted', messageId);
      }
    });

    socket.on('clear_all_messages', () => {
      messages.length = 0;
      io.emit('initial_messages', []);
    });

    socket.on('disconnect', () => {
      if (currentUsername) {
        typingUsers.delete(currentUsername);
        io.emit('typing_update', Array.from(typingUsers));
      }
      console.log('User disconnected:', socket.id);
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();

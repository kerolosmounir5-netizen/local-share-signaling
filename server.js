const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

// Track rooms
const rooms = new Map();

// Middleware
app.use(express.static('public'));
app.use(express.json());

// Routes
app.get('/', (req, res) => {
  res.send('Signaling server is running');
});

app.get("/health", (request, response) => {
  response.status(200).json({
    status: "ok",
    rooms: rooms.size
  });
});

// Socket.IO events
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  // Handle offer
  socket.on('offer', (data) => {
    socket.broadcast.emit('offer', {
      from: socket.id,
      offer: data.offer
    });
  });

  // Handle answer
  socket.on('answer', (data) => {
    socket.broadcast.emit('answer', {
      from: socket.id,
      answer: data.answer
    });
  });

  // Handle ICE candidate
  socket.on('ice-candidate', (data) => {
    socket.broadcast.emit('ice-candidate', {
      from: socket.id,
      candidate: data.candidate
    });
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    socket.broadcast.emit('user-left', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Signaling server listening on port ${PORT}`);
});

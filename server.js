const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve static files from 'public' folder
app.use(express.static(path.join(__dirname, 'public')));

const users = {}; // Store { socketID: username }

io.on('connection', (socket) => {
    console.log('New connection:', socket.id);

    // 1. User Joins
    socket.on('join', (username) => {
        users[socket.id] = username;
        // Notify others
        socket.broadcast.emit('message', { 
            user: 'System', 
            text: `${username} has joined the chat` 
        });
    });

    // 2. Handling Rooms
    socket.on('joinRoom', (roomName) => {
        socket.join(roomName);
        io.to(roomName).emit('message', { 
            user: 'System', 
            text: `${users[socket.id]} entered the room: ${roomName}` 
        });
    });

    // 3. Real-Time Messaging (Broadcasting)
    socket.on('chatMessage', (data) => {
        if (data.room) {
            // Send only to the room
            io.to(data.room).emit('message', { user: users[socket.id], text: data.text });
        } else {
            // Global broadcast
            io.emit('message', { user: users[socket.id], text: data.text });
        }
    });

    // 4. Handle Disconnect
    socket.on('disconnect', () => {
        const username = users[socket.id];
        if (username) {
            io.emit('message', { user: 'System', text: `${username} left the chat.` });
            delete users[socket.id];
        }
    });
});

const PORT = 3000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
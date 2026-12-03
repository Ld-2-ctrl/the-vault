const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

let players = {};
let multiplier = 1.00;
let crashPoint = 2.5;
let gameRunning = false;
let gameInterval = null;

function startGame() {
  multiplier = 1.00;
  crashPoint = 1.5 + Math.random() * 5;
  gameRunning = true;
  io.emit('gameStart');
  console.log('New game, crash at', crashPoint.toFixed(2));

  gameInterval = setInterval(() => {
    multiplier += 0.05;
    io.emit('tick', { multiplier: multiplier.toFixed(2) });

    if (multiplier >= crashPoint) {
      clearInterval(gameInterval);
      gameRunning = false;
      io.emit('gameEnd', { result: 'locked' });
      console.log('Game crashed!');
      setTimeout(startGame, 3000);
    }
  }, 100);
}

io.on('connection', (socket) => {
  console.log('Player connected', socket.id);

  socket.on('join', (name) => {
    players[socket.id] = { name: name, balance: 1000, stolen: false };
    console.log('Player joined:', name);
    io.emit('playerList', players);
  });

  socket.on('steal', () => {
    if (!gameRunning) return;
    const player = players[socket.id];
    if (!player || player.stolen) return;
    player.stolen = true;
    const amount = Math.floor(100 * multiplier);
    player.balance += amount;
    socket.emit('youStole', { amount: amount });
    io.emit('playerList', players);
  });

  socket.on('disconnect', () => {
    delete players[socket.id];
    io.emit('playerList', players);
  });
});

server.listen(3000, () => {
  console.log('VAULT running on http://localhost:3000');
});

startGame();
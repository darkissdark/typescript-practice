const net = require('net');
import type { Socket } from 'net';

const PORT = 3001;
const HOST = 'localhost';

const server = net.createServer((socket: Socket) => {
  const clientIP = socket.remoteAddress || 'unknown';
  const clientPort = socket.remotePort || 0;
  const connectionTime = new Date().toISOString();
  
  console.log(`[${connectionTime}] New TCP connection from ${clientIP}:${clientPort}`);

  let receivedData = '';

  socket.on('data', (data: Buffer) => {
    const timestamp = new Date().toISOString();
    receivedData = data.toString();
    
    console.log(`[${timestamp}] Received from ${clientIP}:${clientPort}: "${receivedData}"`);
    
    // Відправляємо те саме назад
    socket.write(receivedData);
    console.log(`[${timestamp}] Sent response to ${clientIP}:${clientPort}: "${receivedData}"`);
  });

  socket.on('error', (err: Error) => {
    console.error(`[${new Date().toISOString()}] Error with ${clientIP}:${clientPort}:`, err);
  });

  socket.on('close', () => {
    console.log(`[${new Date().toISOString()}] Connection closed with ${clientIP}:${clientPort}`);
  });

  socket.on('end', () => {
    console.log(`[${new Date().toISOString()}] Client ${clientIP}:${clientPort} ended connection`);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`TCP Server listening on ${HOST}:${PORT}`);
  console.log('Ready to accept connections...\n');
});

server.on('error', (err: Error) => {
  console.error('Server error:', err);
});


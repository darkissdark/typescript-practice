const dgram = require('dgram');
import type { RemoteInfo } from 'dgram';

const PORT = 3002;
const HOST = 'localhost';

const server = dgram.createSocket('udp4');

server.on('message', (msg: Buffer, rinfo: RemoteInfo) => {
  const timestamp = new Date().toISOString();
  const clientIP = rinfo.address;
  const clientPort = rinfo.port;
  const receivedData = msg.toString();
  
  console.log(`[${timestamp}] Received from ${clientIP}:${clientPort}: "${receivedData}"`);
  
  // Відправляємо те саме назад
  server.send(msg, clientPort, clientIP, (err: Error | null) => {
    if (err) {
      console.error(`[${timestamp}] Error sending response to ${clientIP}:${clientPort}:`, err);
    } else {
      console.log(`[${timestamp}] Sent response to ${clientIP}:${clientPort}: "${receivedData}"`);
      // Для UDP сесія закривається відразу після відправки
      console.log(`[${timestamp}] Session closed with ${clientIP}:${clientPort}`);
    }
  });
});

server.on('error', (err: Error) => {
  console.error('Server error:', err);
  server.close();
});

server.on('listening', () => {
  const address = server.address();
  console.log(`UDP Server listening on ${address?.address}:${address?.port}`);
  console.log('Ready to accept messages...\n');
});

server.bind(PORT, HOST);


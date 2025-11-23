const http = require('http');
import type { IncomingMessage, ServerResponse } from 'http';

const PORT = 3000;
const HOST = 'localhost';

const server = http.createServer((req: IncomingMessage, res: ServerResponse) => {
  const clientIP = req.socket.remoteAddress || 'unknown';
  const timestamp = new Date().toISOString();
  
  console.log(`[${timestamp}] New connection from ${clientIP}`);
  console.log(`[${timestamp}] Method: ${req.method}, URL: ${req.url}`);

  let body = '';
  
  req.on('data', (chunk: Buffer) => {
    body += chunk.toString();
  });

  req.on('end', () => {
    console.log(`[${timestamp}] Received from ${clientIP}: "${body}"`);
    
    // Відправляємо те саме назад
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end(body);
    
    console.log(`[${timestamp}] Sent response to ${clientIP}: "${body}"`);
  });

  req.on('error', (err: Error) => {
    console.error(`[${new Date().toISOString()}] Error from ${clientIP}:`, err);
  });

  req.socket.on('close', () => {
    console.log(`[${new Date().toISOString()}] Connection closed with ${clientIP}`);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`HTTP Server listening on http://${HOST}:${PORT}`);
  console.log('Ready to accept connections...\n');
});

server.on('error', (err: Error) => {
  console.error('Server error:', err);
});


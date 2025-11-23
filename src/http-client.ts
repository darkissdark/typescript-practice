const http = require('http');
import type { IncomingMessage } from 'http';

const PORT = 3000;
const HOST = 'localhost';

function sendMessage(message: string): Promise<{ success: boolean; response: string; time: number }> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    
    const options = {
      hostname: HOST,
      port: PORT,
      path: '/',
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'Content-Length': Buffer.byteLength(message)
      }
    };

    const req = http.request(options, (res: IncomingMessage) => {
      let responseData = '';

      res.on('data', (chunk: Buffer) => {
        responseData += chunk.toString();
      });

      res.on('end', () => {
        const endTime = Date.now();
        const totalTime = endTime - startTime;
        const success = responseData === message;
        
        resolve({
          success,
          response: responseData,
          time: totalTime
        });
      });
    });

    req.on('error', (err: Error) => {
      reject(err);
    });

    req.write(message);
    req.end();
  });
}

async function main() {
  const testMessage = 'Hello, HTTP Server!';
  
  try {
    console.log(`Sending message: "${testMessage}"`);
    const result = await sendMessage(testMessage);
    
    console.log(`\n=== Results ===`);
    console.log(`Received response: "${result.response}"`);
    console.log(`Messages match: ${result.success ? 'YES ✓' : 'NO ✗'}`);
    console.log(`Total time: ${result.time}ms`);
  } catch (error) {
    console.error('Error:', error);
  }
  
  process.exit(0);
}

main();


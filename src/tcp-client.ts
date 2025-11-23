const net = require('net');
import type { Socket } from 'net';

const PORT = 3001;
const HOST = 'localhost';

function sendMessage(message: string): Promise<{ success: boolean; response: string; time: number }> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const client = new net.Socket();
    let responseData = '';

    client.connect(PORT, HOST, () => {
      // Відправляємо повідомлення
      client.write(message);
    });

    client.on('data', (data: Buffer) => {
      responseData = data.toString();
      const endTime = Date.now();
      const totalTime = endTime - startTime;
      const success = responseData === message;
      
      client.end();
      
      resolve({
        success,
        response: responseData,
        time: totalTime
      });
    });

    client.on('error', (err: Error) => {
      reject(err);
    });

    client.on('close', () => {
      // Якщо дані не були отримані, це помилка
      if (!responseData) {
        reject(new Error('Connection closed without receiving data'));
      }
    });
  });
}

async function main() {
  const testMessage = 'Hello, TCP Server!';
  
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


const dgram = require('dgram');

const PORT = 3002;
const HOST = 'localhost';

function sendMessage(message: string): Promise<{ success: boolean; response: string; time: number }> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const client = dgram.createSocket('udp4');
    const messageBuffer = Buffer.from(message);

    client.on('message', (msg: Buffer) => {
      const endTime = Date.now();
      const totalTime = endTime - startTime;
      const responseData = msg.toString();
      const success = responseData === message;
      
      client.close();
      
      resolve({
        success,
        response: responseData,
        time: totalTime
      });
    });

    client.on('error', (err: Error) => {
      client.close();
      reject(err);
    });

    // Відправляємо повідомлення
    client.send(messageBuffer, PORT, HOST, (err: Error | null) => {
      if (err) {
        client.close();
        reject(err);
      }
    });
  });
}

async function main() {
  const testMessage = 'Hello, UDP Server!';
  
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


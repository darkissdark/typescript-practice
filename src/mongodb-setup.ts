import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const dbName = 'todoapp';

interface TodoItem {
  id: number;
  text: string;
  checked: boolean;
  userId?: string;
}

async function setupMongoDB() {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    console.log('Connected to MongoDB');

    const db = client.db(dbName);
    const todosCollection = db.collection<TodoItem>('todos');
    const usersCollection = db.collection('users');

    // Create indexes
    await todosCollection.createIndex({ id: 1 }, { unique: true });
    await todosCollection.createIndex({ userId: 1 });
    await usersCollection.createIndex({ login: 1 }, { unique: true });

    console.log('Indexes created');

    // Insert test data (optional)
    const testTodos: TodoItem[] = [
      { id: 1, text: 'Приклад справи 1', checked: false },
      { id: 2, text: 'Приклад справи 2', checked: true },
      { id: 3, text: 'Приклад справи 3', checked: false }
    ];

    // Check if collection is empty
    const count = await todosCollection.countDocuments();
    if (count === 0) {
      await todosCollection.insertMany(testTodos);
      console.log('Test todos inserted');
    } else {
      console.log(`Collection already has ${count} documents, skipping test data`);
    }

    console.log('MongoDB setup completed successfully!');
  } catch (error) {
    console.error('Error setting up MongoDB:', error);
    throw error;
  } finally {
    await client.close();
    console.log('MongoDB connection closed');
  }
}

setupMongoDB().catch(console.error);





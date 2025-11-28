import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import session from 'express-session';
import FileStoreFactory from 'session-file-store';
import { MongoClient, ObjectId } from 'mongodb';
import * as fs from 'fs/promises';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';


const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Types
interface TodoItem {
  id: number;
  text: string;
  checked: boolean;
  userId?: string;
}

interface User {
  login: string;
  pass: string;
}

interface SessionData {
  userId?: string;
  login?: string;
}

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    login?: string;
  }
}

// Storage interface
interface Storage {
  getItems(userId?: string): Promise<TodoItem[]>;
  addItem(text: string, userId?: string): Promise<number>;
  updateItem(id: number, text: string, checked: boolean, userId?: string): Promise<boolean>;
  deleteItem(id: number, userId?: string): Promise<boolean>;
}

// Memory Storage
class MemoryStorage implements Storage {
  private items: TodoItem[] = [];
  private lastId = 0;

  async getItems(userId?: string): Promise<TodoItem[]> {
    if (userId) {
      return this.items.filter(item => item.userId === userId);
    }
    return this.items;
  }

  async addItem(text: string, userId?: string): Promise<number> {
    this.lastId++;
    const newItem: TodoItem = {
      id: this.lastId,
      text,
      checked: false,
      ...(userId !== undefined && { userId })
    };
    this.items.push(newItem);
    return this.lastId;
  }

  async updateItem(id: number, text: string, checked: boolean, userId?: string): Promise<boolean> {
    const item = this.items.find(i => i.id === id && (!userId || i.userId === userId));
    if (!item) return false;
    item.text = text;
    item.checked = checked;
    return true;
  }

  async deleteItem(id: number, userId?: string): Promise<boolean> {
    const index = this.items.findIndex(i => i.id === id && (!userId || i.userId === userId));
    if (index === -1) return false;
    this.items.splice(index, 1);
    return true;
  }
}

// JSON File Storage
class JsonFileStorage implements Storage {
  private filePath: string;
  private lastId = 0;

  constructor(filePath: string = path.join(__dirname, '../data/todos.json')) {
    this.filePath = filePath;
  }

  private async ensureFile(): Promise<void> {
    try {
      await fs.access(this.filePath);
    } catch {
      await fs.mkdir(path.dirname(this.filePath), { recursive: true });
      await fs.writeFile(this.filePath, JSON.stringify({ items: [], lastId: 0 }, null, 2));
    }
  }

  private async readData(): Promise<{ items: TodoItem[]; lastId: number }> {
    await this.ensureFile();
    const content = await fs.readFile(this.filePath, 'utf-8');
    const data = JSON.parse(content) as { items: TodoItem[]; lastId: number };
    this.lastId = data.lastId || 0;
    return data;
  }

  private async writeData(data: { items: TodoItem[]; lastId: number }): Promise<void> {
    await this.ensureFile();
    await fs.writeFile(this.filePath, JSON.stringify(data, null, 2));
  }

  async getItems(userId?: string): Promise<TodoItem[]> {
    const data = await this.readData();
    if (userId) {
      return data.items.filter(item => item.userId === userId);
    }
    return data.items;
  }

  async addItem(text: string, userId?: string): Promise<number> {
    const data = await this.readData();
    this.lastId++;
    const newItem: TodoItem = {
      id: this.lastId,
      text,
      checked: false,
      ...(userId !== undefined && { userId })
    };
    data.items.push(newItem);
    data.lastId = this.lastId;
    await this.writeData(data);
    return this.lastId;
  }

  async updateItem(id: number, text: string, checked: boolean, userId?: string): Promise<boolean> {
    const data = await this.readData();
    const item = data.items.find(i => i.id === id && (!userId || i.userId === userId));
    if (!item) return false;
    item.text = text;
    item.checked = checked;
    await this.writeData(data);
    return true;
  }

  async deleteItem(id: number, userId?: string): Promise<boolean> {
    const data = await this.readData();
    const index = data.items.findIndex(i => i.id === id && (!userId || i.userId === userId));
    if (index === -1) return false;
    data.items.splice(index, 1);
    await this.writeData(data);
    return true;
  }
}

// MongoDB Storage
class MongoStorage implements Storage {
  private client: MongoClient;
  private dbName: string;
  private collectionName: string;
  private lastId = 0;

  constructor(uri: string, dbName: string = 'todoapp', collectionName: string = 'todos') {
    this.client = new MongoClient(uri);
    this.dbName = dbName;
    this.collectionName = collectionName;
  }

  private async getCollection() {
    await this.client.connect();
    const db = this.client.db(this.dbName);
    return db.collection<TodoItem & { _id?: ObjectId }>(this.collectionName);
  }

  private async getLastId(): Promise<number> {
    const collection = await this.getCollection();
    const lastItem = await collection.find().sort({ id: -1 }).limit(1).toArray();
    if (lastItem.length > 0 && lastItem[0]?.id !== undefined) {
      return lastItem[0].id;
    }
    return 0;
  }

  async getItems(userId?: string): Promise<TodoItem[]> {
    const collection = await this.getCollection();
    const query = userId ? { userId } : {};
    const items = await collection.find(query).toArray();
    return items.map(item => {
      const { _id, ...rest } = item;
      return rest;
    });
  }

  async addItem(text: string, userId?: string): Promise<number> {
    const collection = await this.getCollection();
    this.lastId = await this.getLastId();
    this.lastId++;
    const newItem: TodoItem = {
      id: this.lastId,
      text,
      checked: false,
      ...(userId !== undefined && { userId })
    };
    await collection.insertOne(newItem);
    return this.lastId;
  }

  async updateItem(id: number, text: string, checked: boolean, userId?: string): Promise<boolean> {
    const collection = await this.getCollection();
    const query: any = { id };
    if (userId) {
      query.userId = userId;
    }
    const result = await collection.updateOne(query, {
      $set: { text, checked }
    });
    return result.modifiedCount > 0;
  }

  async deleteItem(id: number, userId?: string): Promise<boolean> {
    const collection = await this.getCollection();
    const query: any = { id };
    if (userId) {
      query.userId = userId;
    }
    const result = await collection.deleteOne(query);
    return result.deletedCount > 0;
  }
}

// User storage
class UserStorage {
  private users: User[] = [];
  private filePath: string;

  constructor(filePath: string = path.join(__dirname, '../data/users.json')) {
    this.filePath = filePath;
  }

  private async ensureFile(): Promise<void> {
    try {
      await fs.access(this.filePath);
    } catch {
      await fs.mkdir(path.dirname(this.filePath), { recursive: true });
      await fs.writeFile(this.filePath, JSON.stringify({ users: [] }, null, 2));
    }
  }

  private async readData(): Promise<{ users: User[] }> {
    await this.ensureFile();
    const content = await fs.readFile(this.filePath, 'utf-8');
    return JSON.parse(content) as { users: User[] };
  }

  private async writeData(data: { users: User[] }): Promise<void> {
    await this.ensureFile();
    await fs.writeFile(this.filePath, JSON.stringify(data, null, 2));
  }

  async findUser(login: string): Promise<User | null> {
    const data = await this.readData();
    return data.users.find(u => u.login === login) || null;
  }

  async createUser(login: string, pass: string): Promise<boolean> {
    const data = await this.readData();
    if (data.users.find(u => u.login === login)) {
      return false; // User already exists
    }
    data.users.push({ login, pass });
    await this.writeData(data);
    return true;
  }

  async validateUser(login: string, pass: string): Promise<boolean> {
    const user = await this.findUser(login);
    return user !== null && user.pass === pass;
  }
}

// Storage mode
type StorageMode = 'memory' | 'file' | 'mongodb';

function createStorage(mode: StorageMode): Storage {
  switch (mode) {
    case 'memory':
      return new MemoryStorage();
    case 'file':
      return new JsonFileStorage();
    case 'mongodb':
      const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
      return new MongoStorage(mongoUri);
    default:
      return new MemoryStorage();
  }
}

// Express app setup
const app = express();
const port = 3005;

// Determine storage mode from environment variable
const storageMode: StorageMode = (process.env.STORAGE_MODE as StorageMode) || 'memory';
const storage = createStorage(storageMode);
const userStorage = new UserStorage();

// Middleware
app.use(cors({
  origin: true,
  credentials: true
}));

app.use(bodyParser.json());

const FileStore = FileStoreFactory(session);
app.use(session({
  store: new FileStore({}),
  secret: process.env.SESSION_SECRET || 'keyboard cat',
  resave: true,
  saveUninitialized: true,
  cookie: {
    secure: false, // Set to true in production with HTTPS
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Middleware to check authentication
function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  next();
}

// Error handling middleware
function errorHandler(err: Error, req: Request, res: Response, next: NextFunction): void {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
}

// API v1 Routes

// GET /api/v1/items
app.get('/api/v1/items', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.session.userId;
    const items = await storage.getItems(userId);
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/items
app.post('/api/v1/items', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string') {
      res.status(400).json({ error: 'Invalid request: text is required' });
      return;
    }
    const userId = req.session.userId;
    const id = await storage.addItem(text, userId);
    res.json({ id });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/items
app.put('/api/v1/items', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id, text, checked } = req.body;
    if (typeof id !== 'number' || typeof text !== 'string' || typeof checked !== 'boolean') {
      res.status(400).json({ error: 'Invalid request: id, text, and checked are required' });
      return;
    }
    const userId = req.session.userId;
    const success = await storage.updateItem(id, text, checked, userId);
    if (!success) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/items
app.delete('/api/v1/items', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.body;
    if (typeof id !== 'number') {
      res.status(400).json({ error: 'Invalid request: id is required' });
      return;
    }
    const userId = req.session.userId;
    const success = await storage.deleteItem(id, userId);
    if (!success) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

// Authentication routes

// POST /api/v1/register
app.post('/api/v1/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { login, pass } = req.body;
    if (!login || !pass || typeof login !== 'string' || typeof pass !== 'string') {
      res.status(400).json({ error: 'Invalid request: login and pass are required' });
      return;
    }
    const success = await userStorage.createUser(login, pass);
    if (!success) {
      res.status(400).json({ error: 'User already exists' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/login
app.post('/api/v1/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { login, pass } = req.body;
    if (!login || !pass || typeof login !== 'string' || typeof pass !== 'string') {
      res.status(400).json({ error: 'Invalid request: login and pass are required' });
      return;
    }
    const isValid = await userStorage.validateUser(login, pass);
    if (!isValid) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }
    req.session.userId = login; // Simple: use login as userId
    req.session.login = login;
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/logout
app.post('/api/v1/logout', (req: Request, res: Response, next: NextFunction) => {
  try {
    req.session.destroy((err) => {
      if (err) {
        next(err);
        return;
      }
      res.json({ ok: true });
    });
  } catch (error) {
    next(error);
  }
});

// API v2 Router (query string based)

app.post('/api/v2/router', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const action = req.query.action as string;
    const userId = req.session.userId;

    switch (action) {
      case 'getItems': {
        const items = await storage.getItems(userId);
        res.json({ items });
        break;
      }

      case 'addItem': {
        const { text } = req.body;
        if (!text || typeof text !== 'string') {
          res.status(400).json({ error: 'Invalid request: text is required' });
          return;
        }
        const id = await storage.addItem(text, userId);
        res.json({ id });
        break;
      }

      case 'editItem': {
        const { id, text, checked } = req.body;
        if (typeof id !== 'number' || typeof text !== 'string' || typeof checked !== 'boolean') {
          res.status(400).json({ error: 'Invalid request: id, text, and checked are required' });
          return;
        }
        const success = await storage.updateItem(id, text, checked, userId);
        if (!success) {
          res.status(404).json({ error: 'Item not found' });
          return;
        }
        res.json({ ok: true });
        break;
      }

      case 'deleteItem': {
        const { id } = req.body;
        if (typeof id !== 'number') {
          res.status(400).json({ error: 'Invalid request: id is required' });
          return;
        }
        const success = await storage.deleteItem(id, userId);
        if (!success) {
          res.status(404).json({ error: 'Item not found' });
          return;
        }
        res.json({ ok: true });
        break;
      }

      case 'login': {
        const { login, pass } = req.body;
        if (!login || !pass || typeof login !== 'string' || typeof pass !== 'string') {
          res.status(400).json({ error: 'Invalid request: login and pass are required' });
          return;
        }
        const isValid = await userStorage.validateUser(login, pass);
        if (!isValid) {
          res.status(401).json({ error: 'Invalid credentials' });
          return;
        }
        req.session.userId = login;
        req.session.login = login;
        res.json({ ok: true });
        break;
      }

      case 'logout': {
        req.session.destroy((err) => {
          if (err) {
            next(err);
            return;
          }
          res.json({ ok: true });
        });
        break;
      }

      case 'register': {
        const { login, pass } = req.body;
        if (!login || !pass || typeof login !== 'string' || typeof pass !== 'string') {
          res.status(400).json({ error: 'Invalid request: login and pass are required' });
          return;
        }
        const success = await userStorage.createUser(login, pass);
        if (!success) {
          res.status(400).json({ error: 'User already exists' });
          return;
        }
        res.json({ ok: true });
        break;
      }

      default:
        res.status(400).json({ error: 'Invalid action' });
    }
  } catch (error) {
    next(error);
  }
});

// Serve static frontend
app.use(express.static(path.join(__dirname, '../public')));

// Error handler
app.use(errorHandler);

// Start server
app.listen(port, () => {
  console.log(`Todo server is running on http://localhost:${port}`);
  console.log(`Storage mode: ${storageMode}`);
});


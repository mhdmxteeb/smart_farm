import { MongoClient, Db, ObjectId } from 'mongodb';
import fs from 'fs';
import path from 'path';

// Define the database interface so our fallback and MongoDB methods match exactly.
export interface UserDocument {
  _id: string; // Will store as string (or string representation of ObjectId)
  name: string;
  email: string;
  passwordHash: string;
  role: string;
  farmDetails?: {
    name?: string;
    location?: string;
    size?: number; // in acres
    cropTypes?: string[];
  };
  createdAt: Date;
}

export interface TelemetryDocument {
  _id: string;
  userId: string;
  timestamp: Date;
  soilMoisture: number; // percentage
  soilTemp: number; // celsius
  npk: {
    nitrogen: number; // mg/kg
    phosphorus: number; // mg/kg
    potassium: number; // mg/kg
  };
  ph: number;
  humidity: number; // percentage
  ambientTemp: number; // celsius
}

export interface RecommendationDocument {
  _id: string;
  userId: string;
  timestamp: Date;
  type: 'irrigation' | 'fertilizer' | 'pest' | 'general';
  title: string;
  message: string;
  status: 'pending' | 'resolved' | 'dismissed';
}

export interface FarmRecordDocument {
  _id: string;
  userId: string;
  timestamp: Date;
  cropName: string;
  season: string;
  type: 'expense' | 'income' | 'harvest' | 'history';
  category: string;
  amount: number;
  quantity?: string;
  notes?: string;
}

export interface NotificationDocument {
  _id: string;
  userId: string;
  timestamp: Date;
  title: string;
  message: string;
  type: 'rain' | 'disease' | 'irrigation' | 'fertilizer' | 'market';
  read: boolean;
}

export interface ChatMessageDocument {
  _id: string;
  userId: string;
  timestamp: Date;
  sender: 'user' | 'assistant';
  message: string;
}

export interface MarketPriceDocument {
  _id: string;
  cropName: string;
  market: string;
  price: number;
  change: number;
  weeklyTrend: number[];
  bestSellingTime: string;
}

export interface GovernmentSchemeDocument {
  _id: string;
  title: string;
  eligibility: string;
  benefits: string;
  documentsRequired: string[];
  applyLink: string;
}

export interface FeedbackDocument {
  _id: string;
  userId: string;
  userName: string;
  timestamp: Date;
  message: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const JSON_DB_FILE = path.join(DATA_DIR, 'agriculture_db.json');

// Interface for the local file database structure
interface FileDatabase {
  users: UserDocument[];
  telemetry: TelemetryDocument[];
  recommendations: RecommendationDocument[];
  farmRecords: FarmRecordDocument[];
  notifications: NotificationDocument[];
  chats: ChatMessageDocument[];
  marketPrices: MarketPriceDocument[];
  governmentSchemes: GovernmentSchemeDocument[];
  feedback: FeedbackDocument[];
}

let mongoClient: MongoClient | null = null;
let mongoDb: Db | null = null;
let isUsingFallback = false;

// Initialize JSON database if it doesn't exist
function initJsonDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  
  const defaultMarketPrices: MarketPriceDocument[] = [
    {
      _id: 'm1',
      cropName: 'Wheat',
      market: 'Central Grain Market',
      price: 2150,
      change: 2.4,
      weeklyTrend: [2100, 2110, 2130, 2120, 2140, 2135, 2150],
      bestSellingTime: 'April - June'
    },
    {
      _id: 'm2',
      cropName: 'Rice',
      market: 'State Agro Mandi',
      price: 2450,
      change: -1.2,
      weeklyTrend: [2500, 2480, 2470, 2465, 2450, 2455, 2450],
      bestSellingTime: 'October - December'
    },
    {
      _id: 'm3',
      cropName: 'Corn',
      market: 'Valley Feed Market',
      price: 1850,
      change: 4.8,
      weeklyTrend: [1750, 1770, 1790, 1820, 1830, 1840, 1850],
      bestSellingTime: 'September - November'
    },
    {
      _id: 'm4',
      cropName: 'Soybeans',
      market: 'National Oilseeds Exchange',
      price: 4300,
      change: 0.5,
      weeklyTrend: [4250, 4270, 4280, 4290, 4310, 4305, 4300],
      bestSellingTime: 'November - January'
    },
    {
      _id: 'm5',
      cropName: 'Tomatoes',
      market: 'Metro Fresh Plaza',
      price: 3200,
      change: 12.5,
      weeklyTrend: [2800, 2900, 3050, 3100, 3150, 3180, 3200],
      bestSellingTime: 'Immediate (Highly Perishable)'
    }
  ];

  const defaultSchemes: GovernmentSchemeDocument[] = [
    {
      _id: 's1',
      title: 'PM-KISAN (Kisan Samman Nidhi)',
      eligibility: 'All small and marginal landholding farmer families across India.',
      benefits: 'Direct financial support of $6,000 (INR 6,000) per year in three equal installments directly into bank accounts.',
      documentsRequired: ['Aadhar Card', 'Land Holding Papers / Ownership Certificate', 'Bank Account Details / Passbook', 'Mobile Number'],
      applyLink: 'https://pmkisan.gov.in/'
    },
    {
      _id: 's2',
      title: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
      eligibility: 'All farmers including sharecroppers and tenant farmers growing notified crops in notified areas.',
      benefits: 'Comprehensive insurance coverage against crop failure due to non-preventable natural risks (drought, flood, pests, storms) at a very low uniform premium (1.5% to 2% for foodgrains, 5% for commercial/horticultural crops).',
      documentsRequired: ['Land Records / Rent Agreement', 'Sowing Certificate', 'Identity Proof (Aadhar/Voter ID)', 'Bank Passbook'],
      applyLink: 'https://pmfby.gov.in/'
    },
    {
      _id: 's3',
      title: 'Soil Health Card Scheme',
      eligibility: 'All farm owners nationwide.',
      benefits: 'Provides detailed soil nutrient analysis reports (Macro, Secondary, and Micro nutrients, pH, EC) every 2 years along with customized fertilizer dosage recommendations to improve yield and soil sustainability.',
      documentsRequired: ['Aadhar Card', 'Soil Sample details', 'Land Ownership details'],
      applyLink: 'https://soilhealth.dac.gov.in/'
    },
    {
      _id: 's4',
      title: 'Kisan Credit Card (KCC) Scheme',
      eligibility: 'Owner farmers, tenant farmers, oral lessees, sharecroppers, and self-help groups of farmers.',
      benefits: 'Provides institutional short-term credit for crop cultivation, post-harvest expenses, farm asset maintenance, and domestic consumption needs at a subsidized interest rate of 4% (upon timely repayment). Includes personal accident insurance.',
      documentsRequired: ['Aadhar Card / Identity Proof', 'Address Proof', 'Land Documents verified by Revenue authority', 'Passport size photo'],
      applyLink: 'https://www.sbi.co.in/web/personal-banking/loans/agriculture-loans/kisan-credit-card'
    }
  ];

  if (!fs.existsSync(JSON_DB_FILE)) {
    const initialDb: FileDatabase = {
      users: [],
      telemetry: [],
      recommendations: [],
      farmRecords: [],
      notifications: [],
      chats: [],
      marketPrices: defaultMarketPrices,
      governmentSchemes: defaultSchemes,
      feedback: []
    };
    fs.writeFileSync(JSON_DB_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
  } else {
    // Merge schema fields for existing files
    try {
      const data = JSON.parse(fs.readFileSync(JSON_DB_FILE, 'utf-8'));
      let altered = false;
      if (!data.farmRecords) { data.farmRecords = []; altered = true; }
      if (!data.notifications) { data.notifications = []; altered = true; }
      if (!data.chats) { data.chats = []; altered = true; }
      if (!data.feedback) { data.feedback = []; altered = true; }
      if (!data.marketPrices || data.marketPrices.length === 0) { data.marketPrices = defaultMarketPrices; altered = true; }
      if (!data.governmentSchemes || data.governmentSchemes.length === 0) { data.governmentSchemes = defaultSchemes; altered = true; }
      if (altered) {
        fs.writeFileSync(JSON_DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
      }
    } catch (e) {
      console.error('Error upgrading JSON db format:', e);
    }
  }
}

// Read from local JSON database
function readJsonDb(): FileDatabase {
  initJsonDb();
  try {
    const data = fs.readFileSync(JSON_DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading local JSON database:', err);
    return {
      users: [],
      telemetry: [],
      recommendations: [],
      farmRecords: [],
      notifications: [],
      chats: [],
      marketPrices: [],
      governmentSchemes: [],
      feedback: []
    };
  }
}

// Write to local JSON database
function writeJsonDb(data: FileDatabase) {
  initJsonDb();
  try {
    fs.writeFileSync(JSON_DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing local JSON database:', err);
  }
}

// Initialize database connection
export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.log('⚠️ No MONGODB_URI found in environment. Falling back to local file-based database for seamless sandbox operations.');
    isUsingFallback = true;
    initJsonDb();
    return;
  }

  try {
    console.log('🔌 Connecting to MongoDB...');
    mongoClient = new MongoClient(uri, {
      connectTimeoutMS: 5000,
      serverSelectionTimeoutMS: 5000,
    });
    await mongoClient.connect();
    mongoDb = mongoClient.db();
    console.log('✅ Connected to MongoDB successfully.');
    isUsingFallback = false;
  } catch (err) {
    console.error('❌ Failed to connect to MongoDB, falling back to local file database:', err);
    isUsingFallback = true;
    initJsonDb();
  }
}

// Ensure the DB connection is ready when database helper methods are run
async function ensureDb() {
  if (!isUsingFallback && !mongoDb) {
    await connectToDatabase();
  }
}

// Helper: Convert MongoDB ObjectId to string
function cleanMongoDoc<T extends { _id: any }>(doc: T | null): any {
  if (!doc) return null;
  const cleaned = { ...doc };
  if (doc._id instanceof ObjectId) {
    cleaned._id = doc._id.toString();
  }
  return cleaned;
}

// Database Actions
export const db = {
  isFallback: () => isUsingFallback,

  // --- Users ---
  async getUserByEmail(email: string): Promise<UserDocument | null> {
    await ensureDb();
    const cleanEmail = email.trim().toLowerCase();

    if (isUsingFallback) {
      const data = readJsonDb();
      const user = data.users.find(u => u.email.toLowerCase() === cleanEmail);
      return user || null;
    } else {
      const col = mongoDb!.collection<UserDocument>('users');
      const user = await col.findOne({ email: { $regex: new RegExp(`^${cleanEmail}$`, 'i') } });
      return cleanMongoDoc(user);
    }
  },

  async getUserById(id: string): Promise<UserDocument | null> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      const user = data.users.find(u => u._id === id);
      return user || null;
    } else {
      const col = mongoDb!.collection<UserDocument>('users');
      try {
        const user = await col.findOne({ _id: new ObjectId(id) as any });
        return cleanMongoDoc(user);
      } catch (e) {
        // In case id is not a valid ObjectId string, try as string match
        const user = await col.findOne({ _id: id as any });
        return cleanMongoDoc(user);
      }
    }
  },

  async createUser(user: Omit<UserDocument, '_id' | 'createdAt'>): Promise<UserDocument> {
    await ensureDb();
    const newUser: UserDocument = {
      ...user,
      _id: isUsingFallback ? Math.random().toString(36).substring(2, 11) : new ObjectId().toString(),
      createdAt: new Date(),
    };

    if (isUsingFallback) {
      const data = readJsonDb();
      data.users.push(newUser);
      writeJsonDb(data);
      return newUser;
    } else {
      const col = mongoDb!.collection('users');
      const insertResult = await col.insertOne({
        ...newUser,
        _id: new ObjectId(newUser._id) as any,
      });
      return {
        ...newUser,
        _id: insertResult.insertedId.toString(),
      };
    }
  },

  async updateUser(id: string, updates: Partial<Omit<UserDocument, '_id' | 'email' | 'createdAt'>>): Promise<UserDocument | null> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      const index = data.users.findIndex(u => u._id === id);
      if (index === -1) return null;

      data.users[index] = {
        ...data.users[index],
        ...updates,
        farmDetails: updates.farmDetails
          ? { ...data.users[index].farmDetails, ...updates.farmDetails }
          : data.users[index].farmDetails,
      };
      writeJsonDb(data);
      return data.users[index];
    } else {
      const col = mongoDb!.collection<UserDocument>('users');
      let queryId: any = id;
      try {
        queryId = new ObjectId(id);
      } catch (e) {}

      // Prepare nested update paths
      const updateDoc: any = {};
      if (updates.name !== undefined) updateDoc.name = updates.name;
      if (updates.role !== undefined) updateDoc.role = updates.role;
      if (updates.farmDetails !== undefined) {
        // Merge existing farm details
        const existing = await col.findOne({ _id: queryId });
        updateDoc.farmDetails = {
          ...(existing?.farmDetails || {}),
          ...updates.farmDetails
        };
      }

      const result = await col.findOneAndUpdate(
        { _id: queryId },
        { $set: updateDoc },
        { returnDocument: 'after' }
      );
      return cleanMongoDoc(result);
    }
  },

  // --- Telemetry (Soil & Environment conditions) ---
  async getLatestTelemetry(userId: string): Promise<TelemetryDocument | null> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      const userTelemetry = data.telemetry
        .filter(t => t.userId === userId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      return userTelemetry[0] || null;
    } else {
      const col = mongoDb!.collection<TelemetryDocument>('telemetry');
      const telemetries = await col.find({ userId })
        .sort({ timestamp: -1 })
        .limit(1)
        .toArray();
      return telemetries[0] ? cleanMongoDoc(telemetries[0]) : null;
    }
  },

  async getTelemetryHistory(userId: string, limit = 20): Promise<TelemetryDocument[]> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      return data.telemetry
        .filter(t => t.userId === userId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, limit);
    } else {
      const col = mongoDb!.collection<TelemetryDocument>('telemetry');
      const items = await col.find({ userId })
        .sort({ timestamp: -1 })
        .limit(limit)
        .toArray();
      return items.map(cleanMongoDoc);
    }
  },

  async addTelemetry(telemetry: Omit<TelemetryDocument, '_id' | 'timestamp'>): Promise<TelemetryDocument> {
    await ensureDb();
    const newTelemetry: TelemetryDocument = {
      ...telemetry,
      _id: isUsingFallback ? Math.random().toString(36).substring(2, 11) : new ObjectId().toString(),
      timestamp: new Date()
    };

    if (isUsingFallback) {
      const data = readJsonDb();
      data.telemetry.push(newTelemetry);
      writeJsonDb(data);
      return newTelemetry;
    } else {
      const col = mongoDb!.collection('telemetry');
      const insertResult = await col.insertOne({
        ...newTelemetry,
        _id: new ObjectId(newTelemetry._id) as any,
      });
      return {
        ...newTelemetry,
        _id: insertResult.insertedId.toString()
      };
    }
  },

  // --- Recommendations (AI/Smart Insights) ---
  async getRecommendations(userId: string): Promise<RecommendationDocument[]> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      return data.recommendations
        .filter(r => r.userId === userId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } else {
      const col = mongoDb!.collection<RecommendationDocument>('recommendations');
      const items = await col.find({ userId })
        .sort({ timestamp: -1 })
        .toArray();
      return items.map(cleanMongoDoc);
    }
  },

  async addRecommendation(rec: Omit<RecommendationDocument, '_id' | 'timestamp'>): Promise<RecommendationDocument> {
    await ensureDb();
    const newRec: RecommendationDocument = {
      ...rec,
      _id: isUsingFallback ? Math.random().toString(36).substring(2, 11) : new ObjectId().toString(),
      timestamp: new Date()
    };

    if (isUsingFallback) {
      const data = readJsonDb();
      data.recommendations.push(newRec);
      writeJsonDb(data);
      return newRec;
    } else {
      const col = mongoDb!.collection('recommendations');
      const insertResult = await col.insertOne({
        ...newRec,
        _id: new ObjectId(newRec._id) as any,
      });
      return {
        ...newRec,
        _id: insertResult.insertedId.toString()
      };
    }
  },

  async updateRecommendationStatus(id: string, status: 'pending' | 'resolved' | 'dismissed'): Promise<boolean> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      const index = data.recommendations.findIndex(r => r._id === id);
      if (index === -1) return false;
      data.recommendations[index].status = status;
      writeJsonDb(data);
      return true;
    } else {
      const col = mongoDb!.collection('recommendations');
      let queryId: any = id;
      try {
        queryId = new ObjectId(id);
      } catch (e) {}

      const result = await col.updateOne(
        { _id: queryId },
        { $set: { status } }
      );
      return result.modifiedCount > 0;
    }
  },

  // --- Farm Records (Expenses, Income, Harvest, Crop History) ---
  async getFarmRecords(userId: string): Promise<FarmRecordDocument[]> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      return (data.farmRecords || [])
        .filter(r => r.userId === userId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } else {
      const col = mongoDb!.collection<FarmRecordDocument>('farmRecords');
      const items = await col.find({ userId })
        .sort({ timestamp: -1 })
        .toArray();
      return items.map(cleanMongoDoc);
    }
  },

  async addFarmRecord(record: Omit<FarmRecordDocument, '_id' | 'timestamp'>): Promise<FarmRecordDocument> {
    await ensureDb();
    const newRecord: FarmRecordDocument = {
      ...record,
      _id: isUsingFallback ? Math.random().toString(36).substring(2, 11) : new ObjectId().toString(),
      timestamp: new Date()
    };

    if (isUsingFallback) {
      const data = readJsonDb();
      if (!data.farmRecords) data.farmRecords = [];
      data.farmRecords.push(newRecord);
      writeJsonDb(data);
      return newRecord;
    } else {
      const col = mongoDb!.collection('farmRecords');
      const insertResult = await col.insertOne({
        ...newRecord,
        _id: new ObjectId(newRecord._id) as any,
      });
      return {
        ...newRecord,
        _id: insertResult.insertedId.toString()
      };
    }
  },

  async deleteFarmRecord(id: string): Promise<boolean> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      const initialLength = data.farmRecords.length;
      data.farmRecords = data.farmRecords.filter(r => r._id !== id);
      writeJsonDb(data);
      return data.farmRecords.length < initialLength;
    } else {
      const col = mongoDb!.collection('farmRecords');
      let queryId: any = id;
      try { queryId = new ObjectId(id); } catch (e) {}
      const result = await col.deleteOne({ _id: queryId });
      return (result.deletedCount || 0) > 0;
    }
  },

  // --- Notifications ---
  async getNotifications(userId: string): Promise<NotificationDocument[]> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      return (data.notifications || [])
        .filter(n => n.userId === userId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } else {
      const col = mongoDb!.collection<NotificationDocument>('notifications');
      const items = await col.find({ userId })
        .sort({ timestamp: -1 })
        .toArray();
      return items.map(cleanMongoDoc);
    }
  },

  async addNotification(notif: Omit<NotificationDocument, '_id' | 'timestamp' | 'read'>): Promise<NotificationDocument> {
    await ensureDb();
    const newNotif: NotificationDocument = {
      ...notif,
      _id: isUsingFallback ? Math.random().toString(36).substring(2, 11) : new ObjectId().toString(),
      timestamp: new Date(),
      read: false
    };

    if (isUsingFallback) {
      const data = readJsonDb();
      if (!data.notifications) data.notifications = [];
      data.notifications.push(newNotif);
      writeJsonDb(data);
      return newNotif;
    } else {
      const col = mongoDb!.collection('notifications');
      const insertResult = await col.insertOne({
        ...newNotif,
        _id: new ObjectId(newNotif._id) as any,
      });
      return {
        ...newNotif,
        _id: insertResult.insertedId.toString()
      };
    }
  },

  async markNotificationAsRead(id: string): Promise<boolean> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      const notif = data.notifications.find(n => n._id === id);
      if (!notif) return false;
      notif.read = true;
      writeJsonDb(data);
      return true;
    } else {
      const col = mongoDb!.collection('notifications');
      let queryId: any = id;
      try { queryId = new ObjectId(id); } catch (e) {}
      const result = await col.updateOne({ _id: queryId }, { $set: { read: true } });
      return result.modifiedCount > 0;
    }
  },

  async clearAllNotifications(userId: string): Promise<boolean> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      const initialCount = data.notifications.length;
      data.notifications = data.notifications.filter(n => n.userId !== userId);
      writeJsonDb(data);
      return true;
    } else {
      const col = mongoDb!.collection('notifications');
      await col.deleteMany({ userId });
      return true;
    }
  },

  // --- Chats (AI Farming Assistant history) ---
  async getChatHistory(userId: string): Promise<ChatMessageDocument[]> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      return (data.chats || [])
        .filter(c => c.userId === userId)
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    } else {
      const col = mongoDb!.collection<ChatMessageDocument>('chats');
      const items = await col.find({ userId })
        .sort({ timestamp: 1 })
        .toArray();
      return items.map(cleanMongoDoc);
    }
  },

  async addChatMessage(msg: Omit<ChatMessageDocument, '_id' | 'timestamp'>): Promise<ChatMessageDocument> {
    await ensureDb();
    const newMsg: ChatMessageDocument = {
      ...msg,
      _id: isUsingFallback ? Math.random().toString(36).substring(2, 11) : new ObjectId().toString(),
      timestamp: new Date()
    };

    if (isUsingFallback) {
      const data = readJsonDb();
      if (!data.chats) data.chats = [];
      data.chats.push(newMsg);
      writeJsonDb(data);
      return newMsg;
    } else {
      const col = mongoDb!.collection('chats');
      const insertResult = await col.insertOne({
        ...newMsg,
        _id: new ObjectId(newMsg._id) as any,
      });
      return {
        ...newMsg,
        _id: insertResult.insertedId.toString()
      };
    }
  },

  // --- Market Prices ---
  async getMarketPrices(): Promise<MarketPriceDocument[]> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      return data.marketPrices || [];
    } else {
      const col = mongoDb!.collection<MarketPriceDocument>('marketPrices');
      const items = await col.find({}).toArray();
      return items.map(cleanMongoDoc);
    }
  },

  async updateMarketPrice(id: string, updates: Partial<Omit<MarketPriceDocument, '_id'>>): Promise<MarketPriceDocument | null> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      const idx = data.marketPrices.findIndex(p => p._id === id);
      if (idx === -1) return null;
      data.marketPrices[idx] = { ...data.marketPrices[idx], ...updates };
      writeJsonDb(data);
      return data.marketPrices[idx];
    } else {
      const col = mongoDb!.collection<MarketPriceDocument>('marketPrices');
      let queryId: any = id;
      try { queryId = new ObjectId(id); } catch (e) {}
      const result = await col.findOneAndUpdate(
        { _id: queryId },
        { $set: updates },
        { returnDocument: 'after' }
      );
      return cleanMongoDoc(result);
    }
  },

  // --- Government Schemes ---
  async getGovernmentSchemes(): Promise<GovernmentSchemeDocument[]> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      return data.governmentSchemes || [];
    } else {
      const col = mongoDb!.collection<GovernmentSchemeDocument>('governmentSchemes');
      const items = await col.find({}).toArray();
      return items.map(cleanMongoDoc);
    }
  },

  // --- Feedback & Contact Inquiries ---
  async getFeedback(): Promise<FeedbackDocument[]> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      return data.feedback || [];
    } else {
      const col = mongoDb!.collection<FeedbackDocument>('feedback');
      const items = await col.find({}).toArray();
      return items.map(cleanMongoDoc);
    }
  },

  async addFeedback(fb: Omit<FeedbackDocument, '_id' | 'timestamp'>): Promise<FeedbackDocument> {
    await ensureDb();
    const newFb: FeedbackDocument = {
      ...fb,
      _id: isUsingFallback ? Math.random().toString(36).substring(2, 11) : new ObjectId().toString(),
      timestamp: new Date()
    };

    if (isUsingFallback) {
      const data = readJsonDb();
      if (!data.feedback) data.feedback = [];
      data.feedback.push(newFb);
      writeJsonDb(data);
      return newFb;
    } else {
      const col = mongoDb!.collection('feedback');
      const insertResult = await col.insertOne({
        ...newFb,
        _id: new ObjectId(newFb._id) as any,
      });
      return {
        ...newFb,
        _id: insertResult.insertedId.toString()
      };
    }
  },

  // --- Admin actions ---
  async getAllUsers(): Promise<UserDocument[]> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      return data.users;
    } else {
      const col = mongoDb!.collection<UserDocument>('users');
      const items = await col.find({}).toArray();
      return items.map(cleanMongoDoc);
    }
  },

  async deleteUser(id: string): Promise<boolean> {
    await ensureDb();
    if (isUsingFallback) {
      const data = readJsonDb();
      const initialCount = data.users.length;
      data.users = data.users.filter(u => u._id !== id);
      writeJsonDb(data);
      return data.users.length < initialCount;
    } else {
      const col = mongoDb!.collection('users');
      let queryId: any = id;
      try { queryId = new ObjectId(id); } catch (e) {}
      const result = await col.deleteOne({ _id: queryId });
      return (result.deletedCount || 0) > 0;
    }
  }
};

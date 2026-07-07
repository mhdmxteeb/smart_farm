export interface FarmDetails {
  name: string;
  location: string;
  size: number;
  cropTypes: string[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  farmDetails?: FarmDetails;
  createdAt: string;
}

export interface Telemetry {
  _id: string;
  userId: string;
  timestamp: string;
  soilMoisture: number;
  soilTemp: number;
  npk: {
    nitrogen: number;
    phosphorus: number;
    potassium: number;
  };
  ph: number;
  humidity: number;
  ambientTemp: number;
}

export interface Recommendation {
  _id: string;
  userId: string;
  timestamp: string;
  type: 'irrigation' | 'fertilizer' | 'pest' | 'general';
  title: string;
  message: string;
  status: 'pending' | 'resolved' | 'dismissed';
}

export interface FarmRecord {
  _id: string;
  userId: string;
  timestamp: string;
  cropName: string;
  season: string;
  type: 'expense' | 'income' | 'harvest' | 'history';
  category: string;
  amount: number;
  quantity?: string;
  notes?: string;
}

export interface Notification {
  _id: string;
  userId: string;
  timestamp: string;
  title: string;
  message: string;
  type: 'rain' | 'disease' | 'irrigation' | 'fertilizer' | 'market';
  read: boolean;
}

export interface ChatMessage {
  _id: string;
  userId: string;
  timestamp: string;
  sender: 'user' | 'assistant';
  message: string;
}

export interface MarketPrice {
  _id: string;
  cropName: string;
  market: string;
  price: number;
  change: number;
  weeklyTrend: number[];
  bestSellingTime: string;
}

export interface GovernmentScheme {
  _id: string;
  title: string;
  eligibility: string;
  benefits: string;
  documentsRequired: string[];
  applyLink: string;
}

export interface Feedback {
  _id: string;
  userId: string;
  userName: string;
  timestamp: string;
  message: string;
}

export interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

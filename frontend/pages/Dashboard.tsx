import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.js';
import { 
  Telemetry, Recommendation, FarmRecord, Notification, ChatMessage, MarketPrice, GovernmentScheme, Feedback, User
} from '../types.js';
import { 
  Sprout, Droplet, Thermometer, Wind, AlertCircle, RefreshCw, Sparkles, 
  MapPin, Check, Grid, Trash2, Calendar, HelpCircle, Layers, ArrowUpRight, TrendingUp,
  BookOpen, Coins, Camera, MessageSquare, ShieldAlert, Volume2, Plus, Printer, Search,
  Bell, CheckSquare, FileText, Send, UserCheck, Activity, UserMinus, FileSpreadsheet, X, AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, AreaChart, Area } from 'recharts';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  
  // Tabs: 'overview', 'advisor', 'pathology', 'ledger', 'welfare', 'chatbot', 'expert'
  const [activeTab, setActiveTab] = useState<string>('overview');

  // Common UI states
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Core Farm Streams
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);
  const [history, setHistory] = useState<Telemetry[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Tab 2: Advisor States
  const [cropInputs, setCropInputs] = useState({
    country: 'India',
    state: 'Punjab',
    district: 'Ludhiana',
    soilType: 'Clay Loam',
    season: 'Kharif',
    temperature: '28',
    humidity: '65',
    rainfall: '850',
    landArea: '5'
  });
  const [cropRecommendation, setCropRecommendation] = useState<any>(null);
  const [isCropsLoading, setIsCropsLoading] = useState(false);

  const [fertInputs, setFertInputs] = useState({
    soilType: 'Loam',
    cropName: 'Wheat',
    nitrogen: '45',
    phosphorus: '32',
    potassium: '60'
  });
  const [fertRecommendation, setFertRecommendation] = useState<any>(null);
  const [isFertLoading, setIsFertLoading] = useState(false);

  // Tab 3: Pathology Leaf Scan
  const [leafImage, setLeafImage] = useState<string | null>(null);
  const [targetCrop, setTargetCrop] = useState<string>('Tomato');
  const [diagnosticResult, setDiagnosticResult] = useState<any>(null);
  const [isDiagnosing, setIsDiagnosing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Tab 4: Farm Ledger
  const [records, setRecords] = useState<FarmRecord[]>([]);
  const [isLedgerLoading, setIsLedgerLoading] = useState(false);
  const [newRecord, setNewRecord] = useState({
    cropName: user?.farmDetails?.cropTypes?.[0] || 'Wheat',
    season: 'Rabi',
    type: 'expense' as 'expense' | 'income' | 'harvest' | 'history',
    category: 'Seed Sowing',
    amount: '',
    quantity: '',
    notes: ''
  });

  // Tab 5: Market Hub & Welfare Schemes
  const [marketPrices, setMarketPrices] = useState<MarketPrice[]>([]);
  const [schemes, setSchemes] = useState<GovernmentScheme[]>([]);
  const [marketSearch, setMarketSearch] = useState('');
  const [selectedScheme, setSelectedScheme] = useState<GovernmentScheme | null>(null);

  // Tab 6: Kisan AI Assistant
  const [chatLanguage, setChatLanguage] = useState<'en' | 'hi'>('en');
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isChatSending, setIsChatSending] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Tab 7: Expert Desk / Admin Portal
  const [adminUsers, setAdminUsers] = useState<User[]>([]);
  const [adminFeedback, setAdminFeedback] = useState<Feedback[]>([]);
  const [adminAnalytics, setAdminAnalytics] = useState<any>(null);
  const [isAdminActionLoading, setIsAdminActionLoading] = useState(false);
  const [globalAlert, setGlobalAlert] = useState({
    title: '',
    message: '',
    type: 'rain' as 'rain' | 'disease' | 'irrigation' | 'fertilizer' | 'market'
  });
  const [adminCropPriceUpdates, setAdminCropPriceUpdates] = useState<{ [key: string]: string }>({});

  // Feedback ticket form for standard farmers
  const [farmerFeedback, setFarmerFeedback] = useState('');
  const [isFeedbackSending, setIsFeedbackSending] = useState(false);

  // Sensor node simulation
  const [isSimulating, setIsSimulating] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  // Fetch initial core data
  const fetchTelemetryAndRecs = async () => {
    try {
      const [latestRes, historyRes, recsRes, notifsRes] = await Promise.all([
        axios.get('/api/telemetry/latest'),
        axios.get('/api/telemetry/history'),
        axios.get('/api/recommendations'),
        axios.get('/api/notifications')
      ]);

      if (latestRes.data.success) setTelemetry(latestRes.data.telemetry);
      if (historyRes.data.success) setHistory(historyRes.data.telemetry);
      if (recsRes.data.success) setRecommendations(recsRes.data.recommendations);
      if (notifsRes.data.success) setNotifications(notifsRes.data.notifications);
    } catch (err) {
      console.error('Error fetching core dashboard elements:', err);
    }
  };

  useEffect(() => {
    const initializeDashboard = async () => {
      setIsLoading(true);
      setError(null);
      await fetchTelemetryAndRecs();
      setIsLoading(false);
    };
    initializeDashboard();
  }, []);

  // Fetch contextual tab data when selected
  useEffect(() => {
    if (activeTab === 'ledger') {
      fetchLedgerRecords();
    } else if (activeTab === 'welfare') {
      fetchMarketAndSchemes();
    } else if (activeTab === 'chatbot') {
      fetchChatHistory();
    } else if (activeTab === 'expert' && (user?.role === 'admin' || user?.role === 'expert')) {
      fetchAdminDesk();
    }
  }, [activeTab]);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  // Handle Notifications Read
  const handleMarkNotifRead = async (id: string) => {
    try {
      await axios.put(`/api/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
    } catch (err) {
      console.error('Failed to mark notification read', err);
    }
  };

  const handleClearNotifs = async () => {
    try {
      await axios.delete('/api/notifications');
      setNotifications([]);
    } catch (err) {
      console.error('Failed to clear notifications', err);
    }
  };

  // Simulate a live IoT soil sensor update
  const handleSimulateSoilSync = async () => {
    setIsSimulating(true);
    setError(null);
    try {
      const res = await axios.post('/api/telemetry/simulate', {});
      if (res.data.success) {
        setTelemetry(res.data.telemetry);
        await fetchTelemetryAndRecs();
        showFeedbackToast('IoT telemetry feed updated with real-time sensor streams.');
      }
    } catch (err: any) {
      setError('Soil sensor sync telemetry offline.');
    } finally {
      setIsSimulating(false);
    }
  };

  // Ask Gemini Advisor
  const handleTriggerGeminiAdvisor = async () => {
    setIsGeneratingAi(true);
    setError(null);
    try {
      const res = await axios.post('/api/recommendations/generate-ai');
      if (res.data.success) {
        await fetchTelemetryAndRecs();
        showFeedbackToast('Gemini analyzed soil moisture and NPK: New advisor card added.');
      }
    } catch (err: any) {
      setError('AI Recommendation advisor model failed. Please verify GEMINI_API_KEY.');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleResolveRecommendation = async (id: string, status: 'resolved' | 'dismissed') => {
    try {
      const res = await axios.post('/api/recommendations/resolve', { id, status });
      if (res.data.success) {
        setRecommendations(prev => prev.filter(r => r._id !== id));
      }
    } catch (err: any) {
      console.error('Resolve recommendation failed:', err);
    }
  };

  // Helper alert toast
  const showFeedbackToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  // TAB 2: Crop Recommendations
  const handleRecommendCrops = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCropsLoading(true);
    setError(null);
    try {
      const res = await axios.post('/api/crops/recommend', cropInputs);
      if (res.data.success) {
        setCropRecommendation(res.data.recommendation);
        showFeedbackToast('Crop recommendations analyzed successfully!');
      }
    } catch (err: any) {
      setError('Crop Advisor failed to analyze parameters.');
    } finally {
      setIsCropsLoading(false);
    }
  };

  const handleRecommendFertilizer = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsFertLoading(true);
    setError(null);
    try {
      const res = await axios.post('/api/fertilizers/recommend', fertInputs);
      if (res.data.success) {
        setFertRecommendation(res.data.recommendation);
        showFeedbackToast('Optimal fertilizer ratios calculated!');
      }
    } catch (err: any) {
      setError('Fertilizer recommendations failed.');
    } finally {
      setIsFertLoading(false);
    }
  };

  // TAB 3: Pathology Leaf Scanning
  const handleSpecimenSelect = (specimenName: string) => {
    // Inject mock specimen images based on target pathology
    setTargetCrop(specimenName);
    let mockImgBase64 = '';
    // Simply supply standard small colored dummy leaf indicator base64
    if (specimenName.toLowerCase().includes('tomato')) {
      mockImgBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUAAAAFCAYAAACNbyblAAAAHElEQVQI12P4//8/w38GIAXDIBKE0DHxgljNBAAO9TXL0Y4OHwAAAABJRU5ErkJggg==';
    } else if (specimenName.toLowerCase().includes('corn')) {
      mockImgBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUAAAAFCAYAAACNbyblAAAAHElEQVQI12M4K8Hw38GIAXDIBKE0DHxgljNBAAO9TXL0Y4OHwAAAABJRU5ErkJggg==';
    } else {
      mockImgBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUAAAAFCAYAAACNbyblAAAAHElEQVQI12M4K8Hw38GIAXDIBKE0DHxgljNBAAO9TXL0Y4OHwAAAABJRU5ErkJggg==';
    }
    setLeafImage(mockImgBase64);
    setDiagnosticResult(null);
  };

  const handleLeafImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLeafImage(reader.result as string);
        setDiagnosticResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyzeLeafPathology = async () => {
    if (!leafImage) return;
    setIsDiagnosing(true);
    setError(null);
    try {
      const res = await axios.post('/api/diseases/detect', {
        imageBase64: leafImage,
        cropName: targetCrop
      });
      if (res.data.success) {
        setDiagnosticResult(res.data.diagnostic);
        showFeedbackToast('Leaf tissue scanned and disease identified!');
      }
    } catch (err: any) {
      setError('Tissue scan analysis failed. Check your network or image dimensions.');
    } finally {
      setIsDiagnosing(false);
    }
  };

  const handlePrintCertificate = () => {
    window.print();
  };

  // TAB 4: Farm ledger
  const fetchLedgerRecords = async () => {
    setIsLedgerLoading(true);
    try {
      const res = await axios.get('/api/records');
      if (res.data.success) setRecords(res.data.records);
    } catch (err) {
      console.error('Ledger pull failed', err);
    } finally {
      setIsLedgerLoading(false);
    }
  };

  const handleAddLedgerEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecord.cropName || !newRecord.amount) return;
    try {
      const res = await axios.post('/api/records', newRecord);
      if (res.data.success) {
        setRecords(prev => [res.data.record, ...prev]);
        setNewRecord({
          cropName: user?.farmDetails?.cropTypes?.[0] || 'Wheat',
          season: 'Rabi',
          type: 'expense',
          category: 'Fertilizing',
          amount: '',
          quantity: '',
          notes: ''
        });
        showFeedbackToast('Ledger ledger entry stored successfully!');
      }
    } catch (err) {
      setError('Failed to record financial entry.');
    }
  };

  const handleDeleteLedgerEntry = async (id: string) => {
    try {
      await axios.delete(`/api/records/${id}`);
      setRecords(prev => prev.filter(r => r._id !== id));
      showFeedbackToast('Financial ledger record deleted.');
    } catch (err) {
      console.error('Record deletion failed', err);
    }
  };

  // Computations for Ledger balances
  const totalIncome = records.filter(r => r.type === 'income').reduce((acc, curr) => acc + curr.amount, 0);
  const totalExpense = records.filter(r => r.type === 'expense').reduce((acc, curr) => acc + curr.amount, 0);
  const totalHarvest = records.filter(r => r.type === 'harvest').length;
  const netProfit = totalIncome - totalExpense;

  // TAB 5: Market Prices & Schemes
  const fetchMarketAndSchemes = async () => {
    try {
      const [pricesRes, schemesRes] = await Promise.all([
        axios.get('/api/market/prices'),
        axios.get('/api/schemes')
      ]);
      if (pricesRes.data.success) setMarketPrices(pricesRes.data.prices);
      if (schemesRes.data.success) setSchemes(pricesRes.data.success ? schemesRes.data.schemes : []);
    } catch (err) {
      console.error('Failed to load market rates', err);
    }
  };

  const filteredMarketPrices = marketPrices.filter(p => 
    p.cropName.toLowerCase().includes(marketSearch.toLowerCase()) ||
    p.market.toLowerCase().includes(marketSearch.toLowerCase())
  );

  // TAB 6: Kisan AI Assistant
  const fetchChatHistory = async () => {
    try {
      const res = await axios.get('/api/assistant/chat');
      if (res.data.success) setChatHistory(res.data.chats);
    } catch (err) {
      console.error('Failed to retrieve chats', err);
    }
  };

  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const currentInput = chatInput;
    setChatInput('');
    setIsChatSending(true);

    // Optimistically update UI
    const tempUserMsg: ChatMessage = {
      _id: Math.random().toString(),
      userId: user?._id || '',
      timestamp: new Date().toISOString(),
      sender: 'user',
      message: currentInput
    };
    setChatHistory(prev => [...prev, tempUserMsg]);

    try {
      const res = await axios.post('/api/assistant/chat', {
        question: currentInput,
        language: chatLanguage
      });
      if (res.data.success) {
        setChatHistory(prev => [...prev.filter(c => c._id !== tempUserMsg._id), res.data.message.userMessage || tempUserMsg, res.data.message]);
        // Trigger accessibility spoken voice back optionally!
        speakOutLoud(res.data.reply, chatLanguage);
      }
    } catch (err) {
      setError('Kisan AI Assistant is temporarily unreachable.');
    } finally {
      setIsChatSending(false);
    }
  };

  // TTS Accessibility Reader
  const speakOutLoud = (text: string, lang: 'en' | 'hi') => {
    if ('speechSynthesis' in window) {
      // Cancel active speech
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-US';
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    }
  };

  // TAB 7: Expert Console & Admin Dashboard
  const fetchAdminDesk = async () => {
    try {
      const [usersRes, analyticsRes, feedbackRes] = await Promise.all([
        axios.get('/api/admin/users'),
        axios.get('/api/admin/analytics'),
        axios.get('/api/admin/feedback')
      ]);
      if (usersRes.data.success) setAdminUsers(usersRes.data.users);
      if (analyticsRes.data.success) setAdminAnalytics(analyticsRes.data.analytics);
      if (feedbackRes.data.success) setAdminFeedback(feedbackRes.data.feedback);
    } catch (err) {
      console.error('Failed to pull admin desk data', err);
    }
  };

  const handlePostGlobalAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!globalAlert.title || !globalAlert.message) return;
    setIsAdminActionLoading(true);
    try {
      const res = await axios.post('/api/admin/alerts', globalAlert);
      if (res.data.success) {
        setGlobalAlert({ title: '', message: '', type: 'rain' });
        showFeedbackToast('Global agricultural alert broadcasted successfully!');
        await fetchTelemetryAndRecs();
      }
    } catch (err) {
      setError('Failed to broadcast global warning.');
    } finally {
      setIsAdminActionLoading(false);
    }
  };

  const handleUpdateMarketRate = async (id: string) => {
    const targetPrice = adminCropPriceUpdates[id];
    if (!targetPrice) return;
    try {
      const res = await axios.put(`/api/admin/market/${id}`, { price: targetPrice });
      if (res.data.success) {
        showFeedbackToast('Crop price rate updated in official Mandi catalog.');
        await fetchMarketAndSchemes();
      }
    } catch (err) {
      setError('Price adjustment failed.');
    }
  };

  const handleDeleteFarmer = async (id: string) => {
    if (!window.confirm('Are you absolutely sure you want to remove this farmer account?')) return;
    try {
      await axios.delete(`/api/admin/users/${id}`);
      setAdminUsers(prev => prev.filter(u => u.id !== id));
      showFeedbackToast('Farmer account deleted successfully.');
      await fetchAdminDesk();
    } catch (err) {
      console.error('Delete failed', err);
    }
  };

  // Farmer Feedback Sending
  const handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!farmerFeedback.trim()) return;
    setIsFeedbackSending(true);
    try {
      const res = await axios.post('/api/feedback', {
        userId: user?._id,
        userName: user?.name,
        message: farmerFeedback
      });
      if (res.data.success) {
        setFarmerFeedback('');
        showFeedbackToast('Your question/feedback has been filed securely with expert panels.');
      }
    } catch (err) {
      setError('Failed to transmit feedback ticket.');
    } finally {
      setIsFeedbackSending(false);
    }
  };

  // Formatting historical values
  const formattedChartData = [...history]
    .reverse()
    .map(t => ({
      time: new Date(t.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      Moisture: t.soilMoisture,
      'Soil Temp': t.soilTemp,
      Nitrogen: t.npk.nitrogen,
      Phosphorus: t.npk.phosphorus,
      Potassium: t.npk.potassium
    }));

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-stone-600 font-medium animate-pulse">Initializing AgroSmart Node Feeds...</p>
        </div>
      </div>
    );
  }

  const pendingRecs = recommendations.filter(r => r.status === 'pending');
  const unreadNotifs = notifications.filter(n => !n.read);

  return (
    <div className="min-h-screen bg-stone-50 pb-12 print:bg-white print:pb-0">
      
      {/* Dynamic Feedback Banner */}
      <AnimatePresence>
        {successMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 right-4 z-50 bg-emerald-600 text-white px-5 py-3.5 rounded-2xl shadow-xl flex items-center space-x-2.5 max-w-md border border-emerald-500/20"
          >
            <CheckSquare className="w-5 h-5 shrink-0" />
            <span className="text-sm font-semibold">{successMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER BAR */}
      <div className="bg-white border-b border-stone-200 py-6 mb-8 print:hidden shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold uppercase px-2.5 py-0.5 rounded-md tracking-wider font-mono">
                Farmer Workspace
              </span>
              <span className="text-[10px] bg-slate-900 text-white font-bold uppercase px-2.5 py-0.5 rounded-md tracking-wider font-mono">
                {user?.role} Role
              </span>
            </div>
            <h1 className="text-3xl font-black text-stone-900 tracking-tight font-display mt-1">
              {user?.farmDetails?.name || 'AgroSmart Control Desk'}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs font-semibold text-stone-500">
              <span className="flex items-center space-x-1">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span>{user?.farmDetails?.location || 'Unassigned'}</span>
              </span>
              <span className="flex items-center space-x-1">
                <Grid className="w-4 h-4 text-emerald-600" />
                <span>{user?.farmDetails?.size || 0} Hectares</span>
              </span>
              <span className="flex items-center space-x-1">
                <Sprout className="w-4 h-4 text-emerald-600" />
                <span>Active Crop: {user?.farmDetails?.cropTypes?.join(', ')}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start md:self-center">
            
            {/* IoT Sync Button */}
            <button
              onClick={handleSimulateSoilSync}
              disabled={isSimulating}
              className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 rounded-xl text-xs font-bold text-stone-700 shadow-xs transition-all flex items-center space-x-2 disabled:opacity-50 cursor-pointer"
              title="Pull fresh data from agricultural loT sensor array"
            >
              <RefreshCw className={`w-4 h-4 text-stone-600 ${isSimulating ? 'animate-spin' : ''}`} />
              <span>Simulate IoT Sync</span>
            </button>

            {/* Notification Center Trigger */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2.5 bg-stone-100 hover:bg-stone-200 rounded-xl relative transition-all cursor-pointer"
              >
                <Bell className="w-4.5 h-4.5 text-stone-700" />
                {unreadNotifs.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white rounded-full text-[10px] font-black flex items-center justify-center animate-bounce">
                    {unreadNotifs.length}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)}></div>
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 15 }}
                      className="absolute right-0 mt-3 w-80 bg-white border border-stone-200 rounded-2xl shadow-xl z-50 overflow-hidden"
                    >
                      <div className="p-4 border-b border-stone-100 bg-stone-50 flex items-center justify-between">
                        <h3 className="font-bold text-sm text-stone-800">Alert Center</h3>
                        {notifications.length > 0 && (
                          <button 
                            onClick={handleClearNotifs}
                            className="text-xs text-red-600 font-bold hover:underline"
                          >
                            Clear All
                          </button>
                        )}
                      </div>
                      <div className="max-h-64 overflow-y-auto divide-y divide-stone-100">
                        {notifications.length === 0 ? (
                          <div className="p-5 text-center text-xs text-stone-400">
                            No notifications in feed.
                          </div>
                        ) : (
                          notifications.map(n => (
                            <div 
                              key={n._id} 
                              className={`p-3.5 transition-colors ${n.read ? 'bg-white' : 'bg-amber-50/50'}`}
                              onClick={() => handleMarkNotifRead(n._id)}
                            >
                              <div className="flex items-start space-x-2">
                                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                                <div>
                                  <h4 className="font-bold text-xs text-stone-900">{n.title}</h4>
                                  <p className="text-[11px] text-stone-600 mt-0.5">{n.message}</p>
                                  <span className="text-[9px] font-mono text-stone-400 block mt-1">
                                    {new Date(n.timestamp).toLocaleTimeString()}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Error message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start space-x-3 text-red-700 shadow-sm print:hidden">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-sm">System Warning</h4>
              <p className="text-xs mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* HORIZONTAL TAB NAVIGATION */}
        <div className="flex overflow-x-auto space-x-1.5 pb-2 mb-8 border-b border-stone-200 scrollbar-none print:hidden">
          {[
            { id: 'overview', label: 'IoT Overview', icon: Sprout },
            { id: 'advisor', label: 'Crops & Soil', icon: HelpCircle },
            { id: 'pathology', label: 'Leaf Pathology', icon: Camera },
            { id: 'ledger', label: 'Farm Ledger', icon: FileSpreadsheet },
            { id: 'welfare', label: 'Market & Welfare', icon: Coins },
            { id: 'chatbot', label: 'Kisan AI Bot', icon: MessageSquare },
            { id: 'expert', label: (user?.role === 'admin' || user?.role === 'expert') ? 'Expert Console' : 'Contact Expert', icon: ShieldAlert }
          ].map(tab => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all shrink-0 cursor-pointer ${
                  isSelected 
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10' 
                    : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB CONTENTS */}
        <div>

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              
              {/* PRIMARY SENSORS GRID */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                
                {/* Moisture Gauge */}
                <div className="bg-white p-6 border border-stone-200 shadow-xs rounded-3xl flex flex-col items-center justify-between min-h-[220px]">
                  <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider font-mono self-start">
                    Soil Moisture Level
                  </span>
                  <div className="relative w-28 h-28 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="56" cy="56" r="48" className="stroke-stone-100 fill-none" strokeWidth="10" />
                      <circle
                        cx="56" cy="56" r="48"
                        className="stroke-emerald-500 fill-none transition-all duration-700"
                        strokeWidth="10"
                        strokeDasharray={2 * Math.PI * 48}
                        strokeDashoffset={2 * Math.PI * 48 * (1 - (telemetry?.soilMoisture || 0) / 100)}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="text-2xl font-black text-stone-850">
                        {telemetry?.soilMoisture || 0}%
                      </span>
                      <span className="text-[9px] font-black uppercase text-emerald-600 tracking-wider">
                        {(telemetry?.soilMoisture || 0) < 35 ? 'Arid' : (telemetry?.soilMoisture || 0) > 65 ? 'Saturated' : 'Optimal'}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold text-stone-400">Target range: 35% - 60%</span>
                </div>

                {/* Nitrogen Progress */}
                <div className="bg-white p-6 border border-stone-200 shadow-xs rounded-3xl flex flex-col justify-between min-h-[220px]">
                  <div>
                    <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider font-mono block">
                      Nitrogen Compound (N)
                    </span>
                    <div className="flex items-baseline space-x-1.5 mt-3">
                      <span className="text-4xl font-black text-stone-850 font-display">
                        {telemetry?.npk?.nitrogen || 0}
                      </span>
                      <span className="text-xs font-bold text-stone-400">mg/kg</span>
                    </div>
                  </div>
                  <div>
                    <div className="bg-stone-100 h-2.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-emerald-600 h-full rounded-full transition-all duration-700"
                        style={{ width: `${Math.min(((telemetry?.npk?.nitrogen || 0) / 100) * 100, 100)}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-[10px] font-semibold text-stone-400 mt-2">
                      <span>Low: 40</span>
                      <span>Target: 50-80</span>
                      <span>High: 100</span>
                    </div>
                  </div>
                </div>

                {/* Phosphorus Progress */}
                <div className="bg-white p-6 border border-stone-200 shadow-xs rounded-3xl flex flex-col justify-between min-h-[220px]">
                  <div>
                    <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider font-mono block">
                      Phosphorus Compound (P)
                    </span>
                    <div className="flex items-baseline space-x-1.5 mt-3">
                      <span className="text-4xl font-black text-stone-850 font-display">
                        {telemetry?.npk?.phosphorus || 0}
                      </span>
                      <span className="text-xs font-bold text-stone-400">mg/kg</span>
                    </div>
                  </div>
                  <div>
                    <div className="bg-stone-100 h-2.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-sky-500 h-full rounded-full transition-all duration-700"
                        style={{ width: `${Math.min(((telemetry?.npk?.phosphorus || 0) / 80) * 100, 100)}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-[10px] font-semibold text-stone-400 mt-2">
                      <span>Low: 20</span>
                      <span>Target: 30-50</span>
                      <span>High: 80</span>
                    </div>
                  </div>
                </div>

                {/* Potassium Progress */}
                <div className="bg-white p-6 border border-stone-200 shadow-xs rounded-3xl flex flex-col justify-between min-h-[220px]">
                  <div>
                    <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider font-mono block">
                      Potassium Compound (K)
                    </span>
                    <div className="flex items-baseline space-x-1.5 mt-3">
                      <span className="text-4xl font-black text-stone-850 font-display">
                        {telemetry?.npk?.potassium || 0}
                      </span>
                      <span className="text-xs font-bold text-stone-400">mg/kg</span>
                    </div>
                  </div>
                  <div>
                    <div className="bg-stone-100 h-2.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-amber-500 h-full rounded-full transition-all duration-700"
                        style={{ width: `${Math.min(((telemetry?.npk?.potassium || 0) / 150) * 100, 100)}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-[10px] font-semibold text-stone-400 mt-2">
                      <span>Low: 60</span>
                      <span>Target: 80-120</span>
                      <span>High: 150</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* AUXILIARY MICRO FEEDBACKS */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Soil Temperature', value: `${telemetry?.soilTemp || 0}°C`, icon: Thermometer, color: 'bg-orange-50 text-orange-600' },
                  { label: 'Soil Chemistry', value: `${telemetry?.ph || 7.0} pH`, icon: HelpCircle, color: 'bg-teal-50 text-teal-600' },
                  { label: 'Air Humidity', value: `${telemetry?.humidity || 0}%`, icon: Wind, color: 'bg-blue-50 text-blue-600' },
                  { label: 'Ambient Air Temp', value: `${telemetry?.ambientTemp || 0}°C`, icon: Thermometer, color: 'bg-red-50 text-red-600' }
                ].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div key={idx} className="bg-white p-4 border border-stone-200 rounded-2xl flex items-center space-x-3 shadow-xs">
                      <div className={`p-2.5 rounded-xl ${item.color}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider block font-mono">{item.label}</span>
                        <span className="text-base font-black text-stone-800">{item.value}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* DYNAMIC METRIC STREAMING PLOTS & ADVISORY */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Advisor Board (5 cols) */}
                <div className="lg:col-span-5 flex flex-col h-full bg-white border border-stone-200 shadow-sm rounded-3xl p-6">
                  <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-5">
                    <div className="flex items-center space-x-2">
                      <Sparkles className="w-5 h-5 text-emerald-600" />
                      <h2 className="text-base font-bold text-stone-850 font-display">Live Agronomy Alerts</h2>
                    </div>
                    <button
                      onClick={handleTriggerGeminiAdvisor}
                      disabled={isGeneratingAi}
                      className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[10px] font-bold rounded-xl transition-all shrink-0 flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className={`w-3.5 h-3.5 ${isGeneratingAi ? 'animate-spin' : ''}`} />
                      <span>{isGeneratingAi ? 'Thinking...' : 'Ask Gemini'}</span>
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-4 max-h-[380px] pr-1 scrollbar-none">
                    <AnimatePresence initial={false}>
                      {pendingRecs.length === 0 ? (
                        <div className="text-center py-16 flex flex-col items-center">
                          <Check className="w-8 h-8 text-stone-300 bg-stone-50 rounded-full p-1.5 mb-2" />
                          <p className="text-xs font-bold text-stone-600">All recommendation nodes satisfied.</p>
                          <p className="text-[10px] text-stone-400 mt-1">Tap 'Ask Gemini' or update sensors to gather advice.</p>
                        </div>
                      ) : (
                        pendingRecs.map((rec) => (
                          <motion.div
                            key={rec._id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className={`p-4 rounded-2xl border flex flex-col space-y-2 shadow-xs ${
                              rec.type === 'irrigation' ? 'bg-blue-50/50 border-blue-100/60 text-blue-900' :
                              rec.type === 'fertilizer' ? 'bg-emerald-50/50 border-emerald-100/60 text-emerald-900' :
                              rec.type === 'pest' ? 'bg-red-50/50 border-red-100/60 text-red-900' :
                              'bg-stone-50 border-stone-150 text-stone-900'
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                rec.type === 'irrigation' ? 'bg-blue-100 text-blue-700' :
                                rec.type === 'fertilizer' ? 'bg-emerald-100 text-emerald-700' :
                                rec.type === 'pest' ? 'bg-red-100 text-red-700' :
                                'bg-stone-200 text-stone-700'
                              }`}>
                                {rec.type} Advice
                              </span>
                              <button
                                onClick={() => handleResolveRecommendation(rec._id, 'resolved')}
                                className="p-1 hover:bg-stone-200/50 rounded-lg text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
                                title="Mark as Fixed"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-stone-850">{rec.title}</h4>
                              <p className="text-[11px] text-stone-600 leading-relaxed mt-1">{rec.message}</p>
                            </div>
                          </motion.div>
                        ))
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Plot Area (7 cols) */}
                <div className="lg:col-span-7 h-full bg-white border border-stone-200 shadow-sm rounded-3xl p-6">
                  <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-5">
                    <div className="flex items-center space-x-2">
                      <TrendingUp className="w-5 h-5 text-emerald-600" />
                      <h2 className="text-base font-bold text-stone-850 font-display">IoT Telemetry History</h2>
                    </div>
                    <span className="text-[10px] font-mono text-stone-400 font-bold bg-stone-50 px-2 py-1 rounded-md">
                      Sensors online
                    </span>
                  </div>

                  {formattedChartData.length === 0 ? (
                    <div className="h-[300px] flex items-center justify-center">
                      <p className="text-xs text-stone-400">Pull simulated sync readings to compile tracking telemetry chart.</p>
                    </div>
                  ) : (
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={formattedChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorMoisture" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#f97316" stopOpacity={0.2}/>
                              <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                          <XAxis dataKey="time" stroke="#a8a29e" fontSize={10} tickLine={false} />
                          <YAxis stroke="#a8a29e" fontSize={10} tickLine={false} />
                          <Tooltip contentStyle={{ borderRadius: '16px', borderColor: '#e7e5e4', fontSize: '11px' }} />
                          <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                          <Area type="monotone" dataKey="Moisture" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorMoisture)" />
                          <Area type="monotone" dataKey="Soil Temp" stroke="#f97316" strokeWidth={2} fillOpacity={1} fill="url(#colorTemp)" />
                          <Line type="monotone" dataKey="Nitrogen" stroke="#3b82f6" strokeWidth={1.5} dot={false} strokeDasharray="3 3" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

              </div>
            </motion.div>
          )}

          {/* TAB 2: CROPS & SOIL ADVISOR */}
          {activeTab === 'advisor' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Crop Recommendation System */}
                <div className="bg-white border border-stone-200 shadow-sm rounded-3xl p-6">
                  <div className="flex items-center space-x-2 pb-4 border-b border-stone-100 mb-6">
                    <Sprout className="w-5.5 h-5.5 text-emerald-600" />
                    <h2 className="text-lg font-black text-stone-850 font-display">Crop Cultivation Matcher</h2>
                  </div>

                  <form onSubmit={handleRecommendCrops} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">State / Province</label>
                        <input
                          type="text"
                          value={cropInputs.state}
                          onChange={e => setCropInputs({...cropInputs, state: e.target.value})}
                          className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-emerald-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">District / County</label>
                        <input
                          type="text"
                          value={cropInputs.district}
                          onChange={e => setCropInputs({...cropInputs, district: e.target.value})}
                          className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-emerald-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Soil Type</label>
                        <select
                          value={cropInputs.soilType}
                          onChange={e => setCropInputs({...cropInputs, soilType: e.target.value})}
                          className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-emerald-600"
                        >
                          <option>Clay Loam</option>
                          <option>Silt Loam</option>
                          <option>Sandy Soil</option>
                          <option>Black Soil</option>
                          <option>Red Soil</option>
                          <option>Acidic Red Clay</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Cultivation Season</label>
                        <select
                          value={cropInputs.season}
                          onChange={e => setCropInputs({...cropInputs, season: e.target.value})}
                          className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-emerald-600"
                        >
                          <option>Kharif (Monsoon)</option>
                          <option>Rabi (Winter)</option>
                          <option>Zaid (Summer)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-black text-stone-500 uppercase tracking-wider mb-1">Temp (°C)</label>
                        <input
                          type="number"
                          value={cropInputs.temperature}
                          onChange={e => setCropInputs({...cropInputs, temperature: e.target.value})}
                          className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-stone-500 uppercase tracking-wider mb-1">Humidity (%)</label>
                        <input
                          type="number"
                          value={cropInputs.humidity}
                          onChange={e => setCropInputs({...cropInputs, humidity: e.target.value})}
                          className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-stone-500 uppercase tracking-wider mb-1">Rainfall (mm)</label>
                        <input
                          type="number"
                          value={cropInputs.rainfall}
                          onChange={e => setCropInputs({...cropInputs, rainfall: e.target.value})}
                          className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Farm Land Size (Acres)</label>
                      <input
                        type="number"
                        value={cropInputs.landArea}
                        onChange={e => setCropInputs({...cropInputs, landArea: e.target.value})}
                        className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isCropsLoading}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{isCropsLoading ? 'Calculating Bio-Suitability...' : 'Query Smart Crop Advisor'}</span>
                    </button>
                  </form>

                  {/* Crop Advice Output Card */}
                  {cropRecommendation && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }} 
                      animate={{ opacity: 1, y: 0 }} 
                      className="mt-6 p-5 bg-stone-50 border border-stone-200 rounded-2xl space-y-4"
                    >
                      <div className="flex items-center justify-between border-b border-stone-150 pb-3">
                        <div>
                          <span className="text-[10px] text-stone-400 font-bold uppercase block">Recommended Crop</span>
                          <span className="text-lg font-black text-stone-850 font-display">{cropRecommendation.cropName}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-stone-400 font-bold uppercase block">Match Accuracy</span>
                          <span className="text-lg font-black text-emerald-600">{cropRecommendation.confidence}%</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <span className="font-bold text-stone-400 block mb-0.5">Est. Yield</span>
                          <span className="font-extrabold text-stone-800">{cropRecommendation.expectedYield}</span>
                        </div>
                        <div>
                          <span className="font-bold text-stone-400 block mb-0.5">Hydrological Need</span>
                          <span className="font-extrabold text-stone-800">{cropRecommendation.waterRequirement}</span>
                        </div>
                        <div>
                          <span className="font-bold text-stone-400 block mb-0.5">Recommended Feed N-P-K</span>
                          <span className="font-extrabold text-stone-800">{cropRecommendation.fertilizerRecommendation}</span>
                        </div>
                        <div>
                          <span className="font-bold text-stone-400 block mb-0.5">Profit Estimate</span>
                          <span className="font-extrabold text-emerald-600">${cropRecommendation.profitEstimate?.toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="bg-white p-3.5 border border-stone-150 rounded-xl">
                        <span className="text-[10px] text-stone-400 font-bold uppercase block mb-1">Agronomist Explanation</span>
                        <p className="text-xs text-stone-600 leading-relaxed italic">{cropRecommendation.explanation}</p>
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Fertilizer Optimizer */}
                <div className="bg-white border border-stone-200 shadow-sm rounded-3xl p-6">
                  <div className="flex items-center space-x-2 pb-4 border-b border-stone-100 mb-6">
                    <Droplet className="w-5.5 h-5.5 text-blue-600" />
                    <h2 className="text-lg font-black text-stone-850 font-display">NPK Nutrients Advisor</h2>
                  </div>

                  <form onSubmit={handleRecommendFertilizer} className="space-y-4">
                    <div>
                      <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Target Crop</label>
                      <input
                        type="text"
                        value={fertInputs.cropName}
                        onChange={e => setFertInputs({...fertInputs, cropName: e.target.value})}
                        className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-black text-stone-500 uppercase tracking-wider mb-1">Nitrogen (N)</label>
                        <input
                          type="number"
                          value={fertInputs.nitrogen}
                          onChange={e => setFertInputs({...fertInputs, nitrogen: e.target.value})}
                          className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm font-semibold text-emerald-700"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-stone-500 uppercase tracking-wider mb-1">Phosphorus (P)</label>
                        <input
                          type="number"
                          value={fertInputs.phosphorus}
                          onChange={e => setFertInputs({...fertInputs, phosphorus: e.target.value})}
                          className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm font-semibold text-blue-700"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-stone-500 uppercase tracking-wider mb-1">Potassium (K)</label>
                        <input
                          type="number"
                          value={fertInputs.potassium}
                          onChange={e => setFertInputs({...fertInputs, potassium: e.target.value})}
                          className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm font-semibold text-amber-700"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isFertLoading}
                      className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      <Droplet className="w-4 h-4" />
                      <span>{isFertLoading ? 'Analyzing Soil Deficiency...' : 'Optimize Feed Fertilizer Ratios'}</span>
                    </button>
                  </form>

                  {fertRecommendation && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }} 
                      animate={{ opacity: 1, y: 0 }} 
                      className="mt-6 p-5 bg-blue-50/40 border border-blue-100 rounded-2xl space-y-4 text-xs"
                    >
                      <div>
                        <span className="font-bold text-stone-400 block mb-0.5">Primary Inorganic Fertilizer Prescribed</span>
                        <span className="text-sm font-black text-stone-850 block">{fertRecommendation.bestFertilizer}</span>
                      </div>
                      <div>
                        <span className="font-bold text-stone-400 block mb-0.5">Optimized Application Quantity</span>
                        <span className="text-sm font-black text-stone-850 block">{fertRecommendation.quantity}</span>
                      </div>
                      <div>
                        <span className="font-bold text-stone-400 block mb-0.5">Feeding Schedule</span>
                        <p className="text-stone-600 leading-relaxed font-medium mt-1">{fertRecommendation.applicationSchedule}</p>
                      </div>
                      <div className="bg-white p-3.5 border border-blue-100/80 rounded-xl">
                        <span className="font-bold text-emerald-600 block mb-1 uppercase tracking-wider text-[10px]">Organic Alternatives</span>
                        <p className="text-stone-600 font-medium leading-relaxed italic">{fertRecommendation.organicAlternatives}</p>
                      </div>
                    </motion.div>
                  )}
                </div>

              </div>
            </motion.div>
          )}

          {/* TAB 3: PLANT PATHOLOGY LEAF SCAN */}
          {activeTab === 'pathology' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Image uploader / picker (5 cols) */}
                <div className="lg:col-span-5 bg-white border border-stone-200 shadow-sm rounded-3xl p-6 space-y-6 print:hidden">
                  <div className="flex items-center space-x-2 pb-4 border-b border-stone-100">
                    <Camera className="w-5.5 h-5.5 text-emerald-600" />
                    <h2 className="text-lg font-black text-stone-850 font-display">Pathology Image scanner</h2>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-2">Target Crop Crop</label>
                    <select
                      value={targetCrop}
                      onChange={e => setTargetCrop(e.target.value)}
                      className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                    >
                      <option>Tomato</option>
                      <option>Corn</option>
                      <option>Wheat</option>
                      <option>Rice</option>
                      <option>General Plant</option>
                    </select>
                  </div>

                  {/* File Upload Selector */}
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-stone-200 hover:border-emerald-500 rounded-2xl p-6 flex flex-col items-center justify-center space-y-3 cursor-pointer transition-all bg-stone-50"
                  >
                    <input 
                      type="file" 
                      accept="image/*" 
                      ref={fileInputRef} 
                      onChange={handleLeafImageUpload} 
                      className="hidden" 
                    />
                    {leafImage ? (
                      <div className="relative w-full h-32 flex justify-center overflow-hidden rounded-xl">
                        <img src={leafImage} alt="Crop sample leaf" className="object-contain h-full" />
                        <span className="absolute bottom-1 bg-black/60 text-white font-mono text-[9px] px-2 py-0.5 rounded-md">
                          Uploaded
                        </span>
                      </div>
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                          <Camera className="w-6 h-6" />
                        </div>
                        <div className="text-center">
                          <p className="text-xs font-bold text-stone-700">Drag & drop / Tap to take photo</p>
                          <p className="text-[10px] text-stone-400 mt-1">Supports JPEG, PNG leaf snapshots</p>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Specimen helper buttons */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-black text-stone-400 uppercase tracking-wider block">Or Try a Pathology Specimen</span>
                    <div className="flex flex-wrap gap-2">
                      <button 
                        onClick={() => handleSpecimenSelect('Tomato Blight Specimen')}
                        className="px-2.5 py-1.5 bg-red-50 text-red-700 hover:bg-red-100 border border-red-100 rounded-xl text-[10px] font-bold cursor-pointer"
                      >
                        Tomato Early Blight
                      </button>
                      <button 
                        onClick={() => handleSpecimenSelect('Corn Blight Specimen')}
                        className="px-2.5 py-1.5 bg-yellow-50 text-yellow-700 hover:bg-yellow-100 border border-yellow-100 rounded-xl text-[10px] font-bold cursor-pointer"
                      >
                        Corn Leaf Blight
                      </button>
                      <button 
                        onClick={() => handleSpecimenSelect('Wheat Rust Specimen')}
                        className="px-2.5 py-1.5 bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-100 rounded-xl text-[10px] font-bold cursor-pointer"
                      >
                        Wheat Leaf Rust
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={handleAnalyzeLeafPathology}
                    disabled={!leafImage || isDiagnosing}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{isDiagnosing ? 'Running Micro-diagnostics...' : 'Begin Foliage Pathology Scan'}</span>
                  </button>
                </div>

                {/* Diagnostics Sheet / Certificate (7 cols) */}
                <div className="lg:col-span-7 bg-white border border-stone-200 shadow-sm rounded-3xl p-6 space-y-6 print:border-none print:shadow-none">
                  {diagnosticResult ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6" id="diagnostic-sheet">
                      
                      {/* Diagnostic Heading */}
                      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-stone-150 pb-5">
                        <div>
                          <span className="text-[9px] font-mono font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 px-2.5 py-1 rounded-md">
                            Official Pathology Certificate
                          </span>
                          <h3 className="text-xl font-black text-stone-850 mt-2 font-display">{diagnosticResult.diseaseName}</h3>
                          <span className="text-xs font-semibold text-stone-400">Diagnosis source: {diagnosticResult.source || 'Pathology scanner'}</span>
                        </div>
                        <div className="mt-4 md:mt-0 text-right shrink-0">
                          <span className="text-[10px] font-black text-stone-400 block uppercase">Confidence Level</span>
                          <div className="flex items-center space-x-2 mt-1 justify-end">
                            <div className="w-24 bg-stone-100 h-2 rounded-full overflow-hidden">
                              <div className="bg-emerald-500 h-full" style={{ width: `${diagnosticResult.confidenceScore}%` }}></div>
                            </div>
                            <span className="text-sm font-black text-stone-800">{diagnosticResult.confidenceScore}%</span>
                          </div>
                        </div>
                      </div>

                      {/* Content Fields */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div>
                          <span className="font-bold text-stone-400 uppercase tracking-wider block mb-1">Pathology Symptoms</span>
                          <p className="text-stone-700 leading-relaxed font-semibold bg-stone-50 p-3 rounded-xl border border-stone-100">{diagnosticResult.symptoms}</p>
                        </div>
                        <div>
                          <span className="font-bold text-stone-400 uppercase tracking-wider block mb-1">Root Biological Causes</span>
                          <p className="text-stone-700 leading-relaxed font-semibold bg-stone-50 p-3 rounded-xl border border-stone-100">{diagnosticResult.causes}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-xl">
                          <span className="font-bold text-emerald-800 uppercase tracking-wider block mb-1">Organic & Botanical Treatment</span>
                          <p className="text-stone-700 leading-relaxed font-semibold">{diagnosticResult.organicTreatment}</p>
                        </div>
                        <div className="bg-red-50/50 border border-red-100 p-4 rounded-xl">
                          <span className="font-bold text-red-800 uppercase tracking-wider block mb-1">Prescribed Chemical Solution</span>
                          <p className="text-stone-700 leading-relaxed font-semibold">{diagnosticResult.chemicalTreatment}</p>
                        </div>
                      </div>

                      <div className="flex justify-between items-center bg-stone-50 border border-stone-150 p-4 rounded-2xl text-xs">
                        <div>
                          <span className="font-bold text-stone-400 uppercase block mb-0.5">Disease Prevention Action</span>
                          <p className="text-stone-600 font-semibold">{diagnosticResult.prevention}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-bold text-stone-400 uppercase block mb-0.5">Est. Recovery</span>
                          <span className="text-sm font-black text-stone-800 block">{diagnosticResult.estimatedRecoveryTime}</span>
                        </div>
                      </div>

                      {/* Action trigger button */}
                      <div className="flex space-x-3 pt-4 border-t border-stone-100 print:hidden">
                        <button
                          onClick={handlePrintCertificate}
                          className="px-5 py-2.5 bg-stone-900 text-white hover:bg-stone-800 text-xs font-bold rounded-xl shadow-md transition-all flex items-center space-x-2 cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          <span>Print Diagnostics Sheet</span>
                        </button>
                      </div>

                    </motion.div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center py-20 text-center text-stone-400">
                      <Camera className="w-10 h-10 text-stone-250 mb-3" />
                      <p className="text-sm font-bold text-stone-500">Pathology Scan Sheet Empty</p>
                      <p className="text-xs text-stone-400 mt-1">Please upload an infected leaf picture or trigger a preloaded specimen to analyze pathogen anomalies.</p>
                    </div>
                  )}
                </div>

              </div>
            </motion.div>
          )}

          {/* TAB 4: FARMER LEDGER */}
          {activeTab === 'ledger' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              
              {/* LEDGER STATISTICS */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white p-5 border border-stone-200 shadow-xs rounded-2xl">
                  <span className="text-[10px] text-stone-400 font-bold uppercase block tracking-wider font-mono">Season Revenue</span>
                  <span className="text-2xl font-black text-emerald-600 font-display block mt-1">${totalIncome.toLocaleString()}</span>
                  <span className="text-[10px] font-semibold text-stone-400 mt-1 block">From harvest sales</span>
                </div>
                <div className="bg-white p-5 border border-stone-200 shadow-xs rounded-2xl">
                  <span className="text-[10px] text-stone-400 font-bold uppercase block tracking-wider font-mono">Input Costs</span>
                  <span className="text-2xl font-black text-red-600 font-display block mt-1">${totalExpense.toLocaleString()}</span>
                  <span className="text-[10px] font-semibold text-stone-400 mt-1 block">Seeds, fertilizers, diesel</span>
                </div>
                <div className="bg-white p-5 border border-stone-200 shadow-xs rounded-2xl">
                  <span className="text-[10px] text-stone-400 font-bold uppercase block tracking-wider font-mono">Net Farm P&L</span>
                  <span className={`text-2xl font-black font-display block mt-1 ${netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    ${netProfit.toLocaleString()}
                  </span>
                  <span className="text-[10px] font-semibold text-stone-400 mt-1 block">Gross balance sheet</span>
                </div>
                <div className="bg-white p-5 border border-stone-200 shadow-xs rounded-2xl">
                  <span className="text-[10px] text-stone-400 font-bold uppercase block tracking-wider font-mono">Harvest logs</span>
                  <span className="text-2xl font-black text-stone-850 font-display block mt-1">{totalHarvest} Records</span>
                  <span className="text-[10px] font-semibold text-stone-400 mt-1 block">Total field yields</span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Entry Logger (4 cols) */}
                <div className="lg:col-span-4 bg-white border border-stone-200 shadow-sm rounded-3xl p-6 h-full print:hidden">
                  <div className="flex items-center space-x-2 pb-4 border-b border-stone-100 mb-6">
                    <Plus className="w-5.5 h-5.5 text-emerald-600" />
                    <h2 className="text-lg font-black text-stone-850 font-display">Log farm ledger</h2>
                  </div>

                  <form onSubmit={handleAddLedgerEntry} className="space-y-4">
                    <div>
                      <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Target Crop</label>
                      <input
                        type="text"
                        value={newRecord.cropName}
                        onChange={e => setNewRecord({...newRecord, cropName: e.target.value})}
                        className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Season</label>
                        <select
                          value={newRecord.season}
                          onChange={e => setNewRecord({...newRecord, season: e.target.value})}
                          className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                        >
                          <option>Rabi</option>
                          <option>Kharif</option>
                          <option>Zaid</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Transaction type</label>
                        <select
                          value={newRecord.type}
                          onChange={e => setNewRecord({...newRecord, type: e.target.value as any})}
                          className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                        >
                          <option value="expense">Expense</option>
                          <option value="income">Income</option>
                          <option value="harvest">Harvest yield</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Category</label>
                        <input
                          type="text"
                          value={newRecord.category}
                          onChange={e => setNewRecord({...newRecord, category: e.target.value})}
                          className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                          placeholder="Seeds, Diesel, Water"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Amount ($)</label>
                        <input
                          type="number"
                          value={newRecord.amount}
                          onChange={e => setNewRecord({...newRecord, amount: e.target.value})}
                          className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Quantity (Optional)</label>
                      <input
                        type="text"
                        value={newRecord.quantity}
                        onChange={e => setNewRecord({...newRecord, quantity: e.target.value})}
                        className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                        placeholder="e.g., 2.5 Tons, 12 Bags"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Ledger Notes</label>
                      <textarea
                        value={newRecord.notes}
                        onChange={e => setNewRecord({...newRecord, notes: e.target.value})}
                        className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                        rows={2}
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                    >
                      Save Entry to Ledger
                    </button>
                  </form>
                </div>

                {/* Ledgers Ledger Table (8 cols) */}
                <div className="lg:col-span-8 bg-white border border-stone-200 shadow-sm rounded-3xl p-6 print:border-none print:shadow-none">
                  <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6 print:hidden">
                    <h2 className="text-base font-bold text-stone-850 font-display">Farm Ledger Statement</h2>
                    <button 
                      onClick={() => window.print()}
                      className="text-xs bg-stone-150 hover:bg-stone-200 text-stone-700 font-bold px-3 py-1.5 rounded-xl transition-all flex items-center space-x-1 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Ledger</span>
                    </button>
                  </div>

                  {isLedgerLoading ? (
                    <div className="py-20 text-center text-xs text-stone-400">Loading records...</div>
                  ) : records.length === 0 ? (
                    <div className="py-20 text-center text-stone-400">
                      <FileSpreadsheet className="w-10 h-10 text-stone-250 mx-auto mb-2" />
                      <p className="text-sm font-bold text-stone-500">Your ledger ledger is empty</p>
                      <p className="text-xs text-stone-400 mt-1">Begin logging seasonal inputs, expenses, or yield outputs.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-stone-200 text-stone-400 font-black uppercase tracking-wider">
                            <th className="pb-3">Date</th>
                            <th className="pb-3">Crop</th>
                            <th className="pb-3">Type</th>
                            <th className="pb-3">Category</th>
                            <th className="pb-3">Qty</th>
                            <th className="pb-3 text-right">Amount</th>
                            <th className="pb-3 text-center print:hidden">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 text-stone-700">
                          {records.map(record => (
                            <tr key={record._id} className="hover:bg-stone-50/50">
                              <td className="py-3.5 font-mono">{new Date(record.timestamp).toLocaleDateString()}</td>
                              <td className="py-3.5 font-extrabold text-stone-900">{record.cropName}</td>
                              <td className="py-3.5">
                                <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider ${
                                  record.type === 'expense' ? 'bg-red-50 text-red-600' :
                                  record.type === 'income' ? 'bg-emerald-50 text-emerald-600' :
                                  'bg-blue-50 text-blue-600'
                                }`}>
                                  {record.type}
                                </span>
                              </td>
                              <td className="py-3.5 font-medium">{record.category}</td>
                              <td className="py-3.5 font-semibold">{record.quantity || '-'}</td>
                              <td className={`py-3.5 text-right font-bold ${record.type === 'expense' ? 'text-stone-800' : 'text-emerald-600'}`}>
                                {record.type === 'expense' ? '-' : '+'}${record.amount?.toLocaleString()}
                              </td>
                              <td className="py-3.5 text-center print:hidden">
                                <button 
                                  onClick={() => handleDeleteLedgerEntry(record._id)}
                                  className="text-stone-300 hover:text-red-600 transition-colors cursor-pointer"
                                  title="Delete Ledger Log"
                                >
                                  <Trash2 className="w-4 h-4 mx-auto" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

              </div>
            </motion.div>
          )}

          {/* TAB 5: MARKET RATES & WELFARE SCHEMES */}
          {activeTab === 'welfare' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Mandi rates (7 cols) */}
                <div className="lg:col-span-7 bg-white border border-stone-200 shadow-sm rounded-3xl p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-stone-100 mb-6 gap-4">
                    <div className="flex items-center space-x-2">
                      <TrendingUp className="w-5.5 h-5.5 text-emerald-600" />
                      <h2 className="text-base font-bold text-stone-850 font-display">Real-Time Mandi Rates</h2>
                    </div>
                    <div className="relative w-full md:w-48">
                      <Search className="absolute left-3 top-2.5 w-4 h-4 text-stone-400" />
                      <input
                        type="text"
                        value={marketSearch}
                        onChange={e => setMarketSearch(e.target.value)}
                        placeholder="Search crops, mandis..."
                        className="w-full pl-9 pr-4 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    {filteredMarketPrices.map(p => (
                      <div key={p._id} className="p-4 border border-stone-150 rounded-2xl flex items-center justify-between shadow-xs bg-stone-50/30">
                        <div>
                          <span className="text-[10px] text-stone-400 font-bold uppercase">{p.market}</span>
                          <h4 className="text-sm font-black text-stone-850 font-display mt-0.5">{p.cropName}</h4>
                          <span className="text-[10px] font-mono font-bold text-stone-500 mt-0.5 block">Selling Peak: {p.bestSellingTime}</span>
                        </div>
                        
                        <div className="flex items-center space-x-6 text-right">
                          {/* Mini Sparkline Chart */}
                          <div className="hidden md:block w-20 h-10">
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={p.weeklyTrend ? p.weeklyTrend.map((v, idx) => ({ idx, val: v })) : []}>
                                <Line type="monotone" dataKey="val" stroke={p.change >= 0 ? '#10b981' : '#ef4444'} strokeWidth={1.5} dot={false} />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>

                          <div>
                            <span className="text-base font-black text-stone-850 block">${p.price?.toLocaleString()}</span>
                            <span className={`text-[10px] font-bold ${p.change >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                              {p.change >= 0 ? '+' : ''}{p.change}% (7d)
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Schemes list (5 cols) */}
                <div className="lg:col-span-5 bg-white border border-stone-200 shadow-sm rounded-3xl p-6 h-full">
                  <div className="flex items-center space-x-2 pb-4 border-b border-stone-100 mb-6">
                    <BookOpen className="w-5.5 h-5.5 text-emerald-600" />
                    <h2 className="text-base font-bold text-stone-850 font-display">Welfare Schemes</h2>
                  </div>

                  <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
                    {schemes.map(sch => (
                      <div 
                        key={sch._id}
                        onClick={() => setSelectedScheme(sch)}
                        className={`p-4 border rounded-2xl transition-all cursor-pointer ${
                          selectedScheme?._id === sch._id ? 'bg-emerald-50 border-emerald-300' : 'border-stone-150 bg-stone-50/20 hover:bg-stone-50'
                        }`}
                      >
                        <h4 className="text-xs font-black text-stone-850 leading-snug">{sch.title}</h4>
                        <p className="text-[10px] text-stone-500 line-clamp-2 mt-1">{sch.benefits}</p>
                      </div>
                    ))}
                  </div>

                  <AnimatePresence>
                    {selectedScheme && (
                      <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                        <motion.div 
                          initial={{ scale: 0.95, opacity: 0 }} 
                          animate={{ scale: 1, opacity: 1 }} 
                          exit={{ scale: 0.95, opacity: 0 }}
                          className="bg-white max-w-lg w-full rounded-3xl p-6 border border-stone-200 shadow-2xl relative max-h-[90vh] overflow-y-auto"
                        >
                          <button 
                            onClick={() => setSelectedScheme(null)}
                            className="absolute top-4 right-4 p-1 hover:bg-stone-100 rounded-lg cursor-pointer"
                          >
                            <X className="w-5 h-5 text-stone-500" />
                          </button>

                          <span className="text-[9px] font-black uppercase text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                            Official Welfare Program
                          </span>
                          <h3 className="text-base font-black text-stone-850 mt-3 leading-snug font-display">{selectedScheme.title}</h3>

                          <div className="space-y-4 mt-5 text-xs text-stone-700 leading-relaxed">
                            <div>
                              <span className="font-bold text-stone-400 uppercase tracking-wider block mb-0.5">Scheme Benefits</span>
                              <p className="font-semibold text-stone-800">{selectedScheme.benefits}</p>
                            </div>
                            <div>
                              <span className="font-bold text-stone-400 uppercase tracking-wider block mb-0.5">Eligibility Criteria</span>
                              <p className="font-semibold text-stone-800">{selectedScheme.eligibility}</p>
                            </div>
                            <div>
                              <span className="font-bold text-stone-400 uppercase tracking-wider block mb-1">Documents Needed</span>
                              <ul className="list-disc pl-4 space-y-1 font-semibold text-stone-800">
                                {selectedScheme.documentsRequired.map((doc, i) => (
                                  <li key={i}>{doc}</li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          <div className="mt-6 flex space-x-3 pt-4 border-t border-stone-100">
                            <a 
                              href={selectedScheme.applyLink} 
                              target="_blank" 
                              rel="noreferrer"
                              className="px-5 py-2.5 bg-emerald-600 text-white font-bold text-xs rounded-xl hover:bg-emerald-700 shadow-md text-center flex-1"
                            >
                              Apply on Government Portal
                            </a>
                          </div>
                        </motion.div>
                      </div>
                    )}
                  </AnimatePresence>
                </div>

              </div>
            </motion.div>
          )}

          {/* TAB 6: KISAN AI ASSISTANT CHATBOT */}
          {activeTab === 'chatbot' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              <div className="bg-white border border-stone-200 shadow-sm rounded-3xl p-6 max-w-4xl mx-auto flex flex-col min-h-[500px]">
                
                {/* Chat header */}
                <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white">
                      <MessageSquare className="w-5.5 h-5.5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-stone-850 font-display">Kisan AI Assistant</h3>
                      <span className="text-[10px] font-semibold text-stone-400">Speech synthesis enabled</span>
                    </div>
                  </div>

                  {/* Language Selector */}
                  <div className="flex space-x-1.5 p-1 bg-stone-100 rounded-xl">
                    <button 
                      onClick={() => setChatLanguage('en')}
                      className={`px-3 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                        chatLanguage === 'en' ? 'bg-white text-stone-800 shadow-xs' : 'text-stone-500 hover:text-stone-800'
                      }`}
                    >
                      English
                    </button>
                    <button 
                      onClick={() => setChatLanguage('hi')}
                      className={`px-3 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                        chatLanguage === 'hi' ? 'bg-white text-stone-800 shadow-xs' : 'text-stone-500 hover:text-stone-800'
                      }`}
                    >
                      हिंदी
                    </button>
                  </div>
                </div>

                {/* Chat window messages */}
                <div className="flex-1 overflow-y-auto space-y-4 mb-6 pr-1 max-h-[340px] min-h-[250px] scrollbar-none">
                  {chatHistory.length === 0 ? (
                    <div className="text-center py-16 flex flex-col items-center justify-center h-full">
                      <MessageSquare className="w-10 h-10 text-stone-200 mb-2.5" />
                      <p className="text-xs font-bold text-stone-600">No active assistant logs</p>
                      <p className="text-[10px] text-stone-400 mt-1">Ask questions regarding crops, biological disease cures, fertilizer application rates, or welfare benefits.</p>
                      
                      {/* Preloaded quick buttons */}
                      <div className="flex flex-wrap gap-2 justify-center mt-6 max-w-md">
                        {[
                          { text: 'How to organic cure leaf rust?', hi: 'पत्ती की जंग का जैविक उपचार क्या है?' },
                          { text: 'Explain benefits of drip systems', hi: 'टपक सिंचाई के क्या फायदे हैं?' },
                          { text: 'Which fertilizers suit sandy soils?', hi: 'रेतीली मिट्टी के लिए कौन से उर्वरक अच्छे हैं?' }
                        ].map((q, idx) => (
                          <button
                            key={idx}
                            onClick={() => setChatInput(chatLanguage === 'hi' ? q.hi : q.text)}
                            className="px-3 py-2 bg-stone-100 hover:bg-stone-200 border border-stone-200 text-stone-700 text-[10px] font-bold rounded-xl cursor-pointer"
                          >
                            {chatLanguage === 'hi' ? q.hi : q.text}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    chatHistory.map((c, i) => (
                      <div 
                        key={c._id || i}
                        className={`flex ${c.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`p-4 rounded-2xl max-w-md relative ${
                          c.sender === 'user' 
                            ? 'bg-emerald-600 text-white rounded-br-none' 
                            : 'bg-stone-100 text-stone-800 rounded-bl-none border border-stone-200'
                        }`}>
                          <p className="text-xs leading-relaxed font-semibold">{c.message}</p>
                          
                          {/* Speak audio overlay for assistant message */}
                          {c.sender === 'assistant' && (
                            <button
                              onClick={() => speakOutLoud(c.message, chatLanguage)}
                              className="absolute bottom-1 right-1 p-1 hover:bg-stone-200 rounded-md text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
                              title="Listen Aloud"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                  {isChatSending && (
                    <div className="flex justify-start">
                      <div className="bg-stone-100 border border-stone-200 p-3.5 rounded-2xl rounded-bl-none flex items-center space-x-1.5">
                        <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce"></span>
                        <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                        <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef}></div>
                </div>

                {/* Input box */}
                <form onSubmit={handleSendChatMessage} className="flex space-x-2.5">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    placeholder={chatLanguage === 'hi' ? 'किसान मित्र से प्रश्न पूछें...' : 'Ask Kisan AI about your farm...'}
                    className="flex-1 px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-emerald-600 font-semibold"
                    required
                  />
                  <button
                    type="submit"
                    disabled={isChatSending}
                    className="p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-all cursor-pointer flex items-center justify-center disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>

              </div>
            </motion.div>
          )}

          {/* TAB 7: EXPERT DESK (ADMIN PANEL) OR FEEDBACK CONTACT FORM */}
          {activeTab === 'expert' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              {(user?.role === 'admin' || user?.role === 'expert') ? (
                
                // ADMIN OR EXPERT VIEW
                <div className="space-y-8">
                  
                  {/* Stats Ribbon */}
                  {adminAnalytics && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white p-4 border border-stone-200 rounded-2xl flex items-center space-x-3 shadow-xs">
                        <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><UserCheck className="w-5 h-5" /></div>
                        <div>
                          <span className="text-[10px] text-stone-400 font-bold block uppercase font-mono">Active Farmers</span>
                          <span className="text-lg font-black text-stone-850">{adminAnalytics.farmerCount} accounts</span>
                        </div>
                      </div>
                      <div className="bg-white p-4 border border-stone-200 rounded-2xl flex items-center space-x-3 shadow-xs">
                        <div className="p-2 bg-amber-50 text-amber-600 rounded-xl"><Activity className="w-5 h-5" /></div>
                        <div>
                          <span className="text-[10px] text-stone-400 font-bold block uppercase font-mono">Total Users</span>
                          <span className="text-lg font-black text-stone-850">{adminAnalytics.totalRegisteredUsers}</span>
                        </div>
                      </div>
                      <div className="bg-white p-4 border border-stone-200 rounded-2xl flex items-center space-x-3 shadow-xs">
                        <div className="p-2 bg-blue-50 text-blue-600 rounded-xl"><MessageSquare className="w-5 h-5" /></div>
                        <div>
                          <span className="text-[10px] text-stone-400 font-bold block uppercase font-mono">Mandi crops</span>
                          <span className="text-lg font-black text-stone-850">{adminAnalytics.marketCropCount}</span>
                        </div>
                      </div>
                      <div className="bg-white p-4 border border-stone-200 rounded-2xl flex items-center space-x-3 shadow-xs">
                        <div className="p-2 bg-red-50 text-red-600 rounded-xl"><AlertCircle className="w-5 h-5" /></div>
                        <div>
                          <span className="text-[10px] text-stone-400 font-bold block uppercase font-mono">Feedbacks</span>
                          <span className="text-lg font-black text-stone-850">{adminAnalytics.pendingFeedbackCount} filed</span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    
                    {/* Dispatch Alert Block (5 cols) */}
                    <div className="lg:col-span-5 bg-white border border-stone-200 shadow-sm rounded-3xl p-6 h-full">
                      <div className="flex items-center space-x-2 pb-4 border-b border-stone-100 mb-6">
                        <AlertTriangle className="w-5.5 h-5.5 text-amber-500" />
                        <h2 className="text-base font-bold text-stone-850 font-display">Broadcast Global Warning</h2>
                      </div>

                      <form onSubmit={handlePostGlobalAlert} className="space-y-4">
                        <div>
                          <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Alert Title</label>
                          <input
                            type="text"
                            value={globalAlert.title}
                            onChange={e => setGlobalAlert({...globalAlert, title: e.target.value})}
                            className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                            placeholder="e.g., Extreme Rainfall Advisory"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Warning Class</label>
                          <select
                            value={globalAlert.type}
                            onChange={e => setGlobalAlert({...globalAlert, type: e.target.value as any})}
                            className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                          >
                            <option value="rain">Weather Warning</option>
                            <option value="disease">Epidemic Pathogen Risk</option>
                            <option value="market">Market Volatility Alert</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Details & Advice</label>
                          <textarea
                            value={globalAlert.message}
                            onChange={e => setGlobalAlert({...globalAlert, message: e.target.value})}
                            className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm"
                            rows={3}
                            placeholder="Instruct farmers on action points..."
                            required
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={isAdminActionLoading}
                          className="w-full py-3 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                        >
                          Dispatch Emergency Push Warning
                        </button>
                      </form>
                    </div>

                    {/* Manage price catalogs (7 cols) */}
                    <div className="lg:col-span-7 bg-white border border-stone-200 shadow-sm rounded-3xl p-6">
                      <div className="flex items-center space-x-2 pb-4 border-b border-stone-100 mb-6">
                        <Coins className="w-5.5 h-5.5 text-emerald-600" />
                        <h2 className="text-base font-bold text-stone-850 font-display">Ajust Mandi Rates</h2>
                      </div>

                      <div className="space-y-4 max-h-[360px] overflow-y-auto pr-1">
                        {marketPrices.map(priceItem => (
                          <div key={priceItem._id} className="p-3.5 border border-stone-150 rounded-2xl flex items-center justify-between">
                            <div>
                              <h4 className="text-xs font-black text-stone-850 block">{priceItem.cropName}</h4>
                              <span className="text-[9px] text-stone-400 uppercase font-bold">{priceItem.market}</span>
                              <span className="text-[10px] font-bold text-emerald-600 block mt-0.5">Current: ${priceItem.price}</span>
                            </div>

                            <div className="flex items-center space-x-2">
                              <input
                                type="number"
                                placeholder="New $"
                                value={adminCropPriceUpdates[priceItem._id] || ''}
                                onChange={e => setAdminCropPriceUpdates({
                                  ...adminCropPriceUpdates,
                                  [priceItem._id]: e.target.value
                                })}
                                className="w-20 px-2 py-1 border border-stone-200 rounded-lg text-xs"
                              />
                              <button
                                onClick={() => handleUpdateMarketRate(priceItem._id)}
                                className="px-3 py-1.5 bg-stone-900 text-white hover:bg-stone-800 text-[10px] font-bold rounded-lg transition-all cursor-pointer"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>

                  {/* Registered Farmers accounts & Feedback Logs */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    
                    {/* Farmer Account Registry */}
                    <div className="bg-white border border-stone-200 shadow-sm rounded-3xl p-6">
                      <div className="flex items-center space-x-2 pb-4 border-b border-stone-100 mb-6">
                        <UserCheck className="w-5.5 h-5.5 text-emerald-600" />
                        <h2 className="text-base font-bold text-stone-850 font-display">Farmer Account Registry</h2>
                      </div>

                      <div className="divide-y divide-stone-100 max-h-[320px] overflow-y-auto pr-1 scrollbar-none">
                        {adminUsers.map(u => (
                          <div key={u.id} className="py-3 flex items-center justify-between text-xs">
                            <div>
                              <h4 className="font-bold text-stone-850">{u.name}</h4>
                              <p className="text-[10px] text-stone-500 font-semibold">{u.email}</p>
                              <span className="text-[9px] font-mono text-stone-400">
                                Size: {u.farmDetails?.size || 0} Hectares | Crops: {u.farmDetails?.cropTypes?.join(', ') || 'None'}
                              </span>
                            </div>
                            <button
                              onClick={() => handleDeleteFarmer(u.id)}
                              className="p-1.5 text-stone-300 hover:text-red-600 transition-colors hover:bg-stone-50 rounded-lg cursor-pointer"
                              title="Delete Farmer Account"
                            >
                              <UserMinus className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Feedback Ticketing Logs */}
                    <div className="bg-white border border-stone-200 shadow-sm rounded-3xl p-6">
                      <div className="flex items-center space-x-2 pb-4 border-b border-stone-100 mb-6">
                        <FileText className="w-5.5 h-5.5 text-emerald-600" />
                        <h2 className="text-base font-bold text-stone-850 font-display">Farmer Contact Tickets</h2>
                      </div>

                      <div className="divide-y divide-stone-100 max-h-[320px] overflow-y-auto pr-1 scrollbar-none">
                        {adminFeedback.length === 0 ? (
                          <div className="py-12 text-center text-xs text-stone-400">
                            No farmer inquiries filed.
                          </div>
                        ) : (
                          adminFeedback.map(fb => (
                            <div key={fb._id} className="py-3.5 text-xs">
                              <div className="flex justify-between items-center">
                                <h4 className="font-bold text-stone-850">{fb.userName}</h4>
                                <span className="text-[9px] text-stone-400 font-mono">
                                  {new Date(fb.timestamp).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="text-[11px] text-stone-600 leading-relaxed font-semibold italic mt-1 bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                                "{fb.message}"
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                  </div>

                </div>
              ) : (
                
                // STANDARD FARMER VIEW (FEEDBACK FORM)
                <div className="max-w-xl mx-auto bg-white border border-stone-200 shadow-sm rounded-3xl p-6">
                  <div className="flex items-center space-x-2 pb-4 border-b border-stone-100 mb-6">
                    <FileText className="w-5.5 h-5.5 text-emerald-600" />
                    <h2 className="text-lg font-black text-stone-850 font-display">Contact agronomy panels</h2>
                  </div>

                  <p className="text-xs text-stone-500 leading-relaxed mb-6 font-semibold">
                    Submit a question, feedback ticket, or inquiry. Our system experts, soil technicians, and plant pathologists will evaluate your telemetry profile and formulate recommendations.
                  </p>

                  <form onSubmit={handleSendFeedback} className="space-y-4">
                    <div>
                      <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Your Full Name</label>
                      <input
                        type="text"
                        value={user?.name || ''}
                        className="w-full px-4 py-2.5 bg-stone-100 border border-stone-200 rounded-xl text-sm font-semibold text-stone-500"
                        disabled
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-black text-stone-500 uppercase tracking-wider mb-1">Message / Question</label>
                      <textarea
                        value={farmerFeedback}
                        onChange={e => setFarmerFeedback(e.target.value)}
                        className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-emerald-600 font-semibold"
                        placeholder="Detail your question regarding soil pH, pests, crop health..."
                        rows={4}
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isFeedbackSending}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                    >
                      {isFeedbackSending ? 'Transmitting Inquiries...' : 'File Support Ticket'}
                    </button>
                  </form>
                </div>
              )}
            </motion.div>
          )}

        </div>

      </div>
    </div>
  );
};

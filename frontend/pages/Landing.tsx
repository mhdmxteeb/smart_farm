import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { 
  Sprout, ShieldCheck, Cpu, Droplet, Thermometer, Database, 
  ChevronRight, Sparkles, TrendingUp, CheckCircle, Star, 
  ArrowRight, MessageSquare, AlertTriangle, CloudSun, Zap, HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const Landing: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<'wheat' | 'tomato' | 'rice'>('wheat');
  const [simulatedMoisture, setSimulatedMoisture] = useState<number>(42);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  // Simulated live sensor data
  const cropSimulationData = {
    wheat: {
      crop: 'Winter Wheat',
      n: '68 mg/kg',
      p: '42 mg/kg',
      k: '112 mg/kg',
      ph: '6.4 pH',
      moistureStatus: 'Perfect Humidity',
      advice: 'The nitrogen pool is optimal for tillering. Maintain current subsurface moisture levels. Sprout growth remains steady and resilient.'
    },
    tomato: {
      crop: 'Hybrid Tomato',
      n: '85 mg/kg',
      p: '54 mg/kg',
      k: '145 mg/kg',
      ph: '6.0 pH',
      moistureStatus: 'Slightly Dry',
      advice: 'Phosphorus and Potassium demands are elevating as flowering initiates. A subtle 2.5L/sq-m drip irrigation cycle is recommended.'
    },
    rice: {
      crop: 'Basmati Paddy',
      n: '52 mg/kg',
      p: '35 mg/kg',
      k: '98 mg/kg',
      ph: '6.8 pH',
      moistureStatus: 'Highly Saturated',
      advice: 'Paddy moisture levels are perfectly maintained. Standby status on irrigation gates. Mineral retention indicates healthy roots.'
    }
  };

  const currentSim = cropSimulationData[activeTab];

  return (
    <div className="relative overflow-hidden bg-slate-50 min-h-screen">
      {/* Absolute Decorative Premium Mesh Gradients */}
      <div className="absolute top-0 left-1/4 w-[650px] h-[650px] bg-emerald-100/40 rounded-full blur-3xl -translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>
      <div className="absolute top-1/3 right-10 w-[500px] h-[500px] bg-amber-100/30 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-10 left-10 w-[450px] h-[450px] bg-emerald-50/50 rounded-full blur-3xl pointer-events-none"></div>

      {/* Grid pattern overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-40 pointer-events-none"></div>

      {/* HERO SECTION */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-24 relative z-10">
        <div className="lg:grid lg:grid-cols-12 lg:gap-16 items-center">
          
          {/* Hero Content */}
          <div className="lg:col-span-7 flex flex-col space-y-6 text-left">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center space-x-2.5 px-4 py-1.5 bg-emerald-50 border border-emerald-100/80 rounded-full self-start shadow-sm"
            >
              <Sparkles className="w-4 h-4 text-emerald-600 animate-pulse" />
              <span className="text-[11px] font-extrabold text-emerald-800 uppercase tracking-widest font-mono">
                AI-Driven Agricultural Intelligence
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.08] font-display"
            >
              The Smart Ecosystem <br />
              for <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-emerald-500 to-amber-500">Precision Farming</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed"
            >
              Stream real-time agricultural telemetry from local soil nodes, analyze dynamic mineral balances, diagnostic tissue pathology, and leverage Gemini AI to elevate yield precision.
            </motion.p>

            {/* Quick CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-4"
            >
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="group px-7 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-600/20 hover:shadow-emerald-600/35 hover:-translate-y-0.5 transition-all text-center flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <span>Go to My Dashboard</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="group px-7 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-600/20 hover:shadow-emerald-600/35 hover:-translate-y-0.5 transition-all text-center flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <span>Get Started Free</span>
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                  <Link
                    to="/login"
                    className="px-7 py-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-2xl hover:border-slate-300 transition-all text-center shadow-xs cursor-pointer"
                  >
                    Farmer Sign In
                  </Link>
                </>
              )}
            </motion.div>

            {/* Trust Badges */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="pt-6 flex flex-wrap items-center gap-6 text-slate-500 border-t border-slate-200/60"
            >
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-semibold">Gemini API Powered</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-semibold">Offline-First Design</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-semibold">Telemetry Ready</span>
              </div>
            </motion.div>
          </div>

          {/* Interactive Hero Visual Mockup */}
          <div className="lg:col-span-5 mt-16 lg:mt-0 relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="bg-white rounded-3xl border border-slate-200/80 shadow-2xl p-6 relative overflow-hidden"
            >
              {/* Card top banner accent */}
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-emerald-500 to-amber-500"></div>

              {/* Mockup Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 rounded-full bg-slate-200"></div>
                  <div className="w-3 h-3 rounded-full bg-slate-200"></div>
                  <span className="text-[10px] font-mono text-slate-400 font-bold">Node-047 Live</span>
                </div>
                <div className="text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg flex items-center space-x-1 border border-emerald-100/60">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                  <span>Sensor Sync Active</span>
                </div>
              </div>

              {/* Crop Playground Selector */}
              <div className="mb-4">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2 font-mono">
                  Select Simulated Crop Node
                </span>
                <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1.5 rounded-xl">
                  {(['wheat', 'tomato', 'rice'] as const).map((crop) => (
                    <button
                      key={crop}
                      onClick={() => setActiveTab(crop)}
                      className={`py-1.5 text-xs font-bold rounded-lg capitalize transition-all cursor-pointer ${
                        activeTab === crop 
                          ? 'bg-white text-emerald-700 shadow-xs border border-emerald-100' 
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {crop}
                    </button>
                  ))}
                </div>
              </div>

              {/* Interactive Moisture Slider */}
              <div className="mb-5 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="flex justify-between items-center text-xs font-bold text-slate-600 mb-1.5">
                  <span className="flex items-center space-x-1.5">
                    <Droplet className="w-4 h-4 text-emerald-500" />
                    <span>Moisture Content</span>
                  </span>
                  <span className="text-emerald-700 font-mono">{simulatedMoisture}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="90"
                  value={simulatedMoisture}
                  onChange={(e) => setSimulatedMoisture(Number(e.target.value))}
                  className="w-full accent-emerald-600 h-1 bg-slate-200 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[9px] font-bold text-slate-400 font-mono mt-1">
                  <span>Dry (10%)</span>
                  <span>Optimal (40%-65%)</span>
                  <span>Wet (90%)</span>
                </div>
              </div>

              {/* Simulated Metrics Displays */}
              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="p-3 bg-emerald-50/50 border border-emerald-100/50 rounded-xl">
                  <span className="text-[9px] text-slate-400 font-bold block uppercase tracking-wider font-mono">Nitrogen (N)</span>
                  <span className="text-sm font-extrabold text-slate-800">{currentSim.n}</span>
                </div>
                <div className="p-3 bg-amber-50/40 border border-amber-100/40 rounded-xl">
                  <span className="text-[9px] text-slate-400 font-bold block uppercase tracking-wider font-mono">Phosphorus (P)</span>
                  <span className="text-sm font-extrabold text-slate-800">{currentSim.p}</span>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-150 rounded-xl">
                  <span className="text-[9px] text-slate-400 font-bold block uppercase tracking-wider font-mono">Potassium (K)</span>
                  <span className="text-sm font-extrabold text-slate-800">{currentSim.k}</span>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-150 rounded-xl">
                  <span className="text-[9px] text-slate-400 font-bold block uppercase tracking-wider font-mono">Soil Chemistry</span>
                  <span className="text-sm font-extrabold text-slate-800">{currentSim.ph}</span>
                </div>
              </div>

              {/* Dynamic Live AI Advice Block */}
              <div className="border border-emerald-100/80 p-4 rounded-xl bg-gradient-to-br from-emerald-50/30 to-amber-50/10">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center space-x-1.5 text-emerald-700 font-extrabold text-xs">
                    <Sparkles className="w-4 h-4 animate-spin-slow" />
                    <span className="font-mono uppercase tracking-wider">Gemini Live Recommendation</span>
                  </div>
                  <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
                    {simulatedMoisture < 35 ? 'Arid Alert' : simulatedMoisture > 70 ? 'Water Excess' : 'Safe Zone'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                  "{simulatedMoisture < 35 
                    ? `Caution: Low moisture of ${simulatedMoisture}% threatens nitrogen intake. Trigger immediate minor drip cycle. ${currentSim.advice}` 
                    : simulatedMoisture > 70 
                    ? `Warning: Excessive saturation of ${simulatedMoisture}% may induce root fungus. Suspend irrigation. ${currentSim.advice}`
                    : currentSim.advice}"
                </p>
              </div>
            </motion.div>
          </div>

        </div>
      </div>

      {/* STATS COUNTDOWN SECTION */}
      <div className="bg-slate-900 text-white py-14 relative overflow-hidden">
        {/* Absolute Glowing Accent Grid */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.12),transparent_40%)]"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { val: '12,400+', label: 'Registered Farms' },
              { val: '99.2%', label: 'AI Diagnostic Accuracy' },
              { val: '2.4M+', label: 'Sensory Telemetry Pings' },
              { val: '24/7', label: 'Gemini Expert Advisor' }
            ].map((stat, idx) => (
              <div key={idx} className="space-y-1">
                <div className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-emerald-300 font-display">
                  {stat.val}
                </div>
                <div className="text-xs font-semibold text-slate-400 tracking-wider uppercase font-mono">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* DETAILED INTERACTIVE PLATFORM OVERVIEW (BENTO-GRID) */}
      <div className="py-24 bg-white relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full font-extrabold font-mono uppercase tracking-widest">
              Core Ecosystem Capabilities
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 font-display mt-3 tracking-tight">
              A Complete Platform Built for Tomorrow's Yields
            </h2>
            <p className="text-slate-500 mt-3 text-sm sm:text-base leading-relaxed">
              No guesswork. Configure real-time soil chemistry nodes, analyze botanical tissue health in seconds, track micro-financial records, and keep updated with mandi rates.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Capability 1 */}
            <div className="p-8 rounded-3xl bg-slate-50 border border-slate-150 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-500/5 transition-all duration-300 group flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 mb-6 group-hover:scale-110 transition-transform">
                  <Cpu className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2 font-display">
                  IoT Sensor Telemetry
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Direct connection with multi-variable agricultural hardware nodes. Track active Nitrogen (N), Phosphorus (P), Potassium (K), moisture, and pH logs with zero hassle.
                </p>
              </div>
              <div className="pt-6 border-t border-slate-200/60 mt-6 flex items-center text-xs font-bold text-emerald-700 font-mono">
                <span>SIMULATED HARWARE ONLINE</span>
              </div>
            </div>

            {/* Capability 2 */}
            <div className="p-8 rounded-3xl bg-slate-50 border border-slate-150 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-500/5 transition-all duration-300 group flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 mb-6 group-hover:scale-110 transition-transform">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2 font-display">
                  Gemini smart agronomy
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Harness Gemini-guided intelligence calibrated for regional variables. Recommends crop matching, optimal fertilizer ratios, and forecasts climate hazard contingencies.
                </p>
              </div>
              <div className="pt-6 border-t border-slate-200/60 mt-6 flex items-center text-xs font-bold text-emerald-700 font-mono">
                <span>GEMINI 1.5 INTEGRATION READY</span>
              </div>
            </div>

            {/* Capability 3 */}
            <div className="p-8 rounded-3xl bg-slate-50 border border-slate-150 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-500/5 transition-all duration-300 group flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 mb-6 group-hover:scale-110 transition-transform">
                  <Droplet className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2 font-display">
                  Botanic Pathology Scan
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Leaf tissue diagnostics powered by visual analysis. Simply snap or upload a specimen image to detect early stage pests, rusts, blight or mineral deficiencies.
                </p>
              </div>
              <div className="pt-6 border-t border-slate-200/60 mt-6 flex items-center text-xs font-bold text-emerald-700 font-mono">
                <span>12+ BOTANICAL STRAINS SUPPORTED</span>
              </div>
            </div>

            {/* Capability 4 */}
            <div className="p-8 rounded-3xl bg-slate-50 border border-slate-150 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-500/5 transition-all duration-300 group flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 mb-6 group-hover:scale-110 transition-transform">
                  <Database className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2 font-display">
                  Interactive Farm Ledger
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Log your crop expenses, chemical costs, seed investments, and harvest sales records in a beautiful visual database designed specifically for farming operations.
                </p>
              </div>
              <div className="pt-6 border-t border-slate-200/60 mt-6 flex items-center text-xs font-bold text-emerald-700 font-mono">
                <span>REVENUE TRACKER INCLUDED</span>
              </div>
            </div>

            {/* Capability 5 */}
            <div className="p-8 rounded-3xl bg-slate-50 border border-slate-150 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-500/5 transition-all duration-300 group flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 mb-6 group-hover:scale-110 transition-transform">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2 font-display">
                  Mandi Rate Hub & Welfare
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Live crop market price indexes with trend percentages, paired with an integrated database of active government support schemes, grants and eligibility rules.
                </p>
              </div>
              <div className="pt-6 border-t border-slate-200/60 mt-6 flex items-center text-xs font-bold text-emerald-700 font-mono">
                <span>DAILY PRICING SYNCHRONIZATION</span>
              </div>
            </div>

            {/* Capability 6 */}
            <div className="p-8 rounded-3xl bg-slate-50 border border-slate-150 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-500/5 transition-all duration-300 group flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 mb-6 group-hover:scale-110 transition-transform">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2 font-display">
                  Secure Expert Desk
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  In-app secure communications with panel-appointed agronomist experts, alongside global weather warning alerts broadcasted directly to farmer dashboards.
                </p>
              </div>
              <div className="pt-6 border-t border-slate-200/60 mt-6 flex items-center text-xs font-bold text-emerald-700 font-mono">
                <span>JWT ACCESS SECURITY LOCK</span>
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* FAQ INTERACTIVE SECTION */}
      <div className="py-24 bg-slate-50 border-t border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-black text-slate-900 font-display tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-slate-500 mt-2 text-sm">
              Answers to common inquiries regarding AgroSmart integrations and precision tools.
            </p>
          </div>

          <div className="space-y-4">
            {[
              {
                q: 'How does the Simulated IoT Sync work?',
                a: 'Each farmer workspace features a "Simulate IoT Sync" trigger. Clicking this contacts our background telemetry engine to fetch real-world soil sensor metrics representing variable weather patterns and moisture cycles, allowing immediate advisor updates.'
              },
              {
                q: 'Is the Gemini AI model calibrated for specific region soils?',
                a: 'Yes! The crop matcher and smart advisor utilize Gemini prompt parameters customized with regional parameters (state, district, and soil classification) to provide maximum yield precision recommendations.'
              },
              {
                q: 'Can multiple crops be monitored at once?',
                a: 'Absolutely. Farmer profiles support multi-crop registries. You can configure multiple active crops during registration or profile setup, allowing different crop-focused advice feeds.'
              },
              {
                q: 'How does leaf specimen diagnostic scanning work?',
                a: 'Using the Leaf Pathology tab, you can take a live snapshot of a botanical leaf specimen or upload an image file. The engine scans the visual pixels of the leaf to identify early indications of bacterial, fungal, or environmental lesions.'
              }
            ].map((faq, idx) => (
              <div 
                key={idx} 
                className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden transition-all duration-200"
              >
                <button
                  onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                  className="w-full px-6 py-4.5 text-left flex justify-between items-center font-bold text-slate-800 hover:bg-slate-50/50 cursor-pointer text-sm sm:text-base"
                >
                  <span>{faq.q}</span>
                  <ChevronRight className={`w-4 h-4 text-slate-450 transition-transform ${activeFaq === idx ? 'rotate-90' : ''}`} />
                </button>
                
                <AnimatePresence>
                  {activeFaq === idx && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FINAL CTA PANEL */}
      <div className="bg-white py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.06),transparent_40%)]"></div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-6 shadow-md shadow-emerald-500/5">
            <Sprout className="w-8 h-8" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight font-display">
            Elevate Your Harvest Yield Today
          </h2>
          <p className="text-slate-500 mt-3 text-base max-w-xl mx-auto leading-relaxed">
            Create your farm account, synchronise your regional metrics, and start receiving real-time precision farming advisories.
          </p>
          <div className="mt-8 flex justify-center">
            <Link
              to="/register"
              className="px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-2xl shadow-lg shadow-emerald-600/15 hover:shadow-emerald-600/30 transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              Configure My Farm Node
            </Link>
          </div>
        </div>
      </div>

    </div>
  );
};

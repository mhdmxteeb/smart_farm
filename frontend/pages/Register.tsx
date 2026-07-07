import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.js';
import { Sprout, Mail, Lock, User as UserIcon, MapPin, Grid, AlertCircle, ArrowRight, ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';

const CROP_OPTIONS = [
  'Corn', 'Wheat', 'Rice', 'Soybeans', 'Almonds', 'Grapes', 'Tomatoes', 'Apples', 'Berries'
];

export const Register: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  
  // Step indicator
  const [step, setStep] = useState(1);

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('farmer');

  // Farm states
  const [farmName, setFarmName] = useState('');
  const [farmLocation, setFarmLocation] = useState('');
  const [farmSize, setFarmSize] = useState('15');
  const [selectedCrops, setSelectedCrops] = useState<string[]>(['Corn']);

  // Error and Loading states
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleCropSelection = (crop: string) => {
    if (selectedCrops.includes(crop)) {
      if (selectedCrops.length > 1) {
        setSelectedCrops(selectedCrops.filter(c => c !== crop));
      }
    } else {
      setSelectedCrops([...selectedCrops, crop]);
    }
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name || !email || !password) {
      setError('Please fill in all personal credentials.');
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await axios.post('/api/auth/register', {
        name,
        email,
        password,
        role,
        farmName: farmName || `${name}'s Farm`,
        farmLocation: farmLocation || 'Central Valley',
        farmSize: Number(farmSize) || 10,
        cropTypes: selectedCrops
      });

      if (response.data.success) {
        // Authenticate state inside AuthContext (sets token, user profile, headers)
        login(response.data.token, response.data.user);
        navigate('/dashboard');
      } else {
        setError(response.data.message || 'Registration failed.');
      }
    } catch (err: any) {
      console.error('Registration submit failure:', err);
      setError(
        err.response?.data?.message || 
        'An error occurred creating your farmer account. Please check inputs.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Decorative Blur Background circles */}
      <div className="absolute top-10 left-10 w-[300px] h-[300px] bg-brand-100/40 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 w-[300px] h-[300px] bg-ochre-100/20 rounded-full blur-3xl pointer-events-none"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-lg relative z-10">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 rounded-2xl bg-brand-500 flex items-center justify-center text-white shadow-lg shadow-brand-500/20 mb-3">
            <Sprout className="w-6 h-6" />
          </div>
          <h2 className="text-center text-3xl font-extrabold text-stone-900 tracking-tight font-display">
            Register Farm Account
          </h2>
          <p className="mt-2 text-center text-sm text-stone-500">
            Already have a crop profile?{' '}
            <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-500 transition-colors">
              Sign In
            </Link>
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg relative z-10">
        <motion.div
          layout
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-white py-8 px-4 border border-stone-200 shadow-xl rounded-3xl sm:px-10"
        >
          {/* Step indicator visuals */}
          <div className="flex items-center justify-between mb-8 pb-4 border-b border-stone-100">
            <div className="flex items-center space-x-2">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold font-mono ${
                step === 1 ? 'bg-brand-500 text-white' : 'bg-brand-100 text-brand-700'
              }`}>
                1
              </span>
              <span className="text-xs font-semibold text-stone-700 uppercase tracking-wider">Credentials</span>
            </div>
            <div className="w-12 h-0.5 bg-stone-100"></div>
            <div className="flex items-center space-x-2">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold font-mono ${
                step === 2 ? 'bg-brand-500 text-white' : 'bg-stone-100 text-stone-400'
              }`}>
                2
              </span>
              <span className="text-xs font-semibold text-stone-400 uppercase tracking-wider">Farm Settings</span>
            </div>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-3 text-red-700">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-sm font-medium">{error}</div>
            </div>
          )}

          {/* STEP 1: Personal Credentials Form */}
          {step === 1 && (
            <form onSubmit={handleNextStep} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-stone-700">Full Name</label>
                <div className="mt-1.5 relative rounded-lg shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                    <UserIcon className="w-4.5 h-4.5" />
                  </div>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Thomas Jefferson"
                    className="block w-full pl-10 pr-4 py-3 border border-stone-250 rounded-xl bg-stone-50/50 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-700">Email Address</label>
                <div className="mt-1.5 relative rounded-lg shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                    <Mail className="w-4.5 h-4.5" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="thomas@jeffersonfarms.com"
                    className="block w-full pl-10 pr-4 py-3 border border-stone-250 rounded-xl bg-stone-50/50 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-700">Password</label>
                <div className="mt-1.5 relative rounded-lg shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                    <Lock className="w-4.5 h-4.5" />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-10 pr-4 py-3 border border-stone-250 rounded-xl bg-stone-50/50 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-700">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="mt-1.5 block w-full px-4 py-3 border border-stone-250 rounded-xl bg-stone-50/50 text-stone-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-sm cursor-pointer"
                >
                  <option value="farmer">Farmer / Land Owner</option>
                  <option value="expert">Agronomist / Advisor</option>
                </select>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full flex justify-center items-center space-x-2 py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-medium text-white bg-brand-500 hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 transition-all cursor-pointer"
                >
                  <span>Continue to Farm Settings</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: Farm Details Setup Form */}
          {step === 2 && (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-stone-700">Farm Name</label>
                <div className="mt-1.5 relative rounded-lg shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                    <Sprout className="w-4.5 h-4.5" />
                  </div>
                  <input
                    type="text"
                    required
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    placeholder="Jefferson Green Acres"
                    className="block w-full pl-10 pr-4 py-3 border border-stone-250 rounded-xl bg-stone-50/50 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-stone-700">Location</label>
                  <div className="mt-1.5 relative rounded-lg shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                      <MapPin className="w-4.5 h-4.5" />
                    </div>
                    <input
                      type="text"
                      required
                      value={farmLocation}
                      onChange={(e) => setFarmLocation(e.target.value)}
                      placeholder="Fresno, CA"
                      className="block w-full pl-10 pr-4 py-3 border border-stone-250 rounded-xl bg-stone-50/50 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-stone-700">Size (Acres)</label>
                  <div className="mt-1.5 relative rounded-lg shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                      <Grid className="w-4.5 h-4.5" />
                    </div>
                    <input
                      type="number"
                      required
                      value={farmSize}
                      onChange={(e) => setFarmSize(e.target.value)}
                      placeholder="25"
                      min="1"
                      className="block w-full pl-10 pr-4 py-3 border border-stone-250 rounded-xl bg-stone-50/50 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-sm"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-2">
                  Grown Crops <span className="text-xs text-stone-400">(Select all that apply)</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {CROP_OPTIONS.map((crop) => {
                    const isSelected = selectedCrops.includes(crop);
                    return (
                      <button
                        key={crop}
                        type="button"
                        onClick={() => toggleCropSelection(crop)}
                        className={`py-2 px-1 text-center text-xs font-medium rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-brand-50 border-brand-300 text-brand-700 shadow-sm shadow-brand-500/5'
                            : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        {crop}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex space-x-3 pt-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="w-1/3 flex justify-center items-center space-x-1.5 py-3 px-4 border border-stone-250 rounded-xl text-sm font-medium text-stone-700 bg-white hover:bg-stone-50 transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-2/3 flex justify-center items-center space-x-2 py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-medium text-white bg-brand-500 hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <span>Submit & Seed Farm</span>
                      <Sprout className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
};

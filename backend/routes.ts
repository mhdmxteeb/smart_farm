import { Router, Request, Response } from 'express';
import { db, UserDocument } from './db.js'; // Ensure correct ESM imports if configured
import { generateToken, hashPassword, comparePassword, authenticateToken, AuthenticatedRequest } from './auth.js';
import { GoogleGenAI } from '@google/genai';

const router = Router();

// Initialize server-side Gemini AI client (only if key exists)
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log('✨ Gemini AI client initialized successfully for Smart Recommendations.');
  } catch (err) {
    console.error('⚠️ Failed to initialize Gemini AI client:', err);
  }
} else {
  console.log('ℹ️ No GEMINI_API_KEY found. Smart recommendations will fall back to local rule-based intelligence.');
}

/**
 * Endpoint to check API health and database status
 */
router.get('/health', async (req: Request, res: Response) => {
  res.json({
    success: true,
    status: 'online',
    timestamp: new Date(),
    databaseFallback: db.isFallback(),
    databaseType: db.isFallback() ? 'Local JSON Persistent DB' : 'MongoDB Connection'
  });
});

/**
 * POST /api/auth/register
 */
router.post('/auth/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password, role, farmName, farmLocation, farmSize, cropTypes } = req.body;

    // Validate input fields
    if (!name || !email || !password || !role) {
      res.status(400).json({
        success: false,
        message: 'Name, email, password, and role are required parameters.'
      });
      return;
    }

    // Check if user already exists
    const existingUser = await db.getUserByEmail(email);
    if (existingUser) {
      res.status(409).json({
        success: false,
        message: 'A user with this email address already exists.'
      });
      return;
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Build user payload
    const userPayload = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role,
      farmDetails: {
        name: farmName?.trim() || 'My Smart Farm',
        location: farmLocation?.trim() || 'Central Valley',
        size: Number(farmSize) || 10,
        cropTypes: Array.isArray(cropTypes) ? cropTypes : ['Corn']
      }
    };

    // Create user in DB
    const createdUser = await db.createUser(userPayload);

    // Generate JWT token
    const token = generateToken(createdUser._id, createdUser.email, createdUser.role);

    // Insert dummy initial telemetry and recommendations for standard experience
    await seedInitialData(createdUser._id, userPayload.farmDetails.cropTypes);

    res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      token,
      user: {
        id: createdUser._id,
        name: createdUser.name,
        email: createdUser.email,
        role: createdUser.role,
        farmDetails: createdUser.farmDetails,
        createdAt: createdUser.createdAt
      }
    });
  } catch (err: any) {
    console.error('Registration Error:', err);
    res.status(500).json({
      success: false,
      message: 'An internal server error occurred during registration.',
      error: err.message
    });
  }
});

/**
 * POST /api/auth/login
 */
router.post('/auth/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: 'Email and password are required parameters.'
      });
      return;
    }

    // Lookup user
    const user = await db.getUserByEmail(email);
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Invalid email address or password.'
      });
      return;
    }

    // Verify password
    const isPasswordValid = await comparePassword(password, user.passwordHash);
    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: 'Invalid email address or password.'
      });
      return;
    }

    // Generate JWT token
    const token = generateToken(user._id, user.email, user.role);

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        farmDetails: user.farmDetails,
        createdAt: user.createdAt
      }
    });
  } catch (err: any) {
    console.error('Login Error:', err);
    res.status(500).json({
      success: false,
      message: 'An internal server error occurred during login.',
      error: err.message
    });
  }
});

/**
 * GET /api/user/profile
 */
router.get('/user/profile', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized access.' });
      return;
    }

    const user = await db.getUserById(userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User profile not found.' });
      return;
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        farmDetails: user.farmDetails,
        createdAt: user.createdAt
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve user profile.', error: err.message });
  }
});

/**
 * PUT /api/user/profile
 */
router.put('/user/profile', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;
    const { name, farmName, farmLocation, farmSize, cropTypes } = req.body;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized access.' });
      return;
    }

    const updates: any = {};
    if (name) updates.name = name.trim();
    
    updates.farmDetails = {
      name: farmName?.trim(),
      location: farmLocation?.trim(),
      size: farmSize !== undefined ? Number(farmSize) : undefined,
      cropTypes: Array.isArray(cropTypes) ? cropTypes : undefined
    };

    const updatedUser = await db.updateUser(userId, updates);
    if (!updatedUser) {
      res.status(404).json({ success: false, message: 'User profile not found for update.' });
      return;
    }

    res.json({
      success: true,
      message: 'Profile and Farm Details updated successfully.',
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        farmDetails: updatedUser.farmDetails,
        createdAt: updatedUser.createdAt
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to update profile.', error: err.message });
  }
});

/**
 * GET /api/telemetry/latest
 */
router.get('/telemetry/latest', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized access.' });
      return;
    }

    const latest = await db.getLatestTelemetry(userId);
    res.json({
      success: true,
      telemetry: latest
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to fetch telemetry.', error: err.message });
  }
});

/**
 * GET /api/telemetry/history
 */
router.get('/telemetry/history', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;
    const limit = Number(req.query.limit) || 15;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized access.' });
      return;
    }

    const history = await db.getTelemetryHistory(userId, limit);
    res.json({
      success: true,
      telemetry: history
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to fetch telemetry history.', error: err.message });
  }
});

/**
 * POST /api/telemetry/simulate
 */
router.post('/telemetry/simulate', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized access.' });
      return;
    }

    const { soilMoisture, soilTemp, nitrogen, phosphorus, potassium, ph, humidity, ambientTemp } = req.body;

    // Build random or provided telemetry
    const simulatedTelemetry = {
      userId,
      soilMoisture: soilMoisture !== undefined ? Number(soilMoisture) : Math.floor(Math.random() * (65 - 25) + 25),
      soilTemp: soilTemp !== undefined ? Number(soilTemp) : Math.floor(Math.random() * (28 - 14) + 14),
      npk: {
        nitrogen: nitrogen !== undefined ? Number(nitrogen) : Math.floor(Math.random() * (90 - 40) + 40),
        phosphorus: phosphorus !== undefined ? Number(phosphorus) : Math.floor(Math.random() * (60 - 30) + 30),
        potassium: potassium !== undefined ? Number(potassium) : Math.floor(Math.random() * (120 - 70) + 70)
      },
      ph: ph !== undefined ? Number(ph) : Number((Math.random() * (7.5 - 5.8) + 5.8).toFixed(1)),
      humidity: humidity !== undefined ? Number(humidity) : Math.floor(Math.random() * (85 - 45) + 45),
      ambientTemp: ambientTemp !== undefined ? Number(ambientTemp) : Math.floor(Math.random() * (35 - 18) + 18)
    };

    const telemetry = await db.addTelemetry(simulatedTelemetry);

    // Call recommendation analyzer in background after telemetry update
    triggerRecommendationAnalysis(userId, telemetry);

    res.status(201).json({
      success: true,
      message: 'Telemetry simulated and stored successfully.',
      telemetry
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to simulate telemetry.', error: err.message });
  }
});

/**
 * GET /api/recommendations
 */
router.get('/recommendations', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized access.' });
      return;
    }

    const recs = await db.getRecommendations(userId);
    res.json({
      success: true,
      recommendations: recs
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve recommendations.', error: err.message });
  }
});

/**
 * POST /api/recommendations/resolve
 */
router.post('/recommendations/resolve', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id, status } = req.body; // status: resolved or dismissed

    if (!id || !['resolved', 'dismissed'].includes(status)) {
      res.status(400).json({ success: false, message: 'Recommendation ID and status (resolved or dismissed) are required.' });
      return;
    }

    const success = await db.updateRecommendationStatus(id, status);
    if (!success) {
      res.status(404).json({ success: false, message: 'Recommendation not found.' });
      return;
    }

    res.json({
      success: true,
      message: `Recommendation successfully marked as ${status}.`
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to update recommendation.', error: err.message });
  }
});

/**
 * POST /api/recommendations/generate-ai
 * Explict endpoint to trigger AI recommendations based on current metrics
 */
router.post('/recommendations/generate-ai', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized access.' });
      return;
    }

    const user = await db.getUserById(userId);
    const telemetry = await db.getLatestTelemetry(userId);

    if (!user || !telemetry) {
      res.status(400).json({ success: false, message: 'Telemetry or user details missing to generate smart advice.' });
      return;
    }

    const aiRec = await triggerRecommendationAnalysis(userId, telemetry, true); // true forces AI generation

    res.json({
      success: true,
      message: 'AI recommendations generated successfully.',
      recommendation: aiRec
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'AI generation failed.', error: err.message });
  }
});

// Seed Initial Mock/Simulated Data on Registration
async function seedInitialData(userId: string, cropTypes: string[]) {
  // Generate initial simulated telemetry
  const initialTelemetry = {
    userId,
    soilMoisture: 38,
    soilTemp: 21,
    npk: { nitrogen: 65, phosphorus: 42, potassium: 98 },
    ph: 6.4,
    humidity: 62,
    ambientTemp: 26
  };
  const telemetry = await db.addTelemetry(initialTelemetry);

  // Add initial welcome recommendation
  await db.addRecommendation({
    userId,
    type: 'general',
    title: 'Welcome to Smart Farm Assistant',
    message: `Welcome to your dashboard! We have initialized telemetry feeds for your crops: ${cropTypes.join(', ')}. Keep an eye on soil moisture and NPK levels. Tap 'Trigger Soil Sync' to simulate a sensor reading!`,
    status: 'pending'
  });

  // Run the rule-based analyzer to give them immediate, actual crop advice
  await triggerRecommendationAnalysis(userId, telemetry);
}

// Smart analysis module (rules-based & Gemini-based hybrid)
async function triggerRecommendationAnalysis(userId: string, telemetry: any, forceAi = false): Promise<any> {
  const user = await db.getUserById(userId);
  const crop = user?.farmDetails?.cropTypes?.[0] || 'crops';

  // If Gemini client is online, and either forced or random roll, use Gemini to create gorgeous AI insights!
  if (ai && (forceAi || Math.random() > 0.4)) {
    try {
      const prompt = `You are a professional agricultural agronomist and soil scientist AI.
      Analyze the following live soil and weather sensors for a farm growing: "${crop}".
      
      Live Sensor readings:
      - Soil Moisture: ${telemetry.soilMoisture}% (Ideal for most crops is 35%-60%)
      - Soil Temperature: ${telemetry.soilTemp}°C
      - Nitrogen: ${telemetry.npk.nitrogen} mg/kg (Ideal: 50-80)
      - Phosphorus: ${telemetry.npk.phosphorus} mg/kg (Ideal: 30-50)
      - Potassium: ${telemetry.npk.potassium} mg/kg (Ideal: 80-120)
      - Soil pH: ${telemetry.ph} (Ideal: 6.0 - 7.0)
      - Humidity: ${telemetry.humidity}%
      - Ambient Temperature: ${telemetry.ambientTemp}°C
      
      Provide a highly precise, action-oriented, professional advice recommendation for this farmer.
      
      Respond STRICTLY in a JSON object format with the following fields:
      - type: string (must be exactly 'irrigation', 'fertilizer', 'pest', or 'general')
      - title: string (short actionable title, max 7 words)
      - message: string (concrete detail, why this is advised, and precise action, max 30 words)
      
      Do not include any other markdown wrapper like \`\`\`json, just output the raw JSON object string.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt
      });

      const responseText = response.text?.trim() || '';
      // Strip any json markers if Gemini includes them
      const cleanJson = responseText.replace(/^```json/, '').replace(/```$/, '').trim();
      const parsed = JSON.parse(cleanJson);

      return await db.addRecommendation({
        userId,
        type: parsed.type || 'general',
        title: parsed.title || 'Agronomic Analysis Completed',
        message: parsed.message || 'Sensors verified as operating within normal, optimal levels.',
        status: 'pending'
      });
    } catch (err) {
      console.error('Gemini Recommendation failed, falling back to rule engine:', err);
    }
  }

  // --- LOCAL RULES-BASED AGRICULTURE EXPERT SYSTEM ---
  let recType: 'irrigation' | 'fertilizer' | 'pest' | 'general' = 'general';
  let recTitle = 'Optimal Conditions Maintained';
  let recMsg = `All sensor feeds for your ${crop} farm are indicating healthy, stable ranges. No critical intervention is needed.`;

  if (telemetry.soilMoisture < 35) {
    recType = 'irrigation';
    recTitle = 'Critical Irrigation Required';
    recMsg = `Soil moisture has dropped to ${telemetry.soilMoisture}%. It is highly recommended to activate the drip irrigation system for 45 minutes to restore root hydration.`;
  } else if (telemetry.soilMoisture > 70) {
    recType = 'irrigation';
    recTitle = 'High Soil Saturation Warning';
    recMsg = `Soil moisture is extremely saturated at ${telemetry.soilMoisture}%. Pause all scheduled watering to prevent root hypoxia and waterlogging.`;
  } else if (telemetry.npk.nitrogen < 45) {
    recType = 'fertilizer';
    recTitle = 'Nitrogen Deficient Soil';
    recMsg = `Soil Nitrogen is low at ${telemetry.npk.nitrogen} mg/kg. Apply a nitrogen-rich organic top-dressing (like compost or urea) to promote vigorous leafy growth.`;
  } else if (telemetry.ph < 6.0) {
    recType = 'general';
    recTitle = 'Acidic Soil Chemistry Alert';
    recMsg = `Soil pH is quite acidic at ${telemetry.ph}. Consider adding agricultural lime (calcium carbonate) to buffer the soil and optimize nutrient uptake.`;
  } else if (telemetry.ambientTemp > 32 && telemetry.humidity < 40) {
    recType = 'pest';
    recTitle = 'High Spidermite Proliferation Risk';
    recMsg = `Dry, hot ambient conditions (${telemetry.ambientTemp}°C, ${telemetry.humidity}% RH) increase spidermite vulnerability. Inspect leaf undersides closely.`;
  }

  return await db.addRecommendation({
    userId,
    type: recType,
    title: recTitle,
    message: recMsg,
    status: 'pending'
  });
}

// ==========================================
// ADDITIONAL SMART AGRICULTURE ASSISTANT ENDPOINTS
// ==========================================

/**
 * POST /api/auth/forgot-password
 * Simulate forgotten password recovery with high-fidelity mock OTP delivery
 */
router.post('/auth/forgot-password', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ success: false, message: 'Email address is required.' });
      return;
    }

    const user = await db.getUserByEmail(email);
    if (!user) {
      res.status(404).json({ success: false, message: 'No registered farmer account found with this email.' });
      return;
    }

    // Generate a temporary 6-digit verification code
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    console.log(`[PASS_RESET_OTP] OTP generated for ${email}: ${otp}`);

    res.json({
      success: true,
      message: `A security verification OTP code has been successfully simulated and sent to ${email}.`,
      otp // Return OTP in sandbox mode so the user can easily proceed in the mock flow
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Forgot password routing failed.', error: err.message });
  }
});

/**
 * POST /api/auth/reset-password
 */
router.post('/auth/reset-password', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ success: false, message: 'Email and new password are required.' });
      return;
    }

    const user = await db.getUserByEmail(email);
    if (!user) {
      res.status(404).json({ success: false, message: 'Farmer account not found.' });
      return;
    }

    // Encrypt password and update
    const passwordHash = await hashPassword(password);
    await db.updateUser(user._id, { passwordHash } as any);

    res.json({
      success: true,
      message: 'Your farmer password has been reset successfully. Please sign in.'
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Password reset failed.', error: err.message });
  }
});

/**
 * POST /api/crops/recommend
 * High-fidelity crop recommendation utilizing Gemini AI or rule-based agronomy
 */
router.post('/crops/recommend', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { country, state, district, soilType, season, temperature, humidity, rainfall, landArea } = req.body;

    if (!soilType || !season || !temperature || !humidity || !rainfall) {
      res.status(400).json({ success: false, message: 'Soil Type, Season, Temperature, Humidity, and Rainfall are required.' });
      return;
    }

    const area = Number(landArea) || 10;
    const temp = Number(temperature);
    const hum = Number(humidity);
    const rain = Number(rainfall);

    // Prompt Gemini for smart AI recommendation
    if (ai) {
      try {
        const prompt = `You are a world-class soil agronomist and crop placement algorithm.
        Recommend the absolute best crop for a farmer given these parameters:
        - Country/State/District: ${country || 'India'}/${state || 'Punjab'}/${district || 'Ludhiana'}
        - Soil Type: ${soilType}
        - Season: ${season}
        - Average Temperature: ${temp}°C
        - Average Humidity: ${hum}%
        - Annual Rainfall: ${rain} mm
        - Land Area: ${area} Acres

        Respond strictly with a JSON object structure containing:
        - cropName: string
        - confidence: number (percentage, 0-100)
        - expectedYield: string (e.g. "2.4 Tons/Acre")
        - waterRequirement: string (e.g. "Low - Drip irrigation twice a week")
        - fertilizerRecommendation: string (e.g. "Urea (50kg), NPK 19-19-19 (100kg)")
        - profitEstimate: number (total estimated dollar profit for this season on ${area} Acres)
        - explanation: string (comprehensive, professional reasoning on why this crop suits these conditions, soil properties, and region. Max 80 words)

        Do not include any formatting other than raw JSON. Do not include markdown code blocks.`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: prompt
        });

        const text = response.text?.trim() || '';
        const clean = text.replace(/^```json/, '').replace(/```$/, '').trim();
        const recommendation = JSON.parse(clean);

        res.json({
          success: true,
          recommendation,
          source: 'Gemini AI Advisor'
        });
        return;
      } catch (err) {
        console.error('Gemini crop recommendation failed, falling back to rule engine:', err);
      }
    }

    // Fallback Rule Engine
    let recommendedCrop = 'Corn';
    let yieldPerAcre = '2.2 Tons/Acre';
    let waterReq = 'Moderate watering; sprinkler system every 3 days.';
    let fertRec = 'NPK 15-15-15 (150kg/Acre) & organic mulch';
    let profitEst = area * 450;
    let reason = `Based on your ${soilType} soil and ${season} season conditions, Corn is highly optimal. It excels at temperatures around ${temp}°C and humilities of ${hum}%, requiring moderate rainfall (${rain} mm).`;

    const soilLower = soilType.toLowerCase();
    if (soilLower.includes('clay') || soilLower.includes('black')) {
      recommendedCrop = 'Rice';
      yieldPerAcre = '3.1 Tons/Acre';
      waterReq = 'High water requirement; flood irrigation during vegetative phase.';
      fertRec = 'Ammonium Phosphate (80kg/Acre)';
      profitEst = area * 600;
      reason = `Clayey/Black soils are rich in moisture retention which perfectly satisfies the high hydrological demands of Rice in the ${season} season.`;
    } else if (soilLower.includes('sandy') || soilLower.includes('loam')) {
      recommendedCrop = 'Wheat';
      yieldPerAcre = '1.8 Tons/Acre';
      waterReq = 'Low to Moderate; 4 scheduled border irrigations.';
      fertRec = 'Superphosphate (100kg/Acre) & Compost';
      profitEst = area * 500;
      reason = `Loamy or Sandy Loam soils offer excellent drainage. Together with an ambient temperature of ${temp}°C, they provide an ideal seedbed for premium-quality Wheat.`;
    } else if (soilLower.includes('red') || soilLower.includes('acidic')) {
      recommendedCrop = 'Grapes';
      yieldPerAcre = '5.5 Tons/Acre';
      waterReq = 'Low; drip irrigation focused on root nodes.';
      fertRec = 'Potassium Sulphate (120kg/Acre)';
      profitEst = area * 1200;
      reason = `Well-drained red acidic soils are highly conducive to viticulture. Drip systems will maximize yield and grape sugar content.`;
    }

    res.json({
      success: true,
      recommendation: {
        cropName: recommendedCrop,
        confidence: 85,
        expectedYield: yieldPerAcre,
        waterRequirement: waterReq,
        fertilizerRecommendation: fertRec,
        profitEstimate: profitEst,
        explanation: reason
      },
      source: 'Farming Expert Rules System'
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Crop recommendation workflow failed.', error: err.message });
  }
});

/**
 * POST /api/diseases/detect
 * High-fidelity plant disease detection using Gemini Multimodal Vision API or simulated diagnostics
 */
router.post('/api/diseases/detect', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { imageBase64, cropName } = req.body;

    if (!imageBase64) {
      res.status(400).json({ success: false, message: 'Plant tissue photograph is required.' });
      return;
    }

    const targetCrop = cropName || 'General Crop';

    // Parse base64 header
    let dataStr = imageBase64;
    let mimeType = 'image/jpeg';
    if (imageBase64.includes(';base64,')) {
      const parts = imageBase64.split(';base64,');
      mimeType = parts[0].replace('data:', '');
      dataStr = parts[1];
    }

    if (ai) {
      try {
        const prompt = `You are an elite plant pathologist and botanical specialist.
        Analyze the attached photograph of a plant tissue/leaf which is from a "${targetCrop}" crop.
        Diagnose any diseases present and prescribe a treatment plan.

        Respond strictly with a JSON object structure containing:
        - diseaseName: string
        - confidenceScore: number (0 to 100)
        - symptoms: string (bullet-like summary of visible pathology, max 25 words)
        - causes: string (brief causes e.g. fungal spore spread, wet weather, max 20 words)
        - prevention: string (preventative measures, max 25 words)
        - organicTreatment: string (safe botanical or organic treatments, max 30 words)
        - chemicalTreatment: string (specific fungicides/chemical solutions, max 30 words)
        - estimatedRecoveryTime: string (e.g. "10 - 14 Days")

        Do not include any text, code blocks or formatting except the raw JSON string.`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: [
            {
              inlineData: {
                data: dataStr,
                mimeType: mimeType
              }
            },
            prompt
          ]
        });

        const text = response.text?.trim() || '';
        const clean = text.replace(/^```json/, '').replace(/```$/, '').trim();
        const diagnostic = JSON.parse(clean);

        res.json({
          success: true,
          diagnostic,
          source: 'Gemini Multimodal Pathogen Scanner'
        });
        return;
      } catch (err) {
        console.error('Gemini Vision pathogen analysis failed, calling mock scanner:', err);
      }
    }

    // High fidelity simulated pathogen scans
    const cropLower = targetCrop.toLowerCase();
    let diseaseName = 'Leaf Rust (Puccinia recondita)';
    let symptoms = 'Small orange-brown, powdery spots (pustules) covering leaf surface, leading to early leaf yellowing and death.';
    let causes = 'Fungal airborne spores thriving in heavy night dews and warm day temperatures (15°C - 22°C).';
    let prevention = 'Use rust-resistant seeds, practice proper crop rotation, and avoid overhead sprinkler watering.';
    let organicTreatment = 'Spray neem oil diluted in water or copper hydroxide fungicides; prune highly infected leaves immediately.';
    let chemicalTreatment = 'Apply systemic fungicides like Tebuconazole or Propiconazole at first sign of rust lesions.';
    let recoveryTime = '7 - 10 Days';

    if (cropLower.includes('tomato')) {
      diseaseName = 'Early Blight (Alternaria solani)';
      symptoms = 'Concentric dark-brown target spots on older leaves, yellowing halos, and dynamic leaf dropping.';
      causes = 'Soil-borne fungal pathogen splashed onto foliage during rains or manual watering.';
      prevention = 'Mulch soil surface, stake plants to elevate foliage, and clean gardening shears between cuts.';
      organicTreatment = 'Spray compost tea weekly or apply organic Bacillus subtilis beneficial bacteria.';
      chemicalTreatment = 'Apply Chlorothalonil or Mancozeb protective fungicides directly to tomato leaves.';
      recoveryTime = '12 - 15 Days';
    } else if (cropLower.includes('corn') || cropLower.includes('maize')) {
      diseaseName = 'Northern Corn Leaf Blight (Exserohilum turcicum)';
      symptoms = 'Long, cigar-shaped, grayish-green or tan lesions spreading parallel to leaf veins.';
      causes = 'Fungus overwintering in infected crop debris on the soil surface.';
      prevention = 'Tillage of crop residues, proper plant spacing, and selecting hybrid resistant corn seeds.';
      organicTreatment = 'Spray potassium bicarbonate spray mixture or compost tea remedies.';
      chemicalTreatment = 'Apply Azoxystrobin or Pyraclostrobin strobilurin group fungicides.';
      recoveryTime = '14 - 18 Days';
    }

    res.json({
      success: true,
      diagnostic: {
        diseaseName,
        confidenceScore: 92,
        symptoms,
        causes,
        prevention,
        organicTreatment,
        chemicalTreatment,
        estimatedRecoveryTime: recoveryTime
      },
      source: 'Internal Agronomical Pathology Database (Local Fallback)'
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Foliage pathogen scan failed.', error: err.message });
  }
});

/**
 * POST /api/fertilizers/recommend
 * NPK-balanced fertilizer advisor
 */
router.post('/fertilizers/recommend', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { soilType, cropName, nitrogen, phosphorus, potassium } = req.body;

    if (!cropName || nitrogen === undefined || phosphorus === undefined || potassium === undefined) {
      res.status(400).json({ success: false, message: 'Crop Name, Soil Type, and current NPK values are required.' });
      return;
    }

    const n = Number(nitrogen);
    const p = Number(phosphorus);
    const k = Number(potassium);

    let recommendedFertilizer = 'NPK 19-19-19 Complete Fertilizer';
    let qty = '120 kg per Acre';
    let schedule = 'Apply 50% during sowing, 25% at tillering (3 weeks), and 25% at flowering stage.';
    let organicAlt = 'Well-rotted cow manure (2 Tons) blended with bone meal (100kg) and wood ash (50kg).';

    if (n < 45) {
      recommendedFertilizer = 'Urea (46-0-0) high nitrogen fertilizer';
      qty = '90 kg per Acre';
      organicAlt = 'Foliar spray of liquid seaweed extract combined with alfalfa meal and fish emulsion.';
    } else if (p < 30) {
      recommendedFertilizer = 'Diammonium Phosphate (DAP 18-46-0)';
      qty = '110 kg per Acre';
      organicAlt = 'Rock phosphate (150kg/Acre) incorporated deeply into the root zone before planting.';
    } else if (k < 75) {
      recommendedFertilizer = 'Muriate of Potash (MOP 0-0-60)';
      qty = '75 kg per Acre';
      organicAlt = 'Greensand (100kg/Acre) or high potassium wood ash top dressing.';
    }

    res.json({
      success: true,
      recommendation: {
        bestFertilizer: recommendedFertilizer,
        quantity: qty,
        applicationSchedule: schedule,
        organicAlternatives: organicAlt
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Fertilizer advice failed.', error: err.message });
  }
});

/**
 * GET /api/pests/info
 * Retrieve common pest catalog with preventative treatments
 */
router.get('/pests/info', async (req: Request, res: Response): Promise<void> => {
  const pests = [
    {
      _id: 'p1',
      name: 'Aphids (Greenflies)',
      identification: 'Tiny soft-bodied pear-shaped insects, clustering on fresh stems and leaf undersides, secreting sticky honeydew.',
      prevention: 'Encourage natural predators like ladybugs, hoverflies; use reflective silver row mulches.',
      organicSolution: 'Spray direct high-pressure water streams to dislodge, or use 2% cold-pressed neem oil / potassium soap solutions.',
      chemicalSolution: 'Apply systemic insecticides like Imidacloprid or Acetamiprid if infestations breach threshold values.'
    },
    {
      _id: 'p2',
      name: 'Armyworms',
      identification: 'Smooth caterpillars with distinct green, brown, or yellow stripes, feeding aggressively in groups, defoliating whole fields overnight.',
      prevention: 'Regularly weed boundaries, mow grasses, and utilize pheromone insect traps to monitor moth activity.',
      organicSolution: 'Apply Bacillus thuringiensis (Bt subsp. kurstaki) spray weekly or introduce trichogramma wasps.',
      chemicalSolution: 'Spray contact insecticides like Spinosad or Emamectin benzoate at evening hours.'
    },
    {
      _id: 'p3',
      name: 'Spider Mites',
      identification: 'Microscopic reddish-brown spiders causing yellow stippling, webbing on leaves, and eventual bronze necrosis.',
      prevention: 'Maintain adequate field moisture and mist foliage; dust borders to reduce ambient dust.',
      organicSolution: 'Release predatory mites (Phytoseiulus persimilis) or spray diluted horticultural oils.',
      chemicalSolution: 'Spray specific acaricides like Abamectin or Hexythiazox to kill mite eggs.'
    }
  ];

  res.json({ success: true, pests });
});

/**
 * POST /api/irrigation/schedule
 * Predict precise smart watering timeline
 */
router.post('/irrigation/schedule', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { cropName, soilMoisture, temp, rainProbability } = req.body;

    if (!cropName || soilMoisture === undefined) {
      res.status(400).json({ success: false, message: 'Crop name and soil moisture are required.' });
      return;
    }

    const moisture = Number(soilMoisture);
    const rainProb = Number(rainProbability) || 10;
    const temperature = Number(temp) || 25;

    let wateringAdvised = false;
    let timing = 'No watering needed today.';
    let duration = '0 minutes';
    let priority = 'low';

    if (moisture < 35) {
      wateringAdvised = true;
      priority = 'high';
      if (rainProb > 70) {
        timing = 'Postponed due to imminent heavy rain forecast.';
        duration = '0 minutes (Rain tracking active)';
        wateringAdvised = false;
      } else {
        timing = 'Immediate watering recommended (Best at early morning 5:00 AM).';
        duration = cropName.toLowerCase().includes('rice') ? '60 mins (Flood/Basin)' : '35 mins (Drip)';
      }
    } else if (moisture >= 35 && moisture <= 55 && temperature > 32) {
      wateringAdvised = true;
      priority = 'medium';
      timing = 'Light supplementary watering at late afternoon (5:00 PM).';
      duration = '15 mins (Drip / Micro-sprinkler)';
    }

    res.json({
      success: true,
      advice: {
        wateringAdvised,
        timing,
        duration,
        priority,
        soilMoisture: moisture,
        temperature,
        rainProbability: rainProb,
        timestamp: new Date()
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Irrigation scheduler failed.', error: err.message });
  }
});

/**
 * GET /api/assistant/chat
 * Fetch chat history for AI farming assistant
 */
router.get('/assistant/chat', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized access.' });
      return;
    }

    const chats = await db.getChatHistory(userId);
    res.json({ success: true, chats });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve assistant chats.', error: err.message });
  }
});

/**
 * POST /api/assistant/chat
 * Multi-lingual AI Chatbot with speech support
 */
router.post('/assistant/chat', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;
    const { question, language } = req.body; // language: 'en' or 'hi'

    if (!userId || !question) {
      res.status(400).json({ success: false, message: 'Question parameter is required.' });
      return;
    }

    const isHindi = language === 'hi';

    // Store user message
    await db.addChatMessage({
      userId,
      sender: 'user',
      message: question
    });

    let assistantReply = '';

    if (ai) {
      try {
        const langInstruction = isHindi 
          ? 'You must respond STRICTLY in Hindi (using Devanagari script). Keep the language simple, encouraging, and highly useful for an Indian rural farmer.'
          : 'Respond in clear, simple English. Keep it highly action-oriented, helpful, and concise for a modern farmer.';

        const prompt = `You are a professional agricultural advisor chatbot named "Kisan AI".
        Answer this farmer query with authoritative, correct, and friendly advice: "${question}".
        
        Guidelines:
        - Support topic-wise questions: crop diseases, organic farming, fertilizers, modern irrigation schedules, market trends, or government welfare schemes.
        - ${langInstruction}
        - Keep answer under 100 words. Bold key action words. Do not use complex jargon.`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: prompt
        });

        assistantReply = response.text?.trim() || '';
      } catch (err) {
        console.error('Gemini chatbot run failed, calling local rule backup:', err);
      }
    }

    // Fallback Chatbot responses
    if (!assistantReply) {
      const qLower = question.toLowerCase();
      if (isHindi) {
        if (qLower.includes('drip') || qLower.includes('सिंचाई') || qLower.includes('पानी')) {
          assistantReply = 'कृषि वैज्ञानिक सलाह: **टपक सिंचाई (Drip Irrigation)** का उपयोग करें। यह जल की **६0% बचत** करता है और उर्वरकों को सीधे पौधे की जड़ों तक पहुँचाता है। सुबह या शाम को पानी देना सबसे उत्तम है।';
        } else if (qLower.includes('बीमारी') || qLower.includes('रोग') || qLower.includes('कीट')) {
          assistantReply = 'कीट नियंत्रण सलाह: पत्तों पर धब्बे होने पर **नीम का तेल (Neem Oil 2%)** छिड़कें। रासायनिक छिड़काव के लिए **मैनकोजेब** का प्रयोग करें। पहले संक्रमित पत्तों को काटकर अलग कर दें।';
        } else {
          assistantReply = 'नमस्ते! मैं आपका **किसान साथी AI** हूँ। मैं फसल, रोग, सिंचाई, जैविक खाद और मंडी भाव की सभी जानकारी दे सकता हूँ। कृपया अपना प्रश्न स्पष्ट रूप से पूछें।';
        }
      } else {
        if (qLower.includes('drip') || qLower.includes('irrigation') || qLower.includes('water')) {
          assistantReply = 'Expert Advice: Prefer **Drip Irrigation** systems. It saves **60% of water** by delivering moisture directly to plant roots. Water early in the morning to prevent fungal growth.';
        } else if (qLower.includes('disease') || qLower.includes('leaf') || qLower.includes('spots')) {
          assistantReply = 'Pathology Advice: Prune affected areas immediately. Apply organic **Neem oil spray (2%)** weekly. If fungal lesions spread, spray protective **Mancozeb (2g/L)**.';
        } else {
          assistantReply = 'Hello! I am your **Smart Kisan AI Assistant**. I can help you with crop diseases, fertilizers, soil moisture, and market prices. Ask me anything!';
        }
      }
    }

    // Store assistant message
    const savedMsg = await db.addChatMessage({
      userId,
      sender: 'assistant',
      message: assistantReply
    });

    res.json({
      success: true,
      reply: assistantReply,
      message: savedMsg
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Chatbot routing failed.', error: err.message });
  }
});

/**
 * GET /api/market/prices
 */
router.get('/market/prices', async (req: Request, res: Response): Promise<void> => {
  try {
    const prices = await db.getMarketPrices();
    res.json({ success: true, prices });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to fetch market rates.', error: err.message });
  }
});

/**
 * GET /api/schemes
 */
router.get('/schemes', async (req: Request, res: Response): Promise<void> => {
  try {
    const schemes = await db.getGovernmentSchemes();
    res.json({ success: true, schemes });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to fetch agricultural schemes.', error: err.message });
  }
});

/**
 * GET /api/records
 * Retrieve farm financial & yield records
 */
router.get('/records', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized access.' });
      return;
    }

    const records = await db.getFarmRecords(userId);
    res.json({ success: true, records });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to fetch farm records.', error: err.message });
  }
});

/**
 * POST /api/records
 * Add a farm financial / crop log
 */
router.post('/records', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;
    const { cropName, season, type, category, amount, quantity, notes } = req.body;

    if (!userId || !cropName || !season || !type || !category) {
      res.status(400).json({ success: false, message: 'Missing required ledger fields.' });
      return;
    }

    const record = await db.addFarmRecord({
      userId,
      cropName: cropName.trim(),
      season: season.trim(),
      type, // 'expense' | 'income' | 'harvest' | 'history'
      category: category.trim(),
      amount: Number(amount) || 0,
      quantity: quantity ? quantity.trim() : undefined,
      notes: notes ? notes.trim() : undefined
    });

    res.status(201).json({
      success: true,
      message: 'Farm record ledger entry saved successfully.',
      record
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to write farm ledger.', error: err.message });
  }
});

/**
 * DELETE /api/records/:id
 */
router.delete('/records/:id', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const success = await db.deleteFarmRecord(id);
    if (!success) {
      res.status(404).json({ success: false, message: 'Record not found.' });
      return;
    }
    res.json({ success: true, message: 'Record deleted successfully.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to delete record.', error: err.message });
  }
});

/**
 * GET /api/notifications
 */
router.get('/notifications', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized access.' });
      return;
    }

    const notifications = await db.getNotifications(userId);
    res.json({ success: true, notifications });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve notifications.', error: err.message });
  }
});

/**
 * PUT /api/notifications/:id/read
 */
router.put('/notifications/:id/read', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const success = await db.markNotificationAsRead(id);
    res.json({ success, message: success ? 'Notification marked as read.' : 'Notification not found.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to update notification.', error: err.message });
  }
});

/**
 * DELETE /api/notifications
 */
router.delete('/notifications', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized access.' });
      return;
    }

    await db.clearAllNotifications(userId);
    res.json({ success: true, message: 'All notifications cleared successfully.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to clear notifications.', error: err.message });
  }
});

/**
 * POST /api/feedback
 */
router.post('/feedback', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, userName, message } = req.body;
    if (!message) {
      res.status(400).json({ success: false, message: 'Feedback text is required.' });
      return;
    }

    const saved = await db.addFeedback({
      userId: userId || 'anonymous',
      userName: userName || 'Anonymous Farmer',
      message
    });

    res.status(201).json({
      success: true,
      message: 'Thank you! Your feedback has been logged securely for the Admin team.',
      feedback: saved
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Feedback logging failed.', error: err.message });
  }
});

/**
 * ==========================================
 * ADMIN PANEL SPECIAL ENDPOINTS
 * ==========================================
 */

/**
 * GET /api/admin/users
 */
router.get('/admin/users', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    if (authenticatedReq.user?.role !== 'admin' && authenticatedReq.user?.role !== 'expert') {
      res.status(403).json({ success: false, message: 'Forbidden. Admin privileges required.' });
      return;
    }

    const users = await db.getAllUsers();
    res.json({ success: true, users });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve user registry.', error: err.message });
  }
});

/**
 * DELETE /api/admin/users/:id
 */
router.delete('/admin/users/:id', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    if (authenticatedReq.user?.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Forbidden. Admin privileges required.' });
      return;
    }

    const { id } = req.params;
    const success = await db.deleteUser(id);
    res.json({ success, message: success ? 'User deleted successfully.' : 'User not found.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to delete user.', error: err.message });
  }
});

/**
 * GET /api/admin/feedback
 */
router.get('/admin/feedback', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    if (authenticatedReq.user?.role !== 'admin' && authenticatedReq.user?.role !== 'expert') {
      res.status(403).json({ success: false, message: 'Forbidden.' });
      return;
    }

    const feedback = await db.getFeedback();
    res.json({ success: true, feedback });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to fetch inquiries.', error: err.message });
  }
});

/**
 * GET /api/admin/analytics
 */
router.get('/admin/analytics', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    if (authenticatedReq.user?.role !== 'admin' && authenticatedReq.user?.role !== 'expert') {
      res.status(403).json({ success: false, message: 'Forbidden.' });
      return;
    }

    const users = await db.getAllUsers();
    const prices = await db.getMarketPrices();
    const feedback = await db.getFeedback();

    const farmerCount = users.filter(u => u.role === 'farmer').length;
    const expertCount = users.filter(u => u.role === 'expert').length;

    // Build crop shares distribution
    const cropsDistribution: { [key: string]: number } = {};
    users.forEach(u => {
      if (u.farmDetails?.cropTypes) {
        u.farmDetails.cropTypes.forEach(c => {
          cropsDistribution[c] = (cropsDistribution[c] || 0) + 1;
        });
      }
    });

    res.json({
      success: true,
      analytics: {
        totalRegisteredUsers: users.length,
        farmerCount,
        expertCount,
        marketCropCount: prices.length,
        pendingFeedbackCount: feedback.length,
        cropsDistribution
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Analytics extraction failed.', error: err.message });
  }
});

/**
 * PUT /api/admin/market/:id
 */
router.put('/admin/market/:id', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    if (authenticatedReq.user?.role !== 'admin' && authenticatedReq.user?.role !== 'expert') {
      res.status(403).json({ success: false, message: 'Forbidden. Admin privileges required.' });
      return;
    }

    const { id } = req.params;
    const { price, change, bestSellingTime } = req.body;

    const updates: any = {};
    if (price !== undefined) updates.price = Number(price);
    if (change !== undefined) updates.change = Number(change);
    if (bestSellingTime !== undefined) updates.bestSellingTime = bestSellingTime;

    const updated = await db.updateMarketPrice(id, updates);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Market crop price item not found.' });
      return;
    }

    res.json({ success: true, message: 'Market price updated successfully.', crop: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to update market price.', error: err.message });
  }
});

/**
 * POST /api/admin/alerts
 * Force-post a system-wide weather notification or diagnostic alert to all farmers
 */
router.post('/admin/alerts', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    if (authenticatedReq.user?.role !== 'admin' && authenticatedReq.user?.role !== 'expert') {
      res.status(403).json({ success: false, message: 'Forbidden.' });
      return;
    }

    const { title, message, type } = req.body; // type: rain, disease, irrigation etc.

    if (!title || !message) {
      res.status(400).json({ success: false, message: 'Alert title and message are required.' });
      return;
    }

    const users = await db.getAllUsers();
    const farmers = users.filter(u => u.role === 'farmer');

    // Create notifications for all active farmers
    const promises = farmers.map(f => {
      return db.addNotification({
        userId: f._id,
        title: `[ALERT] ${title}`,
        message,
        type: type || 'rain'
      });
    });

    await Promise.all(promises);

    res.json({
      success: true,
      message: `Global alert dispatched successfully to ${farmers.length} registered farmers.`
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to broadcast warning alert.', error: err.message });
  }
});

export default router;

import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { connectToDatabase } from './backend/db.js';
import apiRouter from './backend/routes.js';

// Load environment variables from .env file
dotenv.config();

async function startServer() {
  // Initialize and connect to our database (with automatic JSON file backup)
  await connectToDatabase();

  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON and urlencoded request bodies
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Debug middleware to log API requests
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });

  // Mount API router
  app.use('/api', apiRouter);

  // Vite integration based on environment
  if (process.env.NODE_ENV !== 'production') {
    console.log('🔄 Running in Development Mode. Initializing Vite middleware...');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    
    // Serve index.html or compile assets on-the-fly using Vite dev server
    app.use(vite.middlewares);
  } else {
    console.log('📦 Running in Production Mode. Serving precompiled static assets...');
    const distPath = path.join(process.cwd(), 'dist');
    
    // Serve pre-built static assets from client folder
    app.use(express.static(distPath));
    
    // SPA fallback: send index.html for any unhandled client requests
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Handle server errors globally
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('🔥 Server Error Handler:', err);
    res.status(500).json({
      success: false,
      message: 'An unexpected error occurred on the server.',
      error: err.message || 'Internal Server Error'
    });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Smart Agriculture Assistant is running on http://0.0.0.0:${PORT}`);
  });
}

// Boot the Express application
startServer().catch((error) => {
  console.error('🚨 Failed to boot full-stack server:', error);
});

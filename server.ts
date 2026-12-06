import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { apiRouter } from './src/server/api.js';
import { db } from './src/server/db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  await db.init();

  const app = express();
  const PORT = process.env.PORT || 3000;
  const distPath = path.resolve(__dirname, 'dist');
  const hasDist = fs.existsSync(path.join(distPath, 'index.html'));
  const isProduction = process.env.NODE_ENV === 'production' || hasDist;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Mount API endpoints
  app.use('/api', apiRouter);

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'operational',
      brand: 'HCLTechMF',
      storage: db.getStorageMode(),
      environment: process.env.NODE_ENV || (hasDist ? 'production' : 'development'),
      timestamp: new Date().toISOString()
    });
  });

  // Static asset serving for videos / uploaded media
  const videosPath = path.resolve(__dirname, 'dist', 'videos');
  const publicPath = path.resolve(__dirname, 'dist');
  app.use('/videos', express.static(videosPath));
  app.use('/videos', express.static(path.resolve(__dirname, 'public', 'videos')));

  if (isProduction && hasDist) {
    // Production mode: Serve pre-built static client files
    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          res.setHeader('Pragma', 'no-cache');
          res.setHeader('Expires', '0');
        }
      }
    }));

    app.get('*', (req, res) => {
      // Don't send index.html for missing media files (mp4, webm, jpg, etc.) to prevent iframe loops
      if (/\.(mp4|webm|m4v|mov|jpg|jpeg|png|gif|svg|ico)$/i.test(req.path)) {
        return res.status(404).send('Media file not found');
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    // Development mode: Mount Vite dev server middleware cleanly
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        host: '0.0.0.0',
        port: Number(PORT) || 3000,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, () => {
    console.log(`[HCLTechMF] Institutional Platform running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[HCLTechMF] Fatal server error:', err);
  process.exit(1);
});

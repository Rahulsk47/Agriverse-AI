import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { mountAgriVerseBackend } from './server/src/app.ts';
import { closeDatabasePool } from './src/db/index.ts';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Mount full AgriVerse AI Backend (/api/v1/* + backward-compatible /api/* routes)
  mountAgriVerseBackend(app);

  // Vite middleware in development, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgriVerse AI Full-Stack Server listening on http://localhost:${PORT}`);
  });

  // Graceful shutdown for Cloud SQL pool & HTTP server
  const shutdown = async () => {
    server.close(async () => {
      await closeDatabasePool();
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer();

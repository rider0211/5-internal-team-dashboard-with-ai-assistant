import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { config } from './config/env.js';
import './db/index.js'; // initialize DB + schema
import routes from './routes/conversations.routes.js';
import { errorHandler } from './middlewares/error.js';

export function createApp() {
    const app = express();
    app.use(cors({ origin: config.clientOrigin }));
    app.use(express.json({ limit: '1mb' }));

    app.use('/api', routes);

    // Serve built client if present
    const distPath = path.resolve(process.cwd(), '../client/dist');
    if (fs.existsSync(distPath)) {
        app.use(express.static(distPath));
        app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
    }

    app.use(errorHandler);
    return app;
}
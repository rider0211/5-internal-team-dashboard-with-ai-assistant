import { Router } from 'express';
import * as ctrl from '../controllers/conversations.controller.js';

const r = Router();
r.get('/health', (_req, res) => res.json({ ok: true }));
r.get('/recent', ctrl.recent);
r.post('/ask', ctrl.ask);
r.post('/save', ctrl.save);
r.post('/tags', ctrl.updateTags);
r.post('/pin', ctrl.pin);
r.get('/saved', ctrl.saved);
r.get('/tags-cloud', ctrl.tagsCloud); // <-- add this

export default r;
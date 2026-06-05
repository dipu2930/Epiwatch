import { Router } from 'express';
import { query, queryOne } from '../config/database.js';
import { nlpService } from '../nlp/nlpService.js';

const router = Router();

// GET /api/nlp/signals
router.get('/signals', async (req, res, next) => {
  try {
    const { source, state_id, min_score = 0, page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const conds = ['1=1'];
    const params: any[] = [];
    let pi = 1;

    if (source) { conds.push(`ns.source = $${pi++}`); params.push(source); }
    if (state_id) { conds.push(`ns.state_id = $${pi++}`); params.push(state_id); }
    conds.push(`ns.relevance_score >= $${pi++}`); params.push(Number(min_score));

    const where = conds.join(' AND ');
    const [data, total] = await Promise.all([
      query<any>(`
        SELECT ns.*, s.name AS state_name, d.name AS district_name,
               dis.name AS disease_name
        FROM nlp_signals ns
        LEFT JOIN states s ON s.id = ns.state_id
        LEFT JOIN districts d ON d.id = ns.district_id
        LEFT JOIN diseases dis ON dis.id = ns.disease_id
        WHERE ${where}
        ORDER BY ns.relevance_score DESC, ns.created_at DESC
        LIMIT $${pi++} OFFSET $${pi++}
      `, [...params, Number(limit), offset]),
      queryOne<any>(`SELECT COUNT(*) AS count FROM nlp_signals ns WHERE ${where}`, params),
    ]);

    res.json({ data, pagination: { page: Number(page), limit: Number(limit), total: Number(total?.count || 0) } });
  } catch (err) { next(err); }
});

// GET /api/nlp/keyword-frequency
router.get('/keyword-frequency', async (req, res, next) => {
  try {
    const hours = Number(req.query.hours) || 24;
    const data = await query<any>(`
      SELECT unnest(keywords) AS keyword, COUNT(*) AS frequency
      FROM nlp_signals
      WHERE created_at >= NOW() - $1::interval
      GROUP BY keyword
      ORDER BY frequency DESC
      LIMIT 15
    `, [`${hours} hours`]);
    res.json(data);
  } catch (err) { next(err); }
});

// GET /api/nlp/language-distribution
router.get('/language-distribution', async (req, res, next) => {
  try {
    const data = await query<any>(`
      SELECT language, COUNT(*) AS count,
             ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) AS pct
      FROM nlp_signals
      WHERE created_at >= NOW() - INTERVAL '24 hours'
      GROUP BY language ORDER BY count DESC
    `);
    res.json(data);
  } catch (err) { next(err); }
});

// POST /api/nlp/analyze — analyze raw text
router.post('/analyze', async (req, res, next) => {
  try {
    const { text, language = 'en', source = 'manual' } = req.body;
    if (!text) return res.status(400).json({ error: 'text is required' });
    const result = await nlpService.analyze(text, language, source);
    res.json(result);
  } catch (err) { next(err); }
});

// GET /api/nlp/stats
router.get('/stats', async (req, res, next) => {
  try {
    const stats = await queryOne<any>(`
      SELECT
        COUNT(*) AS total_signals,
        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '1 hour' THEN 1 END) AS last_hour,
        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) AS last_24h,
        COUNT(CASE WHEN alert_triggered THEN 1 END) AS alerts_triggered,
        ROUND(AVG(relevance_score), 3) AS avg_relevance,
        COUNT(DISTINCT language) AS languages_detected
      FROM nlp_signals
    `);
    res.json(stats);
  } catch (err) { next(err); }
});

export default router;

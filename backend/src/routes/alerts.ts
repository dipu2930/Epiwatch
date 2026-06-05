import { Router } from 'express';
import { query, queryOne } from '../config/database.js';
import { requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

// GET /api/alerts?severity=critical&page=1&limit=20
router.get('/', async (req, res, next) => {
  try {
    const { severity, is_read, page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const conditions: string[] = ['1=1'];
    const params: any[] = [];
    let pi = 1;

    if (severity) { conditions.push(`a.severity = $${pi++}`); params.push(severity); }
    if (is_read !== undefined) { conditions.push(`a.is_read = $${pi++}`); params.push(is_read === 'true'); }

    const where = conditions.join(' AND ');

    const [alerts, total] = await Promise.all([
      query<any>(`
        SELECT a.*,
               s.name AS state_name, d.name AS district_name,
               dis.name AS disease_name, dis.category AS disease_category
        FROM alerts a
        LEFT JOIN states s ON s.id = a.state_id
        LEFT JOIN districts d ON d.id = a.district_id
        LEFT JOIN diseases dis ON dis.id = a.disease_id
        WHERE ${where}
        ORDER BY
          CASE a.severity WHEN 'critical' THEN 1 WHEN 'warning' THEN 2 WHEN 'info' THEN 3 ELSE 4 END,
          a.created_at DESC
        LIMIT $${pi++} OFFSET $${pi++}
      `, [...params, Number(limit), offset]),
      queryOne<any>(`SELECT COUNT(*) AS count FROM alerts a WHERE ${where}`, params),
    ]);

    res.json({
      data: alerts,
      pagination: { page: Number(page), limit: Number(limit), total: Number(total?.count || 0) },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/alerts/unread-count
router.get('/unread-count', async (req, res, next) => {
  try {
    const result = await queryOne<any>(
      `SELECT COUNT(*) AS count FROM alerts WHERE is_read = false AND is_resolved = false`
    );
    res.json({ count: Number(result?.count || 0) });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/alerts/:id/read
router.patch('/:id/read', async (req, res, next) => {
  try {
    await query(`UPDATE alerts SET is_read = true WHERE id = $1`, [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/alerts/:id/resolve
router.patch('/:id/resolve', requireRole('admin', 'analyst'), async (req, res, next) => {
  try {
    await query(
      `UPDATE alerts SET is_resolved = true, resolved_by = $1, resolved_at = NOW() WHERE id = $2`,
      [req.user!.id, req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// POST /api/alerts (admin/analyst only)
router.post('/', requireRole('admin', 'analyst'), async (req, res, next) => {
  try {
    const { state_id, district_id, disease_id, severity, title, description, tags } = req.body;
    const result = await queryOne<any>(`
      INSERT INTO alerts (state_id, district_id, disease_id, severity, title, description, tags)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [state_id, district_id, disease_id, severity, title, description, tags || []]);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

export default router;

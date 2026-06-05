import { Router } from 'express';
import { query, queryOne } from '../config/database.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

// GET /api/outbreaks?state_id=&disease_id=&risk_level=&active=true
router.get('/', async (req, res, next) => {
  try {
    const { state_id, disease_id, risk_level, active, page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const conds: string[] = ['1=1'];
    const params: any[] = [];
    let pi = 1;

    if (state_id) { conds.push(`or2.state_id = $${pi++}`); params.push(state_id); }
    if (disease_id) { conds.push(`or2.disease_id = $${pi++}`); params.push(disease_id); }
    if (risk_level) { conds.push(`or2.risk_level = $${pi++}`); params.push(risk_level); }
    if (active !== undefined) { conds.push(`or2.is_active = $${pi++}`); params.push(active === 'true'); }

    const where = conds.join(' AND ');
    const [data, total] = await Promise.all([
      query<any>(`
        SELECT or2.*, s.name AS state_name, d.name AS district_name,
               dis.name AS disease_name, dis.category AS disease_category
        FROM outbreak_reports or2
        JOIN states s ON s.id = or2.state_id
        JOIN districts d ON d.id = or2.district_id
        JOIN diseases dis ON dis.id = or2.disease_id
        WHERE ${where}
        ORDER BY or2.report_date DESC, or2.risk_score DESC
        LIMIT $${pi++} OFFSET $${pi++}
      `, [...params, Number(limit), offset]),
      queryOne<any>(`SELECT COUNT(*) AS count FROM outbreak_reports or2 WHERE ${where}`, params),
    ]);

    res.json({ data, pagination: { page: Number(page), limit: Number(limit), total: Number(total?.count || 0) } });
  } catch (err) { next(err); }
});

// GET /api/outbreaks/:id
router.get('/:id', async (req, res, next) => {
  try {
    const data = await queryOne<any>(`
      SELECT or2.*, s.name AS state_name, d.name AS district_name,
             dis.name AS disease_name, dis.category AS disease_category
      FROM outbreak_reports or2
      JOIN states s ON s.id = or2.state_id
      JOIN districts d ON d.id = or2.district_id
      JOIN diseases dis ON dis.id = or2.disease_id
      WHERE or2.id = $1
    `, [req.params.id]);
    if (!data) return res.status(404).json({ error: 'Not found' });
    res.json(data);
  } catch (err) { next(err); }
});

// POST /api/outbreaks
router.post('/', requireRole('admin', 'analyst'), async (req, res, next) => {
  try {
    const { district_id, state_id, disease_id, report_date, onset_date, total_cases,
            new_cases, deaths, recovered, hospitalized, risk_level, notes } = req.body;

    const riskScore = risk_level === 'critical' ? 8.5 : risk_level === 'high' ? 6.5 :
                      risk_level === 'moderate' ? 4.5 : 2.5;

    const result = await queryOne<any>(`
      INSERT INTO outbreak_reports
        (district_id, state_id, disease_id, reported_by, report_date, onset_date,
         total_cases, new_cases, deaths, recovered, hospitalized, risk_level, risk_score, notes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING *
    `, [district_id, state_id, disease_id, req.user!.id, report_date, onset_date,
        total_cases, new_cases, deaths, recovered, hospitalized, risk_level, riskScore, notes]);

    res.status(201).json(result);
  } catch (err) { next(err); }
});

export default router;

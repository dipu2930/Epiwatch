import { Router } from 'express';
import { query, queryOne } from '../config/database.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const data = await query<any>(`
      SELECT s.*, v.active_outbreaks, v.total_cases, v.total_deaths,
             v.total_recovered, v.max_risk_score, v.highest_risk_level
      FROM states s
      LEFT JOIN v_state_outbreak_summary v ON v.state_id = s.id
      ORDER BY COALESCE(v.total_cases, 0) DESC
    `);
    res.json(data);
  } catch (err) { next(err); }
});

router.get('/:id/districts', async (req, res, next) => {
  try {
    const data = await query<any>(`
      SELECT d.*,
             COALESCE(SUM(or2.total_cases), 0) AS total_cases,
             COALESCE(SUM(or2.new_cases), 0) AS new_cases,
             MAX(or2.risk_score) AS max_risk_score,
             (ARRAY_AGG(or2.risk_level ORDER BY
               CASE or2.risk_level WHEN 'critical' THEN 4 WHEN 'high' THEN 3
               WHEN 'moderate' THEN 2 ELSE 1 END DESC))[1] AS risk_level
      FROM districts d
      LEFT JOIN outbreak_reports or2 ON or2.district_id = d.id AND or2.is_active = true
      WHERE d.state_id = $1
      GROUP BY d.id
      ORDER BY total_cases DESC
    `, [req.params.id]);
    res.json(data);
  } catch (err) { next(err); }
});

router.get('/:id/outbreaks', async (req, res, next) => {
  try {
    const data = await query<any>(`
      SELECT or2.*, d.name AS district_name, dis.name AS disease_name
      FROM outbreak_reports or2
      JOIN districts d ON d.id = or2.district_id
      JOIN diseases dis ON dis.id = or2.disease_id
      WHERE or2.state_id = $1 AND or2.is_active = true
      ORDER BY or2.risk_score DESC
    `, [req.params.id]);
    res.json(data);
  } catch (err) { next(err); }
});

export default router;

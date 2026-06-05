import { Router } from 'express';
import { query, queryOne } from '../config/database.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/summary', async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const startDate = from || `CURRENT_DATE - INTERVAL '7 days'`;
    const endDate = to || 'CURRENT_DATE';

    const overview = await queryOne<any>(`
        SELECT
          COUNT(*) AS total_outbreaks,
          COALESCE(SUM(total_cases), 0) AS total_cases,
          COALESCE(SUM(recovered), 0) AS total_recovered,
          COALESCE(SUM(deaths), 0) AS total_deaths,
          COALESCE(SUM(hospitalized), 0) AS total_hospitalized,
          ROUND(COALESCE(AVG(risk_score), 0), 2) AS avg_risk_score
        FROM outbreak_reports
        WHERE report_date >= (CASE WHEN $1::text IS NOT NULL THEN $1::date ELSE CURRENT_DATE - INTERVAL '30 days' END)
          AND report_date <= (CASE WHEN $2::text IS NOT NULL THEN $2::date ELSE CURRENT_DATE END)
      `, [from || null, to || null]);

      const byState = await query<any>(`
        SELECT s.name AS state, COALESCE(SUM(or2.total_cases), 0) AS cases,
               MAX(or2.risk_level) AS risk_level
        FROM outbreak_reports or2
        JOIN states s ON s.id = or2.state_id
        WHERE report_date >= (CASE WHEN $1::text IS NOT NULL THEN $1::date ELSE CURRENT_DATE - INTERVAL '30 days' END)
          AND report_date <= (CASE WHEN $2::text IS NOT NULL THEN $2::date ELSE CURRENT_DATE END)
        GROUP BY s.name ORDER BY cases DESC LIMIT 10
      `, [from || null, to || null]);

      const byDisease = await query<any>(`
        SELECT dis.name AS disease, COUNT(*) AS outbreaks,
               COALESCE(SUM(or2.total_cases), 0) AS cases
        FROM outbreak_reports or2
        JOIN diseases dis ON dis.id = or2.disease_id
        WHERE report_date >= (CASE WHEN $1::text IS NOT NULL THEN $1::date ELSE CURRENT_DATE - INTERVAL '30 days' END)
          AND report_date <= (CASE WHEN $2::text IS NOT NULL THEN $2::date ELSE CURRENT_DATE END)
        GROUP BY dis.name ORDER BY cases DESC
      `, [from || null, to || null]);

      const alerts = await queryOne<any>(`
        SELECT COUNT(*) AS total,
               COUNT(CASE WHEN severity = 'critical' THEN 1 END) AS critical,
               COUNT(CASE WHEN severity = 'warning' THEN 1 END) AS warning
        FROM alerts WHERE created_at >= (CASE WHEN $1::text IS NOT NULL THEN $1::date ELSE CURRENT_DATE - INTERVAL '30 days' END)
      `, [from || null]);

    res.json({ overview, byState, byDisease, alerts });
  } catch (err) { next(err); }
});

router.get('/export/cases', requireRole('admin', 'analyst'), async (req, res, next) => {
  try {
    const { from, to, state_id } = req.query;
    const conds = ['1=1'];
    const params: any[] = [];
    let pi = 1;

    if (from) { conds.push(`c.reported_date >= $${pi++}`); params.push(from); }
    if (to) { conds.push(`c.reported_date <= $${pi++}`); params.push(to); }
    if (state_id) { conds.push(`d.state_id = $${pi++}`); params.push(state_id); }

    const cases = await query<any>(`
      SELECT c.case_ref, c.patient_age, c.patient_sex, c.lab_result,
             c.status, c.outcome, c.onset_date, c.reported_date,
             dis.name AS disease, d.name AS district, s.name AS state
      FROM cases c
      JOIN diseases dis ON dis.id = c.disease_id
      JOIN districts d ON d.id = c.district_id
      JOIN states s ON s.id = d.state_id
      WHERE ${conds.join(' AND ')}
      ORDER BY c.reported_date DESC
    `, params);

    const csv = [
      'Case Ref,Age,Sex,Disease,District,State,Lab Result,Status,Onset Date,Reported Date,Outcome',
      ...cases.map(c =>
        `${c.case_ref},${c.patient_age},${c.patient_sex},${c.disease},${c.district},${c.state},${c.lab_result},${c.status},${c.onset_date || ''},${c.reported_date},${c.outcome || ''}`
      ),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=epiwatch-cases-${Date.now()}.csv`);
    res.send(csv);
  } catch (err) { next(err); }
});

export default router;

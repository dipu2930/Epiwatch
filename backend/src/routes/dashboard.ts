import { Router } from 'express';
import { query, queryOne } from '../config/database.js';

const router = Router();

// GET /api/dashboard/metrics
router.get('/metrics', async (req, res, next) => {
  try {
    const metrics = await queryOne<any>(`SELECT * FROM v_dashboard_metrics`);

    // Week-over-week comparison
    const prevWeek = await queryOne<any>(`
      SELECT COUNT(DISTINCT CASE WHEN is_active THEN id END) AS active_outbreaks_prev,
             COALESCE(SUM(CASE WHEN report_date >= CURRENT_DATE - 37 AND report_date < CURRENT_DATE - 30 THEN total_cases ELSE 0 END), 0) AS cases_prev_week
      FROM outbreak_reports
    `);

    const riskScore = await queryOne<any>(`
      SELECT ROUND(AVG(p.confidence * 10), 1) AS national_risk_score
      FROM predictions p
      WHERE p.prediction_date = (SELECT MAX(prediction_date) FROM predictions)
    `);

    res.json({
      activeOutbreaks: Number(metrics?.active_outbreaks || 0),
      cases30d: Number(metrics?.cases_30d || 0),
      recovered30d: Number(metrics?.recovered_30d || 0),
      deaths30d: Number(metrics?.deaths_30d || 0),
      avgRiskScore: Number(riskScore?.national_risk_score || 0),
      prevWeekActiveOutbreaks: Number(prevWeek?.active_outbreaks_prev || 0),
      recoveryRate: metrics?.cases_30d > 0
        ? Math.round((metrics.recovered_30d / metrics.cases_30d) * 1000) / 10
        : 0,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/dashboard/trend?days=30
router.get('/trend', async (req, res, next) => {
  try {
    const days = Math.min(Number(req.query.days) || 30, 90);

    const trend = await query<any>(`
      SELECT
        report_date::text AS date,
        SUM(new_cases) AS new_cases,
        SUM(recovered) AS recovered,
        SUM(deaths) AS deaths,
        SUM(hospitalized) AS hospitalized
      FROM outbreak_reports
      WHERE report_date >= CURRENT_DATE - ($1::int || ' days')::interval
      GROUP BY report_date
      ORDER BY report_date ASC
    `, [days]);

    res.json(trend);
  } catch (err) {
    next(err);
  }
});

// GET /api/dashboard/disease-distribution
router.get('/disease-distribution', async (req, res, next) => {
  try {
    const data = await query<any>(`
      SELECT
        d.name AS disease,
        d.code,
        COUNT(or2.id) AS outbreaks,
        COALESCE(SUM(or2.total_cases), 0) AS total_cases,
        ROUND(COALESCE(SUM(or2.total_cases), 0) * 100.0 /
          NULLIF(SUM(SUM(or2.total_cases)) OVER (), 0), 1) AS pct
      FROM diseases d
      LEFT JOIN outbreak_reports or2 ON or2.disease_id = d.id
        AND or2.report_date >= CURRENT_DATE - 30
      GROUP BY d.id, d.name, d.code
      ORDER BY total_cases DESC
      LIMIT 8
    `);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// GET /api/dashboard/state-summary
router.get('/state-summary', async (req, res, next) => {
  try {
    const data = await query<any>(`SELECT * FROM v_state_outbreak_summary ORDER BY total_cases DESC`);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// GET /api/dashboard/activity-feed
router.get('/activity-feed', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 10, 50);

    const alerts = await query<any>(`
      SELECT 'alert' AS type, a.title, a.description, a.severity,
             s.name AS state_name, a.created_at,
             d.name AS disease_name
      FROM alerts a
      LEFT JOIN states s ON s.id = a.state_id
      LEFT JOIN diseases d ON d.id = a.disease_id
      ORDER BY a.created_at DESC LIMIT $1
    `, [limit]);

    const signals = await query<any>(`
      SELECT 'nlp_signal' AS type, ns.raw_text AS title,
             ns.source, ns.relevance_score, s.name AS state_name,
             ns.created_at, d.name AS disease_name
      FROM nlp_signals ns
      LEFT JOIN states s ON s.id = ns.state_id
      LEFT JOIN diseases d ON d.id = ns.disease_id
      ORDER BY ns.created_at DESC LIMIT $1
    `, [Math.ceil(limit / 2)]);

    const combined = [...alerts, ...signals]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, limit);

    res.json(combined);
  } catch (err) {
    next(err);
  }
});

export default router;

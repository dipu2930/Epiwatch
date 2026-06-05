import { Router } from 'express';
import { query, queryOne } from '../config/database.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { state_id, days = 7 } = req.query;
    const conds = ['1=1'];
    const params: any[] = [];
    let pi = 1;

    if (state_id) { conds.push(`w.state_id = $${pi++}`); params.push(state_id); }
    conds.push(`w.recorded_date >= CURRENT_DATE - ($${pi++}::int || ' days')::interval`); params.push(Number(days));

    const data = await query<any>(`
      SELECT w.*, s.name AS state_name
      FROM weather_data w
      JOIN states s ON s.id = w.state_id
      WHERE ${conds.join(' AND ')}
      ORDER BY w.recorded_date DESC
    `, params);

    res.json(data);
  } catch (err) { next(err); }
});

router.get('/correlation', async (req, res, next) => {
  try {
    const data = await query<any>(`
      SELECT
        w.recorded_date::text AS date,
        AVG(w.temperature_avg) AS avg_temp,
        AVG(w.humidity) AS avg_humidity,
        AVG(w.rainfall_mm) AS avg_rainfall,
        COALESCE(SUM(or2.new_cases), 0) AS new_cases
      FROM weather_data w
      LEFT JOIN outbreak_reports or2 ON or2.state_id = w.state_id
        AND or2.report_date = w.recorded_date
      WHERE w.recorded_date >= CURRENT_DATE - 30
      GROUP BY w.recorded_date
      ORDER BY w.recorded_date ASC
    `);
    res.json(data);
  } catch (err) { next(err); }
});

router.get('/risk-matrix', async (req, res, next) => {
  try {
    const data = await query<any>(`
      SELECT
        dis.name AS disease,
        dis.category,
        CASE
          WHEN AVG(w.temperature_avg) > 32 THEN 'VERY HIGH'
          WHEN AVG(w.temperature_avg) > 28 THEN 'HIGH'
          WHEN AVG(w.temperature_avg) > 24 THEN 'MODERATE'
          ELSE 'LOW'
        END AS temp_risk,
        CASE
          WHEN AVG(w.humidity) > 80 THEN 'VERY HIGH'
          WHEN AVG(w.humidity) > 65 THEN 'HIGH'
          WHEN AVG(w.humidity) > 50 THEN 'MODERATE'
          ELSE 'LOW'
        END AS humidity_risk,
        CASE
          WHEN AVG(w.rainfall_mm) > 20 THEN 'VERY HIGH'
          WHEN AVG(w.rainfall_mm) > 10 THEN 'HIGH'
          WHEN AVG(w.rainfall_mm) > 5 THEN 'MODERATE'
          ELSE 'LOW'
        END AS rainfall_risk
      FROM diseases dis
      CROSS JOIN weather_data w
      WHERE w.recorded_date = CURRENT_DATE
      GROUP BY dis.id, dis.name, dis.category
      ORDER BY dis.name
    `);
    res.json(data);
  } catch (err) { next(err); }
});

export default router;

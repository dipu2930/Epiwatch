import { Router } from 'express';
import { query, queryOne } from '../config/database.js';
import { mlService } from '../ml/mlService.js';

const router = Router();

// Predictions
router.get('/', async (req, res, next) => {
  try {
    const { state_id, disease_id, horizon = 14 } = req.query;
    const conds = ['1=1'];
    const params: any[] = [];
    let pi = 1;

    if (state_id) { conds.push(`p.state_id = $${pi++}`); params.push(state_id); }
    if (disease_id) { conds.push(`p.disease_id = $${pi++}`); params.push(disease_id); }
    conds.push(`p.horizon_days = $${pi++}`); params.push(Number(horizon));
    conds.push(`p.prediction_date = (SELECT MAX(prediction_date) FROM predictions)`);

    const data = await query<any>(`
      SELECT p.*, s.name AS state_name, d.name AS district_name,
             dis.name AS disease_name
      FROM predictions p
      JOIN states s ON s.id = p.state_id
      LEFT JOIN districts d ON d.id = p.district_id
      JOIN diseases dis ON dis.id = p.disease_id
      WHERE ${conds.join(' AND ')}
      ORDER BY p.risk_level, p.predicted_cases DESC
    `, params);

    res.json(data);
  } catch (err) { next(err); }
});

router.get('/forecast-chart', async (req, res, next) => {
  try {
    const { state_id, disease_id } = req.query;
    const forecast = await mlService.generateForecast(
      state_id ? Number(state_id) : undefined,
      disease_id ? Number(disease_id) : undefined
    );
    res.json(forecast);
  } catch (err) { next(err); }
});

router.post('/run', async (req, res, next) => {
  try {
    const result = await mlService.runPredictions();
    res.json(result);
  } catch (err) { next(err); }
});

export default router;

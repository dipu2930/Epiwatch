import { Router } from 'express';
import { query, queryOne } from '../config/database.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { status, state_id, disease_id, lab_result, page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const conds: string[] = ['1=1'];
    const params: any[] = [];
    let pi = 1;

    if (status) { conds.push(`c.status = $${pi++}`); params.push(status); }
    if (state_id) { conds.push(`d.state_id = $${pi++}`); params.push(state_id); }
    if (disease_id) { conds.push(`c.disease_id = $${pi++}`); params.push(disease_id); }
    if (lab_result) { conds.push(`c.lab_result = $${pi++}`); params.push(lab_result); }

    const where = conds.join(' AND ');
    const [data, total] = await Promise.all([
      query<any>(`
        SELECT c.*, dis.name AS disease_name, d.name AS district_name,
               s.name AS state_name
        FROM cases c
        JOIN diseases dis ON dis.id = c.disease_id
        JOIN districts d ON d.id = c.district_id
        JOIN states s ON s.id = d.state_id
        WHERE ${where}
        ORDER BY c.reported_date DESC, c.created_at DESC
        LIMIT $${pi++} OFFSET $${pi++}
      `, [...params, Number(limit), offset]),
      queryOne<any>(`
        SELECT COUNT(*) AS count FROM cases c
        JOIN districts d ON d.id = c.district_id
        WHERE ${where}
      `, params),
    ]);

    res.json({ data, pagination: { page: Number(page), limit: Number(limit), total: Number(total?.count || 0) } });
  } catch (err) { next(err); }
});

router.post('/', requireRole('admin', 'analyst'), async (req, res, next) => {
  try {
    const { district_id, disease_id, patient_age, patient_sex, onset_date,
            lab_result, status, notes, outbreak_id } = req.body;

    const result = await queryOne<any>(`
      INSERT INTO cases (district_id, disease_id, patient_age, patient_sex, onset_date,
                         lab_result, status, notes, outbreak_id, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING *
    `, [district_id, disease_id, patient_age, patient_sex, onset_date,
        lab_result || 'pending', status || 'monitoring', notes, outbreak_id, req.user!.id]);

    res.status(201).json(result);
  } catch (err) { next(err); }
});

router.patch('/:id', requireRole('admin', 'analyst'), async (req, res, next) => {
  try {
    const { status, lab_result, outcome, notes, hospitalized_at, discharged_at } = req.body;
    const result = await queryOne<any>(`
      UPDATE cases SET
        status = COALESCE($1, status),
        lab_result = COALESCE($2, lab_result),
        outcome = COALESCE($3, outcome),
        notes = COALESCE($4, notes),
        hospitalized_at = COALESCE($5, hospitalized_at),
        discharged_at = COALESCE($6, discharged_at)
      WHERE id = $7
      RETURNING *
    `, [status, lab_result, outcome, notes, hospitalized_at, discharged_at, req.params.id]);
    res.json(result);
  } catch (err) { next(err); }
});

export default router;

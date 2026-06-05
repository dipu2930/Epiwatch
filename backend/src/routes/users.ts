import { Router } from 'express';
import { query } from '../config/database.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

// GET /api/users/pending
router.get('/pending', requireRole('admin'), async (req, res, next) => {
  try {
    const pendingUsers = await query<any>(`
      SELECT id, email, name, role, organization, designation, medical_license, created_at
      FROM users
      WHERE is_active = false
      ORDER BY created_at DESC
    `);
    res.json(pendingUsers);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/users/:id/approve
router.patch('/:id/approve', requireRole('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    await query('UPDATE users SET is_active = true WHERE id = $1', [id]);
    res.json({ message: 'User approved successfully' });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/users/:id/reject
router.delete('/:id/reject', requireRole('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    await query('DELETE FROM users WHERE id = $1', [id]);
    res.json({ message: 'User registration rejected and purged' });
  } catch (err) {
    next(err);
  }
});

export default router;

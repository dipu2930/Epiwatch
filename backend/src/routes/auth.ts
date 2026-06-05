import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { query, queryOne } from '../config/database.js';
import { AppError } from '../middleware/errorHandler.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await queryOne<any>(
      `SELECT id, email, name, password_hash, role, organization, designation, is_active
       FROM users WHERE email = $1`,
      [email.toLowerCase()]
    );

    if (!user) {
      throw new AppError('Invalid credentials', 401);
    }
    if (!user.is_active) {
      throw new AppError('Your account is pending administrator approval.', 403);
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) throw new AppError('Invalid credentials', 401);

    const payload = { id: user.id, email: user.email, role: user.role, name: user.name };
    const secret = process.env.JWT_SECRET as string;
    const options = { expiresIn: process.env.JWT_EXPIRES_IN || '7d' } as jwt.SignOptions;
    const token = jwt.sign(payload, secret, options);

    await query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        organization: user.organization,
        designation: user.designation,
      },
    });
  } catch (err) {
    next(err);
  }
});

const registerDoctorSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2),
  organization: z.string().min(2),
  designation: z.string().min(2),
  medicalLicense: z.string().min(3),
});

// POST /api/auth/register-doctor
router.post('/register-doctor', async (req, res, next) => {
  try {
    const { email, password, name, organization, designation, medicalLicense } = registerDoctorSchema.parse(req.body);

    const existingUser = await queryOne<any>('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existingUser) {
      throw new AppError('Email is already registered.', 400);
    }

    const hash = await bcrypt.hash(password, 12);
    
    await query(
      `INSERT INTO users (email, name, password_hash, role, organization, designation, medical_license, is_active)
       VALUES ($1, $2, $3, 'doctor', $4, $5, $6, false)`,
      [email.toLowerCase(), name, hash, organization, designation, medicalLicense]
    );

    res.status(201).json({ message: 'Registration successful. Pending admin approval.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', authMiddleware, async (req, res, next) => {
  try {
    const user = await queryOne<any>(
      `SELECT id, email, name, role, organization, designation, last_login, created_at
       FROM users WHERE id = $1`,
      [req.user!.id]
    );
    res.json(user);
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/change-password
router.post('/change-password', authMiddleware, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await queryOne<any>('SELECT password_hash FROM users WHERE id = $1', [req.user!.id]);

    const valid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!valid) throw new AppError('Current password incorrect', 400);

    const hash = await bcrypt.hash(newPassword, Number(process.env.BCRYPT_ROUNDS) || 12);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user!.id]);

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;

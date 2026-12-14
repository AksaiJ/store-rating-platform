import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mysql from 'mysql2/promise';
import { env } from '../config/env';
import { getPool } from '../db/pool';
import { SafeUser, UserRole } from '../types';
import { AppError } from '../utils/errors';

interface UserRow extends mysql.RowDataPacket {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  address: string;
  role: UserRole;
  created_at: Date;
}

function toSafeUser(row: UserRow): SafeUser {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    address: row.address,
    role: row.role,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function signToken(user: SafeUser): string {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] }
  );
}

export async function signupNormalUser(input: {
  name: string;
  email: string;
  address: string;
  password: string;
}): Promise<{ token: string; user: SafeUser }> {
  const pool = getPool();
  const [existing] = await pool.query<UserRow[]>(
    'SELECT id FROM users WHERE email = ? LIMIT 1',
    [input.email]
  );

  if (existing.length > 0) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const [result] = await pool.query<mysql.ResultSetHeader>(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES (?, ?, ?, ?, 'NORMAL_USER')`,
    [input.name, input.email, passwordHash, input.address]
  );

  const [rows] = await pool.query<UserRow[]>(
    'SELECT id, name, email, address, role, created_at FROM users WHERE id = ? LIMIT 1',
    [result.insertId]
  );

  const user = toSafeUser(rows[0]);
  const token = signToken(user);
  return { token, user };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ token: string; user: SafeUser }> {
  const pool = getPool();
  const [rows] = await pool.query<UserRow[]>(
    'SELECT id, name, email, password_hash, address, role, created_at FROM users WHERE email = ? LIMIT 1',
    [input.email]
  );

  if (rows.length === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const row = rows[0];
  const isValid = await bcrypt.compare(input.password, row.password_hash);
  if (!isValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  const user = toSafeUser(row);
  const token = signToken(user);
  return { token, user };
}

export async function getCurrentUser(userId: number): Promise<SafeUser> {
  const pool = getPool();
  const [rows] = await pool.query<UserRow[]>(
    'SELECT id, name, email, address, role, created_at FROM users WHERE id = ? LIMIT 1',
    [userId]
  );

  if (rows.length === 0) {
    throw new AppError('User not found.', 404);
  }

  return toSafeUser(rows[0]);
}

export async function updateUserPassword(
  userId: number,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const pool = getPool();
  const [rows] = await pool.query<UserRow[]>(
    'SELECT id, password_hash FROM users WHERE id = ? LIMIT 1',
    [userId]
  );

  if (rows.length === 0) {
    throw new AppError('User not found.', 404);
  }

  const matches = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!matches) {
    throw new AppError('Current password is incorrect.', 400);
  }

  if (currentPassword === newPassword) {
    throw new AppError('New password must be different from your current password.', 400);
  }

  const newHash = await bcrypt.hash(newPassword, 10);
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, userId]);
}

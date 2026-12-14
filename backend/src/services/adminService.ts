import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';
import { getPool } from '../db/pool';
import { SafeUser, SortOrder, UserDetail, UserRole } from '../types';
import { AppError } from '../utils/errors';
import { resolveSort } from '../utils/sorting';

interface CountRow extends mysql.RowDataPacket {
  count: number;
}

interface UserRow extends mysql.RowDataPacket {
  id: number;
  name: string;
  email: string;
  address: string;
  role: UserRole;
  created_at: Date;
}

interface StoreRow extends mysql.RowDataPacket {
  id: number;
  name: string;
  email: string;
  address: string;
  owner_id: number | null;
  owner_name: string | null;
  rating: number | null;
  rating_count: number;
  created_at: Date;
}

export async function getAdminDashboardStats(): Promise<{
  totalUsers: number;
  totalStores: number;
  totalRatings: number;
}> {
  const pool = getPool();
  const [[usersRow], [storesRow], [ratingsRow]] = await Promise.all([
    pool.query<CountRow[]>('SELECT COUNT(*) AS count FROM users'),
    pool.query<CountRow[]>('SELECT COUNT(*) AS count FROM stores'),
    pool.query<CountRow[]>('SELECT COUNT(*) AS count FROM ratings'),
  ]);

  return {
    totalUsers: Number(usersRow[0]?.count ?? 0),
    totalStores: Number(storesRow[0]?.count ?? 0),
    totalRatings: Number(ratingsRow[0]?.count ?? 0),
  };
}

export async function createUserByAdmin(input: {
  name: string;
  email: string;
  address: string;
  password: string;
  role: UserRole;
}): Promise<SafeUser> {
  const pool = getPool();
  const [existing] = await pool.query<UserRow[]>(
    'SELECT id FROM users WHERE email = ? LIMIT 1',
    [input.email]
  );

  if (existing.length > 0) {
    throw new AppError('A user with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const [result] = await pool.query<mysql.ResultSetHeader>(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES (?, ?, ?, ?, ?)`,
    [input.name, input.email, passwordHash, input.address, input.role]
  );

  const [rows] = await pool.query<UserRow[]>(
    'SELECT id, name, email, address, role, created_at FROM users WHERE id = ? LIMIT 1',
    [result.insertId]
  );

  const row = rows[0];
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    address: row.address,
    role: row.role,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function createStoreByAdmin(input: {
  name: string;
  email: string;
  address: string;
  ownerId?: number | null;
  createOwnerAccount?: boolean;
  ownerName?: string;
  ownerEmail?: string;
  ownerAddress?: string;
  ownerPassword?: string;
}): Promise<{
  id: number;
  name: string;
  email: string;
  address: string;
  ownerId: number | null;
}> {
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [existingStore] = await conn.query<mysql.RowDataPacket[]>(
      'SELECT id FROM stores WHERE email = ? LIMIT 1',
      [input.email]
    );
    if (existingStore.length > 0) {
      throw new AppError('A store with this email already exists.', 409);
    }

    let resolvedOwnerId: number | null = input.ownerId ?? null;

    if (input.createOwnerAccount) {
      const ownerEmail = input.ownerEmail ?? input.email;
      const ownerName = input.ownerName ?? input.name;
      const ownerAddress = input.ownerAddress ?? input.address;

      const [existingUser] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT id FROM users WHERE email = ? LIMIT 1',
        [ownerEmail]
      );
      if (existingUser.length > 0) {
        throw new AppError('A user account with the owner email already exists.', 409);
      }

      const passwordHash = await bcrypt.hash(input.ownerPassword!, 10);
      const [ownerRes] = await conn.query<mysql.ResultSetHeader>(
        `INSERT INTO users (name, email, password_hash, address, role)
         VALUES (?, ?, ?, ?, 'STORE_OWNER')`,
        [ownerName, ownerEmail, passwordHash, ownerAddress]
      );
      resolvedOwnerId = ownerRes.insertId;
    } else if (resolvedOwnerId !== null) {
      const [ownerRows] = await conn.query<UserRow[]>(
        'SELECT id, role FROM users WHERE id = ? LIMIT 1',
        [resolvedOwnerId]
      );
      if (ownerRows.length === 0) {
        throw new AppError('Selected store owner does not exist.', 404);
      }
      if (ownerRows[0].role !== 'STORE_OWNER') {
        throw new AppError('Selected user must have the STORE_OWNER role.', 400);
      }
    }

    const [storeRes] = await conn.query<mysql.ResultSetHeader>(
      `INSERT INTO stores (name, email, address, owner_id)
       VALUES (?, ?, ?, ?)`,
      [input.name, input.email, input.address, resolvedOwnerId]
    );

    await conn.commit();

    return {
      id: storeRes.insertId,
      name: input.name,
      email: input.email,
      address: input.address,
      ownerId: resolvedOwnerId,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function listUsersForAdmin(
  filters: {
    name?: string;
    email?: string;
    address?: string;
    role?: string;
  },
  sortBy?: string,
  sortOrder?: SortOrder
): Promise<SafeUser[]> {
  const pool = getPool();
  const conditions: string[] = [];
  const params: Array<string> = [];

  if (filters.name?.trim()) {
    conditions.push('u.name LIKE ?');
    params.push(`%${filters.name.trim()}%`);
  }
  if (filters.email?.trim()) {
    conditions.push('u.email LIKE ?');
    params.push(`%${filters.email.trim()}%`);
  }
  if (filters.address?.trim()) {
    conditions.push('u.address LIKE ?');
    params.push(`%${filters.address.trim()}%`);
  }
  if (filters.role?.trim() && filters.role !== 'ALL') {
    conditions.push('u.role = ?');
    params.push(filters.role.trim());
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { columnSql, orderSql } = resolveSort(
    sortBy,
    sortOrder,
    {
      name: 'u.name',
      email: 'u.email',
      address: 'u.address',
      role: 'u.role',
      created_at: 'u.created_at',
    },
    'name',
    'asc'
  );

  const [rows] = await pool.query<UserRow[]>(
    `SELECT u.id, u.name, u.email, u.address, u.role, u.created_at
     FROM users u
     ${whereClause}
     ORDER BY ${columnSql} ${orderSql}, u.id ASC`,
    params
  );

  return rows.map((row) => ({
    id: Number(row.id),
    name: row.name,
    email: row.email,
    address: row.address,
    role: row.role,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

export async function getUserDetailForAdmin(userId: number): Promise<UserDetail> {
  const pool = getPool();
  const [rows] = await pool.query<UserRow[]>(
    'SELECT id, name, email, address, role, created_at FROM users WHERE id = ? LIMIT 1',
    [userId]
  );

  if (rows.length === 0) {
    throw new AppError('User not found.', 404);
  }

  const user = rows[0];
  const detail: UserDetail = {
    id: Number(user.id),
    name: user.name,
    email: user.email,
    address: user.address,
    role: user.role,
    createdAt: new Date(user.created_at).toISOString(),
  };

  if (user.role === 'STORE_OWNER') {
    const [storeRows] = await pool.query<StoreRow[]>(
      `SELECT
         s.id,
         s.name,
         s.email,
         s.address,
         ROUND(AVG(r.rating), 2) AS rating,
         COUNT(r.id) AS rating_count
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       WHERE s.owner_id = ?
       GROUP BY s.id, s.name, s.email, s.address
       ORDER BY s.name ASC`,
      [userId]
    );

    const [aggregateRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT
         ROUND(AVG(r.rating), 2) AS average_rating,
         COUNT(r.id) AS total_ratings
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       WHERE s.owner_id = ?`,
      [userId]
    );

    const agg = aggregateRows[0];
    detail.rating = agg?.average_rating !== null && agg?.average_rating !== undefined
      ? Number(agg.average_rating)
      : null;
    detail.ratingCount = Number(agg?.total_ratings ?? 0);
    detail.stores = storeRows.map((s) => ({
      id: Number(s.id),
      name: s.name,
      email: s.email,
      address: s.address,
      averageRating: s.rating !== null ? Number(s.rating) : null,
      ratingCount: Number(s.rating_count ?? 0),
    }));
  }

  return detail;
}

export async function listStoresForAdmin(
  filters: {
    name?: string;
    email?: string;
    address?: string;
  },
  sortBy?: string,
  sortOrder?: SortOrder
): Promise<
  Array<{
    id: number;
    name: string;
    email: string;
    address: string;
    rating: number | null;
    ratingCount: number;
    ownerId: number | null;
    ownerName: string | null;
    createdAt: string;
  }>
> {
  const pool = getPool();
  const conditions: string[] = [];
  const params: Array<string> = [];

  if (filters.name?.trim()) {
    conditions.push('s.name LIKE ?');
    params.push(`%${filters.name.trim()}%`);
  }
  if (filters.email?.trim()) {
    conditions.push('s.email LIKE ?');
    params.push(`%${filters.email.trim()}%`);
  }
  if (filters.address?.trim()) {
    conditions.push('s.address LIKE ?');
    params.push(`%${filters.address.trim()}%`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { columnSql, orderSql } = resolveSort(
    sortBy,
    sortOrder,
    {
      name: 's.name',
      email: 's.email',
      address: 's.address',
      rating: 'COALESCE(AVG(r.rating), 0)',
      created_at: 's.created_at',
    },
    'name',
    'asc'
  );

  const [rows] = await pool.query<StoreRow[]>(
    `SELECT
       s.id,
       s.name,
       s.email,
       s.address,
       s.owner_id,
       u.name AS owner_name,
       ROUND(AVG(r.rating), 2) AS rating,
       COUNT(r.id) AS rating_count,
       s.created_at
     FROM stores s
     LEFT JOIN users u ON u.id = s.owner_id
     LEFT JOIN ratings r ON r.store_id = s.id
     ${whereClause}
     GROUP BY s.id, s.name, s.email, s.address, s.owner_id, u.name, s.created_at
     ORDER BY ${columnSql} ${orderSql}, s.id ASC`,
    params
  );

  return rows.map((row) => ({
    id: Number(row.id),
    name: row.name,
    email: row.email,
    address: row.address,
    rating: row.rating !== null ? Number(row.rating) : null,
    ratingCount: Number(row.rating_count ?? 0),
    ownerId: row.owner_id !== null ? Number(row.owner_id) : null,
    ownerName: row.owner_name ?? null,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

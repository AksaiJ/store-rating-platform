import mysql from 'mysql2/promise';
import { getPool } from '../db/pool';
import { SortOrder } from '../types';
import { AppError } from '../utils/errors';
import { resolveSort } from '../utils/sorting';

interface UserStoreRow extends mysql.RowDataPacket {
  id: number;
  name: string;
  email: string;
  address: string;
  overall_rating: number | null;
  rating_count: number;
  user_rating: number | null;
}

export async function listStoresForNormalUser(
  userId: number,
  filters: {
    name?: string;
    address?: string;
    search?: string;
  },
  sortBy?: string,
  sortOrder?: SortOrder
): Promise<
  Array<{
    id: number;
    name: string;
    email: string;
    address: string;
    overallRating: number | null;
    ratingCount: number;
    userRating: number | null;
  }>
> {
  const pool = getPool();
  const conditions: string[] = [];
  const params: Array<string | number> = [userId];

  if (filters.name?.trim()) {
    conditions.push('s.name LIKE ?');
    params.push(`%${filters.name.trim()}%`);
  }
  if (filters.address?.trim()) {
    conditions.push('s.address LIKE ?');
    params.push(`%${filters.address.trim()}%`);
  }
  if (filters.search?.trim()) {
    conditions.push('(s.name LIKE ? OR s.address LIKE ?)');
    params.push(`%${filters.search.trim()}%`, `%${filters.search.trim()}%`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { columnSql, orderSql } = resolveSort(
    sortBy,
    sortOrder,
    {
      name: 's.name',
      address: 's.address',
      overall_rating: 'COALESCE(AVG(r_all.rating), 0)',
      user_rating: 'COALESCE(MAX(r_user.rating), 0)',
    },
    'name',
    'asc'
  );

  const [rows] = await pool.query<UserStoreRow[]>(
    `SELECT
       s.id,
       s.name,
       s.email,
       s.address,
       ROUND(AVG(r_all.rating), 2) AS overall_rating,
       COUNT(DISTINCT r_all.id) AS rating_count,
       MAX(r_user.rating) AS user_rating
     FROM stores s
     LEFT JOIN ratings r_all ON r_all.store_id = s.id
     LEFT JOIN ratings r_user ON r_user.store_id = s.id AND r_user.user_id = ?
     ${whereClause}
     GROUP BY s.id, s.name, s.email, s.address
     ORDER BY ${columnSql} ${orderSql}, s.id ASC`,
    params
  );

  return rows.map((row) => ({
    id: Number(row.id),
    name: row.name,
    email: row.email,
    address: row.address,
    overallRating: row.overall_rating !== null ? Number(row.overall_rating) : null,
    ratingCount: Number(row.rating_count ?? 0),
    userRating: row.user_rating !== null ? Number(row.user_rating) : null,
  }));
}

export async function upsertUserRating(
  userId: number,
  storeId: number,
  rating: number
): Promise<{
  storeId: number;
  userRating: number;
  overallRating: number | null;
  ratingCount: number;
}> {
  const pool = getPool();
  const [stores] = await pool.query<mysql.RowDataPacket[]>(
    'SELECT id FROM stores WHERE id = ? LIMIT 1',
    [storeId]
  );

  if (stores.length === 0) {
    throw new AppError('Store not found.', 404);
  }

  await pool.query(
    `INSERT INTO ratings (user_id, store_id, rating)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE rating = VALUES(rating), updated_at = CURRENT_TIMESTAMP`,
    [userId, storeId, rating]
  );

  const [summaryRows] = await pool.query<mysql.RowDataPacket[]>(
    `SELECT
       ROUND(AVG(rating), 2) AS overall_rating,
       COUNT(id) AS rating_count
     FROM ratings
     WHERE store_id = ?`,
    [storeId]
  );

  const summary = summaryRows[0];
  return {
    storeId,
    userRating: rating,
    overallRating:
      summary?.overall_rating !== null && summary?.overall_rating !== undefined
        ? Number(summary.overall_rating)
        : null,
    ratingCount: Number(summary?.rating_count ?? 0),
  };
}

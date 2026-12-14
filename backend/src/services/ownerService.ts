import mysql from 'mysql2/promise';
import { getPool } from '../db/pool';
import { SortOrder } from '../types';
import { resolveSort } from '../utils/sorting';

interface OwnerStoreRow extends mysql.RowDataPacket {
  id: number;
  name: string;
  email: string;
  address: string;
  average_rating: number | null;
  rating_count: number;
}

interface OwnerRaterRow extends mysql.RowDataPacket {
  rating_id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  user_address: string;
  store_id: number;
  store_name: string;
  rating: number;
  created_at: Date;
  updated_at: Date;
}

export async function getStoreOwnerDashboard(
  ownerId: number,
  sortBy?: string,
  sortOrder?: SortOrder,
  storeIdFilter?: number
): Promise<{
  averageRating: number | null;
  totalRatings: number;
  stores: Array<{
    id: number;
    name: string;
    email: string;
    address: string;
    averageRating: number | null;
    ratingCount: number;
  }>;
  raters: Array<{
    ratingId: number;
    userId: number;
    userName: string;
    userEmail: string;
    userAddress: string;
    storeId: number;
    storeName: string;
    rating: number;
    createdAt: string;
    updatedAt: string;
  }>;
}> {
  const pool = getPool();

  const [storeRows] = await pool.query<OwnerStoreRow[]>(
    `SELECT
       s.id,
       s.name,
       s.email,
       s.address,
       ROUND(AVG(r.rating), 2) AS average_rating,
       COUNT(r.id) AS rating_count
     FROM stores s
     LEFT JOIN ratings r ON r.store_id = s.id
     WHERE s.owner_id = ?
     GROUP BY s.id, s.name, s.email, s.address
     ORDER BY s.name ASC`,
    [ownerId]
  );

  const stores = storeRows.map((s) => ({
    id: Number(s.id),
    name: s.name,
    email: s.email,
    address: s.address,
    averageRating: s.average_rating !== null ? Number(s.average_rating) : null,
    ratingCount: Number(s.rating_count ?? 0),
  }));

  if (stores.length === 0) {
    return {
      averageRating: null,
      totalRatings: 0,
      stores: [],
      raters: [],
    };
  }

  const aggConditions = ['s.owner_id = ?'];
  const aggParams: number[] = [ownerId];
  if (storeIdFilter && Number.isFinite(storeIdFilter)) {
    aggConditions.push('s.id = ?');
    aggParams.push(storeIdFilter);
  }

  const [aggRows] = await pool.query<mysql.RowDataPacket[]>(
    `SELECT
       ROUND(AVG(r.rating), 2) AS average_rating,
       COUNT(r.id) AS total_ratings
     FROM stores s
     JOIN ratings r ON r.store_id = s.id
     WHERE ${aggConditions.join(' AND ')}`,
    aggParams
  );

  const { columnSql, orderSql } = resolveSort(
    sortBy,
    sortOrder,
    {
      name: 'u.name',
      email: 'u.email',
      address: 'u.address',
      store_name: 's.name',
      rating: 'r.rating',
      updated_at: 'r.updated_at',
    },
    'updated_at',
    'desc'
  );

  const [raterRows] = await pool.query<OwnerRaterRow[]>(
    `SELECT
       r.id AS rating_id,
       u.id AS user_id,
       u.name AS user_name,
       u.email AS user_email,
       u.address AS user_address,
       s.id AS store_id,
       s.name AS store_name,
       r.rating,
       r.created_at,
       r.updated_at
     FROM ratings r
     JOIN stores s ON s.id = r.store_id
     JOIN users u ON u.id = r.user_id
     WHERE ${aggConditions.join(' AND ')}
     ORDER BY ${columnSql} ${orderSql}, r.id DESC`,
    aggParams
  );

  const agg = aggRows[0];
  return {
    averageRating:
      agg?.average_rating !== null && agg?.average_rating !== undefined
        ? Number(agg.average_rating)
        : null,
    totalRatings: Number(agg?.total_ratings ?? 0),
    stores,
    raters: raterRows.map((row) => ({
      ratingId: Number(row.rating_id),
      userId: Number(row.user_id),
      userName: row.user_name,
      userEmail: row.user_email,
      userAddress: row.user_address,
      storeId: Number(row.store_id),
      storeName: row.store_name,
      rating: Number(row.rating),
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
    })),
  };
}

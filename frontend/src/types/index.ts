export type UserRole = 'SYSTEM_ADMIN' | 'NORMAL_USER' | 'STORE_OWNER';
export type SortOrder = 'asc' | 'desc';

export interface User {
  id: number;
  name: string;
  email: string;
  address: string;
  role: UserRole;
  createdAt: string;
}

export interface UserDetail extends User {
  rating?: number | null;
  ratingCount?: number;
  stores?: Array<{
    id: number;
    name: string;
    email: string;
    address: string;
    averageRating: number | null;
    ratingCount: number;
  }>;
}

export interface AdminStats {
  totalUsers: number;
  totalStores: number;
  totalRatings: number;
}

export interface AdminStoreItem {
  id: number;
  name: string;
  email: string;
  address: string;
  rating: number | null;
  ratingCount: number;
  ownerId: number | null;
  ownerName: string | null;
  createdAt: string;
}

export interface CustomerStoreItem {
  id: number;
  name: string;
  email: string;
  address: string;
  overallRating: number | null;
  ratingCount: number;
  userRating: number | null;
}

export interface OwnerDashboardData {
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
}

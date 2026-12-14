export type UserRole = 'SYSTEM_ADMIN' | 'NORMAL_USER' | 'STORE_OWNER';

export type SortOrder = 'asc' | 'desc';

export interface AuthTokenPayload {
  userId: number;
  email: string;
  role: UserRole;
}

export interface SafeUser {
  id: number;
  name: string;
  email: string;
  address: string;
  role: UserRole;
  createdAt: string;
}

export interface UserDetail extends SafeUser {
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

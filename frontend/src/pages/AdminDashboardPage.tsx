import { Building2, Eye, Plus, Star, Users, X } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { ApiError, apiRequest, toQueryString } from '../api/client';
import { AddStoreModal } from '../components/admin/AddStoreModal';
import { AddUserModal } from '../components/admin/AddUserModal';
import { UserDetailModal } from '../components/admin/UserDetailModal';
import { AppLayout } from '../components/AppLayout';
import { RoleBadge } from '../components/RoleBadge';
import { SortableHeader } from '../components/SortableHeader';
import { StarDisplay } from '../components/StarRating';
import { AdminStats, AdminStoreItem, SortOrder, User, UserDetail } from '../types';

type AdminTab = 'stores' | 'users';

export const AdminDashboardPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AdminTab>('stores');
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    totalStores: 0,
    totalRatings: 0,
  });

  const [stores, setStores] = useState<AdminStoreItem[]>([]);
  const [storesLoading, setStoresLoading] = useState(true);
  const [storeFilters, setStoreFilters] = useState({ name: '', email: '', address: '' });
  const [storeSort, setStoreSort] = useState<{ by: string; order: SortOrder }>({
    by: 'name',
    order: 'asc',
  });

  const [users, setUsers] = useState<User[]>([]);
  const [storeOwners, setStoreOwners] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [userFilters, setUserFilters] = useState({
    name: '',
    email: '',
    address: '',
    role: 'ALL',
  });
  const [userSort, setUserSort] = useState<{ by: string; order: SortOrder }>({
    by: 'name',
    order: 'asc',
  });

  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const [addUserOpen, setAddUserOpen] = useState(false);
  const [addStoreOpen, setAddStoreOpen] = useState(false);

  const [detailUser, setDetailUser] = useState<UserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const fetchStatsAndOwners = useCallback(async () => {
    try {
      const [statsRes, ownersRes] = await Promise.all([
        apiRequest<AdminStats>('/admin/dashboard'),
        apiRequest<{ users: User[] }>('/admin/users?role=STORE_OWNER&sortBy=name&sortOrder=asc'),
      ]);
      setStats(statsRes);
      setStoreOwners(ownersRes.users);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load dashboard stats.');
    }
  }, []);

  const fetchStores = useCallback(async () => {
    setStoresLoading(true);
    try {
      const qs = toQueryString({
        name: storeFilters.name,
        email: storeFilters.email,
        address: storeFilters.address,
        sortBy: storeSort.by,
        sortOrder: storeSort.order,
      });
      const res = await apiRequest<{ stores: AdminStoreItem[] }>(`/admin/stores${qs}`);
      setStores(res.stores);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load stores.');
    } finally {
      setStoresLoading(false);
    }
  }, [storeFilters, storeSort]);

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const qs = toQueryString({
        name: userFilters.name,
        email: userFilters.email,
        address: userFilters.address,
        role: userFilters.role !== 'ALL' ? userFilters.role : undefined,
        sortBy: userSort.by,
        sortOrder: userSort.order,
      });
      const res = await apiRequest<{ users: User[] }>(`/admin/users${qs}`);
      setUsers(res.users);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load users.');
    } finally {
      setUsersLoading(false);
    }
  }, [userFilters, userSort]);

  useEffect(() => {
    fetchStatsAndOwners();
  }, [fetchStatsAndOwners]);

  useEffect(() => {
    const t = setTimeout(fetchStores, 200);
    return () => clearTimeout(t);
  }, [fetchStores]);

  useEffect(() => {
    const t = setTimeout(fetchUsers, 200);
    return () => clearTimeout(t);
  }, [fetchUsers]);

  const handleSortStores = (field: string) => {
    setStoreSort((prev) =>
      prev.by === field
        ? { by: field, order: prev.order === 'asc' ? 'desc' : 'asc' }
        : { by: field, order: 'asc' }
    );
  };

  const handleSortUsers = (field: string) => {
    setUserSort((prev) =>
      prev.by === field
        ? { by: field, order: prev.order === 'asc' ? 'desc' : 'asc' }
        : { by: field, order: 'asc' }
    );
  };

  const openUserDetail = async (userId: number) => {
    setDetailUser(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const res = await apiRequest<{ user: UserDetail }>(`/admin/users/${userId}`);
      setDetailUser(res.user);
    } catch (err) {
      setDetailError(err instanceof ApiError ? err.message : 'Failed to load user details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleUserCreated = (newUser: User) => {
    setBanner(`Added user "${newUser.name}" successfully.`);
    fetchStatsAndOwners();
    fetchUsers();
  };

  const handleStoreCreated = () => {
    setBanner('Added new store successfully.');
    fetchStatsAndOwners();
    fetchStores();
    fetchUsers();
  };

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1>System Administrator Dashboard</h1>
          <p>Manage registered users, onboard stores, and inspect platform-wide metrics.</p>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={() => setAddUserOpen(true)}>
            <Plus size={16} />
            <span>Add User</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setAddStoreOpen(true)}>
            <Plus size={16} />
            <span>Add Store</span>
          </button>
        </div>
      </div>

      {banner && (
        <div className="alert alert-success" style={{ justifyContent: 'space-between' }}>
          <span>{banner}</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setBanner(null)}
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Users</div>
            <div className="stat-value">{stats.totalUsers}</div>
          </div>
          <div className="stat-icon">
            <Users size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Total Stores</div>
            <div className="stat-value">{stats.totalStores}</div>
          </div>
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <Building2 size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Total Submitted Ratings</div>
            <div className="stat-value">{stats.totalRatings}</div>
          </div>
          <div className="stat-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
            <Star size={22} />
          </div>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Admin listings">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'stores'}
          className={`tab-btn ${activeTab === 'stores' ? 'active' : ''}`}
          onClick={() => setActiveTab('stores')}
        >
          <Building2 size={16} />
          <span>Stores ({stores.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'users'}
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          <Users size={16} />
          <span>Users ({users.length})</span>
        </button>
      </div>

      {activeTab === 'stores' ? (
        <div className="card">
          <div className="filter-bar">
            <div>
              <label className="form-label" htmlFor="admin-store-filter-name">
                Filter by Name
              </label>
              <input
                id="admin-store-filter-name"
                type="text"
                className="input"
                placeholder="Store name..."
                value={storeFilters.name}
                onChange={(e) => setStoreFilters((f) => ({ ...f, name: e.target.value }))}
              />
            </div>

            <div>
              <label className="form-label" htmlFor="admin-store-filter-email">
                Filter by Email
              </label>
              <input
                id="admin-store-filter-email"
                type="text"
                className="input"
                placeholder="Store email..."
                value={storeFilters.email}
                onChange={(e) => setStoreFilters((f) => ({ ...f, email: e.target.value }))}
              />
            </div>

            <div>
              <label className="form-label" htmlFor="admin-store-filter-address">
                Filter by Address
              </label>
              <input
                id="admin-store-filter-address"
                type="text"
                className="input"
                placeholder="Store address..."
                value={storeFilters.address}
                onChange={(e) => setStoreFilters((f) => ({ ...f, address: e.target.value }))}
              />
            </div>

            <div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setStoreFilters({ name: '', email: '', address: '' })}
                disabled={!storeFilters.name && !storeFilters.email && !storeFilters.address}
              >
                Reset Filters
              </button>
            </div>
          </div>

          <div className="table-wrap">
            {storesLoading ? (
              <div className="empty-state">Loading stores...</div>
            ) : stores.length === 0 ? (
              <div className="empty-state">No stores found matching the filters.</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <SortableHeader
                      label="Name"
                      field="name"
                      currentSortBy={storeSort.by}
                      currentSortOrder={storeSort.order}
                      onSort={handleSortStores}
                    />
                    <SortableHeader
                      label="Email"
                      field="email"
                      currentSortBy={storeSort.by}
                      currentSortOrder={storeSort.order}
                      onSort={handleSortStores}
                    />
                    <SortableHeader
                      label="Address"
                      field="address"
                      currentSortBy={storeSort.by}
                      currentSortOrder={storeSort.order}
                      onSort={handleSortStores}
                    />
                    <SortableHeader
                      label="Rating"
                      field="rating"
                      currentSortBy={storeSort.by}
                      currentSortOrder={storeSort.order}
                      onSort={handleSortStores}
                    />
                    <th>Owner</th>
                  </tr>
                </thead>
                <tbody>
                  {stores.map((store) => (
                    <tr key={store.id}>
                      <td>
                        <strong>{store.name}</strong>
                      </td>
                      <td>{store.email}</td>
                      <td className="address-cell">{store.address}</td>
                      <td>
                        <StarDisplay rating={store.rating} count={store.ratingCount} />
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>
                        {store.ownerName ?? <span style={{ color: 'var(--text-light)' }}>Unassigned</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="filter-bar">
            <div>
              <label className="form-label" htmlFor="admin-user-filter-name">
                Filter by Name
              </label>
              <input
                id="admin-user-filter-name"
                type="text"
                className="input"
                placeholder="User name..."
                value={userFilters.name}
                onChange={(e) => setUserFilters((f) => ({ ...f, name: e.target.value }))}
              />
            </div>

            <div>
              <label className="form-label" htmlFor="admin-user-filter-email">
                Filter by Email
              </label>
              <input
                id="admin-user-filter-email"
                type="text"
                className="input"
                placeholder="User email..."
                value={userFilters.email}
                onChange={(e) => setUserFilters((f) => ({ ...f, email: e.target.value }))}
              />
            </div>

            <div>
              <label className="form-label" htmlFor="admin-user-filter-address">
                Filter by Address
              </label>
              <input
                id="admin-user-filter-address"
                type="text"
                className="input"
                placeholder="User address..."
                value={userFilters.address}
                onChange={(e) => setUserFilters((f) => ({ ...f, address: e.target.value }))}
              />
            </div>

            <div>
              <label className="form-label" htmlFor="admin-user-filter-role">
                Filter by Role
              </label>
              <select
                id="admin-user-filter-role"
                className="select"
                value={userFilters.role}
                onChange={(e) => setUserFilters((f) => ({ ...f, role: e.target.value }))}
              >
                <option value="ALL">All Roles</option>
                <option value="NORMAL_USER">Normal User</option>
                <option value="SYSTEM_ADMIN">System Administrator</option>
                <option value="STORE_OWNER">Store Owner</option>
              </select>
            </div>

            <div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  setUserFilters({ name: '', email: '', address: '', role: 'ALL' })
                }
                disabled={
                  !userFilters.name &&
                  !userFilters.email &&
                  !userFilters.address &&
                  userFilters.role === 'ALL'
                }
              >
                Reset Filters
              </button>
            </div>
          </div>

          <div className="table-wrap">
            {usersLoading ? (
              <div className="empty-state">Loading users...</div>
            ) : users.length === 0 ? (
              <div className="empty-state">No users found matching the filters.</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <SortableHeader
                      label="Name"
                      field="name"
                      currentSortBy={userSort.by}
                      currentSortOrder={userSort.order}
                      onSort={handleSortUsers}
                    />
                    <SortableHeader
                      label="Email"
                      field="email"
                      currentSortBy={userSort.by}
                      currentSortOrder={userSort.order}
                      onSort={handleSortUsers}
                    />
                    <SortableHeader
                      label="Address"
                      field="address"
                      currentSortBy={userSort.by}
                      currentSortOrder={userSort.order}
                      onSort={handleSortUsers}
                    />
                    <SortableHeader
                      label="Role"
                      field="role"
                      currentSortBy={userSort.by}
                      currentSortOrder={userSort.order}
                      onSort={handleSortUsers}
                    />
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.name}</strong>
                      </td>
                      <td>{u.email}</td>
                      <td className="address-cell">{u.address}</td>
                      <td>
                        <RoleBadge role={u.role} />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openUserDetail(u.id)}
                        >
                          <Eye size={14} />
                          <span>View Details</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      <AddUserModal
        isOpen={addUserOpen}
        onClose={() => setAddUserOpen(false)}
        onCreated={handleUserCreated}
      />

      <AddStoreModal
        isOpen={addStoreOpen}
        storeOwners={storeOwners}
        onClose={() => setAddStoreOpen(false)}
        onCreated={handleStoreCreated}
      />

      <UserDetailModal
        user={detailUser}
        loading={detailLoading}
        error={detailError}
        onClose={() => {
          setDetailUser(null);
          setDetailError(null);
        }}
      />
    </AppLayout>
  );
};

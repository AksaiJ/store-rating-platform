import { Building2, Star, Users } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { ApiError, apiRequest, toQueryString } from '../api/client';
import { AppLayout } from '../components/AppLayout';
import { SortableHeader } from '../components/SortableHeader';
import { StarDisplay } from '../components/StarRating';
import { OwnerDashboardData, SortOrder } from '../types';

export const OwnerDashboardPage: React.FC = () => {
  const [data, setData] = useState<OwnerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  const [sortBy, setSortBy] = useState('updated_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = toQueryString({
        sortBy,
        sortOrder,
        storeId: selectedStoreId || undefined,
      });
      const res = await apiRequest<OwnerDashboardData>(`/owner/dashboard${qs}`);
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load store owner dashboard.');
    } finally {
      setLoading(false);
    }
  }, [sortBy, sortOrder, selectedStoreId]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1>Store Owner Dashboard</h1>
          <p>Monitor your store&apos;s average rating and review customer submissions.</p>
        </div>

        {data && data.stores.length > 1 && (
          <div style={{ minWidth: '240px' }}>
            <label className="form-label" htmlFor="owner-store-filter">
              Filter by Store
            </label>
            <select
              id="owner-store-filter"
              className="select"
              value={selectedStoreId}
              onChange={(e) => setSelectedStoreId(e.target.value)}
            >
              <option value="">All Owned Stores ({data.stores.length})</option>
              {data.stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Average Store Rating</div>
            <div className="stat-value">
              {data?.averageRating !== null && data?.averageRating !== undefined
                ? `${data.averageRating.toFixed(2).replace(/\.00$/, '')} / 5`
                : 'N/A'}
            </div>
          </div>
          <div className="stat-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
            <Star size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Submitted Ratings</div>
            <div className="stat-value">{data?.totalRatings ?? 0}</div>
          </div>
          <div className="stat-icon">
            <Users size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Assigned Stores</div>
            <div className="stat-value">{data?.stores.length ?? 0}</div>
          </div>
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <Building2 size={22} />
          </div>
        </div>
      </div>

      {data && data.stores.length > 0 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-header">
            <h2 className="card-title">Your Registered Store{data.stores.length > 1 ? 's' : ''}</h2>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Store Name</th>
                  <th>Email</th>
                  <th>Address</th>
                  <th>Average Rating</th>
                </tr>
              </thead>
              <tbody>
                {data.stores.map((store) => (
                  <tr key={store.id}>
                    <td>
                      <strong>{store.name}</strong>
                    </td>
                    <td>{store.email}</td>
                    <td className="address-cell">{store.address}</td>
                    <td>
                      <StarDisplay rating={store.averageRating} count={store.ratingCount} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Users Who Submitted Ratings</h2>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="empty-state">Loading ratings...</div>
          ) : !data || data.stores.length === 0 ? (
            <div className="empty-state">
              No store is currently assigned to your account. Please ask a System Administrator to link a store.
            </div>
          ) : data.raters.length === 0 ? (
            <div className="empty-state">No users have submitted ratings for your store yet.</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <SortableHeader
                    label="User Name"
                    field="name"
                    currentSortBy={sortBy}
                    currentSortOrder={sortOrder}
                    onSort={handleSort}
                  />
                  <SortableHeader
                    label="Email"
                    field="email"
                    currentSortBy={sortBy}
                    currentSortOrder={sortOrder}
                    onSort={handleSort}
                  />
                  <SortableHeader
                    label="Address"
                    field="address"
                    currentSortBy={sortBy}
                    currentSortOrder={sortOrder}
                    onSort={handleSort}
                  />
                  {data.stores.length > 1 && (
                    <SortableHeader
                      label="Store"
                      field="store_name"
                      currentSortBy={sortBy}
                      currentSortOrder={sortOrder}
                      onSort={handleSort}
                    />
                  )}
                  <SortableHeader
                    label="Rating"
                    field="rating"
                    currentSortBy={sortBy}
                    currentSortOrder={sortOrder}
                    onSort={handleSort}
                  />
                  <SortableHeader
                    label="Updated"
                    field="updated_at"
                    currentSortBy={sortBy}
                    currentSortOrder={sortOrder}
                    onSort={handleSort}
                  />
                </tr>
              </thead>
              <tbody>
                {data.raters.map((rater) => (
                  <tr key={rater.ratingId}>
                    <td>
                      <strong>{rater.userName}</strong>
                    </td>
                    <td>{rater.userEmail}</td>
                    <td className="address-cell">{rater.userAddress}</td>
                    {data.stores.length > 1 && <td>{rater.storeName}</td>}
                    <td>
                      <StarDisplay rating={rater.rating} />
                    </td>
                    <td style={{ color: 'var(--text-light)', whiteSpace: 'nowrap' }}>
                      {new Date(rater.updatedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AppLayout>
  );
};

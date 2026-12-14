import { Search, Star, X } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { ApiError, apiRequest, toQueryString } from '../api/client';
import { AppLayout } from '../components/AppLayout';
import { SortableHeader } from '../components/SortableHeader';
import { StarDisplay, StarPicker } from '../components/StarRating';
import { CustomerStoreItem, SortOrder } from '../types';

export const UserStoresPage: React.FC = () => {
  const [stores, setStores] = useState<CustomerStoreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const [nameFilter, setNameFilter] = useState('');
  const [addressFilter, setAddressFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const [ratingTarget, setRatingTarget] = useState<CustomerStoreItem | null>(null);
  const [selectedRating, setSelectedRating] = useState<number>(5);
  const [savingRating, setSavingRating] = useState(false);
  const [ratingError, setRatingError] = useState<string | null>(null);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = toQueryString({
        name: nameFilter,
        address: addressFilter,
        sortBy,
        sortOrder,
      });
      const data = await apiRequest<{ stores: CustomerStoreItem[] }>(`/stores${qs}`);
      setStores(data.stores);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load stores.');
    } finally {
      setLoading(false);
    }
  }, [nameFilter, addressFilter, sortBy, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStores();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchStores]);

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const openRatingModal = (store: CustomerStoreItem) => {
    setRatingTarget(store);
    setSelectedRating(store.userRating ?? 5);
    setRatingError(null);
  };

  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingTarget) return;

    setSavingRating(true);
    setRatingError(null);
    try {
      const result = await apiRequest<{
        storeId: number;
        userRating: number;
        overallRating: number | null;
        ratingCount: number;
      }>(`/stores/${ratingTarget.id}/rating`, {
        method: 'PUT',
        body: JSON.stringify({ rating: selectedRating }),
      });

      setStores((prev) =>
        prev.map((item) =>
          item.id === result.storeId
            ? {
                ...item,
                userRating: result.userRating,
                overallRating: result.overallRating,
                ratingCount: result.ratingCount,
              }
            : item
        )
      );

      setBanner(
        ratingTarget.userRating
          ? `Updated your rating for "${ratingTarget.name}" to ${result.userRating}/5.`
          : `Submitted your ${result.userRating}/5 rating for "${ratingTarget.name}".`
      );
      setRatingTarget(null);
    } catch (err) {
      setRatingError(err instanceof ApiError ? err.message : 'Failed to submit rating.');
    } finally {
      setSavingRating(false);
    }
  };

  const clearFilters = () => {
    setNameFilter('');
    setAddressFilter('');
  };

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1>Registered Stores</h1>
          <p>Browse stores, search by name or address, and submit or update your ratings.</p>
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

      <div className="card">
        <div className="filter-bar">
          <div>
            <label className="form-label" htmlFor="search-store-name">
              Search by Store Name
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="search-store-name"
                type="text"
                className="input"
                placeholder="e.g. Greenfield Organic..."
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="form-label" htmlFor="search-store-address">
              Search by Address
            </label>
            <input
              id="search-store-address"
              type="text"
              className="input"
              placeholder="e.g. Seattle, Market Street..."
              value={addressFilter}
              onChange={(e) => setAddressFilter(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={clearFilters}
              disabled={!nameFilter && !addressFilter}
            >
              <Search size={15} />
              <span>Clear Search</span>
            </button>
          </div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="empty-state">Loading stores...</div>
          ) : stores.length === 0 ? (
            <div className="empty-state">
              No stores matched your search criteria.
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <SortableHeader
                    label="Store Name"
                    field="name"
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
                  <SortableHeader
                    label="Overall Rating"
                    field="overall_rating"
                    currentSortBy={sortBy}
                    currentSortOrder={sortOrder}
                    onSort={handleSort}
                  />
                  <SortableHeader
                    label="Your Rating"
                    field="user_rating"
                    currentSortBy={sortBy}
                    currentSortOrder={sortOrder}
                    onSort={handleSort}
                  />
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {stores.map((store) => (
                  <tr key={store.id}>
                    <td>
                      <strong>{store.name}</strong>
                    </td>
                    <td className="address-cell">{store.address}</td>
                    <td>
                      <StarDisplay rating={store.overallRating} count={store.ratingCount} />
                    </td>
                    <td>
                      {store.userRating !== null ? (
                        <span className="star-display">
                          <Star size={16} fill="var(--star)" color="var(--star)" />
                          <strong>{store.userRating} / 5</strong>
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-light)' }}>Not rated yet</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={
                          store.userRating !== null
                            ? 'btn btn-secondary btn-sm'
                            : 'btn btn-primary btn-sm'
                        }
                        onClick={() => openRatingModal(store)}
                      >
                        {store.userRating !== null ? 'Modify Rating' : 'Submit Rating'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {ratingTarget && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rate-modal-title"
        >
          <div className="modal-card" style={{ maxWidth: '440px' }}>
            <div className="modal-header">
              <h2 id="rate-modal-title">
                {ratingTarget.userRating !== null ? 'Modify Rating' : 'Submit Rating'}
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setRatingTarget(null)}
                aria-label="Close rating modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitRating}>
              <div className="modal-body">
                {ratingError && <div className="alert alert-error">{ratingError}</div>}

                <div style={{ marginBottom: '1rem' }}>
                  <div className="detail-item-label">Store</div>
                  <div style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: '0.15rem' }}>
                    {ratingTarget.name}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                    {ratingTarget.address}
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Select Rating (1 to 5)</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginTop: '0.35rem' }}>
                    <StarPicker value={selectedRating} onChange={setSelectedRating} />
                    <span style={{ fontWeight: 700, fontSize: '1rem' }}>{selectedRating} / 5</span>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setRatingTarget(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingRating}>
                  {savingRating
                    ? 'Saving...'
                    : ratingTarget.userRating !== null
                      ? 'Update Rating'
                      : 'Submit Rating'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
};

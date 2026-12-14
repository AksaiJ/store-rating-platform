import { X } from 'lucide-react';
import React from 'react';
import { UserDetail } from '../../types';
import { RoleBadge } from '../RoleBadge';
import { StarDisplay } from '../StarRating';

interface UserDetailModalProps {
  user: UserDetail | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
}

export const UserDetailModal: React.FC<UserDetailModalProps> = ({
  user,
  loading,
  error,
  onClose,
}) => {
  if (!user && !loading && !error) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="user-detail-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="user-detail-title">User Details</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {loading ? (
            <div className="empty-state" style={{ padding: '1.5rem' }}>
              Loading user details...
            </div>
          ) : error ? (
            <div className="alert alert-error">{error}</div>
          ) : (
            user && (
              <div className="detail-grid">
                <div>
                  <div className="detail-item-label">Name</div>
                  <div className="detail-item-value">
                    <strong>{user.name}</strong>
                  </div>
                </div>

                <div>
                  <div className="detail-item-label">Email</div>
                  <div className="detail-item-value">{user.email}</div>
                </div>

                <div>
                  <div className="detail-item-label">Address</div>
                  <div className="detail-item-value">{user.address}</div>
                </div>

                <div>
                  <div className="detail-item-label">Role</div>
                  <div className="detail-item-value" style={{ marginTop: '0.3rem' }}>
                    <RoleBadge role={user.role} />
                  </div>
                </div>

                {user.role === 'STORE_OWNER' && (
                  <div
                    style={{
                      marginTop: '0.35rem',
                      paddingTop: '0.9rem',
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    <div className="detail-item-label">Store Owner Rating</div>
                    <div className="detail-item-value" style={{ marginTop: '0.35rem' }}>
                      <StarDisplay rating={user.rating ?? null} count={user.ratingCount ?? 0} />
                    </div>

                    {user.stores && user.stores.length > 0 && (
                      <div style={{ marginTop: '0.85rem' }}>
                        <div className="detail-item-label" style={{ marginBottom: '0.4rem' }}>
                          Owned Store{user.stores.length > 1 ? 's' : ''}
                        </div>
                        <div style={{ display: 'grid', gap: '0.5rem' }}>
                          {user.stores.map((s) => (
                            <div
                              key={s.id}
                              style={{
                                padding: '0.6rem 0.75rem',
                                background: 'var(--surface-subtle)',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--radius-sm)',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '0.5rem',
                              }}
                            >
                              <div>
                                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{s.name}</div>
                                <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                                  {s.address}
                                </div>
                              </div>
                              <StarDisplay rating={s.averageRating} count={s.ratingCount} />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

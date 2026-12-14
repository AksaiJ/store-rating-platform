import { X } from 'lucide-react';
import React, { useState } from 'react';
import { ApiError, apiRequest } from '../../api/client';
import { User } from '../../types';
import {
  getPasswordChecks,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../../utils/validation';

interface AddStoreModalProps {
  isOpen: boolean;
  storeOwners: User[];
  onClose: () => void;
  onCreated: () => void;
}

type OwnerMode = 'none' | 'existing' | 'create';

export const AddStoreModal: React.FC<AddStoreModalProps> = ({
  isOpen,
  storeOwners,
  onClose,
  onCreated,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [ownerMode, setOwnerMode] = useState<OwnerMode>('none');
  const [selectedOwnerId, setSelectedOwnerId] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const nameLen = name.trim().length;
  const addrLen = address.trim().length;
  const pwdChecks = getPasswordChecks(ownerPassword);

  const resetAndClose = () => {
    setName('');
    setEmail('');
    setAddress('');
    setOwnerMode('none');
    setSelectedOwnerId('');
    setOwnerPassword('');
    setFieldErrors({});
    setServerError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const errors: Record<string, string> = {};
    const nameErr = validateName(name, 'Store Name');
    const emailErr = validateEmail(email, 'Store Email');
    const addrErr = validateAddress(address, 'Store Address');

    if (nameErr) errors.name = nameErr;
    if (emailErr) errors.email = emailErr;
    if (addrErr) errors.address = addrErr;

    if (ownerMode === 'existing' && !selectedOwnerId) {
      errors.ownerId = 'Please select an existing Store Owner.';
    }
    if (ownerMode === 'create') {
      const pwdErr = validatePassword(ownerPassword);
      if (pwdErr) errors.ownerPassword = pwdErr;
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await apiRequest('/admin/stores', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          address: address.trim(),
          ownerId: ownerMode === 'existing' ? Number(selectedOwnerId) : null,
          createOwnerAccount: ownerMode === 'create',
          ...(ownerMode === 'create' ? { ownerPassword } : {}),
        }),
      });
      onCreated();
      resetAndClose();
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Failed to create store.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="add-store-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="add-store-title">Add New Store</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={resetAndClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            {serverError && <div className="alert alert-error">{serverError}</div>}

            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label" htmlFor="store-name">
                  Store Name
                </label>
                <span
                  className={`char-count ${
                    nameLen >= 20 && nameLen <= 60 ? 'valid' : nameLen > 0 ? 'invalid' : ''
                  }`}
                >
                  {nameLen}/60 (min 20)
                </span>
              </div>
              <input
                id="store-name"
                type="text"
                className="input"
                placeholder="20–60 characters"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                required
              />
              {fieldErrors.name && <div className="field-error">{fieldErrors.name}</div>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="store-email">
                Store Email
              </label>
              <input
                id="store-email"
                type="email"
                className="input"
                placeholder="store@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              {fieldErrors.email && <div className="field-error">{fieldErrors.email}</div>}
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label" htmlFor="store-address">
                  Store Address
                </label>
                <span className={`char-count ${addrLen > 400 ? 'invalid' : ''}`}>
                  {addrLen}/400
                </span>
              </div>
              <textarea
                id="store-address"
                className="textarea"
                placeholder="Max 400 characters"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={400}
                required
              />
              {fieldErrors.address && <div className="field-error">{fieldErrors.address}</div>}
            </div>

            <div className="form-group" style={{ marginBottom: ownerMode === 'none' ? 0 : '1rem' }}>
              <label className="form-label" htmlFor="store-owner-mode">
                Store Owner Assignment
              </label>
              <select
                id="store-owner-mode"
                className="select"
                value={ownerMode}
                onChange={(e) => setOwnerMode(e.target.value as OwnerMode)}
              >
                <option value="none">Leave unassigned for now</option>
                <option value="existing">Link an existing Store Owner</option>
                <option value="create">Create a Store Owner login with this store email</option>
              </select>
            </div>

            {ownerMode === 'existing' && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="existing-owner-select">
                  Select Store Owner
                </label>
                <select
                  id="existing-owner-select"
                  className="select"
                  value={selectedOwnerId}
                  onChange={(e) => setSelectedOwnerId(e.target.value)}
                >
                  <option value="">-- Choose Store Owner --</option>
                  {storeOwners.map((owner) => (
                    <option key={owner.id} value={owner.id}>
                      {owner.name} ({owner.email})
                    </option>
                  ))}
                </select>
                {fieldErrors.ownerId && <div className="field-error">{fieldErrors.ownerId}</div>}
              </div>
            )}

            {ownerMode === 'create' && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="new-owner-password">
                  Store Owner Password
                </label>
                <input
                  id="new-owner-password"
                  type="password"
                  className="input"
                  placeholder="8–16 characters"
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  maxLength={16}
                />
                <div className="password-checklist">
                  <span className={`check-item ${pwdChecks.length ? 'ok' : ''}`}>
                    {pwdChecks.length ? '✓' : '○'} 8–16 chars
                  </span>
                  <span className={`check-item ${pwdChecks.uppercase ? 'ok' : ''}`}>
                    {pwdChecks.uppercase ? '✓' : '○'} 1 uppercase
                  </span>
                  <span className={`check-item ${pwdChecks.special ? 'ok' : ''}`}>
                    {pwdChecks.special ? '✓' : '○'} 1 special char
                  </span>
                </div>
                {fieldErrors.ownerPassword && (
                  <div className="field-error">{fieldErrors.ownerPassword}</div>
                )}
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={resetAndClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Adding Store...' : 'Add Store'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

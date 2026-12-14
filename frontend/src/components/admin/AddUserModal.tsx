import { X } from 'lucide-react';
import React, { useState } from 'react';
import { ApiError, apiRequest } from '../../api/client';
import { User, UserRole } from '../../types';
import {
  getPasswordChecks,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../../utils/validation';

interface AddUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (user: User) => void;
}

export const AddUserModal: React.FC<AddUserModalProps> = ({ isOpen, onClose, onCreated }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('NORMAL_USER');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const nameLen = name.trim().length;
  const addrLen = address.trim().length;
  const pwdChecks = getPasswordChecks(password);

  const resetAndClose = () => {
    setName('');
    setEmail('');
    setAddress('');
    setPassword('');
    setRole('NORMAL_USER');
    setFieldErrors({});
    setServerError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const errors: Record<string, string> = {};
    const nameErr = validateName(name);
    const emailErr = validateEmail(email);
    const addrErr = validateAddress(address);
    const pwdErr = validatePassword(password);

    if (nameErr) errors.name = nameErr;
    if (emailErr) errors.email = emailErr;
    if (addrErr) errors.address = addrErr;
    if (pwdErr) errors.password = pwdErr;

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const data = await apiRequest<{ user: User }>('/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          address: address.trim(),
          password,
          role,
        }),
      });
      onCreated(data.user);
      resetAndClose();
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Failed to create user.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="add-user-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="add-user-title">Add New User</h2>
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
              <label className="form-label" htmlFor="admin-user-role">
                Role
              </label>
              <select
                id="admin-user-role"
                className="select"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                <option value="NORMAL_USER">Normal User</option>
                <option value="SYSTEM_ADMIN">System Administrator</option>
                <option value="STORE_OWNER">Store Owner</option>
              </select>
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label" htmlFor="admin-user-name">
                  Name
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
                id="admin-user-name"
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
              <label className="form-label" htmlFor="admin-user-email">
                Email
              </label>
              <input
                id="admin-user-email"
                type="email"
                className="input"
                placeholder="user@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              {fieldErrors.email && <div className="field-error">{fieldErrors.email}</div>}
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label" htmlFor="admin-user-address">
                  Address
                </label>
                <span className={`char-count ${addrLen > 400 ? 'invalid' : ''}`}>
                  {addrLen}/400
                </span>
              </div>
              <textarea
                id="admin-user-address"
                className="textarea"
                placeholder="Max 400 characters"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={400}
                required
              />
              {fieldErrors.address && <div className="field-error">{fieldErrors.address}</div>}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="admin-user-password">
                Password
              </label>
              <input
                id="admin-user-password"
                type="password"
                className="input"
                placeholder="8–16 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                maxLength={16}
                required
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
              {fieldErrors.password && <div className="field-error">{fieldErrors.password}</div>}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={resetAndClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Adding User...' : 'Add User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

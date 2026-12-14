import { Store } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { getHomePathForRole, useAuth } from '../context/AuthContext';
import {
  getPasswordChecks,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validation';

export const SignupPage: React.FC = () => {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const nameLen = name.trim().length;
  const addrLen = address.trim().length;
  const pwdChecks = getPasswordChecks(password);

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
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const user = await signup({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        address: address.trim(),
        password,
      });
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : 'Unable to register. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: '520px' }}>
        <div className="auth-brand">
          <div className="brand-icon">
            <Store size={20} />
          </div>
          <div className="brand-title">StorePulse</div>
        </div>

        <h1>Create your account</h1>
        <p className="auth-subtitle">
          Register as a Normal User to browse stores and submit ratings.
        </p>

        {serverError && <div className="alert alert-error">{serverError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <div className="form-label-row">
              <label className="form-label" htmlFor="signup-name">
                Full Name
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
              id="signup-name"
              type="text"
              className="input"
              placeholder="Enter full name (20–60 characters)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              required
            />
            {fieldErrors.name && <div className="field-error">{fieldErrors.name}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="signup-email">
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            {fieldErrors.email && <div className="field-error">{fieldErrors.email}</div>}
          </div>

          <div className="form-group">
            <div className="form-label-row">
              <label className="form-label" htmlFor="signup-address">
                Address
              </label>
              <span className={`char-count ${addrLen > 400 ? 'invalid' : ''}`}>
                {addrLen}/400
              </span>
            </div>
            <textarea
              id="signup-address"
              className="textarea"
              placeholder="Enter your residential or mailing address (max 400 characters)"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              maxLength={400}
              required
            />
            {fieldErrors.address && <div className="field-error">{fieldErrors.address}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="signup-password">
              Password
            </label>
            <input
              id="signup-password"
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
                {pwdChecks.length ? '✓' : '○'} 8–16 characters
              </span>
              <span className={`check-item ${pwdChecks.uppercase ? 'ok' : ''}`}>
                {pwdChecks.uppercase ? '✓' : '○'} 1 uppercase letter
              </span>
              <span className={`check-item ${pwdChecks.special ? 'ok' : ''}`}>
                {pwdChecks.special ? '✓' : '○'} 1 special character
              </span>
            </div>
            {fieldErrors.password && <div className="field-error">{fieldErrors.password}</div>}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p style={{ marginTop: '1.15rem', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

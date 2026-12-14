import { KeyRound, LogOut, Store } from 'lucide-react';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { RoleBadge } from './RoleBadge';
import { UpdatePasswordModal } from './UpdatePasswordModal';

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [pwdModalOpen, setPwdModalOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="navbar-inner">
          <div className="nav-left">
            <div className="brand-icon">
              <Store size={20} />
            </div>
            <div>
              <div className="brand-title">StorePulse</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>
                Store Rating Platform
              </div>
            </div>
          </div>

          {user && (
            <div className="nav-right">
              <div className="user-pill" title={user.email}>
                <span className="user-pill-name">{user.name}</span>
                <RoleBadge role={user.role} />
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setPwdModalOpen(true)}
              >
                <KeyRound size={15} />
                <span>Update Password</span>
              </button>

              <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                <LogOut size={15} />
                <span>Log Out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="main-container">{children}</main>

      <UpdatePasswordModal isOpen={pwdModalOpen} onClose={() => setPwdModalOpen(false)} />
    </div>
  );
};

import React from 'react';
import { formatRoleLabel } from '../context/AuthContext';
import { UserRole } from '../types';

export const RoleBadge: React.FC<{ role: UserRole }> = ({ role }) => {
  const cls =
    role === 'SYSTEM_ADMIN'
      ? 'badge badge-admin'
      : role === 'STORE_OWNER'
        ? 'badge badge-owner'
        : 'badge badge-user';

  return <span className={cls}>{formatRoleLabel(role)}</span>;
};

import React from 'react';
import { UserRole } from '../types';

interface Props {
  role: UserRole | string;
}

export const RoleBadge: React.FC<Props> = ({ role }) => {
  let color = '#166534';
  let bg = '#DCFCE7';
  let border = '#BBF7D0';

  switch (role) {
    case 'ADMIN':
      color = '#92400E';
      bg = '#FEF3C7';
      border = '#FDE68A';
      break;
    case 'MANUFACTURER':
      color = '#166534';
      bg = '#DCFCE7';
      border = '#BBF7D0';
      break;
    case 'DISTRIBUTOR':
      color = '#1D4ED8';
      bg = '#DBEAFE';
      border = '#BFDBFE';
      break;
    case 'PHARMACY':
      color = '#0F766E';
      bg = '#E8F3EC';
      border = '#A7F3D0';
      break;
    case 'HOSPITAL':
      color = '#155E75';
      bg = '#E0F2FE';
      border = '#BAE6FD';
      break;
    case 'CONSUMER':
      color = '#6D28D9';
      bg = '#EDE9FE';
      border = '#DDD6FE';
      break;
  }

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 8px',
        borderRadius: '4px',
        fontSize: '0.7rem',
        fontWeight: 700,
        letterSpacing: '0.04em',
        color,
        background: bg,
        border: `1px solid ${border}`,
        textTransform: 'uppercase',
      }}
    >
      {role}
    </span>
  );
};

import React from 'react';
import { UserRole } from '../types';
import { ShieldAlertIcon } from './Icons';

interface Props {
  userRole: UserRole;
  requiredRole: string;
  onNavigateHome: () => void;
  onLogout: () => void;
}

export const AccessDenied: React.FC<Props> = ({
  userRole,
  requiredRole,
  onNavigateHome,
  onLogout,
}) => {
  return (
    <div
      style={{
        minHeight: 'calc(100vh - 140px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 20px',
      }}
    >
      <div
        className="pharma-card"
        style={{
          maxWidth: '500px',
          width: '100%',
          padding: '36px 32px',
          textAlign: 'center',
          borderTop: '4px solid #DC2626',
        }}
      >
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '12px',
            background: 'var(--status-recalled-bg)',
            border: '1px solid var(--status-recalled-border)',
            color: 'var(--status-recalled-text)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 18px',
          }}
        >
          <ShieldAlertIcon size={28} />
        </div>

        <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '8px' }}>
          Access Restricted (403 Forbidden)
        </h1>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.55, marginBottom: '22px' }}>
          Your authenticated institutional role (<strong>{userRole}</strong>) is not authorized to access this supply chain module.
        </p>

        <div
          style={{
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border-color)',
            borderRadius: '8px',
            padding: '14px 16px',
            marginBottom: '24px',
            fontSize: '0.82rem',
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ color: 'var(--text-dim)' }}>Active Role</span>
            <span className="mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>{userRole}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ color: 'var(--text-dim)' }}>Required Role</span>
            <span className="mono" style={{ fontWeight: 700, color: 'var(--status-pending-text)' }}>{requiredRole}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-dim)' }}>Enforcement</span>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>RBAC Policy Guard</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
          <button onClick={onNavigateHome} className="btn btn-primary" style={{ flex: 1 }}>
            Go to Authorized Portal
          </button>
          <button onClick={onLogout} className="btn btn-secondary">
            Switch Account
          </button>
        </div>
      </div>
    </div>
  );
};

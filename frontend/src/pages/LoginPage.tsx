import React, { useState } from 'react';
import { api } from '../services/api';
import { UserSession } from '../types';
import {
  ShieldCheckIcon,
  LockIcon,
  AlertTriangleIcon,
  CloseIcon,
  SearchIcon,
} from '../components/Icons';

interface Props {
  onLoginSuccess: (session: UserSession) => void;
  onNavigateToVerify: () => void;
  redirectReason?: string | null;
}

const DEMO_ACCOUNTS = [
  { role: 'Regulator (Admin)', email: 'admin@meditrace.org', pass: 'admin123', org: 'National Drug Regulatory Authority' },
  { role: 'Manufacturer', email: 'manufacturer@apexpharma.com', pass: 'mfg123', org: 'Apex Biotech Pharmaceuticals' },
  { role: 'Distributor', email: 'distributor@ghlogistics.com', pass: 'dist123', org: 'Global Health Logistics' },
  { role: 'Pharmacy', email: 'pharmacy@citycare.org', pass: 'pharm123', org: 'City Care Central Pharmacy' },
  { role: 'Hospital', email: 'hospital@stjude.org', pass: 'hosp123', org: 'St. Jude Medical Center' },
];

export const LoginPage: React.FC<Props> = ({
  onLoginSuccess,
  onNavigateToVerify,
  redirectReason,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your institutional email and password.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const session = await api.login(email.trim(), password);
      onLoginSuccess(session);
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed. Verify your institutional credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const fillQuickCredentials = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrorMessage(null);
  };

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 125px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '36px 20px',
      }}
    >
      <div
        className="pharma-card"
        style={{
          maxWidth: '960px',
          width: '100%',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        {/* Left Authority Column */}
        <div
          style={{
            background: 'linear-gradient(155deg, #0F172A 0%, #0F293A 60%, #0D4A47 100%)',
            color: '#F8FAFC',
            padding: '40px 36px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '28px',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '5px 11px',
                borderRadius: '9999px',
                background: 'rgba(13, 148, 136, 0.2)',
                border: '1px solid rgba(94, 234, 212, 0.25)',
                color: '#5EEAD4',
                fontSize: '0.72rem',
                fontWeight: 700,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                marginBottom: '20px',
              }}
            >
              <ShieldCheckIcon size={14} />
              Accredited Partner Gateway
            </div>

            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2, marginBottom: '12px' }}>
              Pharmaceutical Chain of Custody &amp; Compliance
            </h1>
            <p style={{ fontSize: '0.88rem', color: '#CBD5E1', lineHeight: 1.6 }}>
              Authorized access for licensed manufacturers, cold-chain distributors, hospital dispensaries, pharmacies, and national regulatory authorities.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {[
              { title: 'Immutable Provenance Ledger', desc: 'Batch serialization and custody handoffs anchored to MediTraceProvenance.' },
              { title: 'Tamper-Evident Digital Seals', desc: 'HMAC-SHA256 cryptographic batch signing with ISO/IEC 18004 QR matrices.' },
              { title: 'Institutional RBAC & Audit', desc: 'Organization-isolated permissions, token revocation, and PBKDF2 authentication.' },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#F8FAFC' }}>{item.title}</div>
                <div style={{ fontSize: '0.76rem', color: '#94A3B8', marginTop: '2px' }}>{item.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Authentication Form */}
        <div style={{ padding: '40px 36px', background: '#FFFFFF' }}>
          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  background: 'var(--primary-subtle)',
                  border: '1px solid var(--primary-light)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <LockIcon size={18} />
              </div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Institutional Sign In
              </h2>
            </div>
            <p style={{ color: 'var(--text-dim)', fontSize: '0.84rem' }}>
              Sign in with your organization-issued MediTrace credentials.
            </p>
          </div>

          {redirectReason && (
            <div className="alert-banner alert-banner-warning" style={{ marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <LockIcon size={16} />
                <span>{redirectReason}</span>
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="alert-banner alert-banner-error" style={{ marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangleIcon size={16} />
                <span>{errorMessage}</span>
              </div>
              <button
                onClick={() => setErrorMessage(null)}
                style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', display: 'inline-flex' }}
                aria-label="Dismiss error"
              >
                <CloseIcon size={15} />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label className="form-label">Work Email</label>
              <input
                type="email"
                className="input-field"
                placeholder="name@organization.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                <label className="form-label" style={{ marginBottom: 0 }}>Password</label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--primary)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={isLoading}
              style={{ width: '100%', padding: '11px 16px', fontSize: '0.9rem', marginTop: '4px' }}
            >
              {isLoading ? 'Authenticating...' : 'Sign In to Portal'}
            </button>
          </form>

          {/* Discreet Collapsible Sandbox Credentials */}
          <div style={{ marginTop: '22px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
            <button
              type="button"
              onClick={() => setShowDemoAccounts(!showDemoAccounts)}
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-color)',
                borderRadius: '7px',
                padding: '9px 12px',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              <span>Sandbox Evaluation Accounts</span>
              <span>{showDemoAccounts ? 'Hide' : 'Select role'}</span>
            </button>

            {showDemoAccounts && (
              <div
                style={{
                  marginTop: '8px',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  overflow: 'hidden',
                }}
              >
                {DEMO_ACCOUNTS.map((acc, idx) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => fillQuickCredentials(acc.email, acc.pass)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '9px 12px',
                      background: email === acc.email ? 'var(--primary-subtle)' : '#FFFFFF',
                      border: 'none',
                      borderTop: idx > 0 ? '1px solid var(--border-color)' : 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)' }}>{acc.role}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>{acc.org}</div>
                    </div>
                    <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--primary)', fontWeight: 600 }}>
                      Fill
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ marginTop: '18px', textAlign: 'center' }}>
            <button
              type="button"
              onClick={onNavigateToVerify}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '0.8rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <SearchIcon size={14} style={{ color: 'var(--primary)' }} />
              <span>
                Patient or consumer? <strong style={{ color: 'var(--primary)' }}>Verify a medicine without signing in</strong>
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

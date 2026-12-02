import React from 'react';
import { UserSession } from '../types';
import { RoleBadge } from './RoleBadge';
import {
  ShieldCheckIcon,
  SearchIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  LockIcon,
} from './Icons';

interface Props {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  session: UserSession | null;
  onLogout: () => void;
  onOpenLoginModal: () => void;
}

export const Navbar: React.FC<Props> = ({
  activeTab,
  setActiveTab,
  session,
  onLogout,
  onOpenLoginModal,
}) => {
  const isVerify = activeTab === 'verify';
  const isLogin = activeTab === 'login';

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: '#FFFFFF',
        borderBottom: '1px solid var(--border-color)',
        padding: '0 24px',
        height: '64px',
        display: 'flex',
        alignItems: 'center',
        boxShadow: '0 1px 2px rgba(15, 23, 42, 0.03)',
      }}
    >
      <div
        style={{
          maxWidth: '1440px',
          width: '100%',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        {/* Brand Identity */}
        <div
          style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}
          onClick={() => setActiveTab('verify')}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #0F766E 0%, #0D9488 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              boxShadow: '0 2px 6px rgba(13, 148, 136, 0.25)',
            }}
          >
            <ShieldCheckIcon size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.15rem', fontWeight: 800, letterSpacing: '-0.025em', color: 'var(--text-main)' }}>
                Medi<span style={{ color: 'var(--primary)' }}>Trace</span>
              </span>
              <span
                style={{
                  fontSize: '0.65rem',
                  padding: '2px 7px',
                  borderRadius: '4px',
                  background: '#F0FDFA',
                  color: '#0F766E',
                  border: '1px solid #CCFBF1',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                }}
              >
                DSCSA / GMP
              </span>
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', lineHeight: 1.2 }}>
              Pharmaceutical Provenance Network
            </div>
          </div>
        </div>

        {/* Center Navigation */}
        <nav style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <button
            onClick={() => setActiveTab('verify')}
            className="btn"
            style={{
              fontSize: '0.84rem',
              padding: '7px 14px',
              background: isVerify ? '#F0FDFA' : 'transparent',
              borderColor: isVerify ? '#99F6E4' : 'transparent',
              color: isVerify ? '#0F766E' : 'var(--text-muted)',
              borderRadius: '7px',
              fontWeight: isVerify ? 700 : 600,
            }}
          >
            <SearchIcon size={15} />
            Verify Medicine
          </button>

          {session && (
            <button
              onClick={() => setActiveTab(session.user.role.toLowerCase())}
              className="btn"
              style={{
                fontSize: '0.84rem',
                padding: '7px 14px',
                background: !isVerify && !isLogin ? '#F0FDFA' : 'transparent',
                borderColor: !isVerify && !isLogin ? '#99F6E4' : 'transparent',
                color: !isVerify && !isLogin ? '#0F766E' : 'var(--text-muted)',
                borderRadius: '7px',
                fontWeight: !isVerify && !isLogin ? 700 : 600,
              }}
            >
              <LayoutDashboardIcon size={15} />
              Operations Portal
            </button>
          )}
        </nav>

        {/* Right Session Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {session ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '5px 10px 5px 12px',
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                }}
              >
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)', lineHeight: 1.2 }}>
                    {session.user.name}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', lineHeight: 1.2 }}>
                    {session.user.organizationName}
                  </div>
                </div>
                <RoleBadge role={session.user.role} />
              </div>

              <button
                onClick={onLogout}
                className="btn btn-secondary"
                style={{ fontSize: '0.8rem', padding: '7px 12px' }}
                title="Sign out of institutional portal"
              >
                <LogOutIcon size={15} />
                Sign Out
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenLoginModal}
              className="btn btn-primary"
              style={{ fontSize: '0.84rem', padding: '8px 16px' }}
            >
              <LockIcon size={15} />
              Institutional Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

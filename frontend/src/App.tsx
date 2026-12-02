import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { PublicVerifyPage } from './pages/PublicVerifyPage';
import { ManufacturerPage } from './pages/ManufacturerPage';
import { DistributorPage } from './pages/DistributorPage';
import { PharmacyPage } from './pages/PharmacyPage';
import { HospitalPage } from './pages/HospitalPage';
import { AdminPage } from './pages/AdminPage';
import { LoginPage } from './pages/LoginPage';
import { AccessDenied } from './components/AccessDenied';
import { LockIcon, CloseIcon } from './components/Icons';
import { UserSession, UserRole } from './types';
import { api } from './services/api';

const ROLE_DASHBOARD_MAP: Record<UserRole, string> = {
  ADMIN: 'admin',
  MANUFACTURER: 'manufacturer',
  DISTRIBUTOR: 'distributor',
  PHARMACY: 'pharmacy',
  HOSPITAL: 'hospital',
  CONSUMER: 'verify',
};

const ROUTE_REQUIRED_ROLES: Record<string, UserRole[]> = {
  admin: ['ADMIN'],
  manufacturer: ['MANUFACTURER'],
  distributor: ['DISTRIBUTOR'],
  pharmacy: ['PHARMACY', 'HOSPITAL'],
  hospital: ['HOSPITAL', 'PHARMACY'],
};

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('verify');
  const [session, setSession] = useState<UserSession | null>(null);
  const [redirectReason, setRedirectReason] = useState<string | null>(null);
  const [urlBatchId, setUrlBatchId] = useState<string | undefined>(undefined);
  const [globalNotice, setGlobalNotice] = useState<string | null>(null);

  const getRouteFromLocation = useCallback((): string => {
    const segments = window.location.pathname.replace(/^\/+/, '').split('/');
    const path = segments[0]?.toLowerCase() || '';
    if (['admin', 'manufacturer', 'distributor', 'pharmacy', 'hospital', 'login', 'verify'].includes(path)) {
      return path;
    }
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam && ['admin', 'manufacturer', 'distributor', 'pharmacy', 'hospital', 'login', 'verify'].includes(tabParam)) {
      return tabParam;
    }
    return 'verify';
  }, []);

  const navigateTo = (tab: string, reason?: string) => {
    setActiveTab(tab);
    setRedirectReason(reason || null);
    const newPath = tab === 'verify' ? '/' : `/${tab}`;
    try {
      window.history.pushState({}, '', newPath);
    } catch {
      // Fallback in restricted environments
    }
  };

  useEffect(() => {
    const initialRoute = getRouteFromLocation();
    const segments = window.location.pathname.replace(/^\/+/, '').split('/');
    const params = new URLSearchParams(window.location.search);
    const queryVerify = params.get('verify') || params.get('batch');

    if (segments[0]?.toLowerCase() === 'verify' && segments[1]) {
      setUrlBatchId(segments[1].toUpperCase());
      setActiveTab('verify');
    } else if (queryVerify) {
      setUrlBatchId(queryVerify.toUpperCase());
      setActiveTab('verify');
    } else {
      setActiveTab(initialRoute);
    }

    const saved = localStorage.getItem('meditrace_session');
    if (saved) {
      try {
        const parsed: UserSession = JSON.parse(saved);
        setSession(parsed);

        api.getCurrentUser(parsed.token).catch(() => {
          localStorage.removeItem('meditrace_session');
          setSession(null);
          setGlobalNotice('Your previous session has expired or was revoked. Please sign in again.');
        });
      } catch {
        localStorage.removeItem('meditrace_session');
      }
    }

    const handlePopState = () => {
      const route = getRouteFromLocation();
      const segs = window.location.pathname.replace(/^\/+/, '').split('/');
      if (segs[0]?.toLowerCase() === 'verify' && segs[1]) {
        setUrlBatchId(segs[1].toUpperCase());
      }
      setActiveTab(route);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [getRouteFromLocation]);

  const handleLoginSuccess = (newSession: UserSession) => {
    setSession(newSession);
    localStorage.setItem('meditrace_session', JSON.stringify(newSession));
    setRedirectReason(null);
    setGlobalNotice(null);

    const targetDashboard = ROLE_DASHBOARD_MAP[newSession.user.role] || 'verify';
    navigateTo(targetDashboard);
  };

  const handleLogout = async () => {
    if (session?.token) {
      await api.logout(session.token).catch(() => {});
    }
    setSession(null);
    localStorage.removeItem('meditrace_session');
    navigateTo('login');
  };

  const renderCurrentView = () => {
    if (activeTab === 'verify') {
      return <PublicVerifyPage initialBatchId={urlBatchId} />;
    }

    if (activeTab === 'login') {
      if (session) {
        const userPortal = ROLE_DASHBOARD_MAP[session.user.role] || 'verify';
        return (
          <div style={{ maxWidth: '480px', margin: '80px auto', textAlign: 'center', padding: '36px' }} className="pharma-card">
            <h2 style={{ fontSize: '1.25rem', marginBottom: '8px' }}>Active Session Detected</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
              Signed in as <strong>{session.user.name}</strong> ({session.user.role}).
            </p>
            <button onClick={() => navigateTo(userPortal)} className="btn btn-primary">
              Continue to {session.user.role} Portal
            </button>
          </div>
        );
      }
      return (
        <LoginPage
          onLoginSuccess={handleLoginSuccess}
          onNavigateToVerify={() => navigateTo('verify')}
          redirectReason={redirectReason}
        />
      );
    }

    const requiredRoles = ROUTE_REQUIRED_ROLES[activeTab];

    if (!session) {
      if (activeTab === 'manufacturer') {
        return <ManufacturerPage session={null} onOpenLogin={() => navigateTo('login')} />;
      }
      if (activeTab === 'hospital') {
        return <HospitalPage session={null} onOpenLogin={() => navigateTo('login')} />;
      }
      return (
        <LoginPage
          onLoginSuccess={handleLoginSuccess}
          onNavigateToVerify={() => navigateTo('verify')}
          redirectReason={`Institutional authentication is required to access the ${activeTab.toUpperCase()} portal.`}
        />
      );
    }

    if (requiredRoles && !requiredRoles.includes(session.user.role)) {
      const authorizedPortal = ROLE_DASHBOARD_MAP[session.user.role] || 'verify';
      return (
        <AccessDenied
          userRole={session.user.role}
          requiredRole={requiredRoles.join(' or ')}
          onNavigateHome={() => navigateTo(authorizedPortal)}
          onLogout={handleLogout}
        />
      );
    }

    switch (activeTab) {
      case 'admin':
        return <AdminPage session={session} onOpenLogin={() => navigateTo('login')} />;
      case 'manufacturer':
        return <ManufacturerPage session={session} onOpenLogin={() => navigateTo('login')} />;
      case 'distributor':
        return <DistributorPage session={session} onOpenLogin={() => navigateTo('login')} />;
      case 'pharmacy':
        return <PharmacyPage session={session} onOpenLogin={() => navigateTo('login')} />;
      case 'hospital':
        return <HospitalPage session={session} onOpenLogin={() => navigateTo('login')} />;
      default:
        return <PublicVerifyPage initialBatchId={urlBatchId} />;
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)' }}>
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => navigateTo(tab)}
        session={session}
        onLogout={handleLogout}
        onOpenLoginModal={() => navigateTo('login')}
      />

      {globalNotice && (
        <div
          style={{
            background: 'var(--status-recalled-bg)',
            borderBottom: '1px solid var(--status-recalled-border)',
            padding: '10px 24px',
            color: 'var(--status-recalled-text)',
            fontSize: '0.84rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            fontWeight: 500,
          }}
        >
          <LockIcon size={15} />
          <span>{globalNotice}</span>
          <button
            onClick={() => setGlobalNotice(null)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--status-recalled-text)',
              cursor: 'pointer',
              display: 'inline-flex',
              padding: '2px',
            }}
            aria-label="Dismiss notice"
          >
            <CloseIcon size={15} />
          </button>
        </div>
      )}

      <main style={{ flex: 1 }}>{renderCurrentView()}</main>

      <footer
        style={{
          borderTop: '1px solid var(--border-color)',
          background: '#FFFFFF',
          padding: '18px 24px',
        }}
      >
        <div
          style={{
            maxWidth: '1440px',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            fontSize: '0.78rem',
            color: 'var(--text-dim)',
          }}
        >
          <div>
            <strong style={{ color: 'var(--text-secondary)' }}>MediTrace</strong> &middot; Decentralized Pharmaceutical Provenance &amp; Cold-Chain Compliance
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <span>DSCSA / EU-FMD Traceability</span>
            <span>HMAC-SHA256 Digital Seals</span>
            <span>Chain ID 31337</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { HomeScreen, ScanHistoryItem } from './components/HomeScreen';
import { Scanner } from './components/Scanner';
import { MedicineCard, VerificationResultData } from './components/MedicineCard';
import { NetworkSettingsModal } from './components/NetworkSettingsModal';

type AppView = 'home' | 'scanner' | 'result';

export const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [scannedData, setScannedData] = useState<VerificationResultData | null>(null);
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const [apiBaseUrl, setApiBaseUrl] = useState<string>(() => {
    return localStorage.getItem('meditrace_api_url') || '/api';
  });

  const [scanHistory, setScanHistory] = useState<ScanHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('meditrace_scan_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const saveScanHistory = (newItem: ScanHistoryItem) => {
    setScanHistory((prev) => {
      const filtered = prev.filter((item) => item.batchId !== newItem.batchId);
      const updated = [newItem, ...filtered].slice(0, 15);
      try {
        localStorage.setItem('meditrace_scan_history', JSON.stringify(updated));
      } catch (e) {
        console.warn('Could not save scan history to localStorage', e);
      }
      return updated;
    });
  };

  const clearScanHistory = () => {
    setScanHistory([]);
    try {
      localStorage.removeItem('meditrace_scan_history');
    } catch (e) {
      console.warn('Could not clear scan history in localStorage', e);
    }
  };

  const handleSaveApiUrl = (newUrl: string) => {
    setApiBaseUrl(newUrl);
    try {
      localStorage.setItem('meditrace_api_url', newUrl);
    } catch (e) {
      console.warn('Could not save API URL to localStorage', e);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const batch = params.get('batch') || params.get('verify');
    if (batch) {
      handleVerifyBatch(batch.trim().toUpperCase());
    }
  }, []);

  const handleVerifyBatch = async (batchId: string) => {
    setLoading(true);
    setCurrentView('result');

    try {
      const cleanBase = apiBaseUrl.replace(/\/+$/, '');
      const primaryUrl = cleanBase.endsWith('/api')
        ? `${cleanBase}/public/verify/${encodeURIComponent(batchId)}`
        : `${cleanBase}/api/public/verify/${encodeURIComponent(batchId)}`;

      let res = await fetch(primaryUrl).catch(() => null);

      if (!res || !res.ok) {
        const aliasUrl = cleanBase.endsWith('/api')
          ? `${cleanBase}/verify/${encodeURIComponent(batchId)}`
          : `${cleanBase}/api/verify/${encodeURIComponent(batchId)}`;
        const aliasRes = await fetch(aliasUrl).catch(() => null);
        if (aliasRes) {
          res = aliasRes;
        }
      }

      if (!res) {
        setScannedData({
          verified: false,
          batchId,
          isConnectionError: true,
          errorMessage: `Cannot reach MediTrace backend at ${cleanBase}. Ensure backend is running.`,
        });
        return;
      }

      if (res.status === 404) {
        const errJson = await res.json().catch(() => ({}));
        setScannedData({
          verified: false,
          batchId,
          isNotFound: true,
          errorMessage:
            errJson.error ||
            `Batch '${batchId}' is not registered in the MediTrace blockchain provenance registry.`,
        });
        saveScanHistory({
          batchId,
          drugName: 'Unregistered Product',
          status: 'UNREGISTERED',
          verified: false,
          timestamp: new Date().toISOString(),
        });
        return;
      }

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Verification failed with HTTP ${res.status}`);
      }

      const json = await res.json();
      setScannedData(json);

      saveScanHistory({
        batchId: json.batchId || batchId,
        drugName: json.drugName || 'Verified Pharmaceutical',
        status: json.status || (json.isRecalled ? 'RECALLED' : json.isExpired ? 'EXPIRED' : 'VERIFIED'),
        isRecalled: json.isRecalled,
        isExpired: json.isExpired,
        verified: json.verified,
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      setScannedData({
        verified: false,
        batchId,
        isConnectionError: true,
        errorMessage: err.message || 'An unexpected error occurred during verification.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectHistoryItem = (item: ScanHistoryItem) => {
    handleVerifyBatch(item.batchId);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>
      {/* Clean Clinical Mobile Top Bar */}
      <nav
        style={{
          padding: '12px 16px',
          borderBottom: '1px solid var(--border)',
          background: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.03)',
        }}
      >
        <div
          onClick={() => setCurrentView('home')}
          style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
        >
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #0F766E 0%, #0D9488 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
            }}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <span style={{ fontWeight: 800, fontSize: '1rem', letterSpacing: '-0.02em', color: 'var(--text-main)' }}>
            Medi<span style={{ color: 'var(--primary)' }}>Trace</span>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              fontSize: '0.66rem',
              padding: '3px 8px',
              borderRadius: '9999px',
              background: '#F0FDFA',
              border: '1px solid #CCFBF1',
              color: '#0F766E',
              fontWeight: 700,
              letterSpacing: '0.04em',
            }}
          >
            PUBLIC VERIFY
          </span>

          <button
            onClick={() => setShowSettings(true)}
            title="Network & Host Settings"
            style={{
              background: 'var(--subtle-bg)',
              border: '1px solid var(--border)',
              borderRadius: '7px',
              color: 'var(--text-muted)',
              padding: '5px 8px',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Host
          </button>
        </div>
      </nav>

      <main style={{ flex: 1, paddingBottom: '32px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '64px 20px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                border: '3px solid var(--border)',
                borderTopColor: 'var(--primary)',
                borderRadius: '50%',
                margin: '0 auto 16px',
                animation: 'spin 0.9s linear infinite',
              }}
            />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Verifying Provenance Record...
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-dim)', marginTop: '6px' }}>
              Checking blockchain ledger &amp; recall registry
            </p>
          </div>
        ) : currentView === 'scanner' ? (
          <Scanner
            onScan={(batchId) => handleVerifyBatch(batchId)}
            onCancel={() => setCurrentView('home')}
            loading={loading}
          />
        ) : currentView === 'result' && scannedData ? (
          <MedicineCard
            data={scannedData}
            onReset={() => setCurrentView('scanner')}
            onBackToHome={() => setCurrentView('home')}
          />
        ) : (
          <HomeScreen
            onStartScan={() => setCurrentView('scanner')}
            onManualVerify={(batchId) => handleVerifyBatch(batchId)}
            onSelectHistoryItem={handleSelectHistoryItem}
            scanHistory={scanHistory}
            onClearHistory={clearScanHistory}
            onOpenSettings={() => setShowSettings(true)}
          />
        )}
      </main>

      {showSettings && (
        <NetworkSettingsModal
          currentApiUrl={apiBaseUrl}
          onSave={handleSaveApiUrl}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
};

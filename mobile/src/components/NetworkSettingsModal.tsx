import React, { useState } from 'react';

interface Props {
  currentApiUrl: string;
  onSave: (url: string) => void;
  onClose: () => void;
}

export const NetworkSettingsModal: React.FC<Props> = ({ currentApiUrl, onSave, onClose }) => {
  const [apiUrl, setApiUrl] = useState(currentApiUrl);
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  const testConnection = async () => {
    setTestStatus('testing');
    setStatusMessage('Checking MediTrace backend...');
    try {
      const cleanBase = apiUrl.replace(/\/+$/, '');
      const testUrl = cleanBase.endsWith('/api') ? `${cleanBase}/health` : `${cleanBase}/api/health`;
      const res = await fetch(testUrl);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      setTestStatus('success');
      setStatusMessage(`Connected: ${data.service || 'MediTrace API'} (v${data.version || '1.0'})`);
    } catch (err: any) {
      setTestStatus('failed');
      setStatusMessage(`Connection failed: ${err.message}. Ensure backend is running and reachable.`);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(apiUrl.trim());
    onClose();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '16px',
      }}
    >
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--border)',
          borderRadius: '14px',
          maxWidth: '440px',
          width: '100%',
          padding: '22px',
          boxShadow: '0 20px 40px rgba(15, 23, 42, 0.18)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '1.08rem', fontWeight: 800, color: 'var(--text-main)' }}>API &amp; Network Setup</h2>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-dim)',
              fontSize: '1.1rem',
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '14px', lineHeight: 1.5 }}>
          Configure the backend verification endpoint. For physical mobile device testing on LAN, enter your host IP.
        </p>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '0.72rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>
              Backend API Base URL
            </label>
            <input
              type="text"
              className="mono"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              placeholder="/api or http://192.168.1.50:5000/api"
              style={{
                width: '100%',
                marginTop: '6px',
                padding: '10px 12px',
                borderRadius: '8px',
                background: '#FFFFFF',
                border: '1px solid var(--border)',
                color: 'var(--text-main)',
                fontSize: '0.84rem',
                outline: 'none',
              }}
              required
            />
          </div>

          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginBottom: '6px' }}>Quick Presets</div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setApiUrl('/api')}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  background: 'var(--subtle-bg)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-muted)',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                }}
              >
                /api (Proxy)
              </button>
              <button
                type="button"
                onClick={() => setApiUrl('http://localhost:5000/api')}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  background: 'var(--subtle-bg)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-muted)',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                }}
              >
                localhost:5000
              </button>
            </div>
          </div>

          {testStatus !== 'idle' && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                background: testStatus === 'success' ? '#ECFDF5' : testStatus === 'failed' ? '#FEF2F2' : '#EFF6FF',
                border: `1px solid ${testStatus === 'success' ? '#A7F3D0' : testStatus === 'failed' ? '#FECACA' : '#BFDBFE'}`,
                color: testStatus === 'success' ? '#065F46' : testStatus === 'failed' ? '#991B1B' : '#1E40AF',
              }}
            >
              {statusMessage}
            </div>
          )}

          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
            <button
              type="button"
              onClick={testConnection}
              disabled={testStatus === 'testing'}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                background: 'var(--subtle-bg)',
                border: '1px solid var(--border)',
                color: 'var(--text-main)',
                fontWeight: 600,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              {testStatus === 'testing' ? 'Testing...' : 'Test Connection'}
            </button>
            <button
              type="submit"
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                background: '#0D9488',
                border: 'none',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

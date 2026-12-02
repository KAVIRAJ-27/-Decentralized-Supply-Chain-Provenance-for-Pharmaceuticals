import React, { useState } from 'react';

export interface ScanHistoryItem {
  batchId: string;
  drugName?: string;
  status: string;
  isRecalled?: boolean;
  isExpired?: boolean;
  verified: boolean;
  timestamp: string;
}

interface Props {
  onStartScan: () => void;
  onManualVerify: (batchId: string) => void;
  onSelectHistoryItem: (item: ScanHistoryItem) => void;
  scanHistory: ScanHistoryItem[];
  onClearHistory: () => void;
  onOpenSettings: () => void;
}

export const HomeScreen: React.FC<Props> = ({
  onStartScan,
  onManualVerify,
  onSelectHistoryItem,
  scanHistory,
  onClearHistory,
  onOpenSettings,
}) => {
  const [manualCode, setManualCode] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);

  const BATCH_ID_REGEX = /^MED-\d{8}-[A-Z0-9]{4,8}$/;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);
    const cleaned = manualCode.trim().toUpperCase();

    if (!cleaned) {
      setManualError('Please enter a Batch ID');
      return;
    }

    if (!BATCH_ID_REGEX.test(cleaned)) {
      setManualError('Invalid format. Expected MED-YYYYMMDD-XXXXX (e.g. MED-20261015-A8F2K)');
      return;
    }

    onManualVerify(cleaned);
  };

  return (
    <div style={{ maxWidth: '480px', margin: '0 auto', padding: '16px' }}>
      {/* Hero Verification Card */}
      <div
        style={{
          background: 'linear-gradient(155deg, #0F172A 0%, #0F293A 65%, #0D4A47 100%)',
          borderRadius: '16px',
          padding: '24px 20px',
          textAlign: 'center',
          marginBottom: '16px',
          color: '#FFFFFF',
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.14)',
        }}
      >
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: 'rgba(13, 148, 136, 0.25)',
            border: '1px solid rgba(94, 234, 212, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 12px',
            color: '#5EEAD4',
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect width="5" height="5" x="3" y="3" rx="1" />
            <rect width="5" height="5" x="16" y="3" rx="1" />
            <rect width="5" height="5" x="3" y="16" rx="1" />
            <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
            <path d="M12 7v3a2 2 0 0 1-2 2H7" />
          </svg>
        </div>
        <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.02em' }}>
          Verify Medicine Authenticity
        </h1>
        <p style={{ fontSize: '0.82rem', color: '#CBD5E1', marginTop: '6px', lineHeight: 1.45 }}>
          Scan the GMP packaging QR code to inspect blockchain provenance, expiry, and recall status.
        </p>

        <button
          onClick={onStartScan}
          style={{
            marginTop: '18px',
            width: '100%',
            padding: '13px 18px',
            borderRadius: '10px',
            background: '#0D9488',
            border: 'none',
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: '0.94rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            boxShadow: '0 4px 12px rgba(13, 148, 136, 0.35)',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
            <circle cx="12" cy="13" r="3" />
          </svg>
          Scan Packaging QR Code
        </button>
      </div>

      {/* Manual Batch Lookup Card */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--border)',
          borderRadius: '14px',
          padding: '16px',
          marginBottom: '16px',
          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>Manual Batch Lookup</h2>
          <span className="mono" style={{ fontSize: '0.68rem', color: 'var(--text-dim)' }}>
            MED-YYYYMMDD-XXXXX
          </span>
        </div>

        <form onSubmit={handleManualSubmit}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              className="mono"
              placeholder="e.g. MED-20261015-A8F2K"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase())}
              style={{
                flex: 1,
                padding: '10px 12px',
                borderRadius: '8px',
                background: '#FFFFFF',
                border: manualError ? '1px solid #DC2626' : '1px solid var(--border)',
                color: 'var(--text-main)',
                fontSize: '0.84rem',
                outline: 'none',
              }}
            />
            <button
              type="submit"
              style={{
                padding: '10px 16px',
                borderRadius: '8px',
                background: '#0D9488',
                border: 'none',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              Verify
            </button>
          </div>
          {manualError && <div style={{ fontSize: '0.75rem', color: '#DC2626', marginTop: '6px' }}>{manualError}</div>}
        </form>
      </div>

      {/* Regulatory Safety Notice */}
      <div
        style={{
          background: '#EFF6FF',
          border: '1px solid #BFDBFE',
          borderRadius: '12px',
          padding: '12px 14px',
          marginBottom: '16px',
          fontSize: '0.78rem',
          color: '#1E3A8A',
          lineHeight: 1.5,
        }}
      >
        <div style={{ fontWeight: 700, marginBottom: '3px' }}>Patient Safety Notice</div>
        Verification confirms digitally recorded blockchain provenance, cold-chain custody, and recall status. Always inspect physical holographic seals before use.
      </div>

      {/* Recent Scan History */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--border)',
          borderRadius: '14px',
          padding: '16px',
          marginBottom: '16px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>
            Recent Scans ({scanHistory.length})
          </h2>
          {scanHistory.length > 0 && (
            <button
              onClick={onClearHistory}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-dim)',
                fontSize: '0.74rem',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Clear
            </button>
          )}
        </div>

        {scanHistory.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '14px', color: 'var(--text-dim)', fontSize: '0.8rem' }}>
            No recent scans on this device.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {scanHistory.map((item, idx) => (
              <div
                key={idx}
                onClick={() => onSelectHistoryItem(item)}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: '9px',
                  background: 'var(--subtle-bg)',
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                }}
              >
                <div>
                  <div className="mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary)' }}>
                    {item.batchId}
                  </div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px' }}>
                    {item.drugName || 'Verified Pharmaceutical'}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span
                    style={{
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '9999px',
                      background: item.isRecalled || !item.verified ? '#FEF2F2' : item.isExpired ? '#FFFBEB' : '#ECFDF5',
                      color: item.isRecalled || !item.verified ? '#991B1B' : item.isExpired ? '#92400E' : '#065F46',
                      border: `1px solid ${item.isRecalled || !item.verified ? '#FECACA' : item.isExpired ? '#FDE68A' : '#A7F3D0'}`,
                    }}
                  >
                    {item.isRecalled ? 'RECALLED' : item.isExpired ? 'EXPIRED' : !item.verified ? 'UNREGISTERED' : 'VERIFIED'}
                  </span>
                  <div className="mono" style={{ fontSize: '0.68rem', color: 'var(--text-dim)', marginTop: '4px' }}>
                    {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reference Test Scenarios */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--border)',
          borderRadius: '14px',
          padding: '14px 16px',
          marginBottom: '14px',
        }}
      >
        <div style={{ fontSize: '0.74rem', color: 'var(--text-dim)', fontWeight: 700, marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
          Reference Sample Lookups
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <button
            onClick={() => onManualVerify('MED-20261015-A8F2K')}
            style={{
              padding: '8px 10px',
              borderRadius: '8px',
              background: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#065F46',
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            Authentic Batch
          </button>
          <button
            onClick={() => onManualVerify('MED-20261015-EXP01')}
            style={{
              padding: '8px 10px',
              borderRadius: '8px',
              background: '#FFFBEB',
              border: '1px solid #FDE68A',
              color: '#92400E',
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            Expired Batch
          </button>
          <button
            onClick={() => onManualVerify('MED-20261015-REC02')}
            style={{
              padding: '8px 10px',
              borderRadius: '8px',
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              color: '#991B1B',
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            Recalled Batch
          </button>
          <button
            onClick={() => onManualVerify('MED-20261015-FAKE9')}
            style={{
              padding: '8px 10px',
              borderRadius: '8px',
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              color: '#991B1B',
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            Unregistered / Fake
          </button>
        </div>
      </div>

      <div style={{ textAlign: 'center', marginTop: '8px' }}>
        <button
          onClick={onOpenSettings}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-dim)',
            fontSize: '0.76rem',
            cursor: 'pointer',
            textDecoration: 'underline',
          }}
        >
          Configure Backend Host / LAN IP
        </button>
      </div>
    </div>
  );
};

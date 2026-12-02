import React from 'react';

export interface VerificationResultData {
  verified: boolean;
  batchId?: string;
  drugName?: string;
  genericName?: string;
  dosage?: string;
  strength?: string;
  packaging?: string;
  status?: string;
  manufacturer?: {
    name: string;
    address: string;
    verified: boolean;
  };
  manufacturingDate?: string;
  expiryDate?: string;
  isExpired?: boolean;
  isRecalled?: boolean;
  recallReason?: string;
  currentHandler?: {
    role: string;
    name: string;
    address: string;
  };
  provenanceHistory?: Array<{
    id: string;
    timestamp: string;
    action: string;
    status: string;
    actorRole: string;
    actorName: string;
    location: string;
    temperatureCelsius?: number;
    notes?: string;
    blockchainTxHash?: string;
  }>;
  blockchainVerification?: {
    onChain: boolean;
    contractAddress: string;
    txHash?: string;
    blockNumber?: number;
    integrityCheck: string;
    onChainStatus?: string;
  };
  scanTelemetry?: {
    suspiciousScanAlert: boolean;
    recentScanCount: number;
    totalScanCount: number;
    message?: string;
  };
  warnings?: string[];
  incompleteRecord?: boolean;
  verifiedAt?: string;
  isNotFound?: boolean;
  isConnectionError?: boolean;
  errorMessage?: string;
}

interface Props {
  data: VerificationResultData;
  onReset: () => void;
  onBackToHome: () => void;
}

export const MedicineCard: React.FC<Props> = ({ data, onReset, onBackToHome }) => {
  if (data.isNotFound) {
    return (
      <div style={{ padding: '16px', maxWidth: '480px', margin: '0 auto' }}>
        <div
          style={{
            background: '#FEF2F2',
            border: '2px solid #EF4444',
            borderRadius: '14px',
            padding: '24px 20px',
            textAlign: 'center',
          }}
        >
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#991B1B' }}>
            UNREGISTERED PHARMACEUTICAL
          </h2>
          <div className="mono" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#B91C1C', margin: '8px 0' }}>
            {data.batchId}
          </div>
          <p style={{ fontSize: '0.84rem', color: '#7F1D1D', lineHeight: 1.5, marginBottom: '16px' }}>
            {data.errorMessage ||
              'This batch identifier is NOT registered in the MediTrace pharmaceutical registry. It may be counterfeit or unapproved.'}
          </p>

          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '10px',
              border: '1px solid #FECACA',
              padding: '12px 14px',
              fontSize: '0.78rem',
              color: '#991B1B',
              textAlign: 'left',
              lineHeight: 1.5,
            }}
          >
            <strong>Required Action:</strong>
            <ul style={{ paddingLeft: '18px', marginTop: '6px' }}>
              <li>Do NOT dispense or consume this product.</li>
              <li>Quarantine the package immediately.</li>
              <li>Report the batch ID to regulatory health authorities.</li>
            </ul>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
            <button
              onClick={onReset}
              style={{
                flex: 1,
                padding: '11px',
                borderRadius: '9px',
                background: '#0D9488',
                border: 'none',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              Scan Another QR
            </button>
            <button
              onClick={onBackToHome}
              style={{
                flex: 1,
                padding: '11px',
                borderRadius: '9px',
                background: '#FFFFFF',
                border: '1px solid var(--border)',
                color: 'var(--text-main)',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (data.isConnectionError) {
    return (
      <div style={{ padding: '16px', maxWidth: '480px', margin: '0 auto' }}>
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid var(--border)',
            borderRadius: '14px',
            padding: '24px 20px',
            textAlign: 'center',
          }}
        >
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)' }}>
            Verification Service Unavailable
          </h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: '10px 0 18px', lineHeight: 1.5 }}>
            {data.errorMessage ||
              'Unable to reach the MediTrace verification network. Check Wi-Fi or host IP configuration.'}
          </p>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={onReset}
              style={{
                flex: 1,
                padding: '11px',
                borderRadius: '9px',
                background: '#0D9488',
                border: 'none',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              Try Again
            </button>
            <button
              onClick={onBackToHome}
              style={{
                flex: 1,
                padding: '11px',
                borderRadius: '9px',
                background: 'var(--subtle-bg)',
                border: '1px solid var(--border)',
                color: 'var(--text-main)',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isRecalled = data.isRecalled;
  const isExpired = data.isExpired;
  const isSuspiciousVelocity = data.scanTelemetry?.suspiciousScanAlert;
  const hasIncompleteHistory = data.incompleteRecord;

  return (
    <div style={{ padding: '16px', maxWidth: '480px', margin: '0 auto' }}>
      {isRecalled && (
        <div
          style={{
            background: '#FEF2F2',
            border: '2px solid #EF4444',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '14px',
            textAlign: 'center',
          }}
        >
          <div style={{ fontWeight: 800, color: '#991B1B', fontSize: '1rem' }}>
            CRITICAL REGULATORY RECALL
          </div>
          <div style={{ fontSize: '0.82rem', color: '#7F1D1D', marginTop: '4px', fontWeight: 600 }}>
            {data.recallReason || 'Emergency Recall: Do not dispense or consume this batch.'}
          </div>
        </div>
      )}

      {isExpired && !isRecalled && (
        <div
          style={{
            background: '#FFFBEB',
            border: '2px solid #F59E0B',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '14px',
            textAlign: 'center',
          }}
        >
          <div style={{ fontWeight: 800, color: '#92400E', fontSize: '0.98rem' }}>
            EXPIRED PHARMACEUTICAL BATCH
          </div>
          <div style={{ fontSize: '0.82rem', color: '#78350F', marginTop: '4px' }}>
            Expired on {data.expiryDate ? new Date(data.expiryDate).toLocaleDateString() : 'past date'}. Do not dispense.
          </div>
        </div>
      )}

      {!isRecalled && !isExpired && (
        <div
          style={{
            background: '#ECFDF5',
            border: '1px solid #A7F3D0',
            borderRadius: '12px',
            padding: '14px 16px',
            marginBottom: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontWeight: 900,
              flexShrink: 0,
            }}
          >
            ✓
          </div>
          <div>
            <div style={{ fontWeight: 800, color: '#065F46', fontSize: '0.96rem' }}>
              Authentic Record Verified
            </div>
            <div style={{ fontSize: '0.75rem', color: '#047857', marginTop: '1px' }}>
              Registered on MediTrace provenance ledger
            </div>
          </div>
        </div>
      )}

      {isSuspiciousVelocity && (
        <div
          style={{
            background: '#FFFBEB',
            border: '1px solid #FDE68A',
            borderRadius: '10px',
            padding: '12px 14px',
            marginBottom: '14px',
            color: '#92400E',
            fontSize: '0.8rem',
          }}
        >
          <strong>High Scan Velocity ({data.scanTelemetry?.recentScanCount} scans in 5 mins):</strong> Inspect physical holographic seals for label cloning.
        </div>
      )}

      {hasIncompleteHistory && (
        <div
          style={{
            background: '#EFF6FF',
            border: '1px solid #BFDBFE',
            borderRadius: '10px',
            padding: '12px 14px',
            marginBottom: '14px',
            color: '#1E40AF',
            fontSize: '0.8rem',
          }}
        >
          <strong>Incomplete Provenance Record:</strong> Intermediate custody milestones are partially recorded.
        </div>
      )}

      {/* Main Medicine Details */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--border)',
          borderRadius: '14px',
          padding: '18px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
          <div>
            <div className="mono" style={{ fontSize: '0.82rem', color: 'var(--primary)', fontWeight: 700 }}>
              {data.batchId}
            </div>
            <h2 style={{ fontSize: '1.25rem', color: 'var(--text-main)', marginTop: '3px', fontWeight: 800 }}>
              {data.drugName}
            </h2>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {data.genericName} &middot; <strong style={{ color: 'var(--text-main)' }}>{data.dosage}</strong>
            </div>
          </div>
          <span
            style={{
              fontSize: '0.68rem',
              fontWeight: 700,
              padding: '3px 9px',
              borderRadius: '9999px',
              background: isRecalled ? '#FEF2F2' : isExpired ? '#FFFBEB' : '#ECFDF5',
              color: isRecalled ? '#991B1B' : isExpired ? '#92400E' : '#065F46',
              border: `1px solid ${isRecalled ? '#FECACA' : isExpired ? '#FDE68A' : '#A7F3D0'}`,
            }}
          >
            {data.status || 'ACTIVE'}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            margin: '16px 0',
            padding: '14px 0',
            borderTop: '1px solid var(--border)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>Manufacturer</div>
            <div style={{ fontSize: '0.83rem', fontWeight: 600, marginTop: '2px', color: 'var(--text-main)' }}>
              {data.manufacturer?.name || 'Licensed Manufacturer'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>Current Custody</div>
            <div style={{ fontSize: '0.83rem', fontWeight: 600, marginTop: '2px', color: 'var(--text-main)' }}>
              {data.currentHandler?.name || 'Supply Chain Custodian'}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--accent-blue)', fontWeight: 600 }}>
              {data.currentHandler?.role || 'DISTRIBUTOR'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>Mfg Date</div>
            <div className="mono" style={{ fontSize: '0.84rem', fontWeight: 600, marginTop: '2px' }}>
              {data.manufacturingDate ? new Date(data.manufacturingDate).toLocaleDateString() : 'N/A'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>Expiry Date</div>
            <div
              className="mono"
              style={{
                fontSize: '0.84rem',
                fontWeight: 700,
                marginTop: '2px',
                color: isExpired ? '#DC2626' : 'var(--text-main)',
              }}
            >
              {data.expiryDate ? new Date(data.expiryDate).toLocaleDateString() : 'N/A'}
            </div>
          </div>
        </div>

        {/* Blockchain Verification Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#F0FDFA',
            border: '1px solid #CCFBF1',
            borderRadius: '10px',
            padding: '10px 12px',
            marginBottom: '16px',
            fontSize: '0.78rem',
          }}
        >
          <div>
            <span style={{ color: '#0F766E', fontWeight: 700 }}>Ledger Attestation</span>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: '1px' }}>
              {data.blockchainVerification?.onChain ? 'Confirmed on Ethereum Localnet' : 'Standalone Ledger Verified'}
            </div>
          </div>
          <span
            style={{
              padding: '2px 8px',
              borderRadius: '9999px',
              background: '#FFFFFF',
              border: '1px solid #99F6E4',
              color: '#0F766E',
              fontWeight: 700,
              fontSize: '0.68rem',
            }}
          >
            {data.blockchainVerification?.onChain ? 'ON-CHAIN' : 'VERIFIED'}
          </span>
        </div>

        {/* Provenance Trail */}
        <div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '8px' }}>
            Custody Trail ({data.provenanceHistory?.length || 0} Checkpoints)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {data.provenanceHistory?.map((evt, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  background: 'var(--subtle-bg)',
                  border: '1px solid var(--border)',
                  borderRadius: '9px',
                  fontSize: '0.78rem',
                }}
              >
                <div>
                  <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{evt.action.replace(/_/g, ' ')}</span>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {evt.actorName} &middot; {evt.location}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                    {new Date(evt.timestamp).toLocaleDateString()}
                  </div>
                  {evt.temperatureCelsius !== undefined && (
                    <div className="mono" style={{ color: 'var(--accent-blue)', fontSize: '0.72rem', fontWeight: 700 }}>
                      {evt.temperatureCelsius}°C
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
          <button
            onClick={onReset}
            style={{
              flex: 1,
              padding: '11px',
              borderRadius: '9px',
              background: '#0D9488',
              border: 'none',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            Scan Another QR
          </button>
          <button
            onClick={onBackToHome}
            style={{
              flex: 1,
              padding: '11px',
              borderRadius: '9px',
              background: 'var(--subtle-bg)',
              border: '1px solid var(--border)',
              color: 'var(--text-main)',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            Home
          </button>
        </div>
      </div>
    </div>
  );
};

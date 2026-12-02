import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { api } from '../services/api';
import { PublicVerificationResponse } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { Timeline } from '../components/Timeline';
import {
  ShieldCheckIcon,
  ShieldAlertIcon,
  AlertTriangleIcon,
  SearchIcon,
  QrCodeIcon,
  PrinterIcon,
  LinkChainIcon,
  LockIcon,
  CheckCircleIcon,
  ActivityIcon,
} from '../components/Icons';

interface Props {
  initialBatchId?: string;
}

export const PublicVerifyPage: React.FC<Props> = ({ initialBatchId }) => {
  const [batchIdInput, setBatchIdInput] = useState(initialBatchId || 'MED-20261015-A8F2K');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verification, setVerification] = useState<PublicVerificationResponse | null>(null);
  const [qrSvgString, setQrSvgString] = useState<string>('');

  const handleVerify = async (idToVerify?: string) => {
    const id = (idToVerify || batchIdInput).trim().toUpperCase();
    if (!id) return;

    setLoading(true);
    setError(null);
    try {
      const result = await api.verifyBatch(id);
      setVerification(result);

      const canonicalUrl = `${window.location.origin}/?verify=${encodeURIComponent(id)}`;
      QRCode.toString(canonicalUrl, {
        type: 'svg',
        errorCorrectionLevel: 'H',
        margin: 4,
        width: 168,
        color: { dark: '#0F172A', light: '#FFFFFF' },
      })
        .then((svg) => setQrSvgString(svg))
        .catch(() => {});
    } catch (err: any) {
      setError(err.message || 'Verification failed. Batch could not be validated.');
      setVerification(null);
      setQrSvgString('');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialBatchId) {
      setBatchIdInput(initialBatchId);
      handleVerify(initialBatchId);
    } else {
      handleVerify('MED-20261015-A8F2K');
    }
  }, [initialBatchId]);

  const handlePrintLabel = () => {
    if (!verification) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const qrSvg =
      qrSvgString || `<div style="font-family: monospace; font-size: 14px; padding: 20px;">${verification.batchId}</div>`;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>MediTrace Batch Label - ${verification.batchId}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; color: #0F172A; }
            .label-box { border: 2px dashed #0D9488; padding: 24px; max-width: 440px; margin: 0 auto; border-radius: 8px; text-align: center; }
            .header-badge { font-size: 11px; text-transform: uppercase; font-weight: bold; color: #0F766E; letter-spacing: 0.05em; }
            .title { font-size: 18px; font-weight: bold; margin: 6px 0 2px; }
            .qr-wrapper { margin: 12px auto; width: 180px; height: 180px; }
            .batch-id { font-family: monospace; font-size: 15px; font-weight: bold; color: #0F766E; }
            .details { text-align: left; margin-top: 14px; font-size: 13px; line-height: 1.6; border-top: 1px solid #E2E8F0; padding-top: 10px; }
            .url-box { font-family: monospace; font-size: 11px; color: #0284C7; word-break: break-all; margin-top: 4px; }
          </style>
        </head>
        <body>
          <div class="label-box">
            <div class="header-badge">GMP Certified Pharmaceutical Provenance</div>
            <div class="title">${verification.drugName} ${verification.dosage ? `(${verification.dosage})` : ''}</div>
            <div style="font-size: 12px; color: #64748B;">Scan for immutable blockchain audit trail</div>
            <div class="qr-wrapper">${qrSvg}</div>
            <div class="batch-id">${verification.batchId}</div>
            <div class="details">
              <div><strong>Generic (API):</strong> ${verification.genericName}</div>
              <div><strong>Manufacturer:</strong> ${verification.manufacturer.name}</div>
              <div><strong>Mfg Date:</strong> ${new Date(verification.manufacturingDate).toLocaleDateString()}</div>
              <div><strong>Expiry Date:</strong> ${new Date(verification.expiryDate).toLocaleDateString()}</div>
              <div><strong>Status:</strong> ${verification.status}</div>
              <div style="margin-top: 6px;"><strong>Public Verification URL:</strong></div>
              <div class="url-box">${window.location.origin}/?verify=${verification.batchId}</div>
            </div>
          </div>
          <script>window.onload = function() { window.print(); }</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const hasTamperWarning =
    verification?.warnings?.includes('SIGNATURE_TAMPER_DETECTED') ||
    (verification?.cryptographicProof && !verification.cryptographicProof.verified);
  const hasMultiLocationAnomaly = verification?.warnings?.includes('MULTI_LOCATION_SIMULTANEOUS_BURST');
  const isCriticalStop = Boolean(verification?.isRecalled || hasTamperWarning);
  const isWarningState = Boolean(
    verification && !isCriticalStop && (verification.isExpired || verification.scanTelemetry?.suspiciousScanAlert || hasMultiLocationAnomaly)
  );

  return (
    <div>
      {/* Clean Authoritative Search Header */}
      <section
        style={{
          background: '#FFFFFF',
          borderBottom: '1px solid var(--border-color)',
          padding: '36px 24px 32px',
        }}
      >
        <div style={{ maxWidth: '820px', margin: '0 auto', textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '5px 12px',
              borderRadius: '9999px',
              background: 'var(--primary-subtle)',
              border: '1px solid var(--primary-light)',
              color: 'var(--primary-hover)',
              fontSize: '0.75rem',
              fontWeight: 700,
              letterSpacing: '0.03em',
              marginBottom: '14px',
            }}
          >
            <ShieldCheckIcon size={14} />
            Public Pharmaceutical Provenance Verification
          </div>

          <h1 style={{ fontSize: 'clamp(1.65rem, 3.2vw, 2.35rem)', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.18 }}>
            Verify Medicine Authenticity &amp; Cold-Chain History
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.96rem', maxWidth: '620px', margin: '10px auto 0' }}>
            Enter a serialized batch identifier or scan a GMP packaging QR code to inspect custody handoffs, temperature compliance, and recall status without signing in.
          </p>

          {/* Search Bar */}
          <div
            style={{
              margin: '24px auto 0',
              maxWidth: '600px',
              display: 'flex',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
              <SearchIcon
                size={17}
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-faint)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                className="input-field mono"
                placeholder="Enter Batch ID (e.g., MED-20261015-A8F2K)"
                value={batchIdInput}
                onChange={(e) => setBatchIdInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                style={{ paddingLeft: '40px', fontSize: '0.95rem', height: '44px' }}
              />
            </div>
            <button
              className="btn btn-primary"
              onClick={() => handleVerify()}
              disabled={loading}
              style={{ minWidth: '140px', height: '44px', fontSize: '0.9rem' }}
            >
              {loading ? 'Verifying...' : 'Verify Batch'}
            </button>
          </div>

          <div
            style={{
              marginTop: '12px',
              display: 'flex',
              gap: '8px',
              justifyContent: 'center',
              alignItems: 'center',
              flexWrap: 'wrap',
              fontSize: '0.78rem',
              color: 'var(--text-dim)',
            }}
          >
            <span>Reference sample:</span>
            <button
              onClick={() => {
                setBatchIdInput('MED-20261015-A8F2K');
                handleVerify('MED-20261015-A8F2K');
              }}
              className="mono"
              style={{
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                padding: '3px 9px',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--primary-hover)',
                cursor: 'pointer',
              }}
            >
              MED-20261015-A8F2K
            </button>
          </div>
        </div>
      </section>

      {/* Main Results Container */}
      <div style={{ maxWidth: '1160px', margin: '0 auto', padding: '28px 24px 48px' }}>
        {loading && (
          <div
            className="pharma-card"
            style={{
              padding: '48px 24px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                border: '3px solid var(--border-color)',
                borderTopColor: 'var(--primary)',
                animation: 'spin 0.9s linear infinite',
              }}
            />
            <div style={{ fontSize: '0.96rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Verifying cryptographic signature and provenance ledger...
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-dim)' }}>
              Checking smart contract state, digital seal integrity, and regulatory recall registry
            </div>
          </div>
        )}

        {/* Unregistered / Counterfeit Alert */}
        {error && !loading && (
          <div
            className="pharma-card"
            style={{
              padding: '28px',
              border: '1px solid var(--status-recalled-border)',
              background: 'var(--status-recalled-bg)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  background: '#FFFFFF',
                  border: '1px solid var(--status-recalled-border)',
                  color: 'var(--status-recalled-text)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <ShieldAlertIcon size={24} />
              </div>
              <div>
                <h2 style={{ color: 'var(--status-recalled-text)', fontSize: '1.15rem', marginBottom: '6px' }}>
                  Verification Failed — Batch Not Registered
                </h2>
                <p style={{ color: '#7F1D1D', fontSize: '0.9rem', lineHeight: 1.55 }}>{error}</p>
                <div
                  style={{
                    marginTop: '14px',
                    padding: '12px 14px',
                    background: '#FFFFFF',
                    borderRadius: '8px',
                    border: '1px solid var(--status-recalled-border)',
                    fontSize: '0.82rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <strong>Consumer Safety Guidance:</strong> Do not dispense or consume unverified medication. Retain packaging and report the batch identifier to your pharmacy or drug regulatory authority.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Verified Provenance View */}
        {verification && !loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Top Trust Verdict Banner */}
            <div
              className="pharma-card"
              style={{
                padding: '18px 22px',
                borderLeft: `5px solid ${isCriticalStop ? '#DC2626' : isWarningState ? '#D97706' : '#059669'}`,
                background: isCriticalStop
                  ? 'var(--status-recalled-bg)'
                  : isWarningState
                  ? 'var(--status-pending-bg)'
                  : 'var(--status-verified-bg)',
                borderColor: isCriticalStop
                  ? 'var(--status-recalled-border)'
                  : isWarningState
                  ? 'var(--status-pending-border)'
                  : 'var(--status-verified-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '10px',
                    background: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: isCriticalStop ? '#DC2626' : isWarningState ? '#D97706' : '#059669',
                    flexShrink: 0,
                  }}
                >
                  {isCriticalStop ? (
                    <ShieldAlertIcon size={24} />
                  ) : isWarningState ? (
                    <AlertTriangleIcon size={24} />
                  ) : (
                    <CheckCircleIcon size={24} />
                  )}
                </div>
                <div>
                  <div
                    style={{
                      fontSize: '1.05rem',
                      fontWeight: 800,
                      color: isCriticalStop
                        ? 'var(--status-recalled-text)'
                        : isWarningState
                        ? 'var(--status-pending-text)'
                        : 'var(--status-verified-text)',
                    }}
                  >
                    {verification.isRecalled
                      ? 'SAFETY RECALL ACTIVE — DO NOT DISPENSE'
                      : hasTamperWarning
                      ? 'INTEGRITY ALERT — DIGITAL SIGNATURE MISMATCH'
                      : verification.isExpired
                      ? 'EXPIRED BATCH — DO NOT DISPENSE'
                      : 'AUTHENTIC & VERIFIED PHARMACEUTICAL BATCH'}
                  </div>
                  <div
                    style={{
                      fontSize: '0.84rem',
                      color: isCriticalStop
                        ? '#7F1D1D'
                        : isWarningState
                        ? '#78350F'
                        : '#065F46',
                      marginTop: '2px',
                    }}
                  >
                    {verification.isRecalled
                      ? verification.recallReason || 'Critical recall issued by manufacturer or regulatory authority.'
                      : hasTamperWarning
                      ? 'Batch metadata failed cryptographic HMAC-SHA256 verification against manufacturer seal.'
                      : verification.isExpired
                      ? `Shelf life expired on ${new Date(verification.expiryDate).toLocaleDateString()}.`
                      : `Verified against MediTrace provenance ledger for ${verification.manufacturer.name}.`}
                  </div>
                </div>
              </div>

              <StatusBadge status={verification.status} />
            </div>

            {/* Secondary Anomaly / Telemetry Notices */}
            {hasMultiLocationAnomaly && (
              <div className="alert-banner alert-banner-warning" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <AlertTriangleIcon size={18} />
                  <div>
                    <strong>Concurrent Multi-Location Scan Anomaly:</strong> This identifier was queried from multiple distinct IP networks within a short window. Inspect physical holographic packaging seals before dispensing.
                  </div>
                </div>
              </div>
            )}

            {verification.scanTelemetry?.suspiciousScanAlert && !hasMultiLocationAnomaly && (
              <div className="alert-banner alert-banner-warning" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <ActivityIcon size={18} />
                  <div>
                    <strong>Elevated Scan Velocity:</strong>{' '}
                    {verification.scanTelemetry.message ||
                      `${verification.scanTelemetry.recentScanCount} verification scans logged in the past 5 minutes.`}
                  </div>
                </div>
              </div>
            )}

            {verification.incompleteRecord && (
              <div className="alert-banner alert-banner-info" style={{ marginBottom: 0 }}>
                <span>
                  <strong>Provenance Note:</strong> Batch registration is valid, though intermediate transit events have not yet been recorded.
                </span>
              </div>
            )}

            {/* Two-Column Detail Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 2fr) minmax(290px, 1fr)',
                gap: '20px',
                alignItems: 'start',
              }}
              className="verify-grid"
            >
              {/* Left Column: Specifications, Ledger Seal, Timeline */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* Drug Identity & Facts Card */}
                <div className="pharma-card" style={{ padding: '24px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '16px',
                      flexWrap: 'wrap',
                      paddingBottom: '18px',
                      borderBottom: '1px solid var(--border-color)',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        Registered Pharmaceutical Formulation
                      </div>
                      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
                        {verification.drugName}
                      </h2>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '3px' }}>
                        {verification.genericName} &middot;{' '}
                        <strong style={{ color: 'var(--text-main)' }}>{verification.dosage}</strong>
                        {verification.strength && <span> &middot; {verification.strength}</span>}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                        Batch Identifier
                      </div>
                      <div className="mono" style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--primary)', marginTop: '2px' }}>
                        {verification.batchId}
                      </div>
                    </div>
                  </div>

                  {/* Key Facts Grid */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                      gap: '12px',
                      marginTop: '18px',
                    }}
                  >
                    <div style={{ background: 'var(--bg-subtle)', padding: '14px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                        Manufacturer
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)', marginTop: '4px' }}>
                        {verification.manufacturer.name}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--status-verified-text)', fontWeight: 600, marginTop: '3px' }}>
                        Licensed GMP Entity
                      </div>
                    </div>

                    <div style={{ background: 'var(--bg-subtle)', padding: '14px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                        Manufacturing Date
                      </div>
                      <div className="mono" style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-main)', marginTop: '4px' }}>
                        {new Date(verification.manufacturingDate).toLocaleDateString()}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-dim)', marginTop: '3px' }}>
                        Factory Batch Release
                      </div>
                    </div>

                    <div style={{ background: 'var(--bg-subtle)', padding: '14px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                        Expiration Date
                      </div>
                      <div
                        className="mono"
                        style={{
                          fontWeight: 700,
                          fontSize: '0.92rem',
                          marginTop: '4px',
                          color: verification.isExpired ? 'var(--status-recalled-text)' : 'var(--text-main)',
                        }}
                      >
                        {new Date(verification.expiryDate).toLocaleDateString()}
                      </div>
                      <div
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          marginTop: '3px',
                          color: verification.isExpired ? 'var(--status-recalled-text)' : 'var(--status-verified-text)',
                        }}
                      >
                        {verification.isExpired ? 'Expired Batch' : 'Within Shelf Life'}
                      </div>
                    </div>

                    <div style={{ background: 'var(--bg-subtle)', padding: '14px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                        Current Custodian
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)', marginTop: '4px' }}>
                        {verification.currentHandler.name}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--accent-blue)', fontWeight: 600, marginTop: '3px' }}>
                        Role: {verification.currentHandler.role}
                      </div>
                    </div>
                  </div>

                  {/* Cryptographic & Ledger Verification */}
                  <div
                    style={{
                      marginTop: '18px',
                      padding: '16px',
                      borderRadius: '10px',
                      background: 'var(--primary-subtle)',
                      border: '1px solid var(--primary-light)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <LinkChainIcon size={17} style={{ color: 'var(--primary)' }} />
                        <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)' }}>
                          Ledger &amp; Signature Attestation
                        </span>
                        <span className={`badge ${verification.blockchainVerification.onChain ? 'badge-verified' : 'badge-info'}`}>
                          {verification.blockchainVerification.onChain ? 'ON-CHAIN CONFIRMED' : 'LEDGER VERIFIED'}
                        </span>
                      </div>
                      <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        Contract: {verification.blockchainVerification.contractAddress.slice(0, 12)}&hellip;
                        {verification.blockchainVerification.contractAddress.slice(-6)}
                      </span>
                    </div>

                    {verification.blockchainVerification.txHash && (
                      <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '8px', wordBreak: 'break-all' }}>
                        Tx Hash: {verification.blockchainVerification.txHash}
                      </div>
                    )}

                    {verification.cryptographicProof && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          marginTop: '10px',
                          paddingTop: '10px',
                          borderTop: '1px solid rgba(13, 148, 136, 0.18)',
                          fontSize: '0.78rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <LockIcon size={14} style={{ color: verification.cryptographicProof.verified ? '#059669' : '#DC2626' }} />
                        <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>
                          {verification.cryptographicProof.algorithm}
                        </span>
                        <span className={`badge ${verification.cryptographicProof.verified ? 'badge-verified' : 'badge-recalled'}`}>
                          {verification.cryptographicProof.verified ? 'SIGNATURE VALID' : 'TAMPER DETECTED'}
                        </span>
                        <span className="mono" style={{ color: 'var(--text-dim)', marginLeft: 'auto', fontSize: '0.72rem' }}>
                          Key: {verification.cryptographicProof.keyId}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Custody Timeline Card */}
                <div className="pharma-card" style={{ padding: '24px' }}>
                  <div style={{ marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)' }}>
                      Supply Chain Custody &amp; Cold-Chain Journey
                    </h3>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-dim)', marginTop: '3px' }}>
                      Chronological audit trail recorded by accredited supply chain participants.
                    </p>
                  </div>
                  <Timeline events={verification.provenanceHistory} />
                </div>
              </div>

              {/* Right Column: GMP Packaging QR & Verification Telemetry */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div className="pharma-card" style={{ padding: '22px', textAlign: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '12px' }}>
                    <QrCodeIcon size={17} style={{ color: 'var(--primary)' }} />
                    <h3 style={{ fontSize: '0.96rem', fontWeight: 700, color: 'var(--text-main)' }}>
                      GMP Packaging QR Matrix
                    </h3>
                  </div>

                  <div
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '12px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '12px',
                    }}
                  >
                    {qrSvgString ? (
                      <div dangerouslySetInnerHTML={{ __html: qrSvgString }} />
                    ) : (
                      <div style={{ width: '168px', height: '168px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                        Generating QR...
                      </div>
                    )}
                  </div>

                  <div
                    className="mono"
                    style={{
                      fontSize: '0.72rem',
                      background: 'var(--bg-subtle)',
                      padding: '8px 10px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-secondary)',
                      wordBreak: 'break-all',
                      marginBottom: '14px',
                      textAlign: 'left',
                    }}
                  >
                    {window.location.origin}/?verify={verification.batchId}
                  </div>

                  <button className="btn btn-secondary" onClick={handlePrintLabel} style={{ width: '100%' }}>
                    <PrinterIcon size={15} />
                    Print GMP Packaging Label
                  </button>
                </div>

                {/* Telemetry & Audit Summary */}
                <div className="pharma-card" style={{ padding: '20px' }}>
                  <h4 style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '12px' }}>
                    Verification Metadata
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.8rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: 'var(--text-dim)' }}>Custody Checkpoints</span>
                      <strong className="mono">{verification.provenanceHistory?.length || 0}</strong>
                    </div>
                    {verification.scanTelemetry && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                        <span style={{ color: 'var(--text-dim)' }}>Total Public Scans</span>
                        <strong className="mono">{verification.scanTelemetry.totalScanCount}</strong>
                      </div>
                    )}
                    {verification.verifiedAt && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                        <span style={{ color: 'var(--text-dim)' }}>Checked At</span>
                        <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {new Date(verification.verifiedAt).toLocaleTimeString()}
                        </span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ color: 'var(--text-dim)' }}>Privacy Mode</span>
                      <span style={{ color: 'var(--status-verified-text)', fontWeight: 600 }}>Zero-PII Public</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @media (max-width: 860px) {
          .verify-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

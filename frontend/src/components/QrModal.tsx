import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { MedicineBatch } from '../types';
import { api } from '../services/api';
import {
  QrCodeIcon,
  CloseIcon,
  LockIcon,
  CopyIcon,
  DownloadIcon,
  PrinterIcon,
  CheckCircleIcon,
} from './Icons';

interface Props {
  batch: MedicineBatch;
  onClose: () => void;
  token?: string;
}

export const QrModal: React.FC<Props> = ({ batch, onClose, token }) => {
  const [qrSvg, setQrSvg] = useState<string>('');
  const [qrPngUrl, setQrPngUrl] = useState<string>('');
  const [serverLabelHtml, setServerLabelHtml] = useState<string>('');
  const [signatureInfo, setSignatureInfo] = useState<any>(batch.digitalSignature || null);
  const [copySuccess, setCopySuccess] = useState<boolean>(false);

  const verifyUrl = `${window.location.origin}/?verify=${encodeURIComponent(batch.batchId)}`;

  useEffect(() => {
    let isMounted = true;

    QRCode.toString(verifyUrl, {
      type: 'svg',
      errorCorrectionLevel: 'H',
      margin: 4,
      width: 210,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((svg) => {
        if (isMounted) setQrSvg(svg);
      })
      .catch((err) => console.error('Failed to generate client QR SVG', err));

    QRCode.toDataURL(verifyUrl, {
      errorCorrectionLevel: 'H',
      margin: 4,
      width: 600,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((dataUrl) => {
        if (isMounted) setQrPngUrl(dataUrl);
      })
      .catch((err) => console.error('Failed to generate client QR PNG', err));

    let activeToken = token;
    if (!activeToken) {
      try {
        const raw = localStorage.getItem('meditrace_session');
        if (raw) {
          activeToken = JSON.parse(raw).token;
        }
      } catch {}
    }

    if (activeToken) {
      api
        .getBatchQr(activeToken, batch.batchId)
        .then((res) => {
          if (!isMounted) return;
          if (res.qrSvg) setQrSvg(res.qrSvg);
          if (res.qrPngDataUrl) setQrPngUrl(res.qrPngDataUrl);
          if (res.printableLabelHtml) setServerLabelHtml(res.printableLabelHtml);
          if (res.digitalSignature) setSignatureInfo(res.digitalSignature);
        })
        .catch(() => {});
    }

    return () => {
      isMounted = false;
    };
  }, [batch.batchId, verifyUrl, token]);

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }

    if (serverLabelHtml) {
      printWindow.document.write(serverLabelHtml);
      printWindow.document.close();
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>MediTrace Official Batch Label - ${batch.batchId}</title>
          <style>
            @page { size: auto; margin: 10mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 20px; color: #0F172A; }
            .label-box { border: 2px dashed #0D9488; padding: 24px; max-width: 440px; margin: 0 auto; border-radius: 8px; text-align: center; }
            .title { font-size: 18px; font-weight: bold; color: #0F766E; margin-bottom: 4px; }
            .subtitle { font-size: 11px; color: #475569; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 16px; }
            .qr-container { margin: 12px auto; width: 220px; height: 220px; }
            .batch-id { font-family: monospace; font-size: 16px; font-weight: bold; color: #0F766E; margin: 10px 0; }
            .details { text-align: left; margin-top: 14px; font-size: 13px; line-height: 1.6; border-top: 1px solid #E2E8F0; padding-top: 12px; }
            .security-notice { font-size: 10px; color: #64748B; margin-top: 14px; border-top: 1px dashed #CBD5E1; padding-top: 8px; }
          </style>
        </head>
        <body>
          <div class="label-box">
            <div class="title">MediTrace Pharmaceutical Provenance</div>
            <div class="subtitle">Official GMP Certified Product Label</div>
            <div class="qr-container">
              ${qrSvg || `<img src="${qrPngUrl}" width="220" height="220" alt="QR" />`}
            </div>
            <div class="batch-id">${batch.batchId}</div>
            <div class="details">
              <div><strong>Drug:</strong> ${batch.drugName} ${batch.dosage ? `(${batch.dosage})` : ''}</div>
              <div><strong>Manufacturer:</strong> ${batch.manufacturerName}</div>
              <div><strong>Mfg Date:</strong> ${new Date(batch.manufacturingDate).toLocaleDateString()}</div>
              <div><strong>Expiry Date:</strong> ${new Date(batch.expiryDate).toLocaleDateString()}</div>
              <div><strong>Initial Qty:</strong> ${batch.quantity.toLocaleString()} units</div>
              <div><strong>Public Verify:</strong> ${verifyUrl}</div>
              ${
                signatureInfo
                  ? `<div><strong>Signature:</strong> ${signatureInfo.algorithm} (Key: ${signatureInfo.keyId})</div>`
                  : ''
              }
            </div>
            <div class="security-notice">
              Tamper-evident verification. Cryptographically verified against blockchain immutable records.
            </div>
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleDownloadSvg = () => {
    if (!qrSvg) return;
    const blob = new Blob([qrSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MediTrace-QR-${batch.batchId}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    if (!qrPngUrl) return;
    const link = document.createElement('a');
    link.href = qrPngUrl;
    link.download = `MediTrace-QR-${batch.batchId}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyLink = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(verifyUrl);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2500);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-dialog"
        style={{ maxWidth: '470px', textAlign: 'center' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <QrCodeIcon size={20} style={{ color: 'var(--primary)' }} />
            <h3 style={{ fontSize: '1.05rem', margin: 0 }}>GMP Packaging QR Label</h3>
          </div>
          <button onClick={onClose} className="modal-close-btn" aria-label="Close modal">
            <CloseIcon size={18} />
          </button>
        </div>

        {/* ISO/IEC 18004 QR Matrix */}
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '12px',
            padding: '16px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-sm)',
            minWidth: '220px',
            minHeight: '220px',
          }}
        >
          {qrSvg ? (
            <div id={`batch-qr-${batch.batchId}`} style={{ display: 'inline-block' }} dangerouslySetInnerHTML={{ __html: qrSvg }} />
          ) : qrPngUrl ? (
            <img src={qrPngUrl} width="210" height="210" alt={`QR ${batch.batchId}`} />
          ) : (
            <div style={{ padding: '40px', color: 'var(--text-dim)', fontSize: '0.84rem' }}>Generating QR Matrix...</div>
          )}
        </div>

        <div style={{ marginTop: '14px' }}>
          <div className="mono" style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--primary)' }}>
            {batch.batchId}
          </div>
          <div style={{ fontSize: '0.96rem', color: 'var(--text-main)', marginTop: '4px', fontWeight: 700 }}>
            {batch.drugName} {batch.dosage ? `(${batch.dosage})` : ''}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '2px' }}>
            {batch.manufacturerName} &middot; Exp: {new Date(batch.expiryDate).toLocaleDateString()}
          </div>
        </div>

        {signatureInfo && (
          <div
            style={{
              marginTop: '14px',
              padding: '9px 12px',
              background: 'var(--status-verified-bg)',
              borderRadius: '8px',
              border: '1px solid var(--status-verified-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--status-verified-text)', fontWeight: 700 }}>
              <LockIcon size={13} />
              HMAC-SHA256 Signed
            </div>
            <div className="mono" style={{ color: 'var(--status-verified-text)' }}>
              Key: {signatureInfo.keyId || 'Standard'}
            </div>
          </div>
        )}

        <div
          style={{
            marginTop: '12px',
            padding: '10px 12px',
            background: 'var(--bg-subtle)',
            borderRadius: '8px',
            border: '1px solid var(--border-color)',
            textAlign: 'left',
          }}
        >
          <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Canonical Public Verification URL
          </div>
          <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--accent-blue)', wordBreak: 'break-all', marginTop: '3px' }}>
            {verifyUrl}
          </div>
        </div>

        <div style={{ marginTop: '18px', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem' }} onClick={handleCopyLink}>
            {copySuccess ? <CheckCircleIcon size={15} /> : <CopyIcon size={15} />}
            {copySuccess ? 'Copied Link' : 'Copy Link'}
          </button>
          <button className="btn btn-secondary" style={{ fontSize: '0.82rem' }} onClick={handlePrint}>
            <PrinterIcon size={15} />
            Print GMP Label
          </button>
          <button className="btn btn-secondary" style={{ fontSize: '0.82rem' }} onClick={handleDownloadSvg}>
            <DownloadIcon size={15} />
            SVG Vector
          </button>
          <button className="btn btn-secondary" style={{ fontSize: '0.82rem' }} onClick={handleDownloadPng}>
            <DownloadIcon size={15} />
            300-DPI PNG
          </button>
        </div>
      </div>
    </div>
  );
};

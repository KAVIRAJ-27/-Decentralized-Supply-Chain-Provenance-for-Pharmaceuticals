import React from 'react';
import { CustodyEvent } from '../types';
import { RoleBadge } from './RoleBadge';
import { ThermometerIcon, LinkChainIcon } from './Icons';

interface Props {
  events: CustodyEvent[] | any[];
}

export const Timeline: React.FC<Props> = ({ events }) => {
  if (!events || events.length === 0) {
    return <p style={{ color: 'var(--text-dim)', fontSize: '0.88rem' }}>No custody records found.</p>;
  }

  return (
    <div style={{ position: 'relative', paddingLeft: '28px', margin: '12px 0' }}>
      {/* Vertical spine */}
      <div
        style={{
          position: 'absolute',
          left: '8px',
          top: '12px',
          bottom: '12px',
          width: '2px',
          background: 'var(--border-color)',
        }}
      />

      {events.map((evt, idx) => {
        const isRecalled = evt.status === 'RECALLED' || (evt.action && evt.action.includes('RECALL'));
        const isLast = idx === events.length - 1;
        const nodeColor = isRecalled ? '#DC2626' : isLast ? '#0D9488' : '#0284C7';
        const temp = evt.temperatureCelsius;
        const isTempExcursion = temp !== undefined && (temp > 25 || temp < 0);

        return (
          <div key={evt.id || idx} style={{ position: 'relative', marginBottom: idx === events.length - 1 ? 0 : '16px' }}>
            {/* Timeline Node */}
            <div
              style={{
                position: 'absolute',
                left: '-28px',
                top: '14px',
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                background: '#FFFFFF',
                border: `3px solid ${nodeColor}`,
                boxShadow: '0 0 0 3px #F8FAFC',
              }}
            />

            <div
              style={{
                background: '#FFFFFF',
                border: isRecalled ? '1px solid var(--status-recalled-border)' : '1px solid var(--border-color)',
                borderRadius: '10px',
                padding: '14px 16px',
                boxShadow: 'var(--shadow-xs)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      color: isRecalled ? 'var(--status-recalled-text)' : 'var(--text-main)',
                    }}
                  >
                    {(evt.action || evt.status || 'CUSTODY_EVENT').replace(/_/g, ' ')}
                  </span>
                  <RoleBadge role={evt.actorRole} />
                </div>
                <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-dim)' }}>
                  {new Date(evt.timestamp).toLocaleString()}
                </span>
              </div>

              <div
                style={{
                  marginTop: '8px',
                  fontSize: '0.83rem',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '12px',
                  alignItems: 'center',
                }}
              >
                <span>
                  <strong style={{ color: 'var(--text-secondary)' }}>Custodian:</strong> {evt.actorName}
                </span>
                {evt.location && (
                  <span>
                    <strong style={{ color: 'var(--text-secondary)' }}>Facility:</strong> {evt.location}
                  </span>
                )}
                {temp !== undefined && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '2px 8px',
                      borderRadius: '9999px',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      background: isTempExcursion ? 'var(--status-pending-bg)' : 'var(--status-verified-bg)',
                      color: isTempExcursion ? 'var(--status-pending-text)' : 'var(--status-verified-text)',
                      border: `1px solid ${isTempExcursion ? 'var(--status-pending-border)' : 'var(--status-verified-border)'}`,
                    }}
                  >
                    <ThermometerIcon size={12} />
                    {temp}°C
                  </span>
                )}
              </div>

              {evt.notes && (
                <div
                  style={{
                    marginTop: '8px',
                    fontSize: '0.81rem',
                    color: 'var(--text-muted)',
                    background: 'var(--bg-subtle)',
                    padding: '8px 10px',
                    borderRadius: '6px',
                  }}
                >
                  {evt.notes}
                </div>
              )}

              {(evt.blockchainTxHash || evt.txHash) && (
                <div
                  style={{
                    marginTop: '8px',
                    paddingTop: '8px',
                    borderTop: '1px solid var(--border-color)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <LinkChainIcon size={12} style={{ color: 'var(--primary)' }} />
                  <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    Tx: {(evt.blockchainTxHash || evt.txHash).substring(0, 18)}&hellip;
                    {(evt.blockchainTxHash || evt.txHash).slice(-8)}
                  </span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

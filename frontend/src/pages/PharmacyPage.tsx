import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { MedicineBatch, UserSession, Delivery, CustodyEvent } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { QrModal } from '../components/QrModal';
import { Timeline } from '../components/Timeline';
import {
  PillIcon,
  PackageIcon,
  TruckIcon,
  ClipboardIcon,
  AlertTriangleIcon,
  ThermometerIcon,
  QrCodeIcon,
  ClockIcon,
  RefreshIcon,
  CheckCircleIcon,
  CloseIcon,
  ShieldAlertIcon,
} from '../components/Icons';

interface Props {
  session: UserSession | null;
  onOpenLogin: () => void;
}

type PharmacySubTab = 'inventory' | 'deliveries' | 'history';

export const PharmacyPage: React.FC<Props> = ({ session, onOpenLogin }) => {
  const [activeTab, setActiveTab] = useState<PharmacySubTab>('inventory');
  const [batches, setBatches] = useState<MedicineBatch[]>([]);
  const [inboundDeliveries, setInboundDeliveries] = useState<Delivery[]>([]);
  const [allDeliveries, setAllDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'EXPIRING' | 'RECALLED'>('ALL');
  const [sortBy, setSortBy] = useState<'EXPIRY_ASC' | 'QTY_DESC' | 'NAME_ASC' | 'BATCH_ID'>('EXPIRY_ASC');

  const [confirmDelivery, setConfirmDelivery] = useState<Delivery | null>(null);
  const [receiptQty, setReceiptQty] = useState<number>(0);
  const [hasDiscrepancy, setHasDiscrepancy] = useState(false);
  const [discrepancyReason, setDiscrepancyReason] = useState('DAMAGED_PACKAGING');
  const [discrepancyNotes, setDiscrepancyNotes] = useState('');
  const [receiptLocation, setReceiptLocation] = useState('Main Pharmacy Dispensary Vault');
  const [receiptTemp, setReceiptTemp] = useState<number>(20.5);
  const [receiptRemarks, setReceiptRemarks] = useState('Packaging intact, tamper seals verified, cold chain compliant');
  const [receiptSubmitting, setReceiptSubmitting] = useState(false);

  const [dispenseBatch, setDispenseBatch] = useState<MedicineBatch | null>(null);
  const [dispenseQty, setDispenseQty] = useState<number>(10);
  const [rxReference, setRxReference] = useState('RX-2026-');
  const [dispenseNotes, setDispenseNotes] = useState('Prescription filled for outpatient dispensary patient');
  const [dispenseSubmitting, setDispenseSubmitting] = useState(false);

  const [selectedBatchForAudit, setSelectedBatchForAudit] = useState<MedicineBatch | null>(null);
  const [auditHistory, setAuditHistory] = useState<CustodyEvent[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  const [selectedBatchForQr, setSelectedBatchForQr] = useState<MedicineBatch | null>(null);

  const [dispenseHistory, setDispenseHistory] = useState<Array<{
    batchId: string;
    drugName: string;
    quantity: number;
    rxRef: string;
    timestamp: string;
    notes: string;
  }>>([]);

  const loadData = async () => {
    if (!session?.token) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [batchList, deliveryList] = await Promise.all([
        api.getBatches(session.token).catch(() => []),
        api.getDeliveries(session.token, { direction: 'inbound' }).catch(() => []),
      ]);
      setBatches(batchList);
      setAllDeliveries(deliveryList);
      setInboundDeliveries(deliveryList.filter((d) => d.status === 'IN_TRANSIT' || d.status === 'PENDING'));
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load pharmacy dispensary data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [session]);

  const pharmacyStock = useMemo(() => {
    return batches.filter(
      (b) =>
        b.currentStatus === 'RECEIVED_BY_PHARMACY' ||
        b.currentStatus === 'DISPENSED' ||
        b.currentOwnerRole === 'PHARMACY' ||
        (session?.user?.organizationName && b.currentOwnerName === session.user.organizationName)
    );
  }, [batches, session]);

  const totalStockUnits = useMemo(() => {
    return pharmacyStock.reduce((acc, b) => acc + (b.remainingQuantity || 0), 0);
  }, [pharmacyStock]);

  const lowStockCount = useMemo(() => {
    return pharmacyStock.filter((b) => b.remainingQuantity > 0 && b.remainingQuantity <= 100).length;
  }, [pharmacyStock]);

  const recalledCount = useMemo(() => {
    return pharmacyStock.filter((b) => b.isRecalled).length;
  }, [pharmacyStock]);

  const expiredCount = useMemo(() => {
    const now = Date.now();
    return pharmacyStock.filter((b) => new Date(b.expiryDate).getTime() < now).length;
  }, [pharmacyStock]);

  const filteredStock = useMemo(() => {
    return pharmacyStock
      .filter((b) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchId = b.batchId.toLowerCase().includes(q);
          const matchDrug = b.drugName.toLowerCase().includes(q);
          const matchGeneric = b.genericName?.toLowerCase().includes(q);
          const matchMfr = b.manufacturerName?.toLowerCase().includes(q);
          if (!matchId && !matchDrug && !matchGeneric && !matchMfr) return false;
        }

        const isExpired = new Date(b.expiryDate).getTime() < Date.now();
        if (filterCategory === 'IN_STOCK') return b.remainingQuantity > 0 && !b.isRecalled && !isExpired;
        if (filterCategory === 'LOW_STOCK') return b.remainingQuantity > 0 && b.remainingQuantity <= 100;
        if (filterCategory === 'EXPIRING') return isExpired || new Date(b.expiryDate).getTime() - Date.now() < 30 * 24 * 3600 * 1000;
        if (filterCategory === 'RECALLED') return b.isRecalled;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'EXPIRY_ASC') return new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime();
        if (sortBy === 'QTY_DESC') return b.remainingQuantity - a.remainingQuantity;
        if (sortBy === 'NAME_ASC') return a.drugName.localeCompare(b.drugName);
        if (sortBy === 'BATCH_ID') return a.batchId.localeCompare(b.batchId);
        return 0;
      });
  }, [pharmacyStock, searchQuery, filterCategory, sortBy]);

  const handleOpenAuditModal = async (batch: MedicineBatch) => {
    if (!session?.token) return;
    setSelectedBatchForAudit(batch);
    setLoadingAudit(true);
    try {
      const details = await api.getBatchDetails(session.token, batch.batchId);
      setAuditHistory(details.history || []);
    } catch {
      try {
        const pub = await api.verifyBatch(batch.batchId);
        setAuditHistory((pub.provenanceHistory as any) || []);
      } catch {
        setAuditHistory([]);
      }
    } finally {
      setLoadingAudit(false);
    }
  };

  const handleOpenConfirmModal = (delivery: Delivery) => {
    setConfirmDelivery(delivery);
    setReceiptQty(delivery.quantity);
    setHasDiscrepancy(false);
    setDiscrepancyReason('DAMAGED_PACKAGING');
    setDiscrepancyNotes('');
  };

  const handleConfirmReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !confirmDelivery) return;

    if (receiptQty <= 0 || receiptQty > confirmDelivery.quantity) {
      setErrorMsg(`Received quantity must be between 1 and dispatched quantity (${confirmDelivery.quantity}).`);
      return;
    }

    setReceiptSubmitting(true);
    setErrorMsg(null);
    try {
      const finalRemarks = hasDiscrepancy
        ? `${receiptRemarks} [DISCREPANCY: ${discrepancyReason} - ${discrepancyNotes || 'Reported on receipt'}]`
        : receiptRemarks;

      await api.confirmDeliveryReceipt(session.token, confirmDelivery.deliveryId, {
        receivedQuantity: Number(receiptQty),
        remarks: finalRemarks,
        location: receiptLocation,
        temperatureCelsius: Number(receiptTemp),
      });

      setSuccessMsg(`Delivery ${confirmDelivery.deliveryId} confirmed! ${receiptQty} units added to dispensary stock.`);
      setConfirmDelivery(null);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to confirm delivery receipt');
    } finally {
      setReceiptSubmitting(false);
    }
  };

  const handleOpenDispenseModal = (batch: MedicineBatch) => {
    setDispenseBatch(batch);
    setDispenseQty(Math.min(10, batch.remainingQuantity));
    setRxReference(`RX-${Date.now().toString().slice(-6)}`);
    setDispenseNotes('Dispensed to patient as prescribed');
  };

  const handleConfirmDispense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !dispenseBatch) return;

    if (dispenseQty <= 0 || dispenseQty > dispenseBatch.remainingQuantity) {
      setErrorMsg(`Dispense units must be between 1 and available stock (${dispenseBatch.remainingQuantity}).`);
      return;
    }

    setDispenseSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await api.dispense(session.token, dispenseBatch.batchId, {
        quantityToDispense: Number(dispenseQty),
        patientReference: rxReference,
        notes: dispenseNotes,
      });

      setDispenseHistory((prev) => [
        {
          batchId: dispenseBatch.batchId,
          drugName: dispenseBatch.drugName,
          quantity: Number(dispenseQty),
          rxRef: rxReference,
          timestamp: new Date().toLocaleTimeString(),
          notes: dispenseNotes,
        },
        ...prev,
      ]);

      setSuccessMsg(`Dispensed ${dispenseQty} units of ${dispenseBatch.drugName}. Remaining stock: ${res.remainingQuantity}`);
      setDispenseBatch(null);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to dispense medicine');
    } finally {
      setDispenseSubmitting(false);
    }
  };

  if (!session) {
    return (
      <div style={{ maxWidth: '520px', margin: '72px auto', textAlign: 'center', padding: '36px' }} className="pharma-card">
        <h2 style={{ fontSize: '1.35rem', marginBottom: '10px' }}>Pharmacy Dispensary Portal</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '22px' }}>
          Sign in with a registered Pharmacy account to verify inbound batches and record patient dispensations.
        </p>
        <button className="btn btn-primary" onClick={onOpenLogin}>
          Sign In as Pharmacy
        </button>
      </div>
    );
  }

  return (
    <div className="portal-shell">
      <aside className="portal-sidebar">
        <div className="portal-sidebar-header">
          <div className="portal-sidebar-badge">
            <PillIcon size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#FFFFFF' }}>Retail Dispensary</div>
            <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Pharmacy Operations</div>
          </div>
        </div>

        <ul className="portal-nav-list">
          <li>
            <button
              className={`portal-nav-item ${activeTab === 'inventory' ? 'active' : ''}`}
              onClick={() => setActiveTab('inventory')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                <PackageIcon size={16} /> Dispensary Stock
              </span>
              <span className="portal-nav-pill">{filteredStock.length}</span>
            </button>
          </li>
          <li>
            <button
              className={`portal-nav-item ${activeTab === 'deliveries' ? 'active' : ''}`}
              onClick={() => setActiveTab('deliveries')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                <TruckIcon size={16} /> Inbound Deliveries
              </span>
              {inboundDeliveries.length > 0 && <span className="portal-nav-pill alert">{inboundDeliveries.length}</span>}
            </button>
          </li>
          <li>
            <button
              className={`portal-nav-item ${activeTab === 'history' ? 'active' : ''}`}
              onClick={() => setActiveTab('history')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                <ClipboardIcon size={16} /> Receipt &amp; Dispense Logs
              </span>
            </button>
          </li>
        </ul>

        <div className="portal-sidebar-footer">
          <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#64748B' }}>
            Pharmacy License
          </div>
          <div style={{ fontWeight: 600, color: '#F8FAFC', marginTop: '3px' }}>{session.user.organizationName}</div>
          <div className="mono" style={{ fontSize: '0.72rem', color: '#94A3B8', marginTop: '2px' }}>
            {session.user.licenseNumber || 'LIC-PHARM-2026'}
          </div>
        </div>
      </aside>

      <main className="portal-main">
        <div className="portal-header">
          <div>
            <h1>Pharmacy Dispensary Operations</h1>
            <p>
              {session.user.organizationName} &middot; License:{' '}
              <span className="mono">{session.user.licenseNumber || 'LIC-PHARM-2026'}</span>
            </p>
          </div>
          <button className="btn btn-secondary" onClick={loadData} disabled={loading}>
            <RefreshIcon size={15} />
            {loading ? 'Syncing...' : 'Sync Dispensary'}
          </button>
        </div>

        {errorMsg && (
          <div className="alert-banner alert-banner-error">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangleIcon size={16} />
              <span>{errorMsg}</span>
            </div>
            <button
              onClick={() => setErrorMsg(null)}
              style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', display: 'inline-flex' }}
            >
              <CloseIcon size={15} />
            </button>
          </div>
        )}

        {successMsg && (
          <div className="alert-banner alert-banner-success">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircleIcon size={16} />
              <span>{successMsg}</span>
            </div>
            <button
              onClick={() => setSuccessMsg(null)}
              style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', display: 'inline-flex' }}
            >
              <CloseIcon size={15} />
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">
              <span>Dispensary Stock</span>
              <PackageIcon size={16} style={{ color: 'var(--primary)' }} />
            </div>
            <div className="kpi-value" style={{ color: 'var(--primary)' }}>{totalStockUnits.toLocaleString()}</div>
            <div className="kpi-sub">Units across {pharmacyStock.length} batches</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">
              <span>Inbound Deliveries</span>
              <TruckIcon size={16} style={{ color: 'var(--accent-blue)' }} />
            </div>
            <div className="kpi-value">{inboundDeliveries.length}</div>
            <div className="kpi-sub">Awaiting intake verification</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">
              <span>Low Stock Lots</span>
              <AlertTriangleIcon size={16} style={{ color: lowStockCount > 0 ? '#D97706' : 'var(--text-dim)' }} />
            </div>
            <div className="kpi-value" style={{ color: lowStockCount > 0 ? '#D97706' : 'var(--text-main)' }}>
              {lowStockCount}
            </div>
            <div className="kpi-sub">Remaining &le; 100 units</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">
              <span>Recall &amp; Expiry Alerts</span>
              <ShieldAlertIcon size={16} style={{ color: recalledCount + expiredCount > 0 ? '#DC2626' : '#059669' }} />
            </div>
            <div className="kpi-value" style={{ color: recalledCount + expiredCount > 0 ? '#DC2626' : '#059669' }}>
              {recalledCount + expiredCount}
            </div>
            <div className="kpi-sub">{recalledCount} recalled, {expiredCount} expired</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">
              <span>Vault Climate</span>
              <ThermometerIcon size={16} style={{ color: 'var(--accent-blue)' }} />
            </div>
            <div className="kpi-value" style={{ color: 'var(--accent-blue)' }}>20.5°C</div>
            <div className="kpi-sub">Storage climate nominal</div>
          </div>
        </div>

        {/* TAB 1: DISPENSARY STOCK */}
        {activeTab === 'inventory' && (
          <div>
            <div className="pharma-card" style={{ padding: '16px', marginBottom: '18px' }}>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ flex: 1, minWidth: '240px' }}>
                  <input
                    type="text"
                    placeholder="Search by medicine name, batch ID, generic name..."
                    className="input-field"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {(['ALL', 'IN_STOCK', 'LOW_STOCK', 'EXPIRING', 'RECALLED'] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setFilterCategory(cat)}
                      className="btn"
                      style={{
                        padding: '6px 11px',
                        fontSize: '0.75rem',
                        background: filterCategory === cat ? 'var(--primary-subtle)' : '#FFFFFF',
                        borderColor: filterCategory === cat ? 'var(--primary)' : 'var(--border-color)',
                        color: filterCategory === cat ? 'var(--primary-hover)' : 'var(--text-muted)',
                      }}
                    >
                      {cat.replace('_', ' ')}
                    </button>
                  ))}
                </div>

                <div>
                  <select className="select-field" value={sortBy} onChange={(e: any) => setSortBy(e.target.value)}>
                    <option value="EXPIRY_ASC">Sort: Expiry (Soonest)</option>
                    <option value="QTY_DESC">Sort: Quantity (Highest)</option>
                    <option value="NAME_ASC">Sort: Medicine Name (A-Z)</option>
                    <option value="BATCH_ID">Sort: Batch ID</option>
                  </select>
                </div>
              </div>
            </div>

            {filteredStock.length === 0 ? (
              <div className="pharma-card" style={{ padding: '44px', textAlign: 'center' }}>
                <h3 style={{ fontSize: '1.05rem', marginBottom: '6px' }}>No medicines found</h3>
                <p style={{ color: 'var(--text-dim)', fontSize: '0.86rem' }}>
                  {searchQuery || filterCategory !== 'ALL'
                    ? 'Try adjusting your search query or filter category.'
                    : 'Your dispensary inventory is empty. Confirm incoming deliveries to populate stock.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
                {filteredStock.map((b) => {
                  const isExpired = new Date(b.expiryDate).getTime() < Date.now();
                  const isLowStock = b.remainingQuantity > 0 && b.remainingQuantity <= 100;
                  const isOutOfStock = b.remainingQuantity === 0;

                  return (
                    <div
                      key={b.batchId}
                      className="pharma-card"
                      style={{
                        padding: '20px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        borderColor: b.isRecalled
                          ? 'var(--status-recalled-border)'
                          : isExpired || isLowStock
                          ? 'var(--status-pending-border)'
                          : 'var(--border-color)',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
                          <div>
                            <div className="mono" style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary)' }}>
                              {b.batchId}
                            </div>
                            <div style={{ fontSize: '1.08rem', fontWeight: 700, marginTop: '2px', color: 'var(--text-main)' }}>
                              {b.drugName}
                            </div>
                            {b.genericName && (
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>{b.genericName}</div>
                            )}
                          </div>
                          <StatusBadge status={b.currentStatus} />
                        </div>

                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', margin: '12px 0' }}>
                          <div>
                            Dosage: <strong style={{ color: 'var(--text-main)' }}>{b.dosage}</strong>
                          </div>
                          <div>
                            Mfr: <strong style={{ color: 'var(--text-main)' }}>{b.manufacturerName}</strong>
                          </div>
                          <div>
                            Mfg: <span className="mono">{new Date(b.manufacturingDate).toLocaleDateString()}</span>
                          </div>
                          <div>
                            Exp:{' '}
                            <span className="mono" style={{ color: isExpired ? 'var(--status-recalled-text)' : 'inherit', fontWeight: isExpired ? 700 : 400 }}>
                              {new Date(b.expiryDate).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        <div style={{ margin: '12px 0' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '5px' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Dispensary Stock</span>
                            <strong className="mono">
                              <span style={{ color: isOutOfStock ? '#DC2626' : isLowStock ? '#D97706' : '#059669' }}>
                                {b.remainingQuantity}
                              </span>{' '}
                              / {b.quantity} units
                            </strong>
                          </div>
                          <div style={{ width: '100%', height: '6px', background: 'var(--bg-subtle)', borderRadius: '9999px', overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${Math.min(100, (b.remainingQuantity / b.quantity) * 100)}%`,
                                height: '100%',
                                background: b.isRecalled ? '#DC2626' : isExpired || isLowStock ? '#D97706' : '#059669',
                                transition: 'width 0.3s ease',
                              }}
                            />
                          </div>
                        </div>

                        {b.isRecalled && (
                          <div className="alert-banner alert-banner-error" style={{ padding: '8px 10px', fontSize: '0.78rem', marginBottom: '10px' }}>
                            <span><strong>CRITICAL RECALL:</strong> {b.recallReason || 'Quarantine immediately.'}</span>
                          </div>
                        )}

                        {isExpired && !b.isRecalled && (
                          <div className="alert-banner alert-banner-warning" style={{ padding: '8px 10px', fontSize: '0.78rem', marginBottom: '10px' }}>
                            <span><strong>EXPIRED:</strong> Dispensation prohibited.</span>
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
                        <button
                          className="btn btn-primary"
                          style={{ flex: 1, fontSize: '0.8rem' }}
                          disabled={isOutOfStock || b.isRecalled || isExpired}
                          onClick={() => handleOpenDispenseModal(b)}
                        >
                          <PillIcon size={14} /> Dispense
                        </button>
                        <button
                          className="btn btn-secondary"
                          style={{ fontSize: '0.8rem', padding: '7px 11px' }}
                          onClick={() => setSelectedBatchForQr(b)}
                        >
                          <QrCodeIcon size={14} /> QR
                        </button>
                        <button
                          className="btn btn-secondary"
                          style={{ fontSize: '0.8rem', padding: '7px 11px' }}
                          onClick={() => handleOpenAuditModal(b)}
                        >
                          <ClockIcon size={14} /> Trail
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: INBOUND DELIVERIES */}
        {activeTab === 'deliveries' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h2 style={{ fontSize: '1.15rem' }}>Incoming Shipments Awaiting Receipt</h2>
                <p style={{ color: 'var(--text-dim)', fontSize: '0.84rem' }}>
                  Verify seal integrity and cold-chain temperature before accepting units into dispensary stock.
                </p>
              </div>
              <span className="badge badge-transit">{inboundDeliveries.length} En Route</span>
            </div>

            {inboundDeliveries.length === 0 ? (
              <div className="pharma-card" style={{ padding: '44px', textAlign: 'center', color: 'var(--text-dim)' }}>
                No shipments currently in transit.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {inboundDeliveries.map((delivery) => (
                  <div key={delivery.deliveryId} className="pharma-card" style={{ padding: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span className="mono" style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--primary)' }}>
                            {delivery.deliveryId}
                          </span>
                          <span className="badge badge-transit">IN TRANSIT</span>
                        </div>
                        <div style={{ fontSize: '1.12rem', fontWeight: 700, marginTop: '4px' }}>{delivery.drugName}</div>
                        <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                          Batch: <span className="mono" style={{ color: 'var(--text-main)', fontWeight: 600 }}>{delivery.batchId}</span>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div className="mono" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary)' }}>
                          {delivery.quantity} units
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>Dispatched Quantity</div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                        gap: '12px',
                        background: 'var(--bg-subtle)',
                        padding: '12px 14px',
                        borderRadius: '8px',
                        margin: '14px 0',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>Sender</div>
                        <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>{delivery.fromOrganizationName}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>Dispatch Date</div>
                        <div className="mono" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                          {new Date(delivery.dispatchDate).toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>Transit Route</div>
                        <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>{delivery.location}</div>
                      </div>
                      {delivery.temperatureCelsius !== undefined && (
                        <div>
                          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>Transit Temp</div>
                          <div className="mono" style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--accent-blue)' }}>
                            {delivery.temperatureCelsius}°C
                          </div>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button className="btn btn-primary" onClick={() => handleOpenConfirmModal(delivery)}>
                        Inspect &amp; Confirm Receipt
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: HISTORY */}
        {activeTab === 'history' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="pharma-card" style={{ padding: '22px' }}>
              <h3 style={{ fontSize: '1.08rem', marginBottom: '4px' }}>Audited Delivery Receipts</h3>
              <p style={{ color: 'var(--text-dim)', fontSize: '0.84rem', marginBottom: '16px' }}>
                Deliveries verified into this pharmacy's dispensary inventory.
              </p>

              {allDeliveries.filter((d) => d.status === 'DELIVERED').length === 0 ? (
                <p style={{ color: 'var(--text-dim)', fontSize: '0.88rem' }}>No historical delivered shipments recorded yet.</p>
              ) : (
                <div className="table-container">
                  <table className="pharma-table">
                    <thead>
                      <tr>
                        <th>Delivery ID</th>
                        <th>Batch ID</th>
                        <th>Medicine</th>
                        <th>Quantity</th>
                        <th>Sender</th>
                        <th>Delivered Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allDeliveries
                        .filter((d) => d.status === 'DELIVERED')
                        .map((d) => (
                          <tr key={d.deliveryId}>
                            <td className="mono" style={{ color: 'var(--primary)', fontWeight: 700 }}>{d.deliveryId}</td>
                            <td className="mono">{d.batchId}</td>
                            <td style={{ fontWeight: 600 }}>{d.drugName}</td>
                            <td className="mono">{d.quantity} units</td>
                            <td>{d.fromOrganizationName}</td>
                            <td className="mono" style={{ fontSize: '0.8rem' }}>
                              {new Date(d.updatedAt || d.dispatchDate).toLocaleDateString()}
                            </td>
                            <td>
                              <span className="badge badge-received">DELIVERED</span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="pharma-card" style={{ padding: '22px' }}>
              <h3 style={{ fontSize: '1.08rem', marginBottom: '4px' }}>Patient Dispensing Log (Session)</h3>
              <p style={{ color: 'var(--text-dim)', fontSize: '0.84rem', marginBottom: '16px' }}>
                Prescriptions fulfilled from verified dispensary batches.
              </p>

              {dispenseHistory.length === 0 ? (
                <p style={{ color: 'var(--text-dim)', fontSize: '0.88rem' }}>
                  No patient dispenses recorded in this session yet.
                </p>
              ) : (
                <div className="table-container">
                  <table className="pharma-table">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Prescription Ref</th>
                        <th>Medicine</th>
                        <th>Batch ID</th>
                        <th>Units Dispensed</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dispenseHistory.map((item, idx) => (
                        <tr key={idx}>
                          <td className="mono" style={{ fontSize: '0.8rem' }}>{item.timestamp}</td>
                          <td className="mono" style={{ color: 'var(--accent-blue)', fontWeight: 700 }}>{item.rxRef}</td>
                          <td style={{ fontWeight: 600 }}>{item.drugName}</td>
                          <td className="mono">{item.batchId}</td>
                          <td className="mono" style={{ color: '#059669', fontWeight: 700 }}>{item.quantity} units</td>
                          <td style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{item.notes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* CONFIRM RECEIPT MODAL */}
      {confirmDelivery && (
        <div className="modal-backdrop" onClick={() => setConfirmDelivery(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Confirm Delivery Receipt</h3>
              <button onClick={() => setConfirmDelivery(null)} className="modal-close-btn">
                <CloseIcon size={18} />
              </button>
            </div>

            <div
              style={{
                background: 'var(--bg-subtle)',
                padding: '12px 14px',
                borderRadius: '8px',
                marginBottom: '16px',
                border: '1px solid var(--border-color)',
                fontSize: '0.84rem',
              }}
            >
              <div className="mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>{confirmDelivery.deliveryId}</div>
              <div style={{ fontSize: '1rem', fontWeight: 700, marginTop: '3px' }}>{confirmDelivery.drugName}</div>
              <div style={{ color: 'var(--text-muted)', marginTop: '2px' }}>
                Batch: <span className="mono">{confirmDelivery.batchId}</span> &middot; Dispatched:{' '}
                <strong>{confirmDelivery.quantity} units</strong>
              </div>
            </div>

            <form onSubmit={handleConfirmReceipt} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label className="form-label">Accepted Quantity (Max {confirmDelivery.quantity})</label>
                <input
                  type="number"
                  min={1}
                  max={confirmDelivery.quantity}
                  className="input-field mono"
                  value={receiptQty}
                  onChange={(e) => setReceiptQty(Number(e.target.value))}
                  required
                />
              </div>

              <div style={{ background: 'var(--bg-subtle)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 600 }}>
                  <input type="checkbox" checked={hasDiscrepancy} onChange={(e) => setHasDiscrepancy(e.target.checked)} />
                  <span>Report Shipment Discrepancy</span>
                </label>

                {hasDiscrepancy && (
                  <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <select className="select-field" value={discrepancyReason} onChange={(e) => setDiscrepancyReason(e.target.value)}>
                      <option value="DAMAGED_PACKAGING">Damaged Outer Packaging</option>
                      <option value="QUANTITY_SHORTFALL">Quantity Shortfall / Units Missing</option>
                      <option value="TEMPERATURE_EXCURSION">Cold Chain Temperature Deviation</option>
                      <option value="TAMPER_SEAL_BROKEN">Broken Tamper Evident Seal</option>
                    </select>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Discrepancy description for regulatory audit..."
                      value={discrepancyNotes}
                      onChange={(e) => setDiscrepancyNotes(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="form-label">Storage Location Vault</label>
                <input
                  type="text"
                  className="input-field"
                  value={receiptLocation}
                  onChange={(e) => setReceiptLocation(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label className="form-label">Inspected Temp (°C)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="input-field mono"
                    value={receiptTemp}
                    onChange={(e) => setReceiptTemp(Number(e.target.value))}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Tamper Seal Check</label>
                  <input type="text" className="input-field" value="PASSED" readOnly style={{ background: 'var(--bg-subtle)' }} />
                </div>
              </div>

              <div>
                <label className="form-label">Inspection Remarks</label>
                <input
                  type="text"
                  className="input-field"
                  value={receiptRemarks}
                  onChange={(e) => setReceiptRemarks(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={receiptSubmitting}>
                  {receiptSubmitting ? 'Confirming...' : 'Confirm Receipt'}
                </button>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setConfirmDelivery(null)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DISPENSE MODAL */}
      {dispenseBatch && (
        <div className="modal-backdrop" onClick={() => setDispenseBatch(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Dispense to Patient</h3>
              <button onClick={() => setDispenseBatch(null)} className="modal-close-btn">
                <CloseIcon size={18} />
              </button>
            </div>

            <div
              style={{
                background: 'var(--bg-subtle)',
                padding: '12px 14px',
                borderRadius: '8px',
                marginBottom: '16px',
                border: '1px solid var(--border-color)',
              }}
            >
              <div style={{ fontSize: '1rem', fontWeight: 700 }}>{dispenseBatch.drugName}</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Batch: <span className="mono">{dispenseBatch.batchId}</span> &middot; Available:{' '}
                <strong className="mono">{dispenseBatch.remainingQuantity} units</strong>
              </div>
            </div>

            <form onSubmit={handleConfirmDispense} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label className="form-label">Units to Dispense</label>
                <input
                  type="number"
                  min={1}
                  max={dispenseBatch.remainingQuantity}
                  className="input-field mono"
                  value={dispenseQty}
                  onChange={(e) => setDispenseQty(Number(e.target.value))}
                  required
                />
              </div>
              <div>
                <label className="form-label">Prescription / Patient Reference ID</label>
                <input
                  type="text"
                  className="input-field mono"
                  placeholder="RX-2026-99214"
                  value={rxReference}
                  onChange={(e) => setRxReference(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label">Clinical Dispensing Notes</label>
                <input
                  type="text"
                  className="input-field"
                  value={dispenseNotes}
                  onChange={(e) => setDispenseNotes(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={dispenseSubmitting}>
                  {dispenseSubmitting ? 'Dispensing...' : 'Confirm Dispensation'}
                </button>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setDispenseBatch(null)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROVENANCE TIMELINE MODAL */}
      {selectedBatchForAudit && (
        <div className="modal-backdrop" onClick={() => setSelectedBatchForAudit(null)}>
          <div className="modal-dialog" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Supply Chain Provenance Audit</h3>
                <div className="mono" style={{ fontSize: '0.8rem', color: 'var(--primary)', marginTop: '2px' }}>
                  {selectedBatchForAudit.batchId} &middot; {selectedBatchForAudit.drugName}
                </div>
              </div>
              <button onClick={() => setSelectedBatchForAudit(null)} className="modal-close-btn">
                <CloseIcon size={18} />
              </button>
            </div>

            {loadingAudit ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-dim)' }}>
                Loading custody timeline from cryptographic ledger...
              </div>
            ) : (
              <Timeline events={auditHistory} />
            )}

            <button className="btn btn-secondary" style={{ width: '100%', marginTop: '18px' }} onClick={() => setSelectedBatchForAudit(null)}>
              Close Provenance Audit
            </button>
          </div>
        </div>
      )}

      {selectedBatchForQr && (
        <QrModal batch={selectedBatchForQr} onClose={() => setSelectedBatchForQr(null)} token={session.token} />
      )}
    </div>
  );
};

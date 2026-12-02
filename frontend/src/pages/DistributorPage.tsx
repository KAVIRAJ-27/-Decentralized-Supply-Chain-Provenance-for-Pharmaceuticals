import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { MedicineBatch, UserSession, Delivery, Organization, CustodyEvent } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { QrModal } from '../components/QrModal';
import { Timeline } from '../components/Timeline';
import {
  TruckIcon,
  PackageIcon,
  ThermometerIcon,
  QrCodeIcon,
  LinkChainIcon,
  RefreshIcon,
  CloseIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  ShieldAlertIcon,
} from '../components/Icons';

interface Props {
  session: UserSession | null;
  onOpenLogin: () => void;
}

type DistributorSubTab = 'inventory' | 'inbound' | 'outbound';

export const DistributorPage: React.FC<Props> = ({ session, onOpenLogin }) => {
  const [activeSubTab, setActiveSubTab] = useState<DistributorSubTab>('inventory');
  const [batches, setBatches] = useState<MedicineBatch[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [pharmacies, setPharmacies] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'EXPIRING' | 'RECALLED'>('ALL');
  const [sortBy, setSortBy] = useState<'EXPIRY_ASC' | 'QTY_DESC' | 'NAME_ASC' | 'BATCH_ID'>('EXPIRY_ASC');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [warehouseLocation, setWarehouseLocation] = useState('Global Logistics Hub Vault 3');
  const [tempReading, setTempReading] = useState(4.2);
  const [transferNotes, setTransferNotes] = useState('Inspected container seals; cold chain sensor logs verified');

  const [dispatchBatch, setDispatchBatch] = useState<MedicineBatch | null>(null);
  const [targetOrgId, setTargetOrgId] = useState('');
  const [dispatchQty, setDispatchQty] = useState<number>(100);
  const [dispatchLocation, setDispatchLocation] = useState('Refrigerated Transport Fleet #18');
  const [dispatchNotes, setDispatchNotes] = useState('Cold chain transport dispatched');
  const [dispatchSubmitting, setDispatchSubmitting] = useState(false);

  const [selectedBatchForAudit, setSelectedBatchForAudit] = useState<MedicineBatch | null>(null);
  const [auditHistory, setAuditHistory] = useState<CustodyEvent[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  const [selectedBatchForQr, setSelectedBatchForQr] = useState<MedicineBatch | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    if (type === 'success') {
      setTimeout(() => setNotice(null), 5000);
    }
  };

  const loadData = async () => {
    if (!session) return;
    setLoading(true);
    try {
      const [batchList, deliveryList, orgs] = await Promise.all([
        api.getBatches(session.token).catch(() => []),
        api.getDeliveries(session.token).catch(() => []),
        api.getOrganizations(session.token).catch(() => []),
      ]);
      setBatches(batchList);
      setDeliveries(deliveryList);
      const recipientCandidates = orgs.filter(
        (o) => (o.type === 'PHARMACY' || o.type === 'HOSPITAL') && o.status === 'ACTIVE'
      );
      setPharmacies(recipientCandidates);
      if (recipientCandidates.length > 0 && !targetOrgId) {
        setTargetOrgId(recipientCandidates[0].organizationId);
      }
    } catch (err: any) {
      console.error('Error loading distributor data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [session]);

  const handleReceiveShipment = async (batchId: string) => {
    if (!session) return;
    try {
      await api.updateStatus(session.token, batchId, {
        newStatus: 'RECEIVED_BY_DISTRIBUTOR',
        location: warehouseLocation,
        temperatureCelsius: Number(tempReading),
        notes: `Shipment received and verified at ${warehouseLocation}. ${transferNotes}`,
      });
      showToast('success', `Batch ${batchId} custody confirmed at distributor warehouse.`);
      loadData();
    } catch (err: any) {
      showToast('error', err.message || 'Failed to update custody');
    }
  };

  const handleConfirmInboundDelivery = async (deliveryId: string, quantity: number) => {
    if (!session) return;
    try {
      await api.confirmDeliveryReceipt(session.token, deliveryId, {
        receivedQuantity: quantity,
        location: warehouseLocation,
        temperatureCelsius: Number(tempReading),
        remarks: `Confirmed intake at ${warehouseLocation}. ${transferNotes}`,
      });
      showToast('success', `Delivery ${deliveryId} verified into distributor stock.`);
      loadData();
    } catch (err: any) {
      showToast('error', err.message || 'Failed to confirm delivery receipt');
    }
  };

  const handleOpenDispatchModal = (batch: MedicineBatch) => {
    setDispatchBatch(batch);
    setDispatchQty(Math.min(batch.remainingQuantity, 500));
  };

  const handleCreateDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !dispatchBatch) return;

    if (!targetOrgId) {
      showToast('error', 'Please select a destination Pharmacy or Hospital.');
      return;
    }

    if (dispatchQty <= 0 || dispatchQty > dispatchBatch.remainingQuantity) {
      showToast('error', `Dispatch quantity must be between 1 and ${dispatchBatch.remainingQuantity}.`);
      return;
    }

    setDispatchSubmitting(true);
    try {
      const res = await api.createDelivery(session.token, {
        batchId: dispatchBatch.batchId,
        toOrganizationId: targetOrgId,
        quantity: Number(dispatchQty),
        location: dispatchLocation,
        temperatureCelsius: Number(tempReading),
        notes: dispatchNotes,
      });

      showToast('success', `Delivery ${res.delivery.deliveryId} dispatched (${dispatchQty} units).`);
      setDispatchBatch(null);
      loadData();
    } catch (err: any) {
      showToast('error', err.message || 'Failed to create dispatch delivery');
    } finally {
      setDispatchSubmitting(false);
    }
  };

  const handleCancelDelivery = async (deliveryId: string) => {
    if (!session) return;
    if (!window.confirm(`Cancel delivery ${deliveryId}? Allocated stock will be restored to warehouse inventory.`)) {
      return;
    }
    try {
      await api.cancelDelivery(session.token, deliveryId);
      showToast('success', `Delivery ${deliveryId} cancelled and stock restored.`);
      loadData();
    } catch (err: any) {
      showToast('error', err.message || 'Failed to cancel delivery');
    }
  };

  const handleOpenAudit = async (batch: MedicineBatch) => {
    setSelectedBatchForAudit(batch);
    setLoadingAudit(true);
    try {
      if (session?.token) {
        const details = await api.getBatchDetails(session.token, batch.batchId);
        setAuditHistory(details.history || []);
      }
    } catch (err) {
      console.error('Failed to load audit history', err);
    } finally {
      setLoadingAudit(false);
    }
  };

  if (!session) {
    return (
      <div style={{ maxWidth: '520px', margin: '72px auto', textAlign: 'center', padding: '36px' }} className="pharma-card">
        <h2 style={{ fontSize: '1.35rem', marginBottom: '10px' }}>Distributor Operations Console</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '22px' }}>
          Sign in with an accredited Distributor account to manage cold-chain intake and outbound dispatches.
        </p>
        <button className="btn btn-primary" onClick={onOpenLogin}>
          Sign In as Distributor
        </button>
      </div>
    );
  }

  const inboundDeliveries = deliveries.filter(
    (d) => d.toOrganizationId === session.user.organizationId && d.status === 'IN_TRANSIT'
  );
  const outboundDeliveries = deliveries.filter((d) => d.fromOrganizationId === session.user.organizationId);
  const inboundBatches = batches.filter((b) => b.currentStatus === 'IN_TRANSIT_TO_DISTRIBUTOR');
  const warehouseBatches = batches.filter((b) => b.currentStatus === 'RECEIVED_BY_DISTRIBUTOR');

  const totalStockUnits = warehouseBatches.reduce((acc, b) => acc + (b.remainingQuantity || 0), 0);
  const totalInboundCount = inboundDeliveries.length + inboundBatches.length;
  const recalledBatchesCount = batches.filter((b) => b.isRecalled).length;
  const isTempNominal = tempReading <= 8 && tempReading >= 2;

  const filteredBatches = useMemo(() => {
    let result = [...warehouseBatches];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (b) =>
          b.batchId.toLowerCase().includes(q) ||
          b.drugName.toLowerCase().includes(q) ||
          (b.genericName && b.genericName.toLowerCase().includes(q)) ||
          b.manufacturerName.toLowerCase().includes(q)
      );
    }

    if (filterCategory === 'IN_STOCK') {
      result = result.filter((b) => b.remainingQuantity > 0 && !b.isRecalled);
    } else if (filterCategory === 'LOW_STOCK') {
      result = result.filter((b) => b.remainingQuantity > 0 && b.remainingQuantity < 100);
    } else if (filterCategory === 'EXPIRING') {
      const sixMonthsFromNow = Date.now() + 1000 * 60 * 60 * 24 * 180;
      result = result.filter(
        (b) => new Date(b.expiryDate).getTime() < sixMonthsFromNow && new Date(b.expiryDate).getTime() > Date.now()
      );
    } else if (filterCategory === 'RECALLED') {
      result = result.filter((b) => b.isRecalled);
    }

    result.sort((a, b) => {
      if (sortBy === 'EXPIRY_ASC') return new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime();
      if (sortBy === 'QTY_DESC') return b.remainingQuantity - a.remainingQuantity;
      if (sortBy === 'NAME_ASC') return a.drugName.localeCompare(b.drugName);
      if (sortBy === 'BATCH_ID') return a.batchId.localeCompare(b.batchId);
      return 0;
    });

    return result;
  }, [warehouseBatches, searchQuery, filterCategory, sortBy]);

  return (
    <div className="portal-shell">
      <aside className="portal-sidebar">
        <div className="portal-sidebar-header">
          <div className="portal-sidebar-badge">
            <TruckIcon size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#FFFFFF' }}>Logistics Hub</div>
            <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Cold-Chain Operations</div>
          </div>
        </div>

        <ul className="portal-nav-list">
          <li>
            <button
              className={`portal-nav-item ${activeSubTab === 'inventory' ? 'active' : ''}`}
              onClick={() => setActiveSubTab('inventory')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                <PackageIcon size={16} /> Warehouse Stock
              </span>
              <span className="portal-nav-pill">{warehouseBatches.length}</span>
            </button>
          </li>
          <li>
            <button
              className={`portal-nav-item ${activeSubTab === 'inbound' ? 'active' : ''}`}
              onClick={() => setActiveSubTab('inbound')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                <TruckIcon size={16} /> Inbound Shipments
              </span>
              {totalInboundCount > 0 && <span className="portal-nav-pill alert">{totalInboundCount}</span>}
            </button>
          </li>
          <li>
            <button
              className={`portal-nav-item ${activeSubTab === 'outbound' ? 'active' : ''}`}
              onClick={() => setActiveSubTab('outbound')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                <LinkChainIcon size={16} /> Outbound Dispatches
              </span>
              <span className="portal-nav-pill">{outboundDeliveries.length}</span>
            </button>
          </li>
        </ul>

        <div className="portal-sidebar-footer">
          <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#64748B' }}>
            Facility Node
          </div>
          <div style={{ fontWeight: 600, color: '#F8FAFC', marginTop: '3px' }}>{session.user.organizationName}</div>
          <div className="mono" style={{ fontSize: '0.7rem', color: '#94A3B8', marginTop: '2px' }}>
            {session.user.walletAddress?.substring(0, 14)}&hellip;
          </div>
        </div>
      </aside>

      <main className="portal-main">
        <div className="portal-header">
          <div>
            <h1>Logistics &amp; Cold-Chain Console</h1>
            <p>{session.user.organizationName} &middot; Wholesale Distribution &amp; Custody Handoff</p>
          </div>
          <button className="btn btn-secondary" onClick={loadData} disabled={loading}>
            <RefreshIcon size={15} />
            {loading ? 'Refreshing...' : 'Refresh Data'}
          </button>
        </div>

        {notice && (
          <div className={`alert-banner ${notice.type === 'success' ? 'alert-banner-success' : 'alert-banner-error'}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {notice.type === 'success' ? <CheckCircleIcon size={16} /> : <AlertTriangleIcon size={16} />}
              <span>{notice.text}</span>
            </div>
            <button
              onClick={() => setNotice(null)}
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
              <span>Warehouse Units</span>
              <PackageIcon size={16} style={{ color: 'var(--primary)' }} />
            </div>
            <div className="kpi-value" style={{ color: 'var(--primary)' }}>{totalStockUnits.toLocaleString()}</div>
            <div className="kpi-sub">Across {warehouseBatches.length} active batch lots</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">
              <span>Inbound Pending</span>
              <TruckIcon size={16} style={{ color: 'var(--accent-blue)' }} />
            </div>
            <div className="kpi-value">{totalInboundCount}</div>
            <div className="kpi-sub">En route from manufacturers</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">
              <span>Outbound Dispatches</span>
              <LinkChainIcon size={16} style={{ color: '#6366F1' }} />
            </div>
            <div className="kpi-value">{outboundDeliveries.length}</div>
            <div className="kpi-sub">To pharmacies &amp; hospitals</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">
              <span>Vault Temperature</span>
              <ThermometerIcon size={16} style={{ color: isTempNominal ? '#059669' : '#DC2626' }} />
            </div>
            <div className="kpi-value" style={{ color: isTempNominal ? '#059669' : '#DC2626' }}>
              {tempReading.toFixed(1)}°C
            </div>
            <div className="kpi-sub">{isTempNominal ? 'Sensor Nominal (2°C – 8°C)' : 'Outside cold-chain range'}</div>
          </div>

          {recalledBatchesCount > 0 && (
            <div className="kpi-card" style={{ borderColor: 'var(--status-recalled-border)', background: 'var(--status-recalled-bg)' }}>
              <div className="kpi-label" style={{ color: 'var(--status-recalled-text)' }}>
                <span>Recall Alerts</span>
                <ShieldAlertIcon size={16} />
              </div>
              <div className="kpi-value" style={{ color: 'var(--status-recalled-text)' }}>{recalledBatchesCount}</div>
              <div className="kpi-sub" style={{ color: 'var(--status-recalled-text)' }}>Quarantined lots</div>
            </div>
          )}
        </div>

        {/* Cold Chain Telemetry Preset Bar */}
        <div className="pharma-card" style={{ padding: '18px 20px', marginBottom: '22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-main)' }}>
              <ThermometerIcon size={16} style={{ color: 'var(--accent-blue)' }} />
              Cold-Chain IoT Telemetry &amp; Depot Checkpoint Defaults
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Applied to intake and dispatch transactions</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '12px' }}>
            <div>
              <label className="form-label">Intake Warehouse Facility</label>
              <input
                type="text"
                className="input-field"
                value={warehouseLocation}
                onChange={(e) => setWarehouseLocation(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label">Sensor Reading (°C)</label>
              <input
                type="number"
                step="0.1"
                className="input-field mono"
                value={tempReading}
                onChange={(e) => setTempReading(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="form-label">Custody Verification Note</label>
              <input
                type="text"
                className="input-field"
                value={transferNotes}
                onChange={(e) => setTransferNotes(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* TAB 1: WAREHOUSE STOCK */}
        {activeSubTab === 'inventory' && (
          <div className="pharma-card" style={{ padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '1.15rem', margin: 0 }}>Warehouse Inventory</h2>
                <p style={{ color: 'var(--text-dim)', fontSize: '0.82rem', marginTop: '2px' }}>
                  Verified batches in active distributor custody ready for downstream dispatch
                </p>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {(['ALL', 'IN_STOCK', 'LOW_STOCK', 'EXPIRING', 'RECALLED'] as const).map((cat) => (
                  <button
                    key={cat}
                    className="btn"
                    style={{
                      padding: '5px 11px',
                      fontSize: '0.74rem',
                      background: filterCategory === cat ? 'var(--primary-subtle)' : '#FFFFFF',
                      borderColor: filterCategory === cat ? 'var(--primary)' : 'var(--border-color)',
                      color: filterCategory === cat ? 'var(--primary-hover)' : 'var(--text-muted)',
                    }}
                    onClick={() => setFilterCategory(cat)}
                  >
                    {cat.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
              <input
                type="text"
                className="input-field"
                placeholder="Search by Batch ID, Drug Name, or Manufacturer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ flex: 1, minWidth: '240px' }}
              />
              <select
                className="input-field"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                style={{ width: '210px' }}
              >
                <option value="EXPIRY_ASC">Sort: Expiry (Soonest)</option>
                <option value="QTY_DESC">Sort: Quantity (Highest)</option>
                <option value="NAME_ASC">Sort: Drug Name (A-Z)</option>
                <option value="BATCH_ID">Sort: Batch ID</option>
              </select>
            </div>

            {filteredBatches.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-dim)' }}>
                No warehouse inventory matched your filter criteria.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '16px' }}>
                {filteredBatches.map((b) => {
                  const isExpired = new Date(b.expiryDate).getTime() < Date.now();
                  return (
                    <div
                      key={b.batchId}
                      style={{
                        background: '#FFFFFF',
                        border: b.isRecalled
                          ? '1px solid var(--status-recalled-border)'
                          : isExpired
                          ? '1px solid var(--status-pending-border)'
                          : '1px solid var(--border-color)',
                        borderRadius: '10px',
                        padding: '18px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: 'var(--shadow-xs)',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                          <div>
                            <div className="mono" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--accent-blue)' }}>
                              {b.batchId}
                            </div>
                            <div style={{ fontSize: '1.02rem', fontWeight: 700, marginTop: '2px', color: 'var(--text-main)' }}>
                              {b.drugName} {b.dosage ? `(${b.dosage})` : ''}
                            </div>
                          </div>
                          <StatusBadge status={b.currentStatus} />
                        </div>

                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '10px', lineHeight: 1.55 }}>
                          <div><strong>Manufacturer:</strong> {b.manufacturerName}</div>
                          <div><strong>Mfg Date:</strong> {new Date(b.manufacturingDate).toLocaleDateString()}</div>
                          <div>
                            <strong>Expiry Date:</strong>{' '}
                            <span style={{ color: isExpired ? 'var(--status-recalled-text)' : 'inherit', fontWeight: isExpired ? 700 : 400 }}>
                              {new Date(b.expiryDate).toLocaleDateString()} {isExpired && '(EXPIRED)'}
                            </span>
                          </div>
                          <div style={{ marginTop: '6px' }}>
                            Available:{' '}
                            <strong className="mono" style={{ color: 'var(--primary)', fontSize: '0.94rem' }}>
                              {b.remainingQuantity.toLocaleString()}
                            </strong>{' '}
                            / {b.quantity.toLocaleString()} units
                          </div>
                        </div>

                        {b.isRecalled && (
                          <div className="alert-banner alert-banner-error" style={{ marginTop: '10px', marginBottom: 0, padding: '8px 10px', fontSize: '0.76rem' }}>
                            <span><strong>RECALLED:</strong> {b.recallReason || 'Quarantine immediately.'}</span>
                          </div>
                        )}
                      </div>

                      <div style={{ marginTop: '16px', display: 'flex', gap: '8px' }}>
                        <button
                          className="btn btn-primary"
                          style={{ flex: 1, fontSize: '0.78rem' }}
                          onClick={() => handleOpenDispatchModal(b)}
                          disabled={b.remainingQuantity <= 0 || b.isRecalled || isExpired}
                        >
                          <TruckIcon size={14} /> Dispatch
                        </button>
                        <button
                          className="btn btn-secondary"
                          style={{ fontSize: '0.78rem', padding: '7px 11px' }}
                          onClick={() => handleOpenAudit(b)}
                        >
                          <LinkChainIcon size={14} /> Audit
                        </button>
                        <button
                          className="btn btn-secondary"
                          style={{ fontSize: '0.78rem', padding: '7px 11px' }}
                          onClick={() => setSelectedBatchForQr(b)}
                        >
                          <QrCodeIcon size={14} /> QR
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: INBOUND SHIPMENTS */}
        {activeSubTab === 'inbound' && (
          <div className="pharma-card" style={{ padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h2 style={{ fontSize: '1.15rem', margin: 0 }}>Inbound Shipments From Manufacturers</h2>
                <p style={{ color: 'var(--text-dim)', fontSize: '0.82rem', marginTop: '2px' }}>
                  Inspect container seals and temperature sensors before accepting custody into inventory
                </p>
              </div>
              <span className="badge badge-transit">{totalInboundCount} Pending Intake</span>
            </div>

            {totalInboundCount === 0 ? (
              <div style={{ textAlign: 'center', padding: '44px 20px', color: 'var(--text-dim)' }}>
                No incoming shipments are currently en route to your depot.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
                {inboundDeliveries.map((d) => (
                  <div
                    key={d.deliveryId}
                    style={{
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '18px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                      <div className="mono" style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary)' }}>
                        {d.deliveryId} &middot; {d.batchId}
                      </div>
                      <span className="badge badge-transit">IN TRANSIT</span>
                    </div>
                    <div style={{ fontSize: '1.02rem', fontWeight: 700, marginTop: '6px', color: 'var(--text-main)' }}>
                      {d.drugName}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '6px', lineHeight: 1.55 }}>
                      <div><strong>Origin:</strong> {d.fromOrganizationName}</div>
                      <div>
                        <strong>Quantity:</strong>{' '}
                        <strong className="mono" style={{ color: 'var(--primary)' }}>{d.quantity.toLocaleString()}</strong> units
                      </div>
                      <div><strong>Dispatch Date:</strong> {new Date(d.dispatchDate).toLocaleDateString()}</div>
                      {d.temperatureCelsius !== undefined && (
                        <div style={{ color: 'var(--accent-blue)', fontWeight: 600 }}>
                          In-Transit Temp: {d.temperatureCelsius}°C &middot; {d.location}
                        </div>
                      )}
                    </div>
                    <button
                      className="btn btn-primary"
                      style={{ marginTop: '14px', width: '100%', fontSize: '0.82rem' }}
                      onClick={() => handleConfirmInboundDelivery(d.deliveryId, d.quantity)}
                    >
                      Verify &amp; Confirm Delivery Receipt
                    </button>
                  </div>
                ))}

                {inboundBatches.map((b) => (
                  <div
                    key={b.batchId}
                    style={{
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '18px',
                    }}
                  >
                    <div className="mono" style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--primary)' }}>
                      {b.batchId}
                    </div>
                    <div style={{ fontSize: '1.02rem', fontWeight: 700, marginTop: '4px', color: 'var(--text-main)' }}>
                      {b.drugName}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '6px', lineHeight: 1.55 }}>
                      <div><strong>Manufacturer:</strong> {b.manufacturerName}</div>
                      <div><strong>Batch Volume:</strong> {b.quantity.toLocaleString()} units</div>
                      <div><strong>Expiry Date:</strong> {new Date(b.expiryDate).toLocaleDateString()}</div>
                    </div>
                    <button
                      className="btn btn-primary"
                      style={{ marginTop: '14px', width: '100%', fontSize: '0.82rem' }}
                      onClick={() => handleReceiveShipment(b.batchId)}
                    >
                      Acknowledge &amp; Receive In Warehouse
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: OUTBOUND DISPATCHES */}
        {activeSubTab === 'outbound' && (
          <div className="pharma-card" style={{ padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h2 style={{ fontSize: '1.15rem', margin: 0 }}>Outbound Dispatch Records</h2>
                <p style={{ color: 'var(--text-dim)', fontSize: '0.82rem', marginTop: '2px' }}>
                  Active and completed deliveries to accredited pharmacies and hospitals
                </p>
              </div>
              <span className="badge badge-info">{outboundDeliveries.length} Dispatches</span>
            </div>

            {outboundDeliveries.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '44px 20px', color: 'var(--text-dim)' }}>
                No outbound deliveries have been dispatched yet.
              </div>
            ) : (
              <div className="table-container">
                <table className="pharma-table">
                  <thead>
                    <tr>
                      <th>Delivery ID</th>
                      <th>Batch ID</th>
                      <th>Medicine</th>
                      <th>Recipient Org</th>
                      <th>Units</th>
                      <th>Dispatch Date</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {outboundDeliveries.map((d) => (
                      <tr key={d.deliveryId}>
                        <td className="mono" style={{ color: 'var(--primary)', fontWeight: 700 }}>{d.deliveryId}</td>
                        <td className="mono">{d.batchId}</td>
                        <td style={{ fontWeight: 600 }}>{d.drugName}</td>
                        <td>{d.toOrganizationName}</td>
                        <td className="mono" style={{ fontWeight: 700, color: 'var(--accent-blue)' }}>{d.quantity.toLocaleString()}</td>
                        <td className="mono" style={{ color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                          {new Date(d.dispatchDate).toLocaleDateString()}
                        </td>
                        <td>
                          <span className={`badge ${d.status === 'DELIVERED' ? 'badge-received' : d.status === 'CANCELLED' ? 'badge-recalled' : 'badge-transit'}`}>
                            {d.status}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {d.status === 'IN_TRANSIT' && (
                            <button
                              className="btn btn-danger"
                              style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                              onClick={() => handleCancelDelivery(d.deliveryId)}
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Dispatch Modal */}
      {dispatchBatch && (
        <div className="modal-backdrop" onClick={() => setDispatchBatch(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Create Outbound Dispatch</h3>
              <button onClick={() => setDispatchBatch(null)} className="modal-close-btn">
                <CloseIcon size={18} />
              </button>
            </div>

            <div
              style={{
                background: 'var(--bg-subtle)',
                padding: '12px 14px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                marginBottom: '16px',
                fontSize: '0.84rem',
              }}
            >
              <div>
                Batch: <span className="mono" style={{ color: 'var(--accent-blue)', fontWeight: 700 }}>{dispatchBatch.batchId}</span> &middot;{' '}
                <strong>{dispatchBatch.drugName}</strong>
              </div>
              <div style={{ marginTop: '4px', color: 'var(--text-muted)' }}>
                Available Stock: <strong className="mono" style={{ color: 'var(--primary)' }}>{dispatchBatch.remainingQuantity.toLocaleString()}</strong> units
              </div>
            </div>

            <form onSubmit={handleCreateDelivery} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label className="form-label">Destination Pharmacy / Hospital</label>
                <select className="input-field" value={targetOrgId} onChange={(e) => setTargetOrgId(e.target.value)} required>
                  {pharmacies.length === 0 ? (
                    <option value="ORG-PHARM-01">City Care Pharmacy &amp; Hospital</option>
                  ) : (
                    pharmacies.map((org) => (
                      <option key={org.organizationId} value={org.organizationId}>
                        {org.name} ({org.type})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="form-label">Dispatch Quantity (Units)</label>
                <input
                  type="number"
                  min={1}
                  max={dispatchBatch.remainingQuantity}
                  className="input-field mono"
                  value={dispatchQty}
                  onChange={(e) => setDispatchQty(Number(e.target.value))}
                  required
                />
              </div>

              <div>
                <label className="form-label">Transport Carrier / Vehicle</label>
                <input
                  type="text"
                  className="input-field"
                  value={dispatchLocation}
                  onChange={(e) => setDispatchLocation(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="form-label">Logistics Notes</label>
                <input
                  type="text"
                  className="input-field"
                  value={dispatchNotes}
                  onChange={(e) => setDispatchNotes(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={dispatchSubmitting}>
                  {dispatchSubmitting ? 'Dispatching...' : 'Confirm Dispatch'}
                </button>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setDispatchBatch(null)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batch Provenance Audit Modal */}
      {selectedBatchForAudit && (
        <div className="modal-backdrop" onClick={() => setSelectedBatchForAudit(null)}>
          <div className="modal-dialog" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Supply Chain Custody Journey</h3>
                <div className="mono" style={{ fontSize: '0.8rem', color: 'var(--primary)', marginTop: '2px' }}>
                  {selectedBatchForAudit.batchId} &middot; {selectedBatchForAudit.drugName}
                </div>
              </div>
              <button onClick={() => setSelectedBatchForAudit(null)} className="modal-close-btn">
                <CloseIcon size={18} />
              </button>
            </div>

            {loadingAudit ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-dim)' }}>Loading ledger audit trail...</div>
            ) : auditHistory.length === 0 ? (
              <p style={{ color: 'var(--text-dim)', padding: '20px' }}>No custody events recorded for this batch.</p>
            ) : (
              <Timeline events={auditHistory} />
            )}

            <button className="btn btn-secondary" style={{ width: '100%', marginTop: '16px' }} onClick={() => setSelectedBatchForAudit(null)}>
              Close Audit View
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

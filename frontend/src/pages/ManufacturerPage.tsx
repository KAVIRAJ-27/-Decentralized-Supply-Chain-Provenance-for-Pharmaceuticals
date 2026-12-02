import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { MedicineBatch, Medicine, UserSession } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { QrModal } from '../components/QrModal';
import './ManufacturerPage.css';

interface Props {
  session: UserSession | null;
  onOpenLogin: () => void;
}

type ManufacturerTab = 'overview' | 'medicines' | 'create-batch' | 'batches' | 'qr-center';

export const ManufacturerPage: React.FC<Props> = ({ session, onOpenLogin }) => {
  const [activeTab, setActiveTab] = useState<ManufacturerTab>('overview');
  const [batches, setBatches] = useState<MedicineBatch[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [stats, setStats] = useState<{
    totalMedicines: number;
    totalBatches: number;
    activeBatches: number;
    expiredBatches: number;
    recalledBatches: number;
  }>({
    totalMedicines: 0,
    totalBatches: 0,
    activeBatches: 0,
    expiredBatches: 0,
    recalledBatches: 0,
  });

  const [loading, setLoading] = useState(false);
  const [selectedBatchForQr, setSelectedBatchForQr] = useState<MedicineBatch | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Search & Filter States
  const [batchSearch, setBatchSearch] = useState('');
  const [batchStatusFilter, setBatchStatusFilter] = useState('');
  const [medicineSearch, setMedicineSearch] = useState('');

  // Register Medicine Form & Modal State
  const [showRegisterMedicineModal, setShowRegisterMedicineModal] = useState(false);
  const [medName, setMedName] = useState('');
  const [medGenericName, setMedGenericName] = useState('');
  const [medDescription, setMedDescription] = useState('');
  const [medDosageForm, setMedDosageForm] = useState('Injection');
  const [medStrength, setMedStrength] = useState('');
  const [medPackaging, setMedPackaging] = useState('100mL Vial');
  const [registeringMed, setRegisteringMed] = useState(false);

  // Edit Medicine Modal State
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null);
  const [editDescription, setEditDescription] = useState('');
  const [editPackaging, setEditPackaging] = useState('');
  const [editStrength, setEditStrength] = useState('');
  const [editDosageForm, setEditDosageForm] = useState('');
  const [savingEditMed, setSavingEditMed] = useState(false);

  // Batch Creation Form State
  const [selectedMedicineId, setSelectedMedicineId] = useState<string>('');
  const [drugName, setDrugName] = useState('Paracetamol Infusion USP');
  const [genericName, setGenericName] = useState('Paracetamol / Acetaminophen');
  const [dosage, setDosage] = useState('1000mg/100mL IV');
  const [strength, setStrength] = useState('10mg/mL');
  const [packaging, setPackaging] = useState('100mL glass vial');
  const [quantity, setQuantity] = useState<number | ''>(2500);
  const [location, setLocation] = useState('Apex Plant 1, Cleanroom Suite C');
  const [mfgDate, setMfgDate] = useState(new Date().toISOString().split('T')[0]);
  const [expDate, setExpDate] = useState(
    new Date(Date.now() + 2 * 365 * 24 * 3600 * 1000).toISOString().split('T')[0]
  );
  const [submittingBatch, setSubmittingBatch] = useState(false);
  const [recentlyCreatedBatch, setRecentlyCreatedBatch] = useState<MedicineBatch | null>(null);

  // Dispatch Modal State
  const [dispatchBatchId, setDispatchBatchId] = useState<string | null>(null);
  const [dispatchLocation, setDispatchLocation] = useState('Outbound Logistics Hub');
  const [dispatchTemp, setDispatchTemp] = useState(4.5);
  const [dispatchNotes, setDispatchNotes] = useState('Cold chain storage 2-8°C, packed in insulated containers');

  const generateAutoBatchId = () => {
    const d = new Date();
    const dateStr = d.toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
    return `MED-${dateStr}-${rand}`;
  };

  const [batchId, setBatchId] = useState(generateAutoBatchId());

  // Load Data
  const loadAllData = async () => {
    if (!session) return;
    setLoading(true);
    try {
      const [batchList, medList, statsData] = await Promise.all([
        api.getBatches(session.token).catch(() => []),
        api.getMedicines(session.token).catch(() => []),
        api.getManufacturerStats(session.token).catch(() => ({
          totalMedicines: 0,
          totalBatches: 0,
          activeBatches: 0,
          expiredBatches: 0,
          recalledBatches: 0,
        })),
      ]);

      setBatches(batchList);
      setMedicines(medList);
      setStats(statsData);

      // Pre-select first medicine if none selected
      if (medList.length > 0 && !selectedMedicineId) {
        handleSelectMedicine(medList[0]);
      }
    } catch (err: any) {
      console.error('Error loading manufacturer data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [session]);

  const handleSelectMedicine = (med: Medicine) => {
    setSelectedMedicineId(med.medicineId || med.id || '');
    setDrugName(med.name);
    setGenericName(med.genericName);
    setDosage(med.dosageForm + (med.strength ? ` - ${med.strength}` : ''));
    setStrength(med.strength || '');
    setPackaging(med.packaging || '');
  };

  // Medicine Selection dropdown change
  const onMedicineDropdownChange = (medId: string) => {
    const found = medicines.find((m) => (m.medicineId || m.id) === medId);
    if (found) {
      handleSelectMedicine(found);
    } else {
      setSelectedMedicineId(medId);
    }
  };

  // Register Medicine
  const handleRegisterMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;

    if (!medName.trim() || !medGenericName.trim()) {
      setFeedback({ type: 'error', message: 'Medicine Name and Generic Name are required.' });
      return;
    }

    setRegisteringMed(true);
    setFeedback(null);
    try {
      const newMed = await api.createMedicine(session.token, {
        name: medName.trim(),
        genericName: medGenericName.trim(),
        description: medDescription.trim(),
        dosageForm: medDosageForm.trim(),
        strength: medStrength.trim(),
        packaging: medPackaging.trim(),
      });

      setFeedback({
        type: 'success',
        message: `Medicine "${newMed.name}" (${newMed.medicineId || newMed.id}) registered successfully!`,
      });
      setShowRegisterMedicineModal(false);
      setMedName('');
      setMedGenericName('');
      setMedDescription('');
      setMedStrength('');
      loadAllData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to register medicine' });
    } finally {
      setRegisteringMed(false);
    }
  };

  // Open Edit Medicine Modal
  const openEditMedicine = (med: Medicine) => {
    setEditingMedicine(med);
    setEditDescription(med.description || '');
    setEditPackaging(med.packaging || '');
    setEditStrength(med.strength || '');
    setEditDosageForm(med.dosageForm || '');
  };

  // Update Medicine
  const handleUpdateMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !editingMedicine) return;

    setSavingEditMed(true);
    setFeedback(null);
    try {
      const targetId = editingMedicine.medicineId || editingMedicine.id || '';
      await api.updateMedicine(session.token, targetId, {
        description: editDescription.trim(),
        packaging: editPackaging.trim(),
        strength: editStrength.trim(),
        dosageForm: editDosageForm.trim(),
      });

      setFeedback({
        type: 'success',
        message: `Medicine "${editingMedicine.name}" updated successfully!`,
      });
      setEditingMedicine(null);
      loadAllData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update medicine' });
    } finally {
      setSavingEditMed(false);
    }
  };

  // Batch Creation
  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      onOpenLogin();
      return;
    }

    // Validation
    if (!batchId.trim()) {
      setFeedback({ type: 'error', message: 'Batch ID is required.' });
      return;
    }

    if (!quantity || Number(quantity) <= 0) {
      setFeedback({ type: 'error', message: 'Quantity must be a positive integer greater than zero.' });
      return;
    }

    const mfgTimestamp = new Date(mfgDate).getTime();
    const expTimestamp = new Date(expDate).getTime();

    if (isNaN(mfgTimestamp)) {
      setFeedback({ type: 'error', message: 'Valid manufacturing date is required.' });
      return;
    }

    if (isNaN(expTimestamp)) {
      setFeedback({ type: 'error', message: 'Valid expiry date is required.' });
      return;
    }

    if (expTimestamp <= mfgTimestamp) {
      setFeedback({ type: 'error', message: 'Expiry date must be strictly later than manufacturing date.' });
      return;
    }

    setSubmittingBatch(true);
    setFeedback(null);
    try {
      await api.createBatch(session.token, {
        batchId: batchId.trim().toUpperCase(),
        medicineId: selectedMedicineId || undefined,
        drugName: drugName.trim(),
        genericName: genericName.trim(),
        dosage: dosage.trim(),
        strength: strength.trim(),
        packaging: packaging.trim(),
        quantity: Number(quantity),
        manufacturingDate: new Date(mfgDate).toISOString(),
        expiryDate: new Date(expDate).toISOString(),
        location: location.trim(),
      });

      setFeedback({
        type: 'success',
        message: `Batch ${batchId} created and registered successfully! Provenance QR code is ready.`,
      });

      // Find created batch
      const newlyCreated: MedicineBatch = {
        batchId: batchId.trim().toUpperCase(),
        medicineId: selectedMedicineId || undefined,
        drugName: drugName.trim(),
        genericName: genericName.trim(),
        dosage: dosage.trim(),
        strength: strength.trim(),
        packaging: packaging.trim(),
        quantity: Number(quantity),
        remainingQuantity: Number(quantity),
        manufacturingDate: new Date(mfgDate).toISOString(),
        expiryDate: new Date(expDate).toISOString(),
        manufacturerName: session.user.organizationName,
        manufacturerAddress: session.user.walletAddress || '0x0000000000000000000000000000000000000000',
        manufacturerOrganizationId: session.user.organizationId,
        currentStatus: 'MANUFACTURED',
        currentOwnerRole: 'MANUFACTURER',
        currentOwnerName: session.user.organizationName,
        currentOwnerAddress: session.user.walletAddress || '0x0000000000000000000000000000000000000000',
        custodianAddress: session.user.walletAddress || '',
        custodianName: session.user.organizationName,
        currentLocation: location.trim(),
        location: location.trim(),
        isRecalled: false,
        history: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setRecentlyCreatedBatch(newlyCreated);
      setBatchId(generateAutoBatchId());
      loadAllData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to create batch' });
    } finally {
      setSubmittingBatch(false);
    }
  };

  // Dispatch Batch to Distributor
  const handleDispatch = async (bId: string) => {
    if (!session) return;
    try {
      await api.updateStatus(session.token, bId, {
        newStatus: 'IN_TRANSIT_TO_DISTRIBUTOR',
        location: dispatchLocation,
        temperatureCelsius: Number(dispatchTemp),
        notes: dispatchNotes,
      });
      setDispatchBatchId(null);
      loadAllData();
      alert(`Batch ${bId} dispatched to Distributor successfully!`);
    } catch (err: any) {
      alert(err.message || 'Failed to dispatch batch');
    }
  };

  // Filtering Batches
  const filteredBatches = batches.filter((b) => {
    const matchesSearch =
      b.batchId.toLowerCase().includes(batchSearch.toLowerCase()) ||
      b.drugName.toLowerCase().includes(batchSearch.toLowerCase()) ||
      (b.genericName && b.genericName.toLowerCase().includes(batchSearch.toLowerCase()));
    const matchesStatus = batchStatusFilter ? b.currentStatus === batchStatusFilter : true;
    return matchesSearch && matchesStatus;
  });

  // Filtering Medicines
  const filteredMedicines = medicines.filter((m) => {
    const mId = m.medicineId || m.id || '';
    return (
      m.name.toLowerCase().includes(medicineSearch.toLowerCase()) ||
      m.genericName.toLowerCase().includes(medicineSearch.toLowerCase()) ||
      mId.toLowerCase().includes(medicineSearch.toLowerCase())
    );
  });

  useEffect(() => {
    document.body.style.backgroundColor = '#F8FAFC';
    return () => {
      document.body.style.backgroundColor = '';
    };
  }, []);

  if (!session) {
    return (
      <div className="manufacturer-dashboard" style={{ justifyContent: 'center', alignItems: 'center', minHeight: 'calc(100vh - 65px)', display: 'flex' }}>
        <div className="mfg-card" style={{ maxWidth: '480px', width: '100%', textAlign: 'center', padding: '36px' }}>
          <div className="manufacturer-header-icon" style={{ margin: '0 auto 16px', width: '56px', height: '56px', fontSize: '28px' }}>🏭</div>
          <h2 style={{ color: '#183B4E', marginBottom: '8px', fontSize: '1.4rem' }}>Manufacturer Operations Portal</h2>
          <p style={{ color: '#64748B', fontSize: '0.88rem', marginBottom: '24px', lineHeight: 1.5 }}>
            Institutional authentication required. Please sign in with an authorized <strong>MANUFACTURER</strong> account to register medicines, synthesize batches, and generate cryptographic QR labels.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              className="btn-mfg-primary"
              style={{ width: '100%', justifyContent: 'center', padding: '12px' }}
              onClick={onOpenLogin}
            >
              Sign In with Institutional Credentials
            </button>
            <button
              className="btn-mfg-secondary"
              style={{ width: '100%', justifyContent: 'center', padding: '10px', fontSize: '0.82rem' }}
              onClick={async () => {
                try {
                  const s = await api.login('manufacturer@apexpharma.com', 'mfg123');
                  localStorage.setItem('meditrace_session', JSON.stringify(s));
                  window.location.reload();
                } catch (e: any) {
                  alert(e.message || 'Login failed');
                }
              }}
            >
              ⚡ Quick Demo 1-Click: Sign in as Apex Pharma
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="manufacturer-dashboard">
      {/* 1. Left Clinical Sidebar (#174A6E) */}
      <aside className="manufacturer-sidebar">
        <div className="manufacturer-sidebar-header">
          <div className="manufacturer-icon-badge">🏭</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1rem', letterSpacing: '-0.01em' }}>MediTrace</div>
            <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Manufacturer Suite</div>
          </div>
        </div>

        <ul className="manufacturer-nav-list">
          <li>
            <button
              className={`manufacturer-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              <span>📊 Overview &amp; KPIs</span>
            </button>
          </li>
          <li>
            <button
              className={`manufacturer-nav-item ${activeTab === 'medicines' ? 'active' : ''}`}
              onClick={() => setActiveTab('medicines')}
            >
              <span>💊 Medicine Catalog</span>
              <span className="manufacturer-nav-pill">{medicines.length}</span>
            </button>
          </li>
          <li>
            <button
              className={`manufacturer-nav-item ${activeTab === 'create-batch' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('create-batch');
                setBatchId(generateAutoBatchId());
              }}
            >
              <span>⚗️ Formulate &amp; Mint Batch</span>
            </button>
          </li>
          <li>
            <button
              className={`manufacturer-nav-item ${activeTab === 'batches' ? 'active' : ''}`}
              onClick={() => setActiveTab('batches')}
            >
              <span>📦 Batch Inventory</span>
              <span className="manufacturer-nav-pill">{batches.length}</span>
            </button>
          </li>
          <li>
            <button
              className={`manufacturer-nav-item ${activeTab === 'qr-center' ? 'active' : ''}`}
              onClick={() => setActiveTab('qr-center')}
            >
              <span>📱 QR Verification Center</span>
            </button>
          </li>
        </ul>

        <div className="manufacturer-sidebar-footer">
          <div style={{ fontWeight: 600, color: '#FFFFFF', marginBottom: '2px' }}>{session.user.name}</div>
          <div style={{ color: '#94A3B8', fontSize: '0.72rem' }}>Role: Drug Manufacturer</div>
          <div style={{ color: '#0D9488', fontSize: '0.72rem', marginTop: '6px', fontWeight: 600 }}>
            ● Verified Production Node
          </div>
        </div>
      </aside>

      {/* 2. Main Content Canvas (#F0F7FA) */}
      <main className="manufacturer-main">
        {/* Header Section */}
        <header className="manufacturer-header">
          <div className="manufacturer-title-row">
            <div className="manufacturer-header-icon">🏭</div>
            <div>
              <h1>{session.user.organizationName || 'Apex Laboratories Console'}</h1>
              <p>
                Pharmaceutical Synthesis &bull; Facility ID: <strong style={{ color: '#183B4E' }}>{session.user.organizationId || 'ORG-MFG-01'}</strong> &bull; License: <strong style={{ color: '#183B4E' }}>{session.user.licenseNumber || 'MFG-IND-88219'}</strong>
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="mfg-badge-verified">
              ✓ GMP Certified Facility
            </span>
            <button className="btn-mfg-secondary" onClick={loadAllData} disabled={loading} title="Refresh live data">
              {loading ? 'Refreshing...' : '🔄 Refresh'}
            </button>
            <button
              className="btn-mfg-primary"
              onClick={() => {
                setActiveTab('create-batch');
                setBatchId(generateAutoBatchId());
              }}
            >
              + New Batch
            </button>
          </div>
        </header>

        {/* Global Feedback Banner */}
        {feedback && (
          <div
            className={feedback.type === 'success' ? 'mfg-badge-verified' : 'mfg-badge-alert'}
            style={{ width: '100%', padding: '12px 18px', marginBottom: '18px', boxSizing: 'border-box', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div>
              <strong>{feedback.type === 'success' ? '✓ Success: ' : '⚠️ Error: '}</strong>
              {feedback.message}
            </div>
            <button
              onClick={() => setFeedback(null)}
              style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1.2rem', fontWeight: 'bold' }}
            >
              &times;
            </button>
          </div>
        )}

        {/* Warning Alert if Expired or Recalled Batches Exist */}
        {(stats.expiredBatches > 0 || stats.recalledBatches > 0) && (
          <div
            className="mfg-badge-alert"
            style={{ width: '100%', padding: '14px 18px', marginBottom: '22px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: '12px' }}
          >
            <span style={{ fontSize: '1.4rem' }}>🚨</span>
            <div>
              <strong>Supply Chain Attention Required: </strong>
              {stats.expiredBatches > 0 && <span>{stats.expiredBatches} batch(es) have expired. </span>}
              {stats.recalledBatches > 0 && <span>{stats.recalledBatches} batch(es) are flagged with active recall notices.</span>}
            </div>
          </div>
        )}

        {/* TAB 1: OVERVIEW & KPIS */}
        {activeTab === 'overview' && (
          <div>
            {/* KPI Cards Grid */}
            <div className="mfg-metrics-grid">
              <div className="mfg-card">
                <div className="mfg-metric-label">Registered Medicines</div>
                <div className="mfg-metric-value">{stats.totalMedicines}</div>
                <div className="mfg-metric-sub">Active drug master formulations</div>
              </div>

              <div className="mfg-card">
                <div className="mfg-metric-label">Total Batches Minted</div>
                <div className="mfg-metric-value" style={{ color: '#0D9488' }}>{stats.totalBatches}</div>
                <div className="mfg-metric-sub">Immutable production lots</div>
              </div>

              <div className="mfg-card">
                <div className="mfg-metric-label">Active Batches</div>
                <div className="mfg-metric-value" style={{ color: '#166534' }}>{stats.activeBatches}</div>
                <div className="mfg-metric-sub">Currently valid in supply chain</div>
              </div>

              <div className="mfg-card">
                <div className="mfg-metric-label">Expired Batches</div>
                <div className="mfg-metric-value" style={{ color: stats.expiredBatches > 0 ? '#991B1B' : '#183B4E' }}>
                  {stats.expiredBatches}
                </div>
                <div className="mfg-metric-sub">Past regulatory expiration date</div>
              </div>

              <div className="mfg-card">
                <div className="mfg-metric-label">Recalled Batches</div>
                <div className="mfg-metric-value" style={{ color: stats.recalledBatches > 0 ? '#92400E' : '#183B4E' }}>
                  {stats.recalledBatches}
                </div>
                <div className="mfg-metric-sub">Security or quality flagged</div>
              </div>
            </div>

            {/* Quick Operations & Recent Activity Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '22px' }}>
              {/* Quick Operations */}
              <div className="mfg-section-card">
                <div className="mfg-card-title-bar">
                  <h3>⚡ Quick Operations</h3>
                </div>
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <button
                    className="btn-mfg-primary"
                    style={{ justifyContent: 'flex-start', padding: '14px 18px', textAlign: 'left' }}
                    onClick={() => {
                      setActiveTab('create-batch');
                      setBatchId(generateAutoBatchId());
                    }}
                  >
                    <span style={{ fontSize: '1.3rem', marginRight: '8px' }}>⚗️</span>
                    <div>
                      <div style={{ fontWeight: 600 }}>Formulate &amp; Mint Batch</div>
                      <div style={{ fontSize: '0.75rem', opacity: 0.9, fontWeight: 400 }}>
                        Issue unique ID, register expiry and generate QR code
                      </div>
                    </div>
                  </button>

                  <button
                    className="btn-mfg-secondary"
                    style={{ justifyContent: 'flex-start', padding: '14px 18px', textAlign: 'left' }}
                    onClick={() => {
                      setActiveTab('medicines');
                      setShowRegisterMedicineModal(true);
                    }}
                  >
                    <span style={{ fontSize: '1.3rem', marginRight: '8px' }}>💊</span>
                    <div>
                      <div style={{ fontWeight: 600, color: '#183B4E' }}>Register New Drug Spec</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 400 }}>
                        Add medicine name, strength, dosage, and packaging
                      </div>
                    </div>
                  </button>

                  <button
                    className="btn-mfg-secondary"
                    style={{ justifyContent: 'flex-start', padding: '14px 18px', textAlign: 'left' }}
                    onClick={() => setActiveTab('qr-center')}
                  >
                    <span style={{ fontSize: '1.3rem', marginRight: '8px' }}>📱</span>
                    <div>
                      <div style={{ fontWeight: 600, color: '#183B4E' }}>QR Labeling Center</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 400 }}>
                        Export, download, and print physical package labels
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Recent Batch Activity */}
              <div className="mfg-section-card">
                <div className="mfg-card-title-bar">
                  <h3>🕒 Recent Batch Production</h3>
                  <button
                    onClick={() => setActiveTab('batches')}
                    style={{ background: 'transparent', border: 'none', color: '#0D9488', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 600 }}
                  >
                    View All &rarr;
                  </button>
                </div>

                <div style={{ padding: '20px' }}>
                  {batches.length === 0 ? (
                    <p style={{ color: '#64748B', margin: 0 }}>No batches created yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {batches.slice(0, 4).map((b) => (
                        <div
                          key={b.batchId}
                          style={{
                            padding: '12px 14px',
                            background: '#F8FAFC',
                            border: '1px solid #D9E5EC',
                            borderRadius: '8px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <div>
                            <div style={{ fontFamily: 'monospace', fontSize: '0.85rem', fontWeight: 700, color: '#0D9488' }}>
                              {b.batchId}
                            </div>
                            <div style={{ fontSize: '0.9rem', color: '#183B4E', fontWeight: 600, marginTop: '2px' }}>
                              {b.drugName}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                              Qty: {b.quantity.toLocaleString()} units &bull; Exp: {new Date(b.expiryDate).toLocaleDateString()}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <StatusBadge status={b.currentStatus} />
                            <div style={{ marginTop: '6px' }}>
                              <button
                                className="btn-mfg-secondary"
                                style={{ fontSize: '0.72rem', padding: '4px 8px' }}
                                onClick={() => setSelectedBatchForQr(b)}
                              >
                                📱 QR
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MEDICINE MANAGEMENT */}
        {activeTab === 'medicines' && (
          <div className="mfg-section-card">
            <div className="mfg-card-title-bar">
              <div>
                <h2>Medicine Master Catalog</h2>
                <p style={{ color: '#64748B', fontSize: '0.85rem', margin: '2px 0 0' }}>
                  Standardized drug definitions registered for {session.user.organizationName}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <input
                  type="text"
                  placeholder="Search by drug name or generic..."
                  className="mfg-input"
                  style={{ width: '280px' }}
                  value={medicineSearch}
                  onChange={(e) => setMedicineSearch(e.target.value)}
                />
                <button className="btn-mfg-primary" onClick={() => setShowRegisterMedicineModal(true)}>
                  + Register Medicine
                </button>
              </div>
            </div>

            <div className="mfg-table-wrapper">
              {filteredMedicines.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '48px 20px', color: '#64748B' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🔍</div>
                  <p style={{ fontSize: '0.95rem' }}>No medicines found matching your search.</p>
                  <button
                    className="btn-mfg-secondary"
                    style={{ marginTop: '12px' }}
                    onClick={() => setShowRegisterMedicineModal(true)}
                  >
                    Register First Medicine
                  </button>
                </div>
              ) : (
                <table className="mfg-table">
                  <thead>
                    <tr>
                      <th>Medicine ID</th>
                      <th>Trade Name</th>
                      <th>Generic Name</th>
                      <th>Dosage Form</th>
                      <th>Strength</th>
                      <th>Packaging</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMedicines.map((m) => {
                      const mId = m.medicineId || m.id || '';
                      return (
                        <tr key={mId}>
                          <td>
                            <span style={{ fontFamily: 'monospace', color: '#0D9488', fontWeight: 700 }}>
                              {mId}
                            </span>
                          </td>
                          <td style={{ fontWeight: 600, color: '#183B4E' }}>{m.name}</td>
                          <td style={{ color: '#64748B' }}>{m.genericName}</td>
                          <td>
                            <span className="mfg-badge-info">
                              {m.dosageForm || 'N/A'}
                            </span>
                          </td>
                          <td style={{ color: '#183B4E' }}>{m.strength || 'Standard'}</td>
                          <td style={{ color: '#64748B', fontSize: '0.85rem' }}>
                            {m.packaging || 'Standard Packaging'}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '8px' }}>
                              <button
                                className="btn-mfg-secondary"
                                style={{ fontSize: '0.78rem', padding: '6px 10px' }}
                                onClick={() => openEditMedicine(m)}
                              >
                                ✏️ Edit
                              </button>
                              <button
                                className="btn-mfg-primary"
                                style={{ fontSize: '0.78rem', padding: '6px 10px' }}
                                onClick={() => {
                                  handleSelectMedicine(m);
                                  setActiveTab('create-batch');
                                }}
                              >
                                ⚗️ Mint Batch
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: CREATE BATCH */}
        {activeTab === 'create-batch' && (
          <div style={{ maxWidth: '840px', margin: '0 auto' }}>
            <div className="mfg-section-card" style={{ padding: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', margin: 0, color: '#183B4E' }}>Formulate &amp; Mint Medicine Batch</h2>
                  <p style={{ color: '#64748B', fontSize: '0.85rem', marginTop: '4px' }}>
                    Create an immutable, traceable pharmaceutical lot verified with cryptographic provenance
                  </p>
                </div>
                <button className="btn-mfg-secondary" onClick={() => setBatchId(generateAutoBatchId())}>
                  🎲 Generate New Batch ID
                </button>
              </div>

              {recentlyCreatedBatch && (
                <div
                  className="mfg-badge-verified"
                  style={{
                    width: '100%',
                    padding: '16px 20px',
                    marginBottom: '24px',
                    borderRadius: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    boxSizing: 'border-box',
                  }}
                >
                  <div>
                    <div style={{ color: '#166534', fontWeight: 700, fontSize: '0.95rem' }}>
                      ✓ Batch {recentlyCreatedBatch.batchId} Ready for Labeling!
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#166534', marginTop: '2px' }}>
                      {recentlyCreatedBatch.drugName} &bull; {recentlyCreatedBatch.quantity} units
                    </div>
                  </div>
                  <button
                    className="btn-mfg-primary"
                    style={{ padding: '8px 14px', fontSize: '0.85rem' }}
                    onClick={() => setSelectedBatchForQr(recentlyCreatedBatch)}
                  >
                    📱 Preview &amp; Print QR Label
                  </button>
                </div>
              )}

              <form onSubmit={handleCreateBatch} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {/* Medicine Preset Selector */}
                <div>
                  <label className="mfg-label">
                    Select Registered Medicine Specification
                  </label>
                  <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                    <select
                      className="mfg-input"
                      style={{ flex: 1 }}
                      value={selectedMedicineId}
                      onChange={(e) => onMedicineDropdownChange(e.target.value)}
                    >
                      <option value="">-- Choose from Registered Medicines --</option>
                      {medicines.map((m) => {
                        const mId = m.medicineId || m.id || '';
                        return (
                          <option key={mId} value={mId}>
                            {m.name} ({m.genericName}) - {m.strength || m.dosageForm}
                          </option>
                        );
                      })}
                    </select>
                    <button
                      type="button"
                      className="btn-mfg-secondary"
                      onClick={() => setShowRegisterMedicineModal(true)}
                    >
                      + New Spec
                    </button>
                  </div>
                </div>

                {/* Batch ID and Facility */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <label className="mfg-label">
                      Batch Identifier (Global Standard)
                    </label>
                    <input
                      type="text"
                      className="mfg-input"
                      style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0D9488' }}
                      value={batchId}
                      onChange={(e) => setBatchId(e.target.value.toUpperCase())}
                      placeholder="MED-20261015-ABCDE"
                      required
                    />
                    <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
                      Unique across all supply chain nodes
                    </span>
                  </div>

                  <div>
                    <label className="mfg-label">
                      Production Facility / Cleanroom
                    </label>
                    <input
                      type="text"
                      className="mfg-input"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Apex Plant 1, Cleanroom Suite C"
                      required
                    />
                  </div>
                </div>

                {/* Drug Trade Name & Generic Name */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <label className="mfg-label">Drug Trade Name</label>
                    <input
                      type="text"
                      className="mfg-input"
                      value={drugName}
                      onChange={(e) => setDrugName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="mfg-label">Generic Name / API</label>
                    <input
                      type="text"
                      className="mfg-input"
                      value={genericName}
                      onChange={(e) => setGenericName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Strength, Dosage, Packaging */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="mfg-label">Strength</label>
                    <input
                      type="text"
                      className="mfg-input"
                      value={strength}
                      onChange={(e) => setStrength(e.target.value)}
                      placeholder="e.g. 500mg or 10mg/mL"
                    />
                  </div>
                  <div>
                    <label className="mfg-label">Dosage / Form</label>
                    <input
                      type="text"
                      className="mfg-input"
                      value={dosage}
                      onChange={(e) => setDosage(e.target.value)}
                      placeholder="e.g. Tablet, IV Infusion"
                      required
                    />
                  </div>
                  <div>
                    <label className="mfg-label">Packaging</label>
                    <input
                      type="text"
                      className="mfg-input"
                      value={packaging}
                      onChange={(e) => setPackaging(e.target.value)}
                      placeholder="e.g. 10x10 Blister Pack"
                    />
                  </div>
                </div>

                {/* Quantity, Mfg Date, Expiry Date */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="mfg-label">Formulation Units (Quantity)</label>
                    <input
                      type="number"
                      className="mfg-input"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value === '' ? '' : Number(e.target.value))}
                      min={1}
                      required
                    />
                  </div>
                  <div>
                    <label className="mfg-label">Manufacturing Date</label>
                    <input
                      type="date"
                      className="mfg-input"
                      value={mfgDate}
                      onChange={(e) => setMfgDate(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="mfg-label">Expiry Date (Must be &gt; Mfg)</label>
                    <input
                      type="date"
                      className="mfg-input"
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Organization Lock Note */}
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: '8px',
                    background: '#F8FAFC',
                    border: '1px solid #D9E5EC',
                    fontSize: '0.82rem',
                    color: '#64748B',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span>🔒</span>
                  <span>
                    This batch will be anchored to manufacturer{' '}
                    <strong style={{ color: '#183B4E' }}>{session.user.organizationName}</strong> (
                    <span style={{ fontFamily: 'monospace', color: '#0D9488' }}>{session.user.organizationId || 'ORG-MFG-01'}</span>). Identity is cryptographically enforced.
                  </span>
                </div>

                <button
                  type="submit"
                  className="btn-mfg-primary"
                  disabled={submittingBatch}
                  style={{ marginTop: '8px', padding: '14px', fontSize: '1rem', justifyContent: 'center' }}
                >
                  {submittingBatch ? 'Registering Batch on Ledger...' : '✓ Mint Batch & Generate Cryptographic QR'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 4: BATCH INVENTORY & TRACKING */}
        {activeTab === 'batches' && (
          <div className="mfg-section-card">
            <div className="mfg-card-title-bar">
              <div>
                <h2>Production Batch Inventory</h2>
                <p style={{ color: '#64748B', fontSize: '0.85rem', margin: '2px 0 0' }}>
                  Full provenance and lifecycle tracking for manufactured pharmaceutical lots
                </p>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Search batch ID or drug..."
                  className="mfg-input"
                  style={{ width: '240px' }}
                  value={batchSearch}
                  onChange={(e) => setBatchSearch(e.target.value)}
                />

                <select
                  className="mfg-input"
                  style={{ width: '180px' }}
                  value={batchStatusFilter}
                  onChange={(e) => setBatchStatusFilter(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="MANUFACTURED">MANUFACTURED</option>
                  <option value="IN_TRANSIT_TO_DISTRIBUTOR">IN TRANSIT</option>
                  <option value="DELIVERED">DELIVERED</option>
                  <option value="RECALLED">RECALLED</option>
                </select>
              </div>
            </div>

            <div className="mfg-table-wrapper">
              {filteredBatches.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '48px 20px', color: '#64748B' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>📦</div>
                  <p>No batches found matching filter criteria.</p>
                </div>
              ) : (
                <table className="mfg-table">
                  <thead>
                    <tr>
                      <th>Batch Identifier</th>
                      <th>Drug / Specification</th>
                      <th>Units Available</th>
                      <th>Mfg / Expiry</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBatches.map((b) => (
                      <tr key={b.batchId}>
                        <td>
                          <div style={{ fontFamily: 'monospace', color: '#0D9488', fontWeight: 700 }}>
                            {b.batchId}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                            {b.currentLocation}
                          </div>
                        </td>

                        <td>
                          <div style={{ fontWeight: 600, color: '#183B4E' }}>{b.drugName}</div>
                          <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                            {b.genericName} &bull; {b.dosage}
                          </div>
                        </td>

                        <td>
                          <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#183B4E' }}>
                            {b.remainingQuantity.toLocaleString()}
                          </span>{' '}
                          <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                            / {b.quantity.toLocaleString()}
                          </span>
                        </td>

                        <td style={{ fontSize: '0.82rem' }}>
                          <div>Mfg: {new Date(b.manufacturingDate).toLocaleDateString()}</div>
                          <div style={{ color: new Date(b.expiryDate).getTime() < Date.now() ? '#991B1B' : '#64748B', fontWeight: new Date(b.expiryDate).getTime() < Date.now() ? 700 : 'normal' }}>
                            Exp: {new Date(b.expiryDate).toLocaleDateString()}
                            {new Date(b.expiryDate).getTime() < Date.now() && ' (EXPIRED)'}
                          </div>
                        </td>

                        <td>
                          <StatusBadge status={b.currentStatus} />
                        </td>

                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '8px' }}>
                            <button
                              className="btn-mfg-secondary"
                              style={{ fontSize: '0.75rem', padding: '6px 10px' }}
                              onClick={() => setSelectedBatchForQr(b)}
                            >
                              📱 QR Label
                            </button>

                            {b.currentStatus === 'MANUFACTURED' && (
                              <button
                                className="btn-mfg-primary"
                                style={{ fontSize: '0.75rem', padding: '6px 10px' }}
                                onClick={() => setDispatchBatchId(b.batchId)}
                              >
                                🚚 Dispatch
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: QR VERIFICATION & LABELING CENTER */}
        {activeTab === 'qr-center' && (
          <div>
            <div style={{ marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.4rem', color: '#183B4E', margin: '0 0 4px' }}>QR Verification &amp; Packaging Labels</h2>
              <p style={{ color: '#64748B', fontSize: '0.85rem', margin: 0 }}>
                Standard GS1-compatible cryptographic QR labels for pharmaceutical packaging inspection
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                gap: '20px',
              }}
            >
              {batches.map((b) => {
                const verifyUrl = `${window.location.origin}/?verify=${encodeURIComponent(b.batchId)}`;
                return (
                  <div
                    key={b.batchId}
                    className="mfg-card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <span style={{ fontFamily: 'monospace', fontSize: '0.95rem', fontWeight: 700, color: '#0D9488' }}>
                          {b.batchId}
                        </span>
                        <StatusBadge status={b.currentStatus} />
                      </div>

                      <div style={{ marginTop: '8px', fontSize: '1rem', fontWeight: 600, color: '#183B4E' }}>
                        {b.drugName}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '2px' }}>
                        {b.genericName} &bull; {b.dosage}
                      </div>

                      <div
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #D9E5EC',
                          borderRadius: '8px',
                          padding: '12px',
                          display: 'flex',
                          justifyContent: 'center',
                          margin: '16px auto',
                          width: '140px',
                        }}
                      >
                        <svg width="116" height="116" viewBox="0 0 200 200" fill="#183B4E">
                          <rect x="10" y="10" width="50" height="50" fill="#174A6E" rx="4" />
                          <rect x="20" y="20" width="30" height="30" fill="#FFFFFF" rx="2" />
                          <rect x="27" y="27" width="16" height="16" fill="#0D9488" rx="2" />
                          <rect x="140" y="10" width="50" height="50" fill="#174A6E" rx="4" />
                          <rect x="150" y="20" width="30" height="30" fill="#FFFFFF" rx="2" />
                          <rect x="157" y="27" width="16" height="16" fill="#0D9488" rx="2" />
                          <rect x="10" y="140" width="50" height="50" fill="#174A6E" rx="4" />
                          <rect x="20" y="150" width="30" height="30" fill="#FFFFFF" rx="2" />
                          <rect x="27" y="157" width="16" height="16" fill="#0D9488" rx="2" />
                          <rect x="75" y="75" width="14" height="14" fill="#0F766E" />
                          <rect x="95" y="95" width="14" height="14" fill="#0D9488" rx="2" />
                          <rect x="155" y="175" width="14" height="14" fill="#0D9488" />
                        </svg>
                      </div>

                      <div
                        style={{
                          fontSize: '0.72rem',
                          color: '#64748B',
                          background: '#F0F7FA',
                          border: '1px solid #D9E5EC',
                          padding: '6px 8px',
                          borderRadius: '6px',
                          wordBreak: 'break-all',
                          textAlign: 'center',
                        }}
                      >
                        {verifyUrl}
                      </div>
                    </div>

                    <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <button
                        className="btn-mfg-primary"
                        style={{ fontSize: '0.78rem', padding: '8px 10px', justifyContent: 'center' }}
                        onClick={() => setSelectedBatchForQr(b)}
                      >
                        🖨️ Print Label
                      </button>
                      <button
                        className="btn-mfg-secondary"
                        style={{ fontSize: '0.78rem', padding: '8px 10px', justifyContent: 'center' }}
                        onClick={() => {
                          navigator.clipboard?.writeText(verifyUrl);
                          alert('Verification link copied to clipboard!');
                        }}
                      >
                        📋 Copy Link
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* REGISTER MEDICINE MODAL */}
      {showRegisterMedicineModal && (
        <div className="mfg-modal-backdrop" onClick={() => setShowRegisterMedicineModal(false)}>
          <div className="mfg-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="mfg-modal-header">
              <h3>💊 Register New Medicine Specification</h3>
              <button className="mfg-modal-close" onClick={() => setShowRegisterMedicineModal(false)}>✕</button>
            </div>

            <form onSubmit={handleRegisterMedicine}>
              <div className="mfg-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label className="mfg-label">Drug Trade Name *</label>
                  <input
                    type="text"
                    className="mfg-input"
                    placeholder="e.g. Paracetamol Infusion USP"
                    value={medName}
                    onChange={(e) => setMedName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="mfg-label">Generic Name (API) *</label>
                  <input
                    type="text"
                    className="mfg-input"
                    placeholder="e.g. Paracetamol / Acetaminophen"
                    value={medGenericName}
                    onChange={(e) => setMedGenericName(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="mfg-label">Dosage Form</label>
                    <input
                      type="text"
                      className="mfg-input"
                      placeholder="e.g. Injection, Tablet, Syrup"
                      value={medDosageForm}
                      onChange={(e) => setMedDosageForm(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mfg-label">Strength</label>
                    <input
                      type="text"
                      className="mfg-input"
                      placeholder="e.g. 500mg, 10mg/mL"
                      value={medStrength}
                      onChange={(e) => setMedStrength(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="mfg-label">Standard Packaging</label>
                  <input
                    type="text"
                    className="mfg-input"
                    placeholder="e.g. 100mL Glass Vial / 10x10 Blister"
                    value={medPackaging}
                    onChange={(e) => setMedPackaging(e.target.value)}
                  />
                </div>

                <div>
                  <label className="mfg-label">Description / Indications</label>
                  <textarea
                    className="mfg-input"
                    rows={3}
                    placeholder="Enter therapeutic indications, storage requirements, etc."
                    value={medDescription}
                    onChange={(e) => setMedDescription(e.target.value)}
                  />
                </div>
              </div>

              <div className="mfg-modal-footer">
                <button
                  type="button"
                  className="btn-mfg-secondary"
                  onClick={() => setShowRegisterMedicineModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-mfg-primary" disabled={registeringMed}>
                  {registeringMed ? 'Saving Specification...' : '✓ Register Medicine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MEDICINE MODAL */}
      {editingMedicine && (
        <div className="mfg-modal-backdrop" onClick={() => setEditingMedicine(null)}>
          <div className="mfg-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="mfg-modal-header">
              <div>
                <h3>✏️ Edit Medicine Details</h3>
                <div style={{ fontSize: '0.8rem', color: '#0D9488', marginTop: '2px', fontWeight: 600 }}>
                  {editingMedicine.name} ({editingMedicine.medicineId || editingMedicine.id})
                </div>
              </div>
              <button className="mfg-modal-close" onClick={() => setEditingMedicine(null)}>✕</button>
            </div>

            <form onSubmit={handleUpdateMedicine}>
              <div className="mfg-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="mfg-label">Dosage Form</label>
                    <input
                      type="text"
                      className="mfg-input"
                      value={editDosageForm}
                      onChange={(e) => setEditDosageForm(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mfg-label">Strength</label>
                    <input
                      type="text"
                      className="mfg-input"
                      value={editStrength}
                      onChange={(e) => setEditStrength(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="mfg-label">Packaging Specifications</label>
                  <input
                    type="text"
                    className="mfg-input"
                    value={editPackaging}
                    onChange={(e) => setEditPackaging(e.target.value)}
                  />
                </div>

                <div>
                  <label className="mfg-label">Therapeutic Description / Notes</label>
                  <textarea
                    className="mfg-input"
                    rows={3}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                  />
                </div>
              </div>

              <div className="mfg-modal-footer">
                <button
                  type="button"
                  className="btn-mfg-secondary"
                  onClick={() => setEditingMedicine(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-mfg-primary" disabled={savingEditMed}>
                  {savingEditMed ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DISPATCH TO DISTRIBUTOR MODAL */}
      {dispatchBatchId && (
        <div className="mfg-modal-backdrop" onClick={() => setDispatchBatchId(null)}>
          <div className="mfg-modal-card" style={{ maxWidth: '460px' }} onClick={(e) => e.stopPropagation()}>
            <div className="mfg-modal-header">
              <h3>🚚 Dispatch Batch: {dispatchBatchId}</h3>
              <button className="mfg-modal-close" onClick={() => setDispatchBatchId(null)}>✕</button>
            </div>

            <div className="mfg-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ color: '#64748B', fontSize: '0.82rem', margin: 0 }}>
                Hand over batch custody to authorized distributor partner
              </p>
              <div>
                <label className="mfg-label">Dispatch Location</label>
                <input
                  type="text"
                  className="mfg-input"
                  value={dispatchLocation}
                  onChange={(e) => setDispatchLocation(e.target.value)}
                />
              </div>
              <div>
                <label className="mfg-label">Departure Temperature (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  className="mfg-input"
                  value={dispatchTemp}
                  onChange={(e) => setDispatchTemp(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="mfg-label">Transit Notes / Courier</label>
                <input
                  type="text"
                  className="mfg-input"
                  value={dispatchNotes}
                  onChange={(e) => setDispatchNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="mfg-modal-footer">
              <button
                type="button"
                className="btn-mfg-secondary"
                onClick={() => setDispatchBatchId(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-mfg-primary"
                onClick={() => handleDispatch(dispatchBatchId)}
              >
                Confirm Dispatch
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR CODE MODAL */}
      {selectedBatchForQr && (
        <QrModal batch={selectedBatchForQr} onClose={() => setSelectedBatchForQr(null)} />
      )}
    </div>
  );
};

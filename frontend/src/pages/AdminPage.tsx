import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { UserSession, Organization, User, AdminActivity, OrganizationType, UserRole } from '../types';
import { RoleBadge } from '../components/RoleBadge';
import {
  LayoutDashboardIcon,
  BuildingIcon,
  UsersIcon,
  ClipboardIcon,
  ShieldAlertIcon,
  RefreshIcon,
  PlusIcon,
  CloseIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  ShieldCheckIcon,
} from '../components/Icons';

interface Props {
  session: UserSession | null;
  onOpenLogin: () => void;
}

type AdminSection = 'overview' | 'organizations' | 'users' | 'activities' | 'safety';

export const AdminPage: React.FC<Props> = ({ session, onOpenLogin }) => {
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const [metrics, setMetrics] = useState<any>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [activities, setActivities] = useState<AdminActivity[]>([]);

  const [orgSearch, setOrgSearch] = useState('');
  const [orgTypeFilter, setOrgTypeFilter] = useState<string>('');
  const [orgStatusFilter, setOrgStatusFilter] = useState<string>('');

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('');
  const [userActiveFilter, setUserActiveFilter] = useState<string>('');

  const [activitySearch, setActivitySearch] = useState('');

  const [showCreateOrgModal, setShowCreateOrgModal] = useState(false);
  const [showEditOrgModal, setShowEditOrgModal] = useState<Organization | null>(null);
  const [showViewOrgModal, setShowViewOrgModal] = useState<Organization | null>(null);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);

  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgType, setNewOrgType] = useState<OrganizationType>('MANUFACTURER');
  const [newOrgAddress, setNewOrgAddress] = useState('');
  const [newOrgEmail, setNewOrgEmail] = useState('');
  const [newOrgLicense, setNewOrgLicense] = useState('');
  const [newOrgWallet, setNewOrgWallet] = useState('');
  const [submittingOrg, setSubmittingOrg] = useState(false);

  const [editOrgName, setEditOrgName] = useState('');
  const [editOrgAddress, setEditOrgAddress] = useState('');
  const [editOrgEmail, setEditOrgEmail] = useState('');
  const [editOrgWallet, setEditOrgWallet] = useState('');
  const [submittingEditOrg, setSubmittingEditOrg] = useState(false);

  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('MANUFACTURER');
  const [newUserOrgId, setNewUserOrgId] = useState('');
  const [submittingUser, setSubmittingUser] = useState(false);

  const [recallBatchId, setRecallBatchId] = useState('');
  const [recallReason, setRecallReason] = useState('Subpotency detected during post-market surveillance testing');
  const [recalling, setRecalling] = useState(false);

  const loadAdminData = async () => {
    if (!session || session.user.role !== 'ADMIN') return;
    setLoading(true);
    setErrorBanner(null);

    try {
      const [metricsData, orgsData, usersData, actsData] = await Promise.all([
        api.getAdminMetrics(session.token).catch(() => null),
        api.getOrganizations(session.token).catch(() => []),
        api.getUsers(session.token).catch(() => []),
        api.getAdminActivities(session.token, 50).catch(() => []),
      ]);

      setMetrics(metricsData);
      setOrganizations(orgsData);
      setUsers(usersData);
      setActivities(actsData);

      if (orgsData.length > 0 && !newUserOrgId) {
        setNewUserOrgId(orgsData[0].organizationId);
      }
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to load administrative records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [session]);

  const showSuccess = (msg: string) => {
    setSuccessBanner(msg);
    setTimeout(() => setSuccessBanner(null), 5000);
  };

  const handleCreateOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setSubmittingOrg(true);
    setErrorBanner(null);

    try {
      await api.createOrganization(session.token, {
        name: newOrgName,
        type: newOrgType,
        address: newOrgAddress,
        contactEmail: newOrgEmail,
        licenseNumber: newOrgLicense,
        walletAddress: newOrgWallet || undefined,
      });

      showSuccess(`Organization '${newOrgName}' successfully accredited and registered.`);
      setShowCreateOrgModal(false);
      setNewOrgName('');
      setNewOrgAddress('');
      setNewOrgEmail('');
      setNewOrgLicense('');
      setNewOrgWallet('');
      loadAdminData();
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to create organization');
    } finally {
      setSubmittingOrg(false);
    }
  };

  const handleOpenEditOrg = (org: Organization) => {
    setShowEditOrgModal(org);
    setEditOrgName(org.name);
    setEditOrgAddress(org.address);
    setEditOrgEmail(org.contactEmail);
    setEditOrgWallet(org.walletAddress || '');
  };

  const handleUpdateOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !showEditOrgModal) return;
    setSubmittingEditOrg(true);
    setErrorBanner(null);

    try {
      await api.updateOrganization(session.token, showEditOrgModal.organizationId, {
        name: editOrgName,
        address: editOrgAddress,
        contactEmail: editOrgEmail,
        walletAddress: editOrgWallet || undefined,
      });

      showSuccess(`Organization '${editOrgName}' details updated.`);
      setShowEditOrgModal(null);
      loadAdminData();
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to update organization');
    } finally {
      setSubmittingEditOrg(false);
    }
  };

  const handleToggleOrgStatus = async (org: Organization) => {
    if (!session) return;
    const newStatus = org.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const actionLabel = newStatus === 'ACTIVE' ? 'activate' : 'deactivate';

    if (
      !confirm(
        `Confirm ${actionLabel} for '${org.name}'? Historical supply chain and batch records will remain intact.`
      )
    ) {
      return;
    }

    try {
      await api.setOrganizationStatus(session.token, org.organizationId, newStatus);
      showSuccess(`Organization '${org.name}' is now ${newStatus}.`);
      loadAdminData();
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to change organization status');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setSubmittingUser(true);
    setErrorBanner(null);

    try {
      await api.createUser(session.token, {
        name: newUserName,
        email: newUserEmail,
        password: newUserPassword,
        role: newUserRole,
        organizationId: newUserOrgId,
      });

      showSuccess(`User account '${newUserName}' (${newUserRole}) created successfully.`);
      setShowCreateUserModal(false);
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPassword('');
      loadAdminData();
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to create user account');
    } finally {
      setSubmittingUser(false);
    }
  };

  const handleToggleUserStatus = async (user: User) => {
    if (!session) return;
    const nextStatus = !user.isActive;
    const actionLabel = nextStatus ? 'activate' : 'deactivate';

    if (!confirm(`Are you sure you want to ${actionLabel} user account '${user.name}'?`)) {
      return;
    }

    try {
      await api.setUserStatus(session.token, user.id, nextStatus);
      showSuccess(`User '${user.name}' account is now ${nextStatus ? 'Active' : 'Deactivated'}.`);
      loadAdminData();
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to change user status');
    }
  };

  const handleTriggerRecall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !recallBatchId.trim()) return;

    if (!confirm(`Trigger irreversible regulatory recall for ${recallBatchId}?`)) {
      return;
    }

    setRecalling(true);
    try {
      await api.recall(session.token, recallBatchId.trim().toUpperCase(), recallReason);
      showSuccess(`Emergency recall issued for batch ${recallBatchId}.`);
      setRecallBatchId('');
      loadAdminData();
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to trigger recall');
    } finally {
      setRecalling(false);
    }
  };

  if (!session || session.user.role !== 'ADMIN') {
    return (
      <div style={{ maxWidth: '520px', margin: '72px auto', textAlign: 'center', padding: '36px' }} className="pharma-card">
        <div
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '12px',
            background: 'var(--primary-subtle)',
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          <ShieldCheckIcon size={26} />
        </div>
        <h2 style={{ fontSize: '1.35rem', marginBottom: '8px' }}>National Drug Regulatory Console</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '22px', lineHeight: 1.55 }}>
          Institutional accreditation, user access governance, and emergency recall controls require Admin authentication.
        </p>
        <button className="btn btn-primary" onClick={onOpenLogin}>
          Sign In as Regulator
        </button>
      </div>
    );
  }

  const filteredOrgs = organizations.filter((org) => {
    const matchesSearch =
      org.name.toLowerCase().includes(orgSearch.toLowerCase()) ||
      org.licenseNumber.toLowerCase().includes(orgSearch.toLowerCase()) ||
      org.contactEmail.toLowerCase().includes(orgSearch.toLowerCase()) ||
      org.organizationId.toLowerCase().includes(orgSearch.toLowerCase());
    const matchesType = !orgTypeFilter || org.type === orgTypeFilter;
    const matchesStatus = !orgStatusFilter || org.status === orgStatusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.organizationName && u.organizationName.toLowerCase().includes(userSearch.toLowerCase()));
    const matchesRole = !userRoleFilter || u.role === userRoleFilter;
    const matchesActive = userActiveFilter === '' ? true : userActiveFilter === 'ACTIVE' ? u.isActive : !u.isActive;
    return matchesSearch && matchesRole && matchesActive;
  });

  const filteredActivities = activities.filter((act) => {
    if (!activitySearch) return true;
    const q = activitySearch.toLowerCase();
    return (
      act.action.toLowerCase().includes(q) ||
      act.actorName.toLowerCase().includes(q) ||
      act.targetName.toLowerCase().includes(q) ||
      (act.details && act.details.toLowerCase().includes(q))
    );
  });

  return (
    <div className="portal-shell">
      {/* Left Regulatory Sidebar */}
      <aside className="portal-sidebar">
        <div className="portal-sidebar-header">
          <div className="portal-sidebar-badge">
            <ShieldCheckIcon size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#FFFFFF' }}>Regulatory Authority</div>
            <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Governance Console</div>
          </div>
        </div>

        <ul className="portal-nav-list">
          <li>
            <button
              className={`portal-nav-item ${activeSection === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveSection('overview')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                <LayoutDashboardIcon size={16} /> Overview
              </span>
            </button>
          </li>
          <li>
            <button
              className={`portal-nav-item ${activeSection === 'organizations' ? 'active' : ''}`}
              onClick={() => setActiveSection('organizations')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                <BuildingIcon size={16} /> Organizations
              </span>
              <span className="portal-nav-pill">{organizations.length}</span>
            </button>
          </li>
          <li>
            <button
              className={`portal-nav-item ${activeSection === 'users' ? 'active' : ''}`}
              onClick={() => setActiveSection('users')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                <UsersIcon size={16} /> User Access
              </span>
              <span className="portal-nav-pill">{users.length}</span>
            </button>
          </li>
          <li>
            <button
              className={`portal-nav-item ${activeSection === 'activities' ? 'active' : ''}`}
              onClick={() => setActiveSection('activities')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                <ClipboardIcon size={16} /> Audit Logs
              </span>
              <span className="portal-nav-pill">{activities.length}</span>
            </button>
          </li>
          <li>
            <button
              className={`portal-nav-item ${activeSection === 'safety' ? 'danger-active' : ''}`}
              onClick={() => setActiveSection('safety')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                <ShieldAlertIcon size={16} /> Safety &amp; Recalls
              </span>
            </button>
          </li>
        </ul>

        <div className="portal-sidebar-footer">
          <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#64748B' }}>
            Signed In Regulator
          </div>
          <div style={{ fontWeight: 600, color: '#F8FAFC', marginTop: '3px' }}>{session.user.name}</div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>{session.user.organizationName}</div>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="portal-main">
        {errorBanner && (
          <div className="alert-banner alert-banner-error">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangleIcon size={16} />
              <span>{errorBanner}</span>
            </div>
            <button
              onClick={() => setErrorBanner(null)}
              style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', display: 'inline-flex' }}
            >
              <CloseIcon size={15} />
            </button>
          </div>
        )}

        {successBanner && (
          <div className="alert-banner alert-banner-success">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircleIcon size={16} />
              <span>{successBanner}</span>
            </div>
            <button
              onClick={() => setSuccessBanner(null)}
              style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', display: 'inline-flex' }}
            >
              <CloseIcon size={15} />
            </button>
          </div>
        )}

        {/* OVERVIEW */}
        {activeSection === 'overview' && (
          <div>
            <div className="portal-header">
              <div>
                <h1>Regulatory Network Overview</h1>
                <p>Real-time oversight of accredited supply chain entities, credentials, and ledger batches.</p>
              </div>
              <button className="btn btn-secondary" onClick={loadAdminData} disabled={loading}>
                <RefreshIcon size={15} />
                {loading ? 'Refreshing...' : 'Refresh Data'}
              </button>
            </div>

            <div className="kpi-grid">
              <div className="kpi-card">
                <div className="kpi-label">
                  <span>Accredited Organizations</span>
                  <BuildingIcon size={16} style={{ color: 'var(--primary)' }} />
                </div>
                <div className="kpi-value">{metrics?.organizations?.total ?? organizations.length}</div>
                <div className="kpi-sub">
                  <span style={{ color: 'var(--status-verified-text)', fontWeight: 600 }}>
                    {metrics?.organizations?.active ?? organizations.filter((o) => o.status === 'ACTIVE').length} active
                  </span>{' '}
                  &middot; {metrics?.organizations?.inactive ?? organizations.filter((o) => o.status !== 'ACTIVE').length} inactive
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-label">
                  <span>Registered Accounts</span>
                  <UsersIcon size={16} style={{ color: 'var(--accent-blue)' }} />
                </div>
                <div className="kpi-value">{metrics?.users?.total ?? users.length}</div>
                <div className="kpi-sub">
                  {metrics?.users?.active ?? users.filter((u) => u.isActive).length} active institutional credentials
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-label">
                  <span>Audit Log Entries</span>
                  <ClipboardIcon size={16} style={{ color: '#6366F1' }} />
                </div>
                <div className="kpi-value">{activities.length}</div>
                <div className="kpi-sub">Immutable governance events</div>
              </div>

              <div className="kpi-card">
                <div className="kpi-label">
                  <span>Tracked Ledger Batches</span>
                  <ShieldCheckIcon size={16} style={{ color: 'var(--primary)' }} />
                </div>
                <div className="kpi-value" style={{ color: 'var(--primary)' }}>
                  {metrics?.batchesCount ?? 1}
                </div>
                <div className="kpi-sub">Serialized pharmaceutical lots</div>
              </div>
            </div>

            <div className="pharma-card" style={{ padding: '22px', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '14px' }}>
                Supply Chain Participants by Accreditation Type
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                {(['MANUFACTURER', 'DISTRIBUTOR', 'PHARMACY', 'HOSPITAL'] as OrganizationType[]).map((type) => {
                  const count = organizations.filter((o) => o.type === type).length;
                  return (
                    <div
                      key={type}
                      style={{
                        background: 'var(--bg-subtle)',
                        padding: '14px 16px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <RoleBadge role={type} />
                      <div style={{ fontSize: '1.55rem', fontWeight: 800, marginTop: '10px', color: 'var(--text-main)' }}>
                        {count}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Registered entities</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pharma-card" style={{ padding: '22px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Recent Governance Activity</h3>
                <button
                  className="btn btn-secondary"
                  style={{ fontSize: '0.78rem', padding: '6px 12px' }}
                  onClick={() => setActiveSection('activities')}
                >
                  View All Logs
                </button>
              </div>

              {activities.length === 0 ? (
                <p style={{ color: 'var(--text-dim)', fontSize: '0.88rem' }}>No activities logged yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {activities.slice(0, 5).map((act) => (
                    <div
                      key={act.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 14px',
                        background: 'var(--bg-subtle)',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span
                            className={`badge ${
                              act.action.includes('CREATED') || act.action.includes('ACTIVATED') || act.action.includes('ACCREDITED')
                                ? 'badge-verified'
                                : 'badge-pending'
                            }`}
                          >
                            {act.action.replace(/_/g, ' ')}
                          </span>
                          <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)' }}>
                            {act.targetName}
                          </span>
                        </div>
                        {act.details && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                            {act.details}
                          </div>
                        )}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-dim)' }}>
                          {new Date(act.timestamp).toLocaleString()}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>by {act.actorName}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ORGANIZATIONS */}
        {activeSection === 'organizations' && (
          <div>
            <div className="portal-header">
              <div>
                <h1>Accredited Organizations</h1>
                <p>Manage manufacturers, distributors, retail pharmacies, and hospital networks.</p>
              </div>
              <button className="btn btn-primary" onClick={() => setShowCreateOrgModal(true)}>
                <PlusIcon size={15} /> Accredit Organization
              </button>
            </div>

            <div className="pharma-card" style={{ padding: '14px', marginBottom: '18px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <input
                type="text"
                className="input-field"
                placeholder="Search by name, license number, or email..."
                value={orgSearch}
                onChange={(e) => setOrgSearch(e.target.value)}
                style={{ flex: 2, minWidth: '220px' }}
              />
              <select
                className="input-field"
                value={orgTypeFilter}
                onChange={(e) => setOrgTypeFilter(e.target.value)}
                style={{ flex: 1, minWidth: '150px' }}
              >
                <option value="">All Types</option>
                <option value="MANUFACTURER">Manufacturer</option>
                <option value="DISTRIBUTOR">Distributor</option>
                <option value="PHARMACY">Pharmacy</option>
                <option value="HOSPITAL">Hospital</option>
              </select>
              <select
                className="input-field"
                value={orgStatusFilter}
                onChange={(e) => setOrgStatusFilter(e.target.value)}
                style={{ flex: 1, minWidth: '140px' }}
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>

            <div className="table-container">
              {filteredOrgs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '44px 20px', color: 'var(--text-dim)' }}>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    No organizations match the selected filters
                  </div>
                  <div style={{ fontSize: '0.84rem', marginTop: '4px' }}>
                    Clear search keywords or filter criteria to view all participants.
                  </div>
                </div>
              ) : (
                <table className="pharma-table">
                  <thead>
                    <tr>
                      <th>Organization</th>
                      <th>Type</th>
                      <th>License Number</th>
                      <th>Contact Email</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrgs.map((org) => {
                      const isActive = org.status === 'ACTIVE';
                      return (
                        <tr key={org.organizationId}>
                          <td>
                            <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{org.name}</div>
                            <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-dim)' }}>
                              {org.organizationId}
                            </div>
                          </td>
                          <td>
                            <RoleBadge role={org.type} />
                          </td>
                          <td>
                            <span className="mono" style={{ color: 'var(--accent-blue)', fontWeight: 600 }}>
                              {org.licenseNumber}
                            </span>
                          </td>
                          <td style={{ color: 'var(--text-muted)' }}>{org.contactEmail}</td>
                          <td>
                            <span className={`badge ${isActive ? 'badge-verified' : 'badge-recalled'}`}>
                              {org.status}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              <button
                                className="btn btn-secondary"
                                style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                                onClick={() => setShowViewOrgModal(org)}
                              >
                                Details
                              </button>
                              <button
                                className="btn btn-secondary"
                                style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                                onClick={() => handleOpenEditOrg(org)}
                              >
                                Edit
                              </button>
                              <button
                                className={isActive ? 'btn btn-danger' : 'btn btn-primary'}
                                style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                                onClick={() => handleToggleOrgStatus(org)}
                              >
                                {isActive ? 'Deactivate' : 'Activate'}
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

        {/* USERS */}
        {activeSection === 'users' && (
          <div>
            <div className="portal-header">
              <div>
                <h1>User Access Management</h1>
                <p>Issue institutional credentials, assign roles, and revoke compromised accounts.</p>
              </div>
              <button className="btn btn-primary" onClick={() => setShowCreateUserModal(true)}>
                <PlusIcon size={15} /> Provision User
              </button>
            </div>

            <div className="pharma-card" style={{ padding: '14px', marginBottom: '18px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <input
                type="text"
                className="input-field"
                placeholder="Search by personnel name, email, or organization..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                style={{ flex: 2, minWidth: '220px' }}
              />
              <select
                className="input-field"
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                style={{ flex: 1, minWidth: '150px' }}
              >
                <option value="">All Roles</option>
                <option value="ADMIN">Admin</option>
                <option value="MANUFACTURER">Manufacturer</option>
                <option value="DISTRIBUTOR">Distributor</option>
                <option value="PHARMACY">Pharmacy</option>
                <option value="HOSPITAL">Hospital</option>
              </select>
              <select
                className="input-field"
                value={userActiveFilter}
                onChange={(e) => setUserActiveFilter(e.target.value)}
                style={{ flex: 1, minWidth: '140px' }}
              >
                <option value="">All States</option>
                <option value="ACTIVE">Active Only</option>
                <option value="INACTIVE">Deactivated Only</option>
              </select>
            </div>

            <div className="table-container">
              {filteredUsers.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '44px 20px', color: 'var(--text-dim)' }}>
                  No users found matching your query.
                </div>
              ) : (
                <table className="pharma-table">
                  <thead>
                    <tr>
                      <th>Personnel</th>
                      <th>Role</th>
                      <th>Organization</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => {
                      const isSelf = u.id === session.user.id;
                      return (
                        <tr key={u.id}>
                          <td>
                            <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                              {u.name}{' '}
                              {isSelf && (
                                <span style={{ fontSize: '0.72rem', color: 'var(--primary)', fontWeight: 700 }}>(You)</span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{u.email}</div>
                          </td>
                          <td>
                            <RoleBadge role={u.role} />
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{u.organizationName || 'N/A'}</div>
                            <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                              {u.organizationId}
                            </div>
                          </td>
                          <td>
                            <span className={`badge ${u.isActive ? 'badge-verified' : 'badge-recalled'}`}>
                              {u.isActive ? 'ACTIVE' : 'DEACTIVATED'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            {!isSelf && (
                              <button
                                className={u.isActive ? 'btn btn-danger' : 'btn btn-primary'}
                                style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                                onClick={() => handleToggleUserStatus(u)}
                              >
                                {u.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                            )}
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

        {/* AUDIT LOGS */}
        {activeSection === 'activities' && (
          <div>
            <div className="portal-header">
              <div>
                <h1>Administrative Audit Trail</h1>
                <p>Chronological record of accreditation, credential provisioning, and regulatory actions.</p>
              </div>
              <input
                type="text"
                className="input-field"
                placeholder="Filter logs by action or entity..."
                value={activitySearch}
                onChange={(e) => setActivitySearch(e.target.value)}
                style={{ maxWidth: '280px' }}
              />
            </div>

            <div className="table-container">
              {filteredActivities.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '44px 20px', color: 'var(--text-dim)' }}>
                  No audit records match your query.
                </div>
              ) : (
                <table className="pharma-table">
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Action</th>
                      <th>Target Entity</th>
                      <th>Details</th>
                      <th>Actor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredActivities.map((act) => (
                      <tr key={act.id}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                            {new Date(act.timestamp).toLocaleString()}
                          </span>
                        </td>
                        <td>
                          <span className="badge badge-info">{act.action.replace(/_/g, ' ')}</span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{act.targetName}</div>
                          <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                            {act.targetId}
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-muted)', maxWidth: '340px' }}>{act.details || 'N/A'}</td>
                        <td>
                          <div style={{ color: 'var(--text-main)', fontWeight: 600, fontSize: '0.82rem' }}>{act.actorName}</div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', fontWeight: 600 }}>{act.actorRole}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* SAFETY & RECALLS */}
        {activeSection === 'safety' && (
          <div>
            <div className="portal-header">
              <div>
                <h1 style={{ color: 'var(--status-recalled-text)' }}>Emergency Recall &amp; Safety Command</h1>
                <p>Irrevocably flag compromised or substandard medication batches across all verification portals.</p>
              </div>
            </div>

            <div
              className="pharma-card"
              style={{
                padding: '24px',
                border: '1px solid var(--status-recalled-border)',
                borderTop: '4px solid #DC2626',
                maxWidth: '760px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <ShieldAlertIcon size={22} style={{ color: '#DC2626' }} />
                <h3 style={{ fontSize: '1.1rem', color: 'var(--status-recalled-text)' }}>
                  Issue Regulatory Batch Recall
                </h3>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', marginBottom: '18px', lineHeight: 1.5 }}>
                Issuing a recall immediately halts distribution and dispensing on the ledger and surfaces a mandatory quarantine alert on public and mobile verification scans.
              </p>

              <form onSubmit={handleTriggerRecall} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  <div>
                    <label className="form-label">Target Batch ID</label>
                    <input
                      type="text"
                      className="input-field mono"
                      placeholder="MED-YYYYMMDD-XXXXX"
                      value={recallBatchId}
                      onChange={(e) => setRecallBatchId(e.target.value.toUpperCase())}
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">Official Recall Rationale</label>
                    <input
                      type="text"
                      className="input-field"
                      value={recallReason}
                      onChange={(e) => setRecallReason(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="btn btn-danger-solid"
                  disabled={recalling}
                  style={{ alignSelf: 'flex-start', padding: '10px 20px' }}
                >
                  <ShieldAlertIcon size={16} />
                  {recalling ? 'Broadcasting Recall...' : 'Broadcast Regulatory Recall'}
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* MODAL 1: ADD ORGANIZATION */}
      {showCreateOrgModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateOrgModal(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.15rem' }}>Accredit New Organization</h2>
              <button onClick={() => setShowCreateOrgModal(false)} className="modal-close-btn">
                <CloseIcon size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateOrganization} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label className="form-label">Legal Entity Name</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Apex Biotech Pharmaceuticals Ltd."
                  value={newOrgName}
                  onChange={(e) => setNewOrgName(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label className="form-label">Organization Type</label>
                  <select
                    className="input-field"
                    value={newOrgType}
                    onChange={(e) => setNewOrgType(e.target.value as OrganizationType)}
                    required
                  >
                    <option value="MANUFACTURER">Manufacturer</option>
                    <option value="DISTRIBUTOR">Distributor</option>
                    <option value="PHARMACY">Pharmacy</option>
                    <option value="HOSPITAL">Hospital</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Regulatory License</label>
                  <input
                    type="text"
                    className="input-field mono"
                    placeholder="MFG-FDA-8832-GMP"
                    value={newOrgLicense}
                    onChange={(e) => setNewOrgLicense(e.target.value.toUpperCase())}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Compliance Contact Email</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="compliance@organization.com"
                  value={newOrgEmail}
                  onChange={(e) => setNewOrgEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="form-label">Physical Facility Address</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Suite, Street, City, Industrial Corridor"
                  value={newOrgAddress}
                  onChange={(e) => setNewOrgAddress(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="form-label">EVM Wallet Address (Optional)</label>
                <input
                  type="text"
                  className="input-field mono"
                  placeholder="0x..."
                  value={newOrgWallet}
                  onChange={(e) => setNewOrgWallet(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={submittingOrg}>
                  {submittingOrg ? 'Registering...' : 'Issue Accreditation'}
                </button>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowCreateOrgModal(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT ORGANIZATION */}
      {showEditOrgModal && (
        <div className="modal-backdrop" onClick={() => setShowEditOrgModal(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.15rem' }}>Edit Organization</h2>
              <button onClick={() => setShowEditOrgModal(null)} className="modal-close-btn">
                <CloseIcon size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateOrganization} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label className="form-label">Entity Name</label>
                <input
                  type="text"
                  className="input-field"
                  value={editOrgName}
                  onChange={(e) => setEditOrgName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label">Contact Email</label>
                <input
                  type="email"
                  className="input-field"
                  value={editOrgEmail}
                  onChange={(e) => setEditOrgEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label">Physical Facility Address</label>
                <input
                  type="text"
                  className="input-field"
                  value={editOrgAddress}
                  onChange={(e) => setEditOrgAddress(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label">EVM Wallet Address</label>
                <input
                  type="text"
                  className="input-field mono"
                  value={editOrgWallet}
                  onChange={(e) => setEditOrgWallet(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={submittingEditOrg}>
                  {submittingEditOrg ? 'Saving...' : 'Save Changes'}
                </button>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowEditOrgModal(null)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: VIEW ORGANIZATION DETAILS */}
      {showViewOrgModal && (
        <div className="modal-backdrop" onClick={() => setShowViewOrgModal(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <RoleBadge role={showViewOrgModal.type} />
                <h2 style={{ fontSize: '1.1rem', margin: 0 }}>{showViewOrgModal.name}</h2>
              </div>
              <button onClick={() => setShowViewOrgModal(null)} className="modal-close-btn">
                <CloseIcon size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.84rem' }}>
              {[
                { label: 'Organization ID', value: showViewOrgModal.organizationId, mono: true },
                { label: 'Regulatory License', value: showViewOrgModal.licenseNumber, mono: true },
                { label: 'Physical Facility', value: showViewOrgModal.address },
                { label: 'Contact Email', value: showViewOrgModal.contactEmail },
                { label: 'EVM Wallet Address', value: showViewOrgModal.walletAddress || 'None provided', mono: true },
                { label: 'Onboarding Date', value: new Date(showViewOrgModal.createdAt).toLocaleString() },
              ].map((row) => (
                <div
                  key={row.label}
                  style={{
                    background: 'var(--bg-subtle)',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                    {row.label}
                  </div>
                  <div
                    className={row.mono ? 'mono' : undefined}
                    style={{ marginTop: '2px', color: 'var(--text-main)', fontWeight: 600, wordBreak: 'break-all' }}
                  >
                    {row.value}
                  </div>
                </div>
              ))}
            </div>

            <button className="btn btn-secondary" style={{ width: '100%', marginTop: '18px' }} onClick={() => setShowViewOrgModal(null)}>
              Close
            </button>
          </div>
        </div>
      )}

      {/* MODAL 4: ADD USER */}
      {showCreateUserModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateUserModal(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.15rem' }}>Provision User Account</h2>
              <button onClick={() => setShowCreateUserModal(false)} className="modal-close-btn">
                <CloseIcon size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label className="form-label">Full Personnel Name</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Dr. Jennifer Hayes"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label">Institutional Work Email</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="name@organization.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label">Initial Password (min 6 chars)</label>
                <input
                  type="password"
                  className="input-field"
                  placeholder="••••••••"
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label className="form-label">System Role</label>
                  <select
                    className="input-field"
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                    required
                  >
                    <option value="ADMIN">Admin</option>
                    <option value="MANUFACTURER">Manufacturer</option>
                    <option value="DISTRIBUTOR">Distributor</option>
                    <option value="PHARMACY">Pharmacy</option>
                    <option value="HOSPITAL">Hospital</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Linked Organization</label>
                  <select
                    className="input-field"
                    value={newUserOrgId}
                    onChange={(e) => setNewUserOrgId(e.target.value)}
                    required
                  >
                    {organizations.map((org) => (
                      <option key={org.organizationId} value={org.organizationId}>
                        {org.name} ({org.type})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={submittingUser}>
                  {submittingUser ? 'Provisioning...' : 'Provision Account'}
                </button>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowCreateUserModal(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useState, useCallback } from "react";
import { AppLayout } from "./AppLayout";
import type { TenantInfo } from "./Dashboard";

const API_BASE = "http://localhost:4000";

interface AdminAnalytics {
  tenantCount: number;
  userCount: number;
  weddingCount: number;
  guestCount: number;
  eventCount: number;
  campaignCount: number;
  rsvpBreakdown: {
    attending: number;
    pending: number;
    declined: number;
  };
  activeTenants: number;
  suspendedTenants: number;
}

interface AdminTenantRow {
  id: string;
  name: string;
  slug: string;
  contactEmail: string | null;
  contactPhone: string | null;
  planTier: string;
  subscriptionStatus: string;
  maxWeddings: number;
  maxGuestsPerWedding: number;
  supportNotes: string | null;
  createdAt: string;
  usage: {
    weddings: number;
    users: number;
    campaigns: number;
  };
}

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  isActive: boolean;
  isPlatformAdmin: boolean;
  createdAt: string;
  tenantUsers: {
    role: string;
    tenant: { id: string; name: string };
  }[];
}

interface AdminPlatformConfig {
  id: string;
  platformName: string;
  maintenanceMode: boolean;
  allowSelfRegistration: boolean;
  defaultPlanTier: string;
  supportEmail: string;
  announcementBanner: string | null;
}

interface AdminLogRow {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  createdAt: string;
  actor: { id: string; fullName: string; email: string } | null;
  tenant: { id: string; name: string } | null;
}

interface SuperAdminPageProps {
  tenants: TenantInfo[];
  selectedTenantId: string;
  setSelectedTenantId: (id: string) => void;
  weddingsCount: number;
  token: string;
  isPlatformAdmin: boolean;
  loadWeddings: (token: string, tenantId: string) => Promise<void>;
  loadAuditLogs: (token: string, tenantId: string) => Promise<void>;
  onWorkspaceRefresh: () => Promise<void>;
  handleLogout: () => void;
  statusMsg: string;
  setStatusMsg: (msg: string) => void;
  errorMsg: string;
  setErrorMsg: (msg: string) => void;
}

type AdminTab = "OVERVIEW" | "TENANTS" | "USERS" | "CONFIG";

export const SuperAdminPage: React.FC<SuperAdminPageProps> = ({
  tenants,
  selectedTenantId,
  setSelectedTenantId,
  weddingsCount,
  token,
  isPlatformAdmin,
  loadWeddings,
  loadAuditLogs,
  onWorkspaceRefresh,
  handleLogout,
  statusMsg,
  setStatusMsg,
  errorMsg,
  setErrorMsg,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>("OVERVIEW");
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [adminTenants, setAdminTenants] = useState<AdminTenantRow[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserRow[]>([]);
  const [recentLogs, setRecentLogs] = useState<AdminLogRow[]>([]);

  const [configForm, setConfigForm] = useState<AdminPlatformConfig>({
    id: "default",
    platformName: "AURA Wedding SaaS OS",
    maintenanceMode: false,
    allowSelfRegistration: true,
    defaultPlanTier: "STARTER",
    supportEmail: "support@aura-weddings.local",
    announcementBanner: "",
  });

  const [editingTenant, setEditingTenant] = useState<AdminTenantRow | null>(null);
  const [editPlanTier, setEditPlanTier] = useState("STARTER");
  const [editSubStatus, setEditSubStatus] = useState("ACTIVE");
  const [editMaxWeddings, setEditMaxWeddings] = useState(25);
  const [editMaxGuests, setEditMaxGuests] = useState(1000);
  const [editSupportNotes, setEditSupportNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchAdminOverviewAndUsers = useCallback(async () => {
    const [overviewRes, usersRes] = await Promise.all([
      fetch(`${API_BASE}/admin/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch(`${API_BASE}/admin/users`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ]);

    const overviewData = await overviewRes.json();
    if (!overviewRes.ok) {
      throw new Error(overviewData.message || "Failed to load Super Admin overview");
    }

    const usersData = await usersRes.json();
    if (!usersRes.ok) {
      throw new Error(usersData.message || "Failed to load platform users");
    }

    return { overviewData, usersData };
  }, [token]);

  const applyAdminData = useCallback(
    (overviewData: {
      analytics?: AdminAnalytics;
      tenants?: AdminTenantRow[];
      recentLogs?: AdminLogRow[];
      config?: AdminPlatformConfig;
    }, usersData: { users?: AdminUserRow[] }) => {
      setAnalytics(overviewData.analytics || null);
      setAdminTenants(overviewData.tenants || []);
      setRecentLogs(overviewData.recentLogs || []);
      if (overviewData.config) {
        setConfigForm({
          ...overviewData.config,
          announcementBanner: overviewData.config.announcementBanner || "",
        });
      }
      setAdminUsers(usersData.users || []);
    },
    []
  );

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const { overviewData, usersData } = await fetchAdminOverviewAndUsers();
      applyAdminData(overviewData, usersData);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Admin data load failed");
    } finally {
      setLoading(false);
    }
  }, [fetchAdminOverviewAndUsers, applyAdminData, setErrorMsg]);

  useEffect(() => {
    let active = true;
    fetchAdminOverviewAndUsers()
      .then(({ overviewData, usersData }) => {
        if (!active) return;
        applyAdminData(overviewData, usersData);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : "Admin data load failed");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAdminOverviewAndUsers, applyAdminData, setErrorMsg]);

  function openTenantEditor(t: AdminTenantRow) {
    setEditingTenant(t);
    setEditPlanTier(t.planTier);
    setEditSubStatus(t.subscriptionStatus);
    setEditMaxWeddings(t.maxWeddings);
    setEditMaxGuests(t.maxGuestsPerWedding);
    setEditSupportNotes(t.supportNotes || "");
  }

  async function handleSaveTenantSubscription(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTenant) return;
    setSaving(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch(`${API_BASE}/admin/tenants/${editingTenant.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          planTier: editPlanTier,
          subscriptionStatus: editSubStatus,
          maxWeddings: Number(editMaxWeddings),
          maxGuestsPerWedding: Number(editMaxGuests),
          supportNotes: editSupportNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update tenant");
      setStatusMsg(data.message || "Tenant subscription updated");
      setEditingTenant(null);
      await Promise.all([loadAdminData(), onWorkspaceRefresh()]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleUserFlag(
    user: AdminUserRow,
    field: "isActive" | "isPlatformAdmin"
  ) {
    setSaving(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch(`${API_BASE}/admin/users/${user.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          [field]: !user[field],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update user");
      setStatusMsg(data.message || "User updated");
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "User update failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch(`${API_BASE}/admin/config`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(configForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to save configuration");
      setStatusMsg(data.message || "Platform configuration saved");
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Config update failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout
      activeNav="SuperAdmin"
      tenants={tenants}
      selectedTenantId={selectedTenantId}
      setSelectedTenantId={setSelectedTenantId}
      weddingsCount={weddingsCount}
      handleLogout={handleLogout}
      loadWeddings={loadWeddings}
      loadAuditLogs={loadAuditLogs}
      token={token}
      isPlatformAdmin={isPlatformAdmin}
      pageTitle="Super Admin Platform Console"
      breadcrumb="Platform Governance / Super Admin"
    >
      <main className="dashboard-content">
        {statusMsg && (
          <div className="alert-banner alert-success">
            <span>{statusMsg}</span>
            <button onClick={() => setStatusMsg("")} style={{ background: "none", border: "none", cursor: "pointer", fontWeight: 700 }}>
              ✕
            </button>
          </div>
        )}
        {errorMsg && (
          <div className="alert-banner alert-error">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg("")} style={{ background: "none", border: "none", cursor: "pointer", fontWeight: 700 }}>
              ✕
            </button>
          </div>
        )}

        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
          {(["OVERVIEW", "TENANTS", "USERS", "CONFIG"] as AdminTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className="form-submit-btn"
              style={{
                background: activeTab === tab ? "linear-gradient(135deg, #4A0E1C, #721C24)" : "#FFFDF9",
                color: activeTab === tab ? "#FAF6EE" : "#4A0E1C",
                border: "1px solid rgba(197, 160, 89, 0.45)",
                padding: "0.55rem 1.15rem",
              }}
            >
              {tab === "OVERVIEW" && "System Analytics"}
              {tab === "TENANTS" && `Tenants & Subscriptions (${adminTenants.length})`}
              {tab === "USERS" && `Users & Support (${adminUsers.length})`}
              {tab === "CONFIG" && "Platform Config"}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="weddings-list-card" style={{ padding: "2rem", textAlign: "center" }}>
            Loading platform governance console...
          </div>
        ) : (
          <>
            {activeTab === "OVERVIEW" && analytics && (
              <>
                <section className="kpi-grid" style={{ marginBottom: "1.75rem" }}>
                  <div className="kpi-card">
                    <div>
                      <div className="kpi-label">Tenants (Active / Suspended)</div>
                      <div className="kpi-value">{analytics.tenantCount}</div>
                      <div style={{ fontSize: "0.8rem", color: "#5C4D42", marginTop: "0.25rem" }}>
                        {analytics.activeTenants} Active • {analytics.suspendedTenants} Suspended
                      </div>
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div>
                      <div className="kpi-label">Total Weddings &amp; Events</div>
                      <div className="kpi-value">{analytics.weddingCount}</div>
                      <div style={{ fontSize: "0.8rem", color: "#5C4D42", marginTop: "0.25rem" }}>
                        {analytics.eventCount} Scheduled Functions
                      </div>
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div>
                      <div className="kpi-label">Global Guests &amp; RSVPs</div>
                      <div className="kpi-value">{analytics.guestCount}</div>
                      <div style={{ fontSize: "0.8rem", color: "#5C4D42", marginTop: "0.25rem" }}>
                        {analytics.rsvpBreakdown.attending} Attending • {analytics.rsvpBreakdown.pending} Pending • {analytics.rsvpBreakdown.declined} Declined
                      </div>
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div>
                      <div className="kpi-label">Platform Users &amp; Campaigns</div>
                      <div className="kpi-value">{analytics.userCount}</div>
                      <div style={{ fontSize: "0.8rem", color: "#5C4D42", marginTop: "0.25rem" }}>
                        {analytics.campaignCount} Invitation Campaigns
                      </div>
                    </div>
                  </div>
                </section>

                <section className="audit-logs-card">
                  <div className="logs-header">
                    <div className="card-title-count">
                      <h3 className="section-title">System-Wide Activity Feed</h3>
                      <span className="count-pill">{recentLogs.length}</span>
                    </div>
                  </div>
                  <ul className="logs-timeline-list">
                    {recentLogs.map((log) => (
                      <li key={log.id} className="log-timeline-item">
                        <div className="log-content-wrap">
                          <div className="log-title-row">
                            <span className="log-action-text">{log.action}</span>
                            <span className="log-entity-tag">{log.tenant?.name || log.entity}</span>
                          </div>
                          <div className="log-actor-row">
                            by <span className="log-actor-name">{log.actor?.fullName || "Public / System"}</span> •{" "}
                            {new Date(log.createdAt).toLocaleString()}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              </>
            )}

            {activeTab === "TENANTS" && (
              <section className="weddings-list-card">
                <div className="card-top-bar">
                  <div className="card-title-count">
                    <h3 className="section-title">Tenants, Plans &amp; Usage</h3>
                    <span className="count-pill">{adminTenants.length}</span>
                  </div>
                </div>
                <div className="table-responsive">
                  <table className="weddings-table">
                    <thead>
                      <tr>
                        <th>Organization</th>
                        <th>Plan Tier</th>
                        <th>Status</th>
                        <th>Usage (Weddings / Members / Campaigns)</th>
                        <th style={{ textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminTenants.map((t) => (
                        <tr key={t.id}>
                          <td>
                            <div className="wedding-title-main">{t.name}</div>
                            <div className="wedding-couple-sub">
                              {t.slug} • {t.contactEmail || "No email"}
                            </div>
                          </td>
                          <td>
                            <span className="status-pill status-CONFIRMED">{t.planTier}</span>
                          </td>
                          <td>
                            <span
                              className={`status-pill ${
                                t.subscriptionStatus === "SUSPENDED" ? "status-DRAFT" : "status-COMPLETED"
                              }`}
                            >
                              {t.subscriptionStatus}
                            </span>
                          </td>
                          <td>
                            {t.usage.weddings}/{t.maxWeddings} weddings • {t.usage.users} members •{" "}
                            {t.usage.campaigns} campaigns
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <button
                              type="button"
                              className="status-dropdown-select"
                              style={{ cursor: "pointer" }}
                              onClick={() => openTenantEditor(t)}
                            >
                              Manage Plan / Support
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeTab === "USERS" && (
              <section className="weddings-list-card">
                <div className="card-top-bar">
                  <div className="card-title-count">
                    <h3 className="section-title">Platform Users &amp; Support Controls</h3>
                    <span className="count-pill">{adminUsers.length}</span>
                  </div>
                </div>
                <div className="table-responsive">
                  <table className="weddings-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Memberships</th>
                        <th>Account Status</th>
                        <th>Platform Admin</th>
                        <th style={{ textAlign: "right" }}>Support Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminUsers.map((u) => (
                        <tr key={u.id}>
                          <td>
                            <div className="wedding-title-main">{u.fullName}</div>
                            <div className="wedding-couple-sub">{u.email}</div>
                          </td>
                          <td>
                            {u.tenantUsers.length === 0
                              ? "No tenant memberships"
                              : u.tenantUsers.map((m) => `${m.tenant.name} (${m.role})`).join(", ")}
                          </td>
                          <td>
                            <span className={`status-pill ${u.isActive ? "status-COMPLETED" : "status-DRAFT"}`}>
                              {u.isActive ? "ACTIVE" : "DEACTIVATED"}
                            </span>
                          </td>
                          <td>
                            <span className={`status-pill ${u.isPlatformAdmin ? "status-CONFIRMED" : "status-PLANNING"}`}>
                              {u.isPlatformAdmin ? "SUPER_ADMIN" : "STANDARD"}
                            </span>
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
                              <button
                                type="button"
                                className="status-dropdown-select"
                                disabled={saving}
                                onClick={() => handleToggleUserFlag(u, "isActive")}
                              >
                                {u.isActive ? "Deactivate" : "Reactivate"}
                              </button>
                              <button
                                type="button"
                                className="status-dropdown-select"
                                disabled={saving}
                                onClick={() => handleToggleUserFlag(u, "isPlatformAdmin")}
                              >
                                {u.isPlatformAdmin ? "Revoke Super" : "Make Super"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeTab === "CONFIG" && (
              <section className="add-wedding-card">
                <div className="card-header-row">
                  <div className="card-title-group">
                    <div>
                      <h2 className="card-main-title">Global Platform Configuration</h2>
                      <p className="card-main-desc">
                        Configure registration policies, default subscription tiers, and support metadata.
                      </p>
                    </div>
                  </div>
                </div>
                <form onSubmit={handleSaveConfig} className="form-fields-grid">
                  <div className="form-col">
                    <label className="form-label" htmlFor="cfgPlatformName">Platform Name</label>
                    <input
                      id="cfgPlatformName"
                      className="form-input"
                      value={configForm.platformName}
                      onChange={(e) => setConfigForm({ ...configForm, platformName: e.target.value })}
                    />
                  </div>
                  <div className="form-col">
                    <label className="form-label" htmlFor="cfgDefaultTier">Default Plan Tier</label>
                    <select
                      id="cfgDefaultTier"
                      className="form-input"
                      value={configForm.defaultPlanTier}
                      onChange={(e) => setConfigForm({ ...configForm, defaultPlanTier: e.target.value })}
                    >
                      <option value="STARTER">STARTER</option>
                      <option value="PRO">PRO</option>
                      <option value="ROYAL">ROYAL</option>
                    </select>
                  </div>
                  <div className="form-col">
                    <label className="form-label" htmlFor="cfgSupportEmail">Support Email</label>
                    <input
                      id="cfgSupportEmail"
                      className="form-input"
                      value={configForm.supportEmail}
                      onChange={(e) => setConfigForm({ ...configForm, supportEmail: e.target.value })}
                    />
                  </div>
                  <div className="form-col">
                    <label className="form-label" htmlFor="cfgBanner">Announcement Banner</label>
                    <input
                      id="cfgBanner"
                      className="form-input"
                      value={configForm.announcementBanner || ""}
                      onChange={(e) => setConfigForm({ ...configForm, announcementBanner: e.target.value })}
                      placeholder="Optional notice displayed to operators"
                    />
                  </div>
                  <div className="form-col" style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                    <label style={{ display: "flex", gap: "0.45rem", alignItems: "center", cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={configForm.allowSelfRegistration}
                        onChange={(e) =>
                          setConfigForm({ ...configForm, allowSelfRegistration: e.target.checked })
                        }
                      />
                      <span>Allow Self Registration</span>
                    </label>
                    <label style={{ display: "flex", gap: "0.45rem", alignItems: "center", cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={configForm.maintenanceMode}
                        onChange={(e) => setConfigForm({ ...configForm, maintenanceMode: e.target.checked })}
                      />
                      <span>Maintenance Mode</span>
                    </label>
                  </div>
                  <button type="submit" className="form-submit-btn" disabled={saving}>
                    {saving ? "Saving..." : "Save Configuration"}
                  </button>
                </form>
              </section>
            )}
          </>
        )}

        {editingTenant && (
          <div className="modal-backdrop" onClick={() => setEditingTenant(null)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div>
                  <h3 className="modal-title">Manage Tenant: {editingTenant.name}</h3>
                  <p className="modal-subtitle">Subscription tier, quotas, and support notes</p>
                </div>
                <button className="modal-close-btn" onClick={() => setEditingTenant(null)}>×</button>
              </div>
              <form onSubmit={handleSaveTenantSubscription} style={{ padding: "1.25rem", display: "grid", gap: "1rem" }}>
                <div className="form-col">
                  <label className="form-label">Plan Tier</label>
                  <select className="form-input" value={editPlanTier} onChange={(e) => setEditPlanTier(e.target.value)}>
                    <option value="STARTER">STARTER</option>
                    <option value="PRO">PRO</option>
                    <option value="ROYAL">ROYAL</option>
                  </select>
                </div>
                <div className="form-col">
                  <label className="form-label">Subscription Status</label>
                  <select className="form-input" value={editSubStatus} onChange={(e) => setEditSubStatus(e.target.value)}>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="TRIAL">TRIAL</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                  </select>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                  <div className="form-col">
                    <label className="form-label">Max Weddings</label>
                    <input
                      type="number"
                      min={1}
                      className="form-input"
                      value={editMaxWeddings}
                      onChange={(e) => setEditMaxWeddings(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-col">
                    <label className="form-label">Max Guests / Wedding</label>
                    <input
                      type="number"
                      min={10}
                      className="form-input"
                      value={editMaxGuests}
                      onChange={(e) => setEditMaxGuests(Number(e.target.value))}
                    />
                  </div>
                </div>
                <div className="form-col">
                  <label className="form-label">Support Notes</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={editSupportNotes}
                    onChange={(e) => setEditSupportNotes(e.target.value)}
                    placeholder="Internal support/escalation notes..."
                  />
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
                  <button type="button" className="status-dropdown-select" onClick={() => setEditingTenant(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="form-submit-btn" disabled={saving}>
                    {saving ? "Saving..." : "Save Tenant Plan"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </AppLayout>
  );
};

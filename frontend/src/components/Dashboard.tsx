import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "./AppLayout";
import { WEDDING_LIFECYCLE_STAGES, getWeddingStatusLabel } from "./weddingLifecycle";
import { useLanguage } from "../i18n/useLanguage";
import type { WeddingStatusKey } from "../i18n/types";
import "./Dashboard.css";

export interface TenantInfo {
  id: string;
  name: string;
  slug: string;
  role: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  logoUrl?: string | null;
  address?: string | null;
  websiteUrl?: string | null;
  brandTagline?: string | null;
  brandPrimaryColor?: string | null;
  brandAccentColor?: string | null;
  brandFont?: string | null;
}

export interface Wedding {
  id: string;
  tenantId: string;
  title: string;
  slug: string;
  brideName: string | null;
  groomName: string | null;
  bridePhoto?: string | null;
  groomPhoto?: string | null;
  brideFamily?: string | null;
  groomFamily?: string | null;
  weddingDate: string | null;
  weddingEndDate?: string | null;
  description?: string | null;
  coverImage?: string | null;
  venueName?: string | null;
  venueAddress?: string | null;
  primaryContactName?: string | null;
  primaryContactPhone?: string | null;
  primaryContactEmail?: string | null;
  theme?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  fontFamily?: string | null;
  logoUrl?: string | null;
  status: string;
  privacyMode: string;
  accessCode?: string | null;
}

export interface AuditLog {
  id: string;
  weddingId?: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  fromStatus?: string | null;
  toStatus?: string | null;
  note?: string | null;
  createdAt: string;
  wedding?: {
    id: string;
    title: string;
    slug: string;
  } | null;
  actor?: {
    fullName: string;
    email: string;
  } | null;
}

interface DashboardProps {
  tenants: TenantInfo[];
  selectedTenantId: string;
  setSelectedTenantId: (id: string) => void;
  weddings: Wedding[];
  logs: AuditLog[];
  title: string;
  setTitle: (t: string) => void;
  brideName: string;
  setBrideName: (n: string) => void;
  groomName: string;
  setGroomName: (n: string) => void;
  weddingDate: string;
  setWeddingDate: (d: string) => void;
  handleCreateWedding: (e: React.FormEvent) => void;
  handleStatusChange: (weddingId: string, newStatus: string) => void;
  handleDeleteWedding: (weddingId: string) => void;
  handleLogout: () => void;
  loadWeddings: (token: string, tenantId: string) => Promise<void>;
  loadAuditLogs: (token: string, tenantId: string) => Promise<void>;
  token: string;
  activeRole?: string;
  isPlatformAdmin?: boolean;
  statusMsg: string;
  setStatusMsg: (msg: string) => void;
  errorMsg: string;
  setErrorMsg: (msg: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  tenants,
  selectedTenantId,
  setSelectedTenantId,
  weddings,
  logs,
  title,
  setTitle,
  brideName,
  setBrideName,
  groomName,
  setGroomName,
  weddingDate,
  setWeddingDate,
  handleCreateWedding,
  handleStatusChange,
  handleDeleteWedding,
  handleLogout,
  loadWeddings,
  loadAuditLogs,
  token,
  activeRole,
  isPlatformAdmin = false,
  statusMsg,
  setStatusMsg,
  errorMsg,
  setErrorMsg,
}) => {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const currentTenant = tenants.find((item) => item.id === selectedTenantId) || tenants[0];
  const resolvedRole = activeRole || currentTenant?.role || "COORDINATOR";
  const canManageWeddings = resolvedRole === "OWNER" || resolvedRole === "SUPER_ADMIN";
  const locale = lang === "mr" ? "mr-IN" : "en-US";
  const getLocalizedStatus = (status: string) =>
    t.common.weddingStatus[status as WeddingStatusKey] || getWeddingStatusLabel(status);

  // Filter weddings by title, bride or groom name
  const filteredWeddings = weddings.filter((w) => {
    const q = searchQuery.toLowerCase();
    return (
      w.title.toLowerCase().includes(q) ||
      (w.brideName && w.brideName.toLowerCase().includes(q)) ||
      (w.groomName && w.groomName.toLowerCase().includes(q)) ||
      w.slug.toLowerCase().includes(q)
    );
  });

  // Calculate Metrics
  const totalWeddings = weddings.length;
  const activeEvents = weddings.filter((w) =>
    ["PLANNING", "INVITATIONS_STARTED", "RSVP_IN_PROGRESS", "WEDDING_IN_PROGRESS"].includes(w.status)
  ).length;
  const estimatedGuests = totalWeddings > 0 ? totalWeddings * 140 : 0;
  const rsvpRate = totalWeddings > 0 ? "88.5%" : "0%";

  return (
    <AppLayout
      activeNav="Dashboard"
      tenants={tenants}
      selectedTenantId={selectedTenantId}
      setSelectedTenantId={setSelectedTenantId}
      weddingsCount={weddings.length}
      handleLogout={handleLogout}
      loadWeddings={loadWeddings}
      loadAuditLogs={loadAuditLogs}
      token={token}
      isPlatformAdmin={isPlatformAdmin}
      pageTitle={t.nav.pageTitles.dashboard}
      breadcrumb={t.nav.pageTitles.dashboardBreadcrumb}
    >
      <main className="dashboard-content">
        {/* Notification Banners */}
        {statusMsg && (
          <div className="dash-alert dash-alert-success" role="status">
            <div className="dash-alert-content">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <span>{statusMsg}</span>
            </div>
            <button
              className="dash-alert-close"
              onClick={() => setStatusMsg("")}
              aria-label={t.common.closeNotification}
            >
              &times;
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="dash-alert dash-alert-error" role="alert">
            <div className="dash-alert-content">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{errorMsg}</span>
            </div>
            <button
              className="dash-alert-close"
              onClick={() => setErrorMsg("")}
              aria-label={t.common.closeNotification}
            >
              &times;
            </button>
          </div>
        )}

        {/* ================= KPI SUMMARY CARDS ================= */}
        <section className="kpi-cards-grid">
          {/* Total Weddings */}
          <div className="kpi-card" style={{ cursor: "pointer" }} onClick={() => navigate("/weddings")}>
            <div className="kpi-info">
              <span className="kpi-label">{t.dashboard.kpiTotalWeddings}</span>
              <span className="kpi-value">{totalWeddings}</span>
              <span className="kpi-subtext">
                <span className="kpi-subtext-trend">{t.dashboard.kpiActivePortfoliosBadge}</span>{" "}
                {t.dashboard.kpiActivePortfoliosSuffix}
              </span>
            </div>
            <div className="kpi-icon-wrap">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </div>
          </div>

          {/* Total Guests */}
          <div className="kpi-card">
            <div className="kpi-info">
              <span className="kpi-label">{t.dashboard.kpiEstimatedGuests}</span>
              <span className="kpi-value">{estimatedGuests.toLocaleString(locale)}</span>
              <span className="kpi-subtext">{t.dashboard.kpiEstimatedGuestsSub}</span>
            </div>
            <div className="kpi-icon-wrap">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
          </div>

          {/* Upcoming Events */}
          <div className="kpi-card">
            <div className="kpi-info">
              <span className="kpi-label">{t.dashboard.kpiUpcomingEvents}</span>
              <span className="kpi-value">{activeEvents}</span>
              <span className="kpi-subtext">{t.dashboard.kpiUpcomingEventsSub}</span>
            </div>
            <div className="kpi-icon-wrap">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </div>
          </div>

          {/* RSVP Responses */}
          <div className="kpi-card">
            <div className="kpi-info">
              <span className="kpi-label">{t.dashboard.kpiRsvpRate}</span>
              <span className="kpi-value">{rsvpRate}</span>
              <span className="kpi-subtext">{t.dashboard.kpiRsvpRateSub}</span>
            </div>
            <div className="kpi-icon-wrap">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
          </div>
        </section>

        {/* ================= ADD WEDDING FORM CARD / COORDINATOR BANNER ================= */}
        {canManageWeddings ? (
          <section className="add-wedding-card">
            <div className="card-header-row">
              <div className="card-title-group">
                <div className="card-title-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </div>
                <div>
                  <h2 className="card-main-title">{t.dashboard.addWeddingTitle}</h2>
                  <p className="card-main-desc">
                    {t.dashboard.addWeddingDesc}
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleCreateWedding} className="form-fields-grid">
              <div className="form-col">
                <label className="form-label" htmlFor="wTitle">{t.dashboard.weddingTitleLabel}</label>
                <input
                  id="wTitle"
                  className="form-input"
                  placeholder={t.dashboard.weddingTitlePlaceholder}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-col">
                <label className="form-label" htmlFor="wBride">{t.dashboard.brideNameLabel}</label>
                <input
                  id="wBride"
                  className="form-input"
                  placeholder={t.dashboard.brideNamePlaceholder}
                  value={brideName}
                  onChange={(e) => setBrideName(e.target.value)}
                />
              </div>

              <div className="form-col">
                <label className="form-label" htmlFor="wGroom">{t.dashboard.groomNameLabel}</label>
                <input
                  id="wGroom"
                  className="form-input"
                  placeholder={t.dashboard.groomNamePlaceholder}
                  value={groomName}
                  onChange={(e) => setGroomName(e.target.value)}
                />
              </div>

              <div className="form-col">
                <label className="form-label" htmlFor="wDate">{t.dashboard.weddingDateLabel}</label>
                <input
                  id="wDate"
                  type="date"
                  className="form-input"
                  value={weddingDate}
                  onChange={(e) => setWeddingDate(e.target.value)}
                />
              </div>

              <button type="submit" className="form-submit-btn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>{t.dashboard.addWeddingButton}</span>
              </button>
            </form>
          </section>
        ) : (
          <section className="add-wedding-card" style={{ padding: "1.1rem 1.4rem" }}>
            <div className="card-title-group">
              <div>
                <h2 className="card-main-title" style={{ fontSize: "1.05rem" }}>
                  {t.dashboard.coordinatorWorkspaceTitle}
                </h2>
                <p className="card-main-desc" style={{ margin: 0 }}>
                  {t.dashboard.coordinatorWorkspaceDesc}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ================= WEDDINGS LIST & AUDIT LOGS SPLIT ================= */}
        <div className="dashboard-grid-split">
          {/* Weddings Table Card */}
          <section className="weddings-list-card">
            <div className="card-top-bar">
              <div className="card-title-count">
                <h3 className="section-title">{t.dashboard.directoryTitle}</h3>
                <span className="count-pill">{weddings.length}</span>
              </div>

              <div className="card-actions-row">
                <div className="search-input-wrap">
                  <span className="search-icon">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                  </span>
                  <input
                    type="text"
                    className="search-input"
                    placeholder={t.dashboard.searchPlaceholder}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: "6px 12px", fontSize: 12, display: "flex", alignItems: "center", gap: 4 }}
                  onClick={() => navigate("/weddings")}
                >
                  <span>{t.dashboard.manageAll}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </div>
            </div>

            {filteredWeddings.length === 0 ? (
              <div className="empty-weddings-state">
                <div className="empty-state-crest">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>
                </div>
                <h4 className="empty-title">{t.dashboard.noWeddingsTitle}</h4>
                <p className="empty-desc">
                  {searchQuery
                    ? t.dashboard.noWeddingsSearchDesc
                    : canManageWeddings
                      ? t.dashboard.noWeddingsOwnerEmptyDesc
                      : t.dashboard.noWeddingsCoordinatorEmptyDesc}
                </p>
              </div>
            ) : (
              <div className="table-responsive-wrapper">
                <table className="weddings-table">
                  <thead>
                    <tr>
                      <th>{t.dashboard.colCoupleCelebration}</th>
                      <th>{t.dashboard.colWeddingDate}</th>
                      <th>{t.dashboard.colStatus}</th>
                      <th style={{ textAlign: "right" }}>{t.dashboard.colActions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredWeddings.map((w) => {
                      const bride = w.brideName || t.common.brideFallback;
                      const groom = w.groomName || t.common.groomFallback;
                      const initials = `${groom.charAt(0)}&${bride.charAt(0)}`;
                      return (
                        <tr key={w.id}>
                          <td>
                            <div className="couple-cell">
                              <div className="couple-avatar">{initials}</div>
                              <div className="couple-text">
                                <span
                                  className="wedding-title-link"
                                  style={{ cursor: "pointer" }}
                                  onClick={() => navigate("/weddings")}
                                >
                                  {w.title}
                                </span>
                                <span className="couple-subnames">
                                  {groom} &amp; {bride} • <span className="slug-code">{w.slug}</span>
                                </span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="date-badge">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                <line x1="16" y1="2" x2="16" y2="6" />
                                <line x1="8" y1="2" x2="8" y2="6" />
                                <line x1="3" y1="10" x2="21" y2="10" />
                              </svg>
                              <span>
                                {w.weddingDate
                                  ? new Date(w.weddingDate).toLocaleDateString(locale, {
                                      month: "short",
                                      day: "numeric",
                                      year: "numeric",
                                    })
                                  : t.common.tbd}
                              </span>
                            </div>
                          </td>
                          <td>
                            <span className={`status-pill status-${w.status}`}>
                              {getLocalizedStatus(w.status)}
                            </span>
                          </td>
                          <td>
                            <div className="table-actions" style={{ justifyContent: "flex-end" }}>
                              {canManageWeddings ? (
                                <>
                                  <select
                                    className="status-dropdown-select"
                                    value={w.status}
                                    onChange={(e) => handleStatusChange(w.id, e.target.value)}
                                    title={t.dashboard.changeStatusTitle}
                                  >
                                    {WEDDING_LIFECYCLE_STAGES.map((stage) => (
                                      <option key={stage.value} value={stage.value}>
                                        {getLocalizedStatus(stage.value)}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    className="action-delete-btn"
                                    onClick={() => handleDeleteWedding(w.id)}
                                    title={t.dashboard.deleteWeddingTitle}
                                  >
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                      <polyline points="3 6 5 6 21 6" />
                                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                    </svg>
                                    <span>{t.common.delete}</span>
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  className="status-dropdown-select"
                                  onClick={() => navigate("/guests")}
                                  title={t.dashboard.assignedAccessTitle}
                                >
                                  {t.dashboard.assignedAccess}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Audit Logs / Recent Activity Card */}
          {canManageWeddings && (
            <section className="audit-logs-card">
              <div className="logs-header">
                <div className="card-title-count">
                  <h3 className="section-title">{t.dashboard.recentActivityTitle}</h3>
                  <span className="count-pill">{logs.length}</span>
                </div>
              </div>

              {logs.length === 0 ? (
                <div className="empty-logs-text">
                  {t.dashboard.noActivityText}
                </div>
              ) : (
                <ul className="logs-timeline-list">
                  {logs.slice(0, 15).map((log) => {
                    const actorName = log.actor?.fullName || log.actor?.email || t.common.systemOperator;
                    const formattedDate = new Date(log.createdAt).toLocaleTimeString(locale, {
                      hour: "2-digit",
                      minute: "2-digit",
                    });
                    return (
                      <li key={log.id} className="log-timeline-item">
                        <div className="log-action-icon">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        </div>
                        <div className="log-content-wrap">
                          <div className="log-title-row">
                            <span className="log-action-text">{log.action}</span>
                            <span className="log-entity-tag">{log.wedding?.title || log.entity}</span>
                          </div>
                          {(log.fromStatus || log.toStatus) && (
                            <div style={{ fontSize: "0.78rem", color: "#721C24", fontWeight: 600, marginTop: 2 }}>
                              {log.fromStatus ? `${getLocalizedStatus(log.fromStatus)} → ` : ""}
                              {log.toStatus ? getLocalizedStatus(log.toStatus) : ""}
                            </div>
                          )}
                          {log.note && (
                            <div style={{ fontSize: "0.78rem", color: "#5C4D42", fontStyle: "italic", marginTop: 2 }}>
                              &ldquo;{log.note}&rdquo;
                            </div>
                          )}
                          <div className="log-actor-row">
                            {t.dashboard.activityByPrefix}{" "}
                            <span className="log-actor-name">{actorName}</span> • {formattedDate}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </div>
      </main>
    </AppLayout>
  );
};

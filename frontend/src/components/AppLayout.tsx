import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../i18n/useLanguage";
import type { RoleKey } from "../i18n/types";
import { LanguageSelector } from "./LanguageSelector";
import "./Dashboard.css";
import type { TenantInfo } from "./Dashboard";

interface AppLayoutProps {
  activeNav: "Dashboard" | "Weddings" | "Guests" | "Events" | "Invitations" | "RSVP" | "Settings" | "SuperAdmin";
  tenants: TenantInfo[];
  selectedTenantId: string;
  setSelectedTenantId: (id: string) => void;
  weddingsCount: number;
  handleLogout: () => void;
  loadWeddings: (token: string, tenantId: string) => Promise<void>;
  loadAuditLogs: (token: string, tenantId: string) => Promise<void>;
  token: string;
  isPlatformAdmin?: boolean;
  pageTitle: string;
  breadcrumb: string;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  activeNav,
  tenants,
  selectedTenantId,
  setSelectedTenantId,
  weddingsCount,
  handleLogout,
  loadWeddings,
  loadAuditLogs,
  token,
  isPlatformAdmin = false,
  pageTitle,
  breadcrumb,
  children,
}) => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const currentTenant = tenants.find((t) => t.id === selectedTenantId) || tenants[0];
  const resolvedRole = isPlatformAdmin ? "SUPER_ADMIN" : currentTenant?.role || "COORDINATOR";
  const showSuperAdminNav = resolvedRole === "SUPER_ADMIN" || isPlatformAdmin;
  const formatRoleLabel = (role: string) =>
    t.common.roles[role as RoleKey] || role;

  const handleNavClick = (nav: string) => {
    setMobileSidebarOpen(false);
    if (nav === "Dashboard") {
      navigate("/dashboard");
    } else if (nav === "Weddings") {
      navigate("/weddings");
    } else if (nav === "Guests") {
      navigate("/guests");
    } else if (nav === "Events") {
      navigate("/events");
    } else if (nav === "Invitations") {
      navigate("/invitations");
    } else if (nav === "RSVP") {
      navigate("/rsvp");
    } else if (nav === "Settings") {
      navigate("/settings");
    } else if (nav === "SuperAdmin") {
      navigate("/admin");
    }
  };

  return (
    <div className="dashboard-layout">
      {/* ================= LEFT SIDEBAR ================= */}
      <aside className={`dashboard-sidebar ${mobileSidebarOpen ? "open" : ""}`}>
        <div>
          {/* Header */}
          <div className="sidebar-header">
            <div className="sidebar-brand" style={{ cursor: "pointer" }} onClick={() => navigate("/dashboard")}>
              <div className="sidebar-brand-crest" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="12" r="5" />
                  <circle cx="15" cy="12" r="5" />
                  <path d="M12 4.5 L12.8 6.5 L15 7.2 L13.2 8.8 L13.8 11 L12 9.8 L10.2 11 L10.8 8.8 L9 7.2 L11.2 6.5 Z" fill="#DFC27E" stroke="none" />
                </svg>
              </div>
              <div>
                <div className="sidebar-brand-title">{t.nav.brandTitle}</div>
                <div className="sidebar-brand-subtitle">{t.nav.brandSubtitle}</div>
              </div>
            </div>

            <button
              className="sidebar-close-btn"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label={t.nav.closeSidebarLabel}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          {/* Navigation List */}
          <div className="sidebar-nav-container">
            <div className="nav-section-title">{t.nav.navSectionTitle}</div>
            <ul className="sidebar-menu">
              {/* Dashboard */}
              <li className="sidebar-menu-item">
                <button
                  type="button"
                  className={`sidebar-menu-btn ${activeNav === "Dashboard" ? "active" : ""}`}
                  onClick={() => handleNavClick("Dashboard")}
                >
                  <div className="menu-item-left">
                    <span className="menu-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="3" width="7" height="7" />
                        <rect x="14" y="3" width="7" height="7" />
                        <rect x="14" y="14" width="7" height="7" />
                        <rect x="3" y="14" width="7" height="7" />
                      </svg>
                    </span>
                    <span>{t.nav.dashboard}</span>
                  </div>
                </button>
              </li>

              {/* Weddings */}
              <li className="sidebar-menu-item">
                <button
                  type="button"
                  className={`sidebar-menu-btn ${activeNav === "Weddings" ? "active" : ""}`}
                  onClick={() => handleNavClick("Weddings")}
                >
                  <div className="menu-item-left">
                    <span className="menu-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                      </svg>
                    </span>
                    <span>{t.nav.weddings}</span>
                  </div>
                  {weddingsCount > 0 && <span className="menu-badge">{weddingsCount}</span>}
                </button>
              </li>

              {/* Guests */}
              <li className="sidebar-menu-item">
                <button
                  type="button"
                  className={`sidebar-menu-btn ${activeNav === "Guests" ? "active" : ""}`}
                  onClick={() => handleNavClick("Guests")}
                >
                  <div className="menu-item-left">
                    <span className="menu-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                      </svg>
                    </span>
                    <span>{t.nav.guests}</span>
                  </div>
                </button>
              </li>

              {/* Events & Timelines */}
              <li className="sidebar-menu-item">
                <button
                  type="button"
                  className={`sidebar-menu-btn ${activeNav === "Events" ? "active" : ""}`}
                  onClick={() => handleNavClick("Events")}
                >
                  <div className="menu-item-left">
                    <span className="menu-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                    </span>
                    <span>{t.nav.events}</span>
                  </div>
                </button>
              </li>

              {/* Invitations */}
              <li className="sidebar-menu-item">
                <button
                  type="button"
                  className={`sidebar-menu-btn ${activeNav === "Invitations" ? "active" : ""}`}
                  onClick={() => handleNavClick("Invitations")}
                >
                  <div className="menu-item-left">
                    <span className="menu-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                        <polyline points="22,6 12,13 2,6" />
                      </svg>
                    </span>
                    <span>{t.nav.invitations}</span>
                  </div>
                </button>
              </li>

              {/* RSVP Tracking */}
              <li className="sidebar-menu-item">
                <button
                  type="button"
                  className={`sidebar-menu-btn ${activeNav === "RSVP" ? "active" : ""}`}
                  onClick={() => handleNavClick("RSVP")}
                >
                  <div className="menu-item-left">
                    <span className="menu-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                        <polyline points="22 4 12 14.01 9 11.01" />
                      </svg>
                    </span>
                    <span>{t.nav.rsvp}</span>
                  </div>
                </button>
              </li>

              {/* Settings */}
              <li className="sidebar-menu-item">
                <button
                  type="button"
                  className={`sidebar-menu-btn ${activeNav === "Settings" ? "active" : ""}`}
                  onClick={() => handleNavClick("Settings")}
                >
                  <div className="menu-item-left">
                    <span className="menu-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="3" />
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                      </svg>
                    </span>
                    <span>{t.nav.settings}</span>
                  </div>
                </button>
              </li>

              {showSuperAdminNav && (
                <li className="sidebar-menu-item">
                  <button
                    type="button"
                    className={`sidebar-menu-btn ${activeNav === "SuperAdmin" ? "active" : ""}`}
                    onClick={() => handleNavClick("SuperAdmin")}
                  >
                    <div className="menu-item-left">
                      <span className="menu-icon">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 2l7 4v6c0 5-3.5 9-7 10-3.5-1-7-5-7-10V6l7-4z" />
                        </svg>
                      </span>
                      <span>{t.nav.superAdmin}</span>
                    </div>
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* User / Tenant Bottom Profile */}
        <div className="sidebar-footer">
          <div className="sidebar-tenant-badge">
            <div className="tenant-crest-icon">
              {currentTenant?.name ? currentTenant.name.charAt(0).toUpperCase() : "A"}
            </div>
            <div className="tenant-details">
              <span className="tenant-name">{currentTenant?.name || t.common.weddingOrgFallback}</span>
              <span className="tenant-role">
                <span className="role-pulse" />
                {formatRoleLabel(resolvedRole)}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* ================= MAIN DASHBOARD BODY ================= */}
      <div className="dashboard-main">
        {/* Top Navigation Bar */}
        <header className="dashboard-navbar">
          <div className="navbar-left">
            <button
              className="mobile-menu-toggle"
              onClick={() => setMobileSidebarOpen((prev) => !prev)}
              aria-label={t.nav.toggleMenuLabel}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div className="page-title-wrap">
              <span className="page-breadcrumb">{breadcrumb}</span>
              <h1 className="page-title">{pageTitle}</h1>
            </div>
          </div>

          <div className="navbar-right">
            {/* Tenant Selector */}
            <div className="tenant-selector-wrap">
              <span className="tenant-select-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 21h18" />
                  <path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16" />
                  <path d="M9 9h1" />
                  <path d="M9 13h1" />
                  <path d="M9 17h1" />
                  <path d="M14 9h1" />
                  <path d="M14 13h1" />
                  <path d="M14 17h1" />
                </svg>
              </span>
              <select
                className="tenant-select"
                aria-label={t.nav.tenantSelectorLabel}
                value={selectedTenantId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  const nextTenant = tenants.find((item) => item.id === nextId);
                  const nextRole = isPlatformAdmin ? "SUPER_ADMIN" : nextTenant?.role;
                  setSelectedTenantId(nextId);
                  loadWeddings(token, nextId);
                  if (nextRole === "OWNER" || nextRole === "SUPER_ADMIN") {
                    loadAuditLogs(token, nextId);
                  }
                }}
              >
                {tenants.map((tenantItem) => (
                  <option key={tenantItem.id} value={tenantItem.id}>
                    {tenantItem.name} ({formatRoleLabel(tenantItem.role)})
                  </option>
                ))}
              </select>
            </div>

            {/* Global Language Selector */}
            <LanguageSelector />

            {/* Logout Button */}
            <button className="logout-btn" onClick={handleLogout} title={t.nav.logoutTitle}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>{t.nav.logout}</span>
            </button>
          </div>
        </header>

        {/* Content Children */}
        {children}
      </div>
    </div>
  );
};

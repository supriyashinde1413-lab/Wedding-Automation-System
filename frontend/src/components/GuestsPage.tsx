import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "./AppLayout";
import type { TenantInfo, Wedding, AuditLog } from "./Dashboard";
import "./GuestsPage.css";
import { API_BASE } from "../config";

export interface GuestItem {
  id: string;
  weddingId: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  guestGroup: string;
  rsvpStatus: "PENDING" | "ATTENDING" | "DECLINED";
  notes: string | null;
  plusOnes: number;
  dietaryReq: string | null;
  createdAt: string;
  wedding?: {
    id: string;
    title: string;
    slug: string;
  };
}

interface GuestsPageProps {
  tenants: TenantInfo[];
  selectedTenantId: string;
  setSelectedTenantId: (id: string) => void;
  weddings: Wedding[];
  logs: AuditLog[];
  token: string;
  activeRole?: string;
  isPlatformAdmin?: boolean;
  loadWeddings: (token: string, tenantId: string) => Promise<void>;
  loadAuditLogs: (token: string, tenantId: string) => Promise<void>;
  handleLogout: () => void;
  statusMsg: string;
  setStatusMsg: (msg: string) => void;
  errorMsg: string;
  setErrorMsg: (msg: string) => void;
}

export const GuestsPage: React.FC<GuestsPageProps> = ({
  tenants,
  selectedTenantId,
  setSelectedTenantId,
  weddings,
  token,
  activeRole,
  isPlatformAdmin = false,
  loadWeddings,
  loadAuditLogs,
  handleLogout,
  statusMsg,
  setStatusMsg,
  errorMsg,
  setErrorMsg,
}) => {
  const navigate = useNavigate();
  const currentTenant = tenants.find((t) => t.id === selectedTenantId) || tenants[0];
  const resolvedRole = activeRole || currentTenant?.role || "COORDINATOR";
  const canManageGuests =
    isPlatformAdmin || resolvedRole === "OWNER" || resolvedRole === "SUPER_ADMIN";

  // Data State
  const [guests, setGuests] = useState<GuestItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedWeddingFilter, setSelectedWeddingFilter] = useState("ALL");
  const [selectedGroupFilter, setSelectedGroupFilter] = useState("ALL");
  const [selectedRsvpFilter, setSelectedRsvpFilter] = useState("ALL");

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [viewingGuest, setViewingGuest] = useState<GuestItem | null>(null);
  const [editingGuest, setEditingGuest] = useState<GuestItem | null>(null);
  const [deletingGuest, setDeletingGuest] = useState<GuestItem | null>(null);

  // Add Guest Form State
  const [addWeddingId, setAddWeddingId] = useState("");
  const [addFullName, setAddFullName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addPhone, setAddPhone] = useState("");
  const [addGroup, setAddGroup] = useState("General");
  const [addRsvp, setAddRsvp] = useState<"PENDING" | "ATTENDING" | "DECLINED">("PENDING");
  const [addPlusOnes, setAddPlusOnes] = useState(0);
  const [addNotes, setAddNotes] = useState("");
  const [addDietary, setAddDietary] = useState("");

  // Edit Guest Form State
  const [editWeddingId, setEditWeddingId] = useState("");
  const [editFullName, setEditFullName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editGroup, setEditGroup] = useState("General");
  const [editRsvp, setEditRsvp] = useState<"PENDING" | "ATTENDING" | "DECLINED">("PENDING");
  const [editPlusOnes, setEditPlusOnes] = useState(0);
  const [editNotes, setEditNotes] = useState("");
  const [editDietary, setEditDietary] = useState("");

  // CSV Import State
  const [importWeddingId, setImportWeddingId] = useState("");
  const [csvText, setCsvText] = useState("");
  const [parsedRows, setParsedRows] = useState<Array<Partial<GuestItem>>>([]);

  // Load Guests from Backend
  async function loadGuests(activeToken: string, tId: string) {
    if (!tId) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/guests?tenantId=${encodeURIComponent(tId)}`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        setGuests(data.guests || []);
      } else {
        throw new Error(data.message || "Failed to load guests");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Load guests error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token && selectedTenantId) {
      loadGuests(token, selectedTenantId);
      if (weddings.length > 0 && !addWeddingId) {
        setAddWeddingId(weddings[0].id);
        setImportWeddingId(weddings[0].id);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, selectedTenantId, weddings]);

  // Handle Add Guest Submission
  async function handleAddGuestSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!addWeddingId || !addFullName.trim()) return;
    setErrorMsg("");
    setStatusMsg("");

    try {
      const res = await fetch(`${API_BASE}/guests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId: addWeddingId,
          fullName: addFullName.trim(),
          email: addEmail.trim() || null,
          phone: addPhone.trim() || null,
          guestGroup: addGroup,
          rsvpStatus: addRsvp,
          plusOnes: addPlusOnes,
          notes: addNotes.trim() || null,
          dietaryReq: addDietary.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to add guest");
      }

      setAddFullName("");
      setAddEmail("");
      setAddPhone("");
      setAddNotes("");
      setAddDietary("");
      setShowAddModal(false);
      setStatusMsg("Guest successfully added to celebration roster!");
      await Promise.all([loadGuests(token, selectedTenantId), loadAuditLogs(token, selectedTenantId)]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Add guest error");
    }
  }

  // Open Edit Modal
  function openEditModal(guest: GuestItem) {
    setEditingGuest(guest);
    setEditWeddingId(guest.weddingId);
    setEditFullName(guest.fullName);
    setEditEmail(guest.email || "");
    setEditPhone(guest.phone || "");
    setEditGroup(guest.guestGroup);
    setEditRsvp(guest.rsvpStatus);
    setEditPlusOnes(guest.plusOnes);
    setEditNotes(guest.notes || "");
    setEditDietary(guest.dietaryReq || "");
  }

  // Handle Edit Guest Submission
  async function handleEditGuestSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingGuest) return;
    setErrorMsg("");
    setStatusMsg("");

    try {
      const res = await fetch(`${API_BASE}/guests/${editingGuest.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId: editWeddingId,
          fullName: editFullName.trim(),
          email: editEmail.trim() || null,
          phone: editPhone.trim() || null,
          guestGroup: editGroup,
          rsvpStatus: editRsvp,
          plusOnes: editPlusOnes,
          notes: editNotes.trim() || null,
          dietaryReq: editDietary.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update guest");
      }

      setEditingGuest(null);
      setStatusMsg("Guest details updated successfully!");
      await Promise.all([loadGuests(token, selectedTenantId), loadAuditLogs(token, selectedTenantId)]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Update guest error");
    }
  }

  // Handle Quick Inline RSVP Status Change
  async function handleInlineRsvpChange(guestId: string, newRsvp: "PENDING" | "ATTENDING" | "DECLINED") {
    setErrorMsg("");
    try {
      const res = await fetch(`${API_BASE}/guests/${guestId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rsvpStatus: newRsvp }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update RSVP status");
      }
      setStatusMsg("RSVP status updated!");
      await Promise.all([loadGuests(token, selectedTenantId), loadAuditLogs(token, selectedTenantId)]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Status update error");
    }
  }

  // Handle Delete Confirmation
  async function handleDeleteConfirm() {
    if (!deletingGuest) return;
    setErrorMsg("");
    setStatusMsg("");

    try {
      const res = await fetch(`${API_BASE}/guests/${deletingGuest.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to delete guest");
      }

      setDeletingGuest(null);
      setStatusMsg("Guest removed from celebration roster.");
      await Promise.all([loadGuests(token, selectedTenantId), loadAuditLogs(token, selectedTenantId)]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete guest error");
    }
  }

  // Parse CSV text into preview rows
  function parseCsvString(rawText: string) {
    setCsvText(rawText);
    const lines = rawText.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) {
      setParsedRows([]);
      return;
    }

    const startIndex = lines[0].toLowerCase().includes("name") ? 1 : 0;
    const results: Array<Partial<GuestItem>> = [];

    for (let i = startIndex; i < lines.length; i++) {
      const parts = lines[i].split(",").map((p) => p.trim().replace(/^["']|["']$/g, ""));
      if (parts.length >= 1 && parts[0]) {
        const rawRsvp = parts[4]?.toUpperCase();
        const rsvpStatus = ["ATTENDING", "DECLINED", "PENDING"].includes(rawRsvp)
          ? (rawRsvp as "ATTENDING" | "DECLINED" | "PENDING")
          : "PENDING";

        results.push({
          fullName: parts[0],
          email: parts[1] || null,
          phone: parts[2] || null,
          guestGroup: parts[3] || "General",
          rsvpStatus,
          plusOnes: parts[5] ? Number(parts[5]) || 0 : 0,
          notes: parts[6] || null,
        });
      }
    }

    setParsedRows(results);
  }

  // Handle File Upload for CSV
  function handleCsvFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      if (content) {
        parseCsvString(content);
      }
    };
    reader.readAsText(file);
  }

  // Load Sample CSV for 1-click test
  function loadSampleCsv() {
    const sample = `Full Name,Email,Phone,Group,RSVP Status,Plus Ones,Notes
Countess Valerie Montgomery,valerie@montgomery.co,+33 6 12 34 56 78,VIP,ATTENDING,1,Allergic to shellfish
Lord Edward Vance,edward.v@vance.co.uk,+44 7911 123456,Bride Family,ATTENDING,0,Table 1 seating
Isabella Rossellini,isabella.r@milan.it,+39 02 1234567,Close Friends,PENDING,1,Vegetarian
Christian Moreau,moreau@provence.fr,+33 4 91 23 45 67,Groom Family,ATTENDING,2,Champagne toast speaker
Victoria Beckham-Smith,vicky.b@london.org,+44 7700 900077,VIP,DECLINED,0,Sending wedding gift`;
    parseCsvString(sample);
  }

  // Handle CSV Bulk Import Submission
  async function handleCsvBulkSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!importWeddingId) {
      setErrorMsg("Please select a target wedding celebration for the imported guests.");
      return;
    }
    if (parsedRows.length === 0) {
      setErrorMsg("No valid guest rows found to import.");
      return;
    }
    setErrorMsg("");
    setStatusMsg("");

    try {
      const res = await fetch(`${API_BASE}/guests/bulk`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId: importWeddingId,
          guests: parsedRows,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "CSV bulk import failed");
      }

      setShowImportModal(false);
      setCsvText("");
      setParsedRows([]);
      setStatusMsg(`Successfully imported ${data.count || parsedRows.length} guests!`);
      await Promise.all([loadGuests(token, selectedTenantId), loadAuditLogs(token, selectedTenantId)]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "CSV import error");
    }
  }

  // Export current filtered guests as CSV
  function exportFilteredGuestsAsCsv() {
    if (filteredGuests.length === 0) return;
    const headers = "Full Name,Email,Phone,Wedding,Group,RSVP Status,Plus Ones,Notes\n";
    const rows = filteredGuests
      .map((g) => {
        const weddingTitle = g.wedding?.title || "";
        return `"${g.fullName}","${g.email || ""}","${g.phone || ""}","${weddingTitle}","${g.guestGroup}","${g.rsvpStatus}","${g.plusOnes}","${g.notes || ""}"`;
      })
      .join("\n");

    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `aura-guests-export-${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Filter Guests List
  const filteredGuests = guests.filter((g) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      g.fullName.toLowerCase().includes(q) ||
      (g.email && g.email.toLowerCase().includes(q)) ||
      (g.phone && g.phone.toLowerCase().includes(q)) ||
      g.guestGroup.toLowerCase().includes(q) ||
      (g.wedding?.title && g.wedding.title.toLowerCase().includes(q));

    const matchesWedding = selectedWeddingFilter === "ALL" || g.weddingId === selectedWeddingFilter;
    const matchesGroup = selectedGroupFilter === "ALL" || g.guestGroup === selectedGroupFilter;
    const matchesRsvp = selectedRsvpFilter === "ALL" || g.rsvpStatus === selectedRsvpFilter;

    return matchesSearch && matchesWedding && matchesGroup && matchesRsvp;
  });

  // Calculate Metrics
  const totalCount = guests.length;
  const confirmedCount = guests.filter((g) => g.rsvpStatus === "ATTENDING").length;
  const pendingCount = guests.filter((g) => g.rsvpStatus === "PENDING").length;
  const declinedCount = guests.filter((g) => g.rsvpStatus === "DECLINED").length;

  return (
    <AppLayout
      activeNav="Guests"
      tenants={tenants}
      selectedTenantId={selectedTenantId}
      setSelectedTenantId={setSelectedTenantId}
      weddingsCount={weddings.length}
      handleLogout={handleLogout}
      loadWeddings={loadWeddings}
      loadAuditLogs={loadAuditLogs}
      token={token}
      isPlatformAdmin={isPlatformAdmin}
      pageTitle="Guest Management & Rosters"
      breadcrumb="Operations / Guests"
    >
      <main className="guests-page-content">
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
            <button className="dash-alert-close" onClick={() => setStatusMsg("")}>&times;</button>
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
            <button className="dash-alert-close" onClick={() => setErrorMsg("")}>&times;</button>
          </div>
        )}

        {/* Page Header Bar */}
        <div className="guests-header-bar">
          <div className="guests-header-left">
            <nav className="guests-breadcrumb" aria-label="Breadcrumb">
              <span className="breadcrumb-link" onClick={() => navigate("/dashboard")}>Dashboard</span>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-current">Guests Directory</span>
            </nav>
            <h1 className="guests-page-title">Celebration Guest Rosters &amp; RSVP</h1>
            <p className="guests-page-subtitle">
              Manage attendees, dietary preferences, seating parties, and bulk guest imports across weddings.
            </p>
          </div>

          <div className="header-action-buttons">
            {/* CSV Import (OWNER / SUPER_ADMIN only) */}
            {canManageGuests && (
              <button
                type="button"
                className="btn-import-csv"
                onClick={() => {
                  if (weddings.length > 0 && !importWeddingId) {
                    setImportWeddingId(weddings[0].id);
                  }
                  setShowImportModal(true);
                }}
                title="Import guests from a CSV file"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>Import CSV</span>
              </button>
            )}

            {/* CSV Export */}
            <button
              type="button"
              className="btn-export-csv"
              onClick={exportFilteredGuestsAsCsv}
              title="Export visible guests as CSV"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <span>Export</span>
            </button>

            {/* Add Guest Button (OWNER / SUPER_ADMIN only) */}
            {canManageGuests && (
              <button
                type="button"
                className="btn-add-guest"
                onClick={() => {
                  if (weddings.length > 0 && !addWeddingId) {
                    setAddWeddingId(weddings[0].id);
                  }
                  setShowAddModal(true);
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>Add Guest</span>
              </button>
            )}
          </div>
        </div>

        {/* ================= SUMMARY STATS CARDS ================= */}
        <section className="guests-kpi-grid">
          {/* Total Guests */}
          <div className="guest-kpi-card">
            <div className="kpi-stat-info">
              <span className="kpi-stat-label">Total Guests</span>
              <span className="kpi-stat-value">{totalCount}</span>
              <span className="kpi-stat-sub">Across all celebrations</span>
            </div>
            <div className="guest-kpi-icon" style={{ background: "rgba(197, 160, 89, 0.15)", color: "var(--gold-dark)" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
          </div>

          {/* Confirmed Attending */}
          <div className="guest-kpi-card">
            <div className="kpi-stat-info">
              <span className="kpi-stat-label">Confirmed Attending</span>
              <span className="kpi-stat-value" style={{ color: "#237804" }}>{confirmedCount}</span>
              <span className="kpi-stat-sub">
                {totalCount > 0 ? `${Math.round((confirmedCount / totalCount) * 100)}% attendance rate` : "No responses yet"}
              </span>
            </div>
            <div className="guest-kpi-icon" style={{ background: "rgba(56, 158, 13, 0.12)", color: "#389E0D" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
          </div>

          {/* Pending Responses */}
          <div className="guest-kpi-card">
            <div className="kpi-stat-info">
              <span className="kpi-stat-label">Pending Responses</span>
              <span className="kpi-stat-value" style={{ color: "#D48806" }}>{pendingCount}</span>
              <span className="kpi-stat-sub">Awaiting confirmation</span>
            </div>
            <div className="guest-kpi-icon" style={{ background: "rgba(212, 136, 6, 0.12)", color: "#D48806" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
          </div>

          {/* Declined */}
          <div className="guest-kpi-card">
            <div className="kpi-stat-info">
              <span className="kpi-stat-label">Declined</span>
              <span className="kpi-stat-value" style={{ color: "#CF1322" }}>{declinedCount}</span>
              <span className="kpi-stat-sub">Unable to attend</span>
            </div>
            <div className="guest-kpi-icon" style={{ background: "rgba(207, 19, 34, 0.12)", color: "#CF1322" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
          </div>
        </section>

        {/* ================= FILTERS & SEARCH TOOLBAR ================= */}
        <section className="guests-toolbar-card">
          <div className="toolbar-primary-row">
            {/* Search Input */}
            <div className="guest-search-wrap">
              <span className="guest-search-icon">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
              <input
                type="text"
                className="guest-search-input"
                placeholder="Search by name, email, phone, party group, or wedding..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Wedding Dropdown Filter */}
            <div className="dropdown-filter-wrap">
              <select
                className="filter-dropdown-select"
                value={selectedWeddingFilter}
                onChange={(e) => setSelectedWeddingFilter(e.target.value)}
              >
                <option value="ALL">All Wedding Celebrations ({weddings.length})</option>
                {weddings.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.title}
                  </option>
                ))}
              </select>

              {/* Group Dropdown Filter */}
              <select
                className="filter-dropdown-select"
                value={selectedGroupFilter}
                onChange={(e) => setSelectedGroupFilter(e.target.value)}
              >
                <option value="ALL">All Guest Groups</option>
                <option value="VIP">VIP Guests</option>
                <option value="Bride Family">Bride's Family</option>
                <option value="Groom Family">Groom's Family</option>
                <option value="Close Friends">Close Friends</option>
                <option value="Colleagues">Colleagues</option>
                <option value="General">General</option>
              </select>
            </div>
          </div>

          <div className="toolbar-secondary-row">
            {/* RSVP Filter Segmented Pills */}
            <div className="rsvp-filter-pills" role="tablist">
              {[
                { id: "ALL", label: "All RSVPs" },
                { id: "ATTENDING", label: `Attending (${confirmedCount})` },
                { id: "PENDING", label: `Pending (${pendingCount})` },
                { id: "DECLINED", label: `Declined (${declinedCount})` },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  className={`rsvp-pill-btn ${selectedRsvpFilter === pill.id ? "active" : ""}`}
                  onClick={() => setSelectedRsvpFilter(pill.id)}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div style={{ fontSize: 12, color: "var(--plum-muted)" }}>
              Showing <strong>{filteredGuests.length}</strong> of {guests.length} total attendees
            </div>
          </div>
        </section>

        {/* ================= GUESTS TABLE ================= */}
        <section className="guests-table-card">
          {loading ? (
            <div style={{ padding: 48, textAlign: "center", color: "var(--plum-muted)" }}>
              Loading guest roster from database...
            </div>
          ) : filteredGuests.length === 0 ? (
            <div className="empty-guests-state">
              <div className="empty-state-crest">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                </svg>
              </div>
              <h4 className="empty-title">No Guests Found</h4>
              <p className="empty-desc">
                {searchQuery || selectedWeddingFilter !== "ALL" || selectedRsvpFilter !== "ALL"
                  ? "No guests match your current filters. Clear filters to view all."
                  : canManageGuests
                    ? "Add your first guest manually or upload a CSV file to populate the roster."
                    : "No guests are currently listed for your assigned weddings."}
              </p>
              {canManageGuests && (
                <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      if (weddings.length > 0 && !addWeddingId) setAddWeddingId(weddings[0].id);
                      setShowAddModal(true);
                    }}
                  >
                    Add First Guest
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      if (weddings.length > 0 && !importWeddingId) setImportWeddingId(weddings[0].id);
                      setShowImportModal(true);
                    }}
                  >
                    📥 Bulk Import CSV
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="table-responsive-wrapper">
              <table className="guests-main-table">
                <thead>
                  <tr>
                    <th>Guest Attendee</th>
                    <th>Contact Details</th>
                    <th>Wedding Celebration</th>
                    <th>Party Group</th>
                    <th>RSVP Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGuests.map((g) => {
                    const initials = g.fullName
                      .split(" ")
                      .map((p) => p.charAt(0))
                      .slice(0, 2)
                      .join("")
                      .toUpperCase();

                    const groupClass = g.guestGroup.replace(/\s+/g, "-");

                    return (
                      <tr key={g.id}>
                        <td>
                          <div className="guest-name-cell">
                            <div className="guest-avatar">{initials || "G"}</div>
                            <div className="guest-name-wrap">
                              <span
                                className="guest-full-name"
                                style={{ cursor: "pointer" }}
                                onClick={() => setViewingGuest(g)}
                              >
                                {g.fullName}
                              </span>
                              {g.plusOnes > 0 && (
                                <span style={{ fontSize: 11, color: "var(--gold-dark)", fontWeight: 600 }}>
                                  +{g.plusOnes} guest companion
                                </span>
                              )}
                              {g.dietaryReq && (
                                <span className="guest-notes-preview">
                                  🥗 {g.dietaryReq}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="guest-contact-col">
                            {g.email ? (
                              <a href={`mailto:${g.email}`} className="contact-email">
                                {g.email}
                              </a>
                            ) : (
                              <span style={{ color: "#A898A6", fontStyle: "italic" }}>No email</span>
                            )}
                            {g.phone && <span className="contact-phone">📞 {g.phone}</span>}
                          </div>
                        </td>

                        <td>
                          <span className="wedding-pill-link">
                            💍 {g.wedding?.title || "Celebration"}
                          </span>
                        </td>

                        <td>
                          <span className={`group-tag group-${groupClass}`}>
                            {g.guestGroup}
                          </span>
                        </td>

                        <td>
                          <span className={`rsvp-badge rsvp-${g.rsvpStatus}`}>
                            {g.rsvpStatus === "ATTENDING" && "✓ Attending"}
                            {g.rsvpStatus === "PENDING" && "⏳ Pending"}
                            {g.rsvpStatus === "DECLINED" && "✕ Declined"}
                          </span>
                        </td>

                        <td>
                          <div className="action-buttons-group">
                            {/* View Action */}
                            <button
                              type="button"
                              className="action-btn action-btn-view"
                              onClick={() => setViewingGuest(g)}
                              title="View guest details"
                            >
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                <circle cx="12" cy="12" r="3" />
                              </svg>
                              <span>View</span>
                            </button>

                            {/* Edit, Quick RSVP Switcher & Delete Actions (OWNER / SUPER_ADMIN only) */}
                            {canManageGuests && (
                              <>
                                <button
                                  type="button"
                                  className="action-btn action-btn-edit"
                                  onClick={() => openEditModal(g)}
                                  title="Edit guest details"
                                >
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                                  </svg>
                                  <span>Edit</span>
                                </button>

                                <select
                                  className="status-dropdown-select"
                                  value={g.rsvpStatus}
                                  onChange={(e) => handleInlineRsvpChange(g.id, e.target.value as any)}
                                  title="Quickly change RSVP status"
                                >
                                  <option value="PENDING">PENDING</option>
                                  <option value="ATTENDING">ATTENDING</option>
                                  <option value="DECLINED">DECLINED</option>
                                </select>

                                <button
                                  type="button"
                                  className="action-btn action-btn-delete"
                                  onClick={() => setDeletingGuest(g)}
                                  title="Remove guest"
                                >
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="3 6 5 6 21 6" />
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                  </svg>
                                </button>
                              </>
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
      </main>

      {/* ================= MODAL: ADD GUEST ================= */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <div className="modal-crest-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="8.5" cy="7" r="4" />
                    <line x1="20" y1="8" x2="20" y2="14" />
                    <line x1="23" y1="11" x2="17" y2="11" />
                  </svg>
                </div>
                <div>
                  <h3 className="modal-title">Register New Wedding Guest</h3>
                  <div className="modal-subtitle">Add attendee details to the celebration roster</div>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setShowAddModal(false)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleAddGuestSubmit}>
              <div className="modal-body">
                {/* Target Wedding */}
                <div className="form-col">
                  <label className="form-label" htmlFor="gAddWedding">Select Wedding Celebration *</label>
                  <select
                    id="gAddWedding"
                    className="form-input"
                    value={addWeddingId}
                    onChange={(e) => setAddWeddingId(e.target.value)}
                    required
                  >
                    {weddings.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.title} ({w.groomName || "Groom"} &amp; {w.brideName || "Bride"})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Full Name */}
                <div className="form-col">
                  <label className="form-label" htmlFor="gAddName">Guest Full Name *</label>
                  <input
                    id="gAddName"
                    className="form-input"
                    placeholder="e.g. Countess Valerie Montgomery"
                    value={addFullName}
                    onChange={(e) => setAddFullName(e.target.value)}
                    required
                  />
                </div>

                {/* Email & Phone */}
                <div className="details-grid">
                  <div className="form-col">
                    <label className="form-label" htmlFor="gAddEmail">Email Address</label>
                    <input
                      id="gAddEmail"
                      type="email"
                      className="form-input"
                      placeholder="valerie@luxury.co"
                      value={addEmail}
                      onChange={(e) => setAddEmail(e.target.value)}
                    />
                  </div>

                  <div className="form-col">
                    <label className="form-label" htmlFor="gAddPhone">Phone Number</label>
                    <input
                      id="gAddPhone"
                      type="tel"
                      className="form-input"
                      placeholder="+33 6 12 34 56 78"
                      value={addPhone}
                      onChange={(e) => setAddPhone(e.target.value)}
                    />
                  </div>
                </div>

                {/* Group & RSVP */}
                <div className="details-grid">
                  <div className="form-col">
                    <label className="form-label" htmlFor="gAddGroup">Guest Party Group</label>
                    <select
                      id="gAddGroup"
                      className="form-input"
                      value={addGroup}
                      onChange={(e) => setAddGroup(e.target.value)}
                    >
                      <option value="VIP">VIP Guests</option>
                      <option value="Bride Family">Bride's Family</option>
                      <option value="Groom Family">Groom's Family</option>
                      <option value="Close Friends">Close Friends</option>
                      <option value="Colleagues">Colleagues</option>
                      <option value="General">General Attendees</option>
                    </select>
                  </div>

                  <div className="form-col">
                    <label className="form-label" htmlFor="gAddRsvp">RSVP Status</label>
                    <select
                      id="gAddRsvp"
                      className="form-input"
                      value={addRsvp}
                      onChange={(e) => setAddRsvp(e.target.value as any)}
                    >
                      <option value="PENDING">PENDING (Awaiting response)</option>
                      <option value="ATTENDING">ATTENDING (Confirmed)</option>
                      <option value="DECLINED">DECLINED (Cannot attend)</option>
                    </select>
                  </div>
                </div>

                {/* Plus Ones & Dietary */}
                <div className="details-grid">
                  <div className="form-col">
                    <label className="form-label" htmlFor="gAddPlusOnes">Plus-Ones / Companions</label>
                    <input
                      id="gAddPlusOnes"
                      type="number"
                      min="0"
                      max="10"
                      className="form-input"
                      value={addPlusOnes}
                      onChange={(e) => setAddPlusOnes(Number(e.target.value) || 0)}
                    />
                  </div>

                  <div className="form-col">
                    <label className="form-label" htmlFor="gAddDietary">Dietary Requirements</label>
                    <input
                      id="gAddDietary"
                      className="form-input"
                      placeholder="e.g. Vegan, Shellfish allergy"
                      value={addDietary}
                      onChange={(e) => setAddDietary(e.target.value)}
                    />
                  </div>
                </div>

                {/* Notes */}
                <div className="form-col">
                  <label className="form-label" htmlFor="gAddNotes">Internal Notes &amp; Seating</label>
                  <input
                    id="gAddNotes"
                    className="form-input"
                    placeholder="e.g. Table 1, Head table VIP guest"
                    value={addNotes}
                    onChange={(e) => setAddNotes(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  + Register Guest
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: CSV BULK IMPORT ================= */}
      {showImportModal && (
        <div className="modal-backdrop" onClick={() => setShowImportModal(false)}>
          <div className="modal-dialog modal-dialog-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <div className="modal-crest-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                </div>
                <div>
                  <h3 className="modal-title">Bulk CSV Guest Import</h3>
                  <div className="modal-subtitle">Upload spreadsheet rosters into the database</div>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setShowImportModal(false)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCsvBulkSubmit}>
              <div className="modal-body">
                {/* Target Wedding */}
                <div className="form-col">
                  <label className="form-label" htmlFor="mImportWedding">Target Wedding Celebration *</label>
                  <select
                    id="mImportWedding"
                    className="form-input"
                    value={importWeddingId}
                    onChange={(e) => setImportWeddingId(e.target.value)}
                    required
                  >
                    {weddings.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.title} ({w.groomName || "Groom"} &amp; {w.brideName || "Bride"})
                      </option>
                    ))}
                  </select>
                </div>

                {/* CSV Format Guide */}
                <div className="csv-format-hint">
                  <strong>Expected Format:</strong> Full Name, Email, Phone, Group, RSVP Status, Plus Ones, Notes
                </div>

                {/* File Upload Drop Zone */}
                <label className="csv-drop-zone">
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    style={{ display: "none" }}
                    onChange={handleCsvFileUpload}
                  />
                  <div className="csv-drop-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="12" y1="18" x2="12" y2="12" />
                      <line x1="9" y1="15" x2="15" y2="15" />
                    </svg>
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "var(--plum-darkest)" }}>
                    Click to browse or drop your .CSV file here
                  </span>
                  <span style={{ fontSize: 11.5, color: "var(--plum-muted)" }}>
                    Standard CSV exported from Excel, Google Sheets, or Apple Numbers
                  </span>
                </label>

                {/* Or Paste CSV Text */}
                <div className="form-col">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <label className="form-label">Or Paste Raw CSV Data</label>
                    <button
                      type="button"
                      onClick={loadSampleCsv}
                      style={{ background: "none", border: "none", color: "var(--gold-dark)", fontSize: 11.5, fontWeight: 700, cursor: "pointer", textDecoration: "underline" }}
                    >
                      Load Sample VIP Roster
                    </button>
                  </div>
                  <textarea
                    className="csv-paste-textarea"
                    placeholder="Full Name,Email,Phone,Group,RSVP Status,Plus Ones,Notes&#10;Countess Valerie,valerie@co.uk,+447911,VIP,ATTENDING,1,Table 1"
                    value={csvText}
                    onChange={(e) => parseCsvString(e.target.value)}
                  />
                </div>

                {/* Parsed Preview Table */}
                {parsedRows.length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "var(--plum-deep)", marginBottom: 8, display: "flex", justifyContent: "space-between" }}>
                      <span>Ready to Import ({parsedRows.length} attendees detected):</span>
                      <span style={{ color: "#389E0D" }}>✓ Valid Format</span>
                    </div>
                    <div style={{ maxHeight: 160, overflowY: "auto", border: "1px solid var(--ivory-border)", borderRadius: 8 }}>
                      <table style={{ width: "100%", fontSize: 11.5, borderCollapse: "collapse", textAlign: "left" }}>
                        <thead style={{ background: "#F6F2EB", position: "sticky", top: 0 }}>
                          <tr>
                            <th style={{ padding: "6px 10px" }}>Name</th>
                            <th style={{ padding: "6px 10px" }}>Email</th>
                            <th style={{ padding: "6px 10px" }}>Group</th>
                            <th style={{ padding: "6px 10px" }}>RSVP</th>
                          </tr>
                        </thead>
                        <tbody>
                          {parsedRows.map((r, idx) => (
                            <tr key={idx} style={{ borderBottom: "1px solid #F0ECE4" }}>
                              <td style={{ padding: "6px 10px", fontWeight: 600 }}>{r.fullName}</td>
                              <td style={{ padding: "6px 10px", color: "#666" }}>{r.email || "—"}</td>
                              <td style={{ padding: "6px 10px" }}>{r.guestGroup}</td>
                              <td style={{ padding: "6px 10px" }}>{r.rsvpStatus}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowImportModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={parsedRows.length === 0}
                >
                  Confirm &amp; Import ({parsedRows.length}) Guests
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: VIEW GUEST DETAILS ================= */}
      {viewingGuest && (
        <div className="modal-backdrop" onClick={() => setViewingGuest(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <div className="modal-crest-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <div>
                  <h3 className="modal-title">{viewingGuest.fullName}</h3>
                  <div className="modal-subtitle">Wedding Guest Dossier</div>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setViewingGuest(null)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="modal-body">
              <div className="details-grid">
                <div className="detail-item">
                  <span className="detail-label">Full Name</span>
                  <span className="detail-value">{viewingGuest.fullName}</span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">Party Group</span>
                  <div>
                    <span className={`group-tag group-${viewingGuest.guestGroup.replace(/\s+/g, "-")}`}>
                      {viewingGuest.guestGroup}
                    </span>
                  </div>
                </div>

                <div className="detail-item">
                  <span className="detail-label">Email Address</span>
                  <span className="detail-value">{viewingGuest.email || "No email recorded"}</span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">Phone Number</span>
                  <span className="detail-value">{viewingGuest.phone || "No phone recorded"}</span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">RSVP Status</span>
                  <div>
                    <span className={`rsvp-badge rsvp-${viewingGuest.rsvpStatus}`}>
                      {viewingGuest.rsvpStatus}
                    </span>
                  </div>
                </div>

                <div className="detail-item">
                  <span className="detail-label">Companion Plus-Ones</span>
                  <span className="detail-value">+{viewingGuest.plusOnes} guest(s)</span>
                </div>

                <div className="detail-item detail-item-full">
                  <span className="detail-label">Assigned Celebration</span>
                  <span className="detail-value" style={{ color: "var(--gold-dark)" }}>
                    💍 {viewingGuest.wedding?.title || "Wedding"}
                  </span>
                </div>

                {viewingGuest.dietaryReq && (
                  <div className="detail-item detail-item-full">
                    <span className="detail-label">Dietary Preferences</span>
                    <span className="detail-value">🥗 {viewingGuest.dietaryReq}</span>
                  </div>
                )}

                {viewingGuest.notes && (
                  <div className="detail-item detail-item-full">
                    <span className="detail-label">Special Notes / Seating Table</span>
                    <span className="detail-value">{viewingGuest.notes}</span>
                  </div>
                )}

                <div className="detail-item detail-item-full">
                  <span className="detail-label">Registered On</span>
                  <span className="detail-value" style={{ fontSize: 12, color: "#888" }}>
                    {new Date(viewingGuest.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setViewingGuest(null)}
              >
                Close
              </button>
              {canManageGuests && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    const target = viewingGuest;
                    setViewingGuest(null);
                    openEditModal(target);
                  }}
                >
                  ✏️ Edit Guest Details
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT GUEST ================= */}
      {editingGuest && (
        <div className="modal-backdrop" onClick={() => setEditingGuest(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <div className="modal-crest-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </div>
                <div>
                  <h3 className="modal-title">Edit Guest Details</h3>
                  <div className="modal-subtitle">Modify attendee contact, group, and RSVP status</div>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setEditingGuest(null)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleEditGuestSubmit}>
              <div className="modal-body">
                {/* Wedding */}
                <div className="form-col">
                  <label className="form-label" htmlFor="mEditGuestWedding">Wedding Celebration *</label>
                  <select
                    id="mEditGuestWedding"
                    className="form-input"
                    value={editWeddingId}
                    onChange={(e) => setEditWeddingId(e.target.value)}
                    required
                  >
                    {weddings.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Full Name */}
                <div className="form-col">
                  <label className="form-label" htmlFor="mEditGuestName">Full Name *</label>
                  <input
                    id="mEditGuestName"
                    className="form-input"
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    required
                  />
                </div>

                {/* Contact */}
                <div className="details-grid">
                  <div className="form-col">
                    <label className="form-label" htmlFor="mEditGuestEmail">Email Address</label>
                    <input
                      id="mEditGuestEmail"
                      type="email"
                      className="form-input"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                    />
                  </div>

                  <div className="form-col">
                    <label className="form-label" htmlFor="mEditGuestPhone">Phone Number</label>
                    <input
                      id="mEditGuestPhone"
                      className="form-input"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                    />
                  </div>
                </div>

                {/* Group & RSVP */}
                <div className="details-grid">
                  <div className="form-col">
                    <label className="form-label" htmlFor="mEditGuestGroup">Guest Group</label>
                    <select
                      id="mEditGuestGroup"
                      className="form-input"
                      value={editGroup}
                      onChange={(e) => setEditGroup(e.target.value)}
                    >
                      <option value="VIP">VIP Guests</option>
                      <option value="Bride Family">Bride's Family</option>
                      <option value="Groom Family">Groom's Family</option>
                      <option value="Close Friends">Close Friends</option>
                      <option value="Colleagues">Colleagues</option>
                      <option value="General">General Attendees</option>
                    </select>
                  </div>

                  <div className="form-col">
                    <label className="form-label" htmlFor="mEditGuestRsvp">RSVP Status</label>
                    <select
                      id="mEditGuestRsvp"
                      className="form-input"
                      value={editRsvp}
                      onChange={(e) => setEditRsvp(e.target.value as any)}
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="ATTENDING">ATTENDING</option>
                      <option value="DECLINED">DECLINED</option>
                    </select>
                  </div>
                </div>

                {/* Plus Ones & Dietary */}
                <div className="details-grid">
                  <div className="form-col">
                    <label className="form-label" htmlFor="mEditGuestPlusOnes">Plus-Ones</label>
                    <input
                      id="mEditGuestPlusOnes"
                      type="number"
                      min="0"
                      max="10"
                      className="form-input"
                      value={editPlusOnes}
                      onChange={(e) => setEditPlusOnes(Number(e.target.value) || 0)}
                    />
                  </div>

                  <div className="form-col">
                    <label className="form-label" htmlFor="mEditGuestDietary">Dietary Preferences</label>
                    <input
                      id="mEditGuestDietary"
                      className="form-input"
                      value={editDietary}
                      onChange={(e) => setEditDietary(e.target.value)}
                    />
                  </div>
                </div>

                {/* Notes */}
                <div className="form-col">
                  <label className="form-label" htmlFor="mEditGuestNotes">Notes &amp; Table Number</label>
                  <input
                    id="mEditGuestNotes"
                    className="form-input"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setEditingGuest(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: DELETE CONFIRMATION ================= */}
      {deletingGuest && (
        <div className="modal-backdrop" onClick={() => setDeletingGuest(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ background: "#780A15" }}>
              <div className="modal-title-wrap">
                <div className="modal-crest-icon" style={{ background: "rgba(255,255,255,0.2)" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                </div>
                <div>
                  <h3 className="modal-title">Remove Guest from Roster</h3>
                  <div className="modal-subtitle">Permanent attendee removal</div>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setDeletingGuest(null)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="modal-body">
              <p style={{ fontSize: 14, color: "var(--plum-text)", lineHeight: 1.5 }}>
                Are you sure you want to remove <strong>&ldquo;{deletingGuest.fullName}&rdquo;</strong> from this celebration?
              </p>
              <p style={{ fontSize: 13, color: "#CF1322", background: "#FFF1F0", padding: "10px 14px", borderRadius: 8, border: "1px solid #FFA39E" }}>
                ⚠️ This will cancel their RSVP invitation link and remove their companion seating reservations.
              </p>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setDeletingGuest(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={handleDeleteConfirm}
              >
                Yes, Remove Guest
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};

import React, { useState, useEffect, useMemo } from "react";
import { AppLayout } from "./AppLayout";
import type { TenantInfo, Wedding, AuditLog } from "./Dashboard";
import "./RsvpPage.css";
import { API_BASE } from "../config";

export type RsvpStatus = "ATTENDING" | "DECLINED" | "PENDING";
export type MealType = "TRADITIONAL_VEG" | "JAIN_VEG" | "NON_VEG" | "VEGAN" | "GLUTEN_FREE";

interface ApiGuest {
  id: string;
  weddingId: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  guestGroup: string;
  rsvpStatus: RsvpStatus;
  notes: string | null;
  plusOnes: number;
  dietaryReq: string | null;
  createdAt: string;
  updatedAt: string;
  wedding?: {
    id: string;
    title: string;
    slug: string;
  };
}

export interface RsvpResponse {
  id: string;
  guestName: string;
  email: string;
  phone: string;
  guestGroup: string;
  weddingId: string;
  weddingTitle: string;
  headcount: number; // Guest + plusOnes (0 when DECLINED)
  plusOnes: number;
  mealPreference: MealType;
  rsvpStatus: RsvpStatus;
  dietaryNotes?: string;
  specialRequests?: string;
  submittedAt: string;
}

interface RsvpPageProps {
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

const MEAL_LABELS: Record<
  MealType,
  { label: string; icon: string; bg: string; color: string; border: string }
> = {
  TRADITIONAL_VEG: {
    label: "Traditional Veg",
    icon: "🥗",
    bg: "#F6FFED",
    color: "#237804",
    border: "#B7EB8F",
  },
  JAIN_VEG: {
    label: "Jain Vegetarian",
    icon: "🌱",
    bg: "#FCFCE8",
    color: "#7CB305",
    border: "#EAFF8F",
  },
  NON_VEG: {
    label: "Royal Non-Veg",
    icon: "🥘",
    bg: "#FFF1F0",
    color: "#CF1322",
    border: "#FFA39E",
  },
  VEGAN: {
    label: "Vegan",
    icon: "🥑",
    bg: "#E6FFFB",
    color: "#08979C",
    border: "#87E8DE",
  },
  GLUTEN_FREE: {
    label: "Gluten Free",
    icon: "🌾",
    bg: "#FFF7E6",
    color: "#D46B08",
    border: "#FFD591",
  },
};

function getStatusCssKey(status: RsvpStatus): "confirmed" | "declined" | "pending" {
  if (status === "ATTENDING") return "confirmed";
  if (status === "DECLINED") return "declined";
  return "pending";
}

function parseDietaryReq(dietaryReq: string | null): {
  mealPreference: MealType;
  dietaryNotes?: string;
} {
  const raw = (dietaryReq || "").trim();
  if (!raw) {
    return { mealPreference: "TRADITIONAL_VEG", dietaryNotes: undefined };
  }

  const lower = raw.toLowerCase();
  let mealPreference: MealType = "TRADITIONAL_VEG";
  if (lower.includes("jain")) {
    mealPreference = "JAIN_VEG";
  } else if (lower.includes("non-veg") || lower.includes("non veg") || lower.includes("non_veg")) {
    mealPreference = "NON_VEG";
  } else if (lower.includes("vegan")) {
    mealPreference = "VEGAN";
  } else if (lower.includes("gluten")) {
    mealPreference = "GLUTEN_FREE";
  } else if (lower.includes("veg")) {
    mealPreference = "TRADITIONAL_VEG";
  }

  const separatorIdx = raw.indexOf("—");
  if (separatorIdx !== -1) {
    const notePart = raw.slice(separatorIdx + 1).trim();
    return { mealPreference, dietaryNotes: notePart || undefined };
  }

  const exactLabelMatch = (Object.keys(MEAL_LABELS) as MealType[]).some((key) => {
    const lbl = MEAL_LABELS[key].label.toLowerCase();
    return (
      lower === lbl ||
      lower === key.toLowerCase() ||
      lower === "vegetarian" ||
      lower === "jain" ||
      lower === "non-vegetarian"
    );
  });

  return {
    mealPreference,
    dietaryNotes: exactLabelMatch ? undefined : raw,
  };
}

function formatDietaryReq(meal: MealType, notes: string): string | null {
  const cleanNotes = notes.trim();
  const baseLabel = MEAL_LABELS[meal].label;
  const combined = cleanNotes ? `${baseLabel} — ${cleanNotes}` : baseLabel;
  return combined.slice(0, 191);
}

function formatTimestamp(iso: string | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().replace("T", " ").slice(0, 16);
}

function mapApiGuestToRsvp(guest: ApiGuest, weddings: Wedding[]): RsvpResponse {
  const plusOnes = Math.max(0, Number(guest.plusOnes) || 0);
  const status: RsvpStatus =
    guest.rsvpStatus === "ATTENDING" || guest.rsvpStatus === "DECLINED"
      ? guest.rsvpStatus
      : "PENDING";
  const { mealPreference, dietaryNotes } = parseDietaryReq(guest.dietaryReq);
  const matchedWedding = weddings.find((w) => w.id === guest.weddingId);

  return {
    id: guest.id,
    guestName: guest.fullName,
    email: guest.email || "",
    phone: guest.phone || "",
    guestGroup: guest.guestGroup || "General",
    weddingId: guest.weddingId,
    weddingTitle: guest.wedding?.title || matchedWedding?.title || "Wedding Celebration",
    headcount: status === "DECLINED" ? 0 : 1 + plusOnes,
    plusOnes,
    mealPreference,
    rsvpStatus: status,
    dietaryNotes,
    specialRequests: guest.notes || undefined,
    submittedAt: formatTimestamp(guest.updatedAt || guest.createdAt),
  };
}

function csvEscape(value: string | number): string {
  const str = String(value ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

export const RsvpPage: React.FC<RsvpPageProps> = ({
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
  const currentTenant = tenants.find((t) => t.id === selectedTenantId) || tenants[0];
  const resolvedRole = activeRole || currentTenant?.role || "COORDINATOR";
  const canManageRsvps =
    isPlatformAdmin || resolvedRole === "OWNER" || resolvedRole === "SUPER_ADMIN";
  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [weddingFilter, setWeddingFilter] = useState("ALL");
  const [groupFilter, setGroupFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | RsvpStatus>("ALL");
  const [mealFilter, setMealFilter] = useState<"ALL" | MealType>("ALL");

  // Derived wedding filter valid for active tenant
  const effectiveWeddingFilter =
    weddingFilter !== "ALL" && weddings.some((w) => w.id === weddingFilter)
      ? weddingFilter
      : "ALL";

  // Live Backend Guest Responses State
  const [guestsState, setGuestsState] = useState<{
    key: string;
    items: RsvpResponse[];
  } | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [saving, setSaving] = useState(false);

  const fetchKey =
    token && selectedTenantId
      ? `${selectedTenantId}::${effectiveWeddingFilter}::${refreshTick}`
      : "";

  useEffect(() => {
    if (!fetchKey || !token || !selectedTenantId) return;

    const controller = new AbortController();
    const url =
      effectiveWeddingFilter !== "ALL"
        ? `${API_BASE}/guests?weddingId=${encodeURIComponent(effectiveWeddingFilter)}`
        : `${API_BASE}/guests?tenantId=${encodeURIComponent(selectedTenantId)}`;

    fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.message || "Failed to load RSVP guest roster");
        }
        const rawGuests: ApiGuest[] = Array.isArray(data.guests) ? data.guests : [];
        setGuestsState({
          key: fetchKey,
          items: rawGuests.map((g) => mapApiGuestToRsvp(g, weddings)),
        });
      })
      .catch((err) => {
        if ((err as Error)?.name === "AbortError") return;
        setErrorMsg(err instanceof Error ? err.message : "Failed to load RSVP guest roster");
        setGuestsState({ key: fetchKey, items: [] });
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchKey]);

  const loading = Boolean(fetchKey && guestsState?.key !== fetchKey);
  const responses = useMemo(
    () => (guestsState?.key === fetchKey ? guestsState.items : []),
    [guestsState, fetchKey]
  );

  // Unique guest groups for filter dropdown
  const availableGroups = useMemo(() => {
    const groups = new Set<string>();
    for (const r of responses) {
      if (r.guestGroup) groups.add(r.guestGroup);
    }
    return Array.from(groups).sort((a, b) => a.localeCompare(b));
  }, [responses]);

  // Modals State
  const [viewingRsvp, setViewingRsvp] = useState<RsvpResponse | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRsvp, setEditingRsvp] = useState<RsvpResponse | null>(null);
  const [deletingRsvp, setDeletingRsvp] = useState<RsvpResponse | null>(null);

  // Add Manual RSVP Form State
  const [addGuestName, setAddGuestName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addPhone, setAddPhone] = useState("");
  const [addGroup, setAddGroup] = useState("Family");
  const [addWeddingId, setAddWeddingId] = useState("");
  const [addHeadcount, setAddHeadcount] = useState(2);
  const [addMeal, setAddMeal] = useState<MealType>("TRADITIONAL_VEG");
  const [addStatus, setAddStatus] = useState<RsvpStatus>("ATTENDING");
  const [addDietary, setAddDietary] = useState("");
  const [addRequests, setAddRequests] = useState("");

  const effectiveAddWeddingId = weddings.some((w) => w.id === addWeddingId)
    ? addWeddingId
    : effectiveWeddingFilter !== "ALL"
      ? effectiveWeddingFilter
      : weddings[0]?.id || "";

  // Edit RSVP Form State
  const [editGuestName, setEditGuestName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editGroup, setEditGroup] = useState("General");
  const [editHeadcount, setEditHeadcount] = useState(1);
  const [editMeal, setEditMeal] = useState<MealType>("TRADITIONAL_VEG");
  const [editStatus, setEditStatus] = useState<RsvpStatus>("ATTENDING");
  const [editDietary, setEditDietary] = useState("");
  const [editRequests, setEditRequests] = useState("");

  // Summary Metrics Computation (scoped to loaded/wedding-selected guests)
  const metrics = useMemo(() => {
    const totalInvitations = responses.length;
    const confirmedList = responses.filter((r) => r.rsvpStatus === "ATTENDING");
    const declinedList = responses.filter((r) => r.rsvpStatus === "DECLINED");
    const pendingList = responses.filter((r) => r.rsvpStatus === "PENDING");

    const confirmedCount = confirmedList.length;
    const declinedCount = declinedList.length;
    const pendingCount = pendingList.length;

    const totalAttendingHeadcount = confirmedList.reduce((sum, r) => sum + r.headcount, 0);

    const mealCounts: Record<MealType, number> = {
      TRADITIONAL_VEG: 0,
      JAIN_VEG: 0,
      NON_VEG: 0,
      VEGAN: 0,
      GLUTEN_FREE: 0,
    };
    for (const r of confirmedList) {
      mealCounts[r.mealPreference] = (mealCounts[r.mealPreference] || 0) + (r.headcount || 1);
    }

    return {
      totalInvitations,
      confirmedCount,
      declinedCount,
      pendingCount,
      totalAttendingHeadcount,
      mealCounts,
      confirmedPct: totalInvitations > 0 ? Math.round((confirmedCount / totalInvitations) * 100) : 0,
      declinedPct: totalInvitations > 0 ? Math.round((declinedCount / totalInvitations) * 100) : 0,
      pendingPct: totalInvitations > 0 ? Math.round((pendingCount / totalInvitations) * 100) : 0,
    };
  }, [responses]);

  // Filtered Responses
  const filteredResponses = useMemo(() => {
    return responses.filter((r) => {
      if (effectiveWeddingFilter !== "ALL" && r.weddingId !== effectiveWeddingFilter) {
        return false;
      }
      if (groupFilter !== "ALL" && r.guestGroup !== groupFilter) {
        return false;
      }
      if (statusFilter !== "ALL" && r.rsvpStatus !== statusFilter) {
        return false;
      }
      if (mealFilter !== "ALL" && r.mealPreference !== mealFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = r.guestName.toLowerCase().includes(q);
        const matchEmail = r.email.toLowerCase().includes(q);
        const matchPhone = r.phone.toLowerCase().includes(q);
        const matchWedding = r.weddingTitle.toLowerCase().includes(q);
        const matchGroup = r.guestGroup.toLowerCase().includes(q);
        const matchNotes = (r.dietaryNotes || "").toLowerCase().includes(q);
        const matchRequests = (r.specialRequests || "").toLowerCase().includes(q);
        if (
          !matchName &&
          !matchEmail &&
          !matchPhone &&
          !matchWedding &&
          !matchGroup &&
          !matchNotes &&
          !matchRequests
        ) {
          return false;
        }
      }
      return true;
    });
  }, [responses, effectiveWeddingFilter, groupFilter, statusFilter, mealFilter, searchQuery]);

  // Quick Manual Status Toggle persisted via PATCH /guests/:id
  async function handleQuickStatusChange(id: string, newStatus: RsvpStatus) {
    setErrorMsg("");
    setStatusMsg("");
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/guests/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rsvpStatus: newStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || "Failed to update RSVP status");
      }

      if (viewingRsvp && viewingRsvp.id === id) {
        setViewingRsvp({
          ...viewingRsvp,
          rsvpStatus: newStatus,
          headcount: newStatus === "DECLINED" ? 0 : 1 + viewingRsvp.plusOnes,
        });
      }

      setStatusMsg(`RSVP status updated to ${newStatus}`);
      setRefreshTick((n) => n + 1);
      await loadAuditLogs(token, selectedTenantId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update RSVP status");
    } finally {
      setSaving(false);
    }
  }

  // Handle Add Manual RSVP via POST /guests
  async function handleAddRsvpSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!addGuestName.trim()) {
      setErrorMsg("Please enter guest name.");
      return;
    }
    if (!effectiveAddWeddingId) {
      setErrorMsg("Please create a wedding before recording an RSVP.");
      return;
    }

    setErrorMsg("");
    setStatusMsg("");
    setSaving(true);

    const plusOnes =
      addStatus === "DECLINED" ? 0 : Math.max(0, (Number(addHeadcount) || 1) - 1);

    try {
      const res = await fetch(`${API_BASE}/guests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId: effectiveAddWeddingId,
          fullName: addGuestName.trim(),
          email: addEmail.trim() || null,
          phone: addPhone.trim() || null,
          guestGroup: addGroup,
          rsvpStatus: addStatus,
          plusOnes,
          dietaryReq: formatDietaryReq(addMeal, addDietary),
          notes: addRequests.trim() || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || "Failed to record RSVP");
      }

      setStatusMsg(`RSVP record for "${addGuestName.trim()}" saved to database.`);
      setShowAddModal(false);
      resetAddForm();
      setRefreshTick((n) => n + 1);
      await loadAuditLogs(token, selectedTenantId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to record RSVP");
    } finally {
      setSaving(false);
    }
  }

  function resetAddForm() {
    setAddGuestName("");
    setAddEmail("");
    setAddPhone("");
    setAddGroup("Family");
    setAddHeadcount(2);
    setAddMeal("TRADITIONAL_VEG");
    setAddStatus("ATTENDING");
    setAddDietary("");
    setAddRequests("");
  }

  // Handle Open Edit
  function openEditModal(r: RsvpResponse) {
    setEditingRsvp(r);
    setEditGuestName(r.guestName);
    setEditEmail(r.email);
    setEditPhone(r.phone);
    setEditGroup(r.guestGroup);
    setEditHeadcount(r.rsvpStatus === "DECLINED" ? 1 + r.plusOnes : r.headcount || 1);
    setEditMeal(r.mealPreference);
    setEditStatus(r.rsvpStatus);
    setEditDietary(r.dietaryNotes || "");
    setEditRequests(r.specialRequests || "");
  }

  // Handle Save Edit via PATCH /guests/:id
  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRsvp || !editGuestName.trim()) return;

    setErrorMsg("");
    setStatusMsg("");
    setSaving(true);

    const plusOnes =
      editStatus === "DECLINED" ? 0 : Math.max(0, (Number(editHeadcount) || 1) - 1);

    try {
      const res = await fetch(`${API_BASE}/guests/${editingRsvp.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: editGuestName.trim(),
          email: editEmail.trim() || null,
          phone: editPhone.trim() || null,
          guestGroup: editGroup,
          rsvpStatus: editStatus,
          plusOnes,
          dietaryReq: formatDietaryReq(editMeal, editDietary),
          notes: editRequests.trim() || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || "Failed to update RSVP");
      }

      setStatusMsg(`RSVP details for "${editGuestName.trim()}" updated.`);
      setEditingRsvp(null);
      setRefreshTick((n) => n + 1);
      await loadAuditLogs(token, selectedTenantId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update RSVP");
    } finally {
      setSaving(false);
    }
  }

  // Handle Delete via DELETE /guests/:id
  async function handleDeleteConfirm() {
    if (!deletingRsvp) return;

    setErrorMsg("");
    setStatusMsg("");
    setSaving(true);

    try {
      const res = await fetch(`${API_BASE}/guests/${deletingRsvp.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || "Failed to delete RSVP record");
      }

      if (viewingRsvp?.id === deletingRsvp.id) {
        setViewingRsvp(null);
      }
      setStatusMsg(`RSVP record for "${deletingRsvp.guestName}" removed.`);
      setDeletingRsvp(null);
      setRefreshTick((n) => n + 1);
      await loadAuditLogs(token, selectedTenantId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete RSVP record");
    } finally {
      setSaving(false);
    }
  }

  // Export CSV
  function handleExportCsv() {
    const headers = [
      "Guest Name",
      "Guest Group",
      "Email",
      "Phone",
      "Wedding",
      "Headcount",
      "Meal Preference",
      "RSVP Status",
      "Dietary Notes",
      "Special Requests",
      "Recorded At",
    ];
    const rows = filteredResponses.map((r) => [
      csvEscape(r.guestName),
      csvEscape(r.guestGroup),
      csvEscape(r.email),
      csvEscape(r.phone),
      csvEscape(r.weddingTitle),
      r.headcount,
      csvEscape(MEAL_LABELS[r.mealPreference]?.label || r.mealPreference),
      csvEscape(r.rsvpStatus),
      csvEscape(r.dietaryNotes || ""),
      csvEscape(r.specialRequests || ""),
      csvEscape(r.submittedAt),
    ]);

    const csvString = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `AURA_Wedding_RSVP_Roster_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setStatusMsg("RSVP guest manifest exported to CSV successfully.");
  }

  return (
    <AppLayout
      activeNav="RSVP"
      tenants={tenants}
      selectedTenantId={selectedTenantId}
      setSelectedTenantId={setSelectedTenantId}
      weddingsCount={weddings.length}
      handleLogout={handleLogout}
      loadWeddings={loadWeddings}
      loadAuditLogs={loadAuditLogs}
      token={token}
      isPlatformAdmin={isPlatformAdmin}
      pageTitle="RSVP Tracking"
      breadcrumb="Dashboard / RSVP Tracking"
    >
      <div className="rsvp-page-container">
        {/* Alerts */}
        {statusMsg && (
          <div className="alert-banner alert-success" role="alert">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            <span>{statusMsg}</span>
            <button className="alert-close-btn" onClick={() => setStatusMsg("")}>×</button>
          </div>
        )}
        {errorMsg && (
          <div className="alert-banner alert-error" role="alert">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{errorMsg}</span>
            <button className="alert-close-btn" onClick={() => setErrorMsg("")}>×</button>
          </div>
        )}

        {/* Top Header */}
        <div className="rsvp-header-bar">
          <div>
            <h1 className="rsvp-title">RSVP Tracking &amp; Headcount Analytics</h1>
            <p className="rsvp-subtitle">
              Monitor live guest confirmations, public website RSVPs, banquet headcounts, and dietary requirements.
            </p>
          </div>
          <div className="header-action-group">
            <button
              type="button"
              className="btn-export-csv"
              onClick={handleExportCsv}
              disabled={filteredResponses.length === 0}
              title="Download CSV roster"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Export Roster CSV</span>
            </button>

            {canManageRsvps && (
              <button
                type="button"
                className="btn-create-rsvp"
                onClick={() => setShowAddModal(true)}
                disabled={weddings.length === 0}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>+ Record Manual RSVP</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary Metric Cards */}
        <div className="rsvp-summary-grid">
          <div className="summary-card">
            <div className="summary-card-inner">
              <div>
                <div className="summary-card-title">Total Invitations</div>
                <div className="summary-card-value">{metrics.totalInvitations}</div>
                <div className="summary-card-meta">Tracked guest invitation units</div>
              </div>
              <div className="summary-icon-box" style={{ background: "rgba(197, 160, 89, 0.15)", color: "#C5A059" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
              </div>
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-card-inner">
              <div>
                <div className="summary-card-title">Confirmed Guests</div>
                <div className="summary-card-value" style={{ color: "#059669" }}>
                  {metrics.confirmedCount} <span className="sub-value">({metrics.totalAttendingHeadcount} Pax)</span>
                </div>
                <div className="summary-card-meta">
                  {metrics.confirmedPct}% confirmation rate ({metrics.totalAttendingHeadcount} banquet plates)
                </div>
              </div>
              <div className="summary-icon-box" style={{ background: "rgba(16, 185, 129, 0.12)", color: "#059669" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-card-inner">
              <div>
                <div className="summary-card-title">Declined Regrets</div>
                <div className="summary-card-value" style={{ color: "#BE123C" }}>
                  {metrics.declinedCount}
                </div>
                <div className="summary-card-meta">
                  {metrics.declinedPct}% unable to attend in-person
                </div>
              </div>
              <div className="summary-icon-box" style={{ background: "rgba(225, 29, 72, 0.12)", color: "#BE123C" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
              </div>
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-card-inner">
              <div>
                <div className="summary-card-title">Pending Responses</div>
                <div className="summary-card-value" style={{ color: "#D97706" }}>
                  {metrics.pendingCount}
                </div>
                <div className="summary-card-meta">
                  {metrics.pendingPct}% awaiting reply / in follow-up
                </div>
              </div>
              <div className="summary-icon-box" style={{ background: "rgba(217, 119, 6, 0.12)", color: "#D97706" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Response Analytics Section */}
        <div className="rsvp-analytics-section">
          <div className="analytics-card">
            <div className="analytics-card-header">
              <div>
                <h3 className="analytics-card-title">RSVP Status Distribution</h3>
                <p className="analytics-card-subtitle">Live breakdown from MySQL guest registry</p>
              </div>
              <span className="analytics-badge-gold">Live Tracking</span>
            </div>

            <div className="donut-chart-container">
              <div className="donut-visual-wrapper">
                <svg viewBox="0 0 36 36" className="donut-svg">
                  <path
                    className="donut-ring"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#F3F4F6"
                    strokeWidth="3.8"
                  />
                  <path
                    className="donut-segment segment-confirmed"
                    strokeDasharray={`${metrics.confirmedPct}, 100`}
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="3.8"
                  />
                  <path
                    className="donut-segment segment-pending"
                    strokeDasharray={`${metrics.pendingPct}, 100`}
                    strokeDashoffset={`${-metrics.confirmedPct}`}
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="3.8"
                  />
                  <path
                    className="donut-segment segment-declined"
                    strokeDasharray={`${metrics.declinedPct}, 100`}
                    strokeDashoffset={`${-(metrics.confirmedPct + metrics.pendingPct)}`}
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#BE123C"
                    strokeWidth="3.8"
                  />
                </svg>
                <div className="donut-center-label">
                  <span className="donut-number">{metrics.confirmedPct}%</span>
                  <span className="donut-text">Confirmed</span>
                </div>
              </div>

              <div className="donut-legend-list">
                <div className="legend-item">
                  <div className="legend-dot" style={{ background: "#059669" }} />
                  <div className="legend-info">
                    <span className="legend-name">Confirmed Attendance</span>
                    <span className="legend-val">
                      {metrics.confirmedCount} parties ({metrics.totalAttendingHeadcount} guests)
                    </span>
                  </div>
                </div>

                <div className="legend-item">
                  <div className="legend-dot" style={{ background: "#D97706" }} />
                  <div className="legend-info">
                    <span className="legend-name">Pending Responses</span>
                    <span className="legend-val">{metrics.pendingCount} parties ({metrics.pendingPct}%)</span>
                  </div>
                </div>

                <div className="legend-item">
                  <div className="legend-dot" style={{ background: "#BE123C" }} />
                  <div className="legend-info">
                    <span className="legend-name">Declined Regrets</span>
                    <span className="legend-val">{metrics.declinedCount} parties ({metrics.declinedPct}%)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="analytics-card">
            <div className="analytics-card-header">
              <div>
                <h3 className="analytics-card-title">Catering &amp; Meal Breakdown</h3>
                <p className="analytics-card-subtitle">Headcounts across confirmed attendees</p>
              </div>
              <span className="analytics-badge-gold">Kitchen Manifest</span>
            </div>

            <div className="catering-bar-list">
              {(Object.keys(MEAL_LABELS) as MealType[]).map((mealKey) => {
                const count = metrics.mealCounts[mealKey] || 0;
                const pct =
                  metrics.totalAttendingHeadcount > 0
                    ? Math.round((count / metrics.totalAttendingHeadcount) * 100)
                    : 0;
                const mealMeta = MEAL_LABELS[mealKey];

                return (
                  <div key={mealKey} className="catering-bar-item">
                    <div className="catering-bar-header">
                      <span className="meal-title-with-icon">
                        <span>{mealMeta.icon}</span>
                        <strong>{mealMeta.label}</strong>
                      </span>
                      <span className="meal-headcount-badge">
                        {count} pax ({pct}%)
                      </span>
                    </div>

                    <div className="catering-progress-track">
                      <div
                        className="catering-progress-fill"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: mealMeta.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Toolbar: Search & Filters */}
        <div className="rsvp-toolbar">
          <div className="toolbar-search-wrapper">
            <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="toolbar-search-input"
              placeholder="Search by guest name, phone, email, group, notes or wedding..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button className="clear-search-btn" onClick={() => setSearchQuery("")}>×</button>
            )}
          </div>

          <div className="toolbar-filter-group">
            {weddings.length > 0 && (
              <select
                className="toolbar-select"
                value={effectiveWeddingFilter}
                onChange={(e) => setWeddingFilter(e.target.value)}
                title="Filter by Wedding"
              >
                <option value="ALL">All Weddings ({weddings.length})</option>
                {weddings.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.title}
                  </option>
                ))}
              </select>
            )}

            <select
              className="toolbar-select"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              title="Filter by Guest Group"
            >
              <option value="ALL">All Guest Groups</option>
              {availableGroups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <select
              className="toolbar-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "ALL" | RsvpStatus)}
              title="Filter by RSVP Status"
            >
              <option value="ALL">All Statuses</option>
              <option value="ATTENDING">✓ Attending</option>
              <option value="PENDING">⏳ Pending</option>
              <option value="DECLINED">✕ Declined</option>
            </select>

            <select
              className="toolbar-select"
              value={mealFilter}
              onChange={(e) => setMealFilter(e.target.value as "ALL" | MealType)}
              title="Filter by Meal Preference"
            >
              <option value="ALL">All Meal Types</option>
              <option value="TRADITIONAL_VEG">🥗 Traditional Veg</option>
              <option value="JAIN_VEG">🌱 Jain Veg</option>
              <option value="NON_VEG">🥘 Royal Non-Veg</option>
              <option value="VEGAN">🥑 Vegan</option>
              <option value="GLUTEN_FREE">🌾 Gluten Free</option>
            </select>
          </div>
        </div>

        {/* Responses Table Card */}
        <div className="rsvp-table-card">
          <div className="table-card-header">
            <div>
              <h3 className="table-card-title">Guest RSVP Manifest</h3>
              <p className="table-card-subtitle">
                {loading
                  ? "Syncing RSVP responses from MySQL..."
                  : `Displaying ${filteredResponses.length} of ${responses.length} responses`}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="rsvp-empty-state" role="status">
              <div className="empty-state-icon">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <h3>Loading RSVP Responses...</h3>
              <p>Fetching live guest attendance, headcounts, and dietary preferences from the database.</p>
            </div>
          ) : filteredResponses.length === 0 ? (
            <div className="rsvp-empty-state">
              <div className="empty-state-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <h3>No RSVP Responses Found</h3>
              <p>
                {responses.length === 0
                  ? "No guests or public RSVPs have been recorded for this selection yet."
                  : canManageRsvps
                    ? "No guest responses match your current filter criteria. Adjust your search or record a manual RSVP."
                    : "No guest responses match your current filter criteria. Adjust your search to view assigned wedding RSVPs."}
              </p>
              {canManageRsvps && weddings.length > 0 && (
                <button
                  type="button"
                  className="btn-create-rsvp"
                  onClick={() => setShowAddModal(true)}
                >
                  + Record Manual RSVP
                </button>
              )}
            </div>
          ) : (
            <div className="table-responsive">
              <table className="rsvp-table">
                <thead>
                  <tr>
                    <th>Guest Name &amp; Contacts</th>
                    <th>Wedding &amp; Group</th>
                    <th>Headcount</th>
                    <th>Meal Preference</th>
                    <th>RSVP Status</th>
                    <th>Dietary &amp; Notes</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredResponses.map((r) => {
                    const mealConfig = MEAL_LABELS[r.mealPreference] || MEAL_LABELS.TRADITIONAL_VEG;
                    const statusKey = getStatusCssKey(r.rsvpStatus);
                    return (
                      <tr key={r.id}>
                        <td>
                          <div className="guest-identity-cell">
                            <span className="guest-name-text">{r.guestName}</span>
                            <div className="guest-meta-sub">
                              <span className="group-badge">{r.guestGroup}</span>
                              {r.phone && <span className="phone-sub">{r.phone}</span>}
                              {!r.phone && r.email && <span className="phone-sub">{r.email}</span>}
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="wedding-event-cell">
                            <span className="cell-wedding-title">{r.weddingTitle}</span>
                            <span className="cell-event-name">
                              {r.submittedAt ? `Updated ${r.submittedAt}` : r.guestGroup}
                            </span>
                          </div>
                        </td>

                        <td>
                          <div className="headcount-badge-box">
                            <span className="headcount-number">
                              {r.rsvpStatus === "DECLINED" ? 0 : r.headcount}
                            </span>
                            <span className="headcount-label">
                              {r.rsvpStatus === "DECLINED"
                                ? "Declined"
                                : r.headcount === 1
                                  ? "Single"
                                  : `Party of ${r.headcount}`}
                            </span>
                          </div>
                        </td>

                        <td>
                          <span
                            className="meal-preference-pill"
                            style={{
                              backgroundColor: mealConfig.bg,
                              color: mealConfig.color,
                              borderColor: mealConfig.border,
                            }}
                          >
                            <span>{mealConfig.icon}</span>
                            <span>{mealConfig.label}</span>
                          </span>
                        </td>

                        <td>
                          <div className="status-changer-cell">
                            {canManageRsvps ? (
                              <select
                                className={`status-select-btn status-select-${statusKey}`}
                                value={r.rsvpStatus}
                                disabled={saving}
                                onChange={(e) =>
                                  handleQuickStatusChange(r.id, e.target.value as RsvpStatus)
                                }
                                title="Click to update status"
                              >
                                <option value="ATTENDING">✓ Attending</option>
                                <option value="PENDING">⏳ Pending</option>
                                <option value="DECLINED">✕ Declined</option>
                              </select>
                            ) : (
                              <span className={`status-select-btn status-select-${statusKey}`} style={{ display: "inline-flex", alignItems: "center", cursor: "default" }}>
                                {r.rsvpStatus === "ATTENDING" && "✓ Attending"}
                                {r.rsvpStatus === "PENDING" && "⏳ Pending"}
                                {r.rsvpStatus === "DECLINED" && "✕ Declined"}
                              </span>
                            )}
                          </div>
                        </td>

                        <td>
                          <span className="dietary-notes-preview">
                            {r.dietaryNotes || r.specialRequests || (
                              <span className="text-muted">None specified</span>
                            )}
                          </span>
                        </td>

                        <td style={{ textAlign: "right" }}>
                          <div className="table-actions-cell">
                            <button
                              type="button"
                              className="btn-action-view"
                              onClick={() => setViewingRsvp(r)}
                              title="View Guest Response Details"
                            >
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                <circle cx="12" cy="12" r="3" />
                              </svg>
                              <span>Details</span>
                            </button>

                            {canManageRsvps && (
                              <>
                                <button
                                  type="button"
                                  className="action-icon-btn"
                                  onClick={() => openEditModal(r)}
                                  title="Edit RSVP"
                                >
                                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M12 20h9" />
                                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                  </svg>
                                </button>

                                <button
                                  type="button"
                                  className="action-icon-btn delete-btn"
                                  onClick={() => setDeletingRsvp(r)}
                                  title="Remove RSVP Record"
                                >
                                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
        </div>
      </div>

      {/* ================= GUEST RESPONSE DETAILS MODAL ================= */}
      {viewingRsvp && (
        <div className="modal-backdrop" onClick={() => setViewingRsvp(null)}>
          <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">RSVP Response Dossier</h3>
                <p className="modal-subtitle">Guest registration, headcount, and dietary preferences</p>
              </div>
              <button className="modal-close-btn" onClick={() => setViewingRsvp(null)}>×</button>
            </div>

            <div className="modal-body-details">
              <div className="details-header-banner">
                <span className={`status-pill status-${getStatusCssKey(viewingRsvp.rsvpStatus)}`}>
                  {viewingRsvp.rsvpStatus === "ATTENDING" && "✓ Attending"}
                  {viewingRsvp.rsvpStatus === "DECLINED" && "✕ Declined Regrets"}
                  {viewingRsvp.rsvpStatus === "PENDING" && "⏳ Awaiting Reply"}
                </span>

                <span className="timestamp-badge">
                  Recorded: {viewingRsvp.submittedAt}
                </span>
              </div>

              <div className="details-guest-header">
                <h2 className="details-guest-name">{viewingRsvp.guestName}</h2>
                <div className="details-guest-meta-row">
                  <span className="guest-group-pill">{viewingRsvp.guestGroup}</span>
                  {viewingRsvp.phone && <span className="contact-link">📞 {viewingRsvp.phone}</span>}
                  {viewingRsvp.email && <span className="contact-link">✉️ {viewingRsvp.email}</span>}
                </div>
              </div>

              <div className="details-grid-specs">
                <div className="details-spec-item">
                  <span className="spec-label">Wedding Celebration</span>
                  <span className="spec-value">{viewingRsvp.weddingTitle}</span>
                </div>

                <div className="details-spec-item">
                  <span className="spec-label">Guest Source / Group</span>
                  <span className="spec-value">{viewingRsvp.guestGroup}</span>
                </div>

                <div className="details-spec-item">
                  <span className="spec-label">Attending Headcount</span>
                  <span className="spec-value" style={{ fontWeight: 700, color: "#2A0D26" }}>
                    {viewingRsvp.rsvpStatus === "DECLINED"
                      ? "0 Guests (Declined)"
                      : `${viewingRsvp.headcount} Guests (Primary + ${viewingRsvp.plusOnes} Plus Ones)`}
                  </span>
                </div>

                <div className="details-spec-item">
                  <span className="spec-label">Meal Preference</span>
                  <span className="spec-value">
                    {MEAL_LABELS[viewingRsvp.mealPreference]?.icon}{" "}
                    {MEAL_LABELS[viewingRsvp.mealPreference]?.label}
                  </span>
                </div>
              </div>

              {viewingRsvp.dietaryNotes && (
                <div className="details-section">
                  <h4 className="details-section-title">Allergies &amp; Dietary Instructions</h4>
                  <div className="details-notes-box">{viewingRsvp.dietaryNotes}</div>
                </div>
              )}

              {viewingRsvp.specialRequests && (
                <div className="details-section">
                  <h4 className="details-section-title">Wishes, Logistics &amp; Special Requests</h4>
                  <div className="details-notes-box">{viewingRsvp.specialRequests}</div>
                </div>
              )}

              {canManageRsvps && (
                <div className="details-quick-actions">
                  <span className="quick-actions-lbl">Quick Update Status:</span>
                  <div className="quick-btns-row">
                    <button
                      type="button"
                      disabled={saving}
                      className={`btn-override ${viewingRsvp.rsvpStatus === "ATTENDING" ? "active-confirmed" : ""}`}
                      onClick={() => handleQuickStatusChange(viewingRsvp.id, "ATTENDING")}
                    >
                      ✓ Mark Attending
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      className={`btn-override ${viewingRsvp.rsvpStatus === "DECLINED" ? "active-declined" : ""}`}
                      onClick={() => handleQuickStatusChange(viewingRsvp.id, "DECLINED")}
                    >
                      ✕ Mark Declined
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      className={`btn-override ${viewingRsvp.rsvpStatus === "PENDING" ? "active-pending" : ""}`}
                      onClick={() => handleQuickStatusChange(viewingRsvp.id, "PENDING")}
                    >
                      ⏳ Mark Pending
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setViewingRsvp(null)}
              >
                Close
              </button>
              {canManageRsvps && (
                <button
                  type="button"
                  className="btn-modal-submit"
                  onClick={() => {
                    const target = viewingRsvp;
                    setViewingRsvp(null);
                    openEditModal(target);
                  }}
                >
                  Edit RSVP
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= RECORD MANUAL RSVP MODAL ================= */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Record Guest RSVP</h3>
                <p className="modal-subtitle">Register a confirmation received via phone, in-person, or mail</p>
              </div>
              <button className="modal-close-btn" onClick={() => setShowAddModal(false)}>×</button>
            </div>

            <form onSubmit={handleAddRsvpSubmit} className="modal-form">
              <div className="form-row">
                <div className="form-group flex-2">
                  <label className="form-label">
                    Guest Name <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Anand & Sunita Varma"
                    value={addGuestName}
                    onChange={(e) => setAddGuestName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Guest Group</label>
                  <select
                    className="form-control"
                    value={addGroup}
                    onChange={(e) => setAddGroup(e.target.value)}
                  >
                    <option value="Family">Family</option>
                    <option value="VIP">VIP</option>
                    <option value="Public RSVP">Public RSVP</option>
                    <option value="Groom's Friends">Groom&apos;s Friends</option>
                    <option value="Bride's Friends">Bride&apos;s Friends</option>
                    <option value="Colleagues">Colleagues</option>
                    <option value="General">General</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="+91 98220 12345"
                    value={addPhone}
                    onChange={(e) => setAddPhone(e.target.value)}
                  />
                </div>
                <div className="form-group flex-1">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="guest@example.com"
                    value={addEmail}
                    onChange={(e) => setAddEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">
                    Wedding Celebration <span className="req">*</span>
                  </label>
                  <select
                    className="form-control"
                    value={effectiveAddWeddingId}
                    onChange={(e) => setAddWeddingId(e.target.value)}
                    required
                  >
                    {weddings.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">
                    RSVP Status <span className="req">*</span>
                  </label>
                  <select
                    className="form-control"
                    value={addStatus}
                    onChange={(e) => setAddStatus(e.target.value as RsvpStatus)}
                    required
                  >
                    <option value="ATTENDING">✓ Attending</option>
                    <option value="PENDING">⏳ Awaiting Reply</option>
                    <option value="DECLINED">✕ Declined Regrets</option>
                  </select>
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">
                    Total Attending Headcount <span className="req">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    className="form-control"
                    value={addHeadcount}
                    onChange={(e) => setAddHeadcount(Number(e.target.value))}
                    disabled={addStatus === "DECLINED"}
                    required
                  />
                  <span className="form-hint">Includes the primary guest and plus ones</span>
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">
                    Meal Preference <span className="req">*</span>
                  </label>
                  <select
                    className="form-control"
                    value={addMeal}
                    onChange={(e) => setAddMeal(e.target.value as MealType)}
                    required
                  >
                    <option value="TRADITIONAL_VEG">🥗 Traditional Vegetarian</option>
                    <option value="JAIN_VEG">🌱 Jain Vegetarian</option>
                    <option value="NON_VEG">🥘 Royal Non-Vegetarian</option>
                    <option value="VEGAN">🥑 Vegan</option>
                    <option value="GLUTEN_FREE">🌾 Gluten Free</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">Allergies &amp; Dietary Notes</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Nut allergy, diabetic portions"
                    value={addDietary}
                    onChange={(e) => setAddDietary(e.target.value)}
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Special Accommodation Notes</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Wheelchair assistance, ground floor room"
                    value={addRequests}
                    onChange={(e) => setAddRequests(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-modal-submit" disabled={saving}>
                  {saving ? "Saving..." : "Record RSVP"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= EDIT RSVP MODAL ================= */}
      {editingRsvp && (
        <div className="modal-backdrop" onClick={() => setEditingRsvp(null)}>
          <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Edit RSVP Details</h3>
                <p className="modal-subtitle">Modify guest details, headcount, status or meal preference</p>
              </div>
              <button className="modal-close-btn" onClick={() => setEditingRsvp(null)}>×</button>
            </div>

            <form onSubmit={handleSaveEdit} className="modal-form">
              <div className="form-row">
                <div className="form-group flex-2">
                  <label className="form-label">Guest Name <span className="req">*</span></label>
                  <input
                    type="text"
                    className="form-control"
                    value={editGuestName}
                    onChange={(e) => setEditGuestName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Guest Group</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editGroup}
                    onChange={(e) => setEditGroup(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                  />
                </div>
                <div className="form-group flex-1">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">RSVP Status</label>
                  <select
                    className="form-control"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as RsvpStatus)}
                  >
                    <option value="ATTENDING">✓ Attending</option>
                    <option value="PENDING">⏳ Awaiting Reply</option>
                    <option value="DECLINED">✕ Declined Regrets</option>
                  </select>
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Total Attending Headcount</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    className="form-control"
                    value={editHeadcount}
                    onChange={(e) => setEditHeadcount(Number(e.target.value))}
                    disabled={editStatus === "DECLINED"}
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Meal Preference</label>
                  <select
                    className="form-control"
                    value={editMeal}
                    onChange={(e) => setEditMeal(e.target.value as MealType)}
                  >
                    <option value="TRADITIONAL_VEG">🥗 Traditional Vegetarian</option>
                    <option value="JAIN_VEG">🌱 Jain Vegetarian</option>
                    <option value="NON_VEG">🥘 Royal Non-Vegetarian</option>
                    <option value="VEGAN">🥑 Vegan</option>
                    <option value="GLUTEN_FREE">🌾 Gluten Free</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Allergies &amp; Dietary Notes</label>
                <input
                  type="text"
                  className="form-control"
                  value={editDietary}
                  onChange={(e) => setEditDietary(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Special Accommodation Requests</label>
                <input
                  type="text"
                  className="form-control"
                  value={editRequests}
                  onChange={(e) => setEditRequests(e.target.value)}
                />
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={() => setEditingRsvp(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-modal-submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= DELETE CONFIRMATION MODAL ================= */}
      {deletingRsvp && (
        <div className="modal-backdrop" onClick={() => setDeletingRsvp(null)}>
          <div className="modal-card modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title" style={{ color: "#BE123C" }}>Delete RSVP Record</h3>
              <button className="modal-close-btn" onClick={() => setDeletingRsvp(null)}>×</button>
            </div>

            <div className="modal-body-delete">
              <div className="delete-icon-wrapper">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#BE123C" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>
              <p>
                Are you sure you want to remove the RSVP registration for <strong>&ldquo;{deletingRsvp.guestName}&rdquo;</strong>?
              </p>
              <p className="delete-warning-sub">
                This will delete their guest record and headcount from the database.
              </p>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setDeletingRsvp(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-delete-confirm"
                onClick={handleDeleteConfirm}
                disabled={saving}
              >
                {saving ? "Deleting..." : "Yes, Delete Record"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};

import React, { useState, useEffect, useMemo } from "react";
import { AppLayout } from "./AppLayout";
import type { TenantInfo, Wedding, AuditLog } from "./Dashboard";
import "./EventsPage.css";

const API_BASE = "http://localhost:4000";

export type EventType =
  | "ENGAGEMENT"
  | "MEHENDI"
  | "HALDI"
  | "SANGEET"
  | "WEDDING"
  | "RECEPTION"
  | "OTHER";

export interface EventItem {
  id: string;
  weddingId: string;
  name: string;
  eventType: EventType;
  eventDate: string;
  startTime: string | null;
  endTime: string | null;
  venue: string | null;
  address: string | null;
  description: string | null;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
  wedding?: {
    id: string;
    title: string;
    slug: string;
  };
}

interface EventsPageProps {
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

const EVENT_TYPE_CONFIG: Record<EventType, { label: string; bg: string; color: string; border: string; icon: string }> = {
  ENGAGEMENT: {
    label: "Engagement",
    bg: "rgba(217, 119, 6, 0.12)",
    color: "#D97706",
    border: "rgba(217, 119, 6, 0.3)",
    icon: "💍",
  },
  MEHENDI: {
    label: "Mehendi",
    bg: "rgba(16, 185, 129, 0.12)",
    color: "#059669",
    border: "rgba(16, 185, 129, 0.3)",
    icon: "🌿",
  },
  HALDI: {
    label: "Haldi",
    bg: "rgba(245, 158, 11, 0.15)",
    color: "#B45309",
    border: "rgba(245, 158, 11, 0.35)",
    icon: "✨",
  },
  SANGEET: {
    label: "Sangeet",
    bg: "rgba(147, 51, 234, 0.12)",
    color: "#7E22CE",
    border: "rgba(147, 51, 234, 0.3)",
    icon: "🎶",
  },
  WEDDING: {
    label: "Wedding Ceremony",
    bg: "rgba(225, 29, 72, 0.12)",
    color: "#BE123C",
    border: "rgba(225, 29, 72, 0.3)",
    icon: "👑",
  },
  RECEPTION: {
    label: "Reception",
    bg: "rgba(59, 130, 246, 0.12)",
    color: "#1D4ED8",
    border: "rgba(59, 130, 246, 0.3)",
    icon: "🥂",
  },
  OTHER: {
    label: "Celebration",
    bg: "rgba(107, 114, 128, 0.12)",
    color: "#4B5563",
    border: "rgba(107, 114, 128, 0.3)",
    icon: "🎉",
  },
};

export const EventsPage: React.FC<EventsPageProps> = ({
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
  const canManageEvents = resolvedRole === "OWNER" || resolvedRole === "SUPER_ADMIN";
  // Data State
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(false);

  // View Mode: 'timeline' | 'cards'
  const [viewMode, setViewMode] = useState<"timeline" | "cards">("timeline");

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedWeddingFilter, setSelectedWeddingFilter] = useState("ALL");
  const [selectedTypeFilter, setSelectedTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "UPCOMING" | "COMPLETED">("ALL");

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewingEvent, setViewingEvent] = useState<EventItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);

  // Create Form State
  const [createWeddingId, setCreateWeddingId] = useState("");
  const [createName, setCreateName] = useState("");
  const [createType, setCreateType] = useState<EventType>("WEDDING");
  const [createDate, setCreateDate] = useState("2026-12-15");
  const [createStartTime, setCreateStartTime] = useState("10:00 AM");
  const [createEndTime, setCreateEndTime] = useState("02:00 PM");
  const [createVenue, setCreateVenue] = useState("");
  const [createAddress, setCreateAddress] = useState("");
  const [createDescription, setCreateDescription] = useState("");
  const [createIsCompleted, setCreateIsCompleted] = useState(false);

  // Edit Form State
  const [editWeddingId, setEditWeddingId] = useState("");
  const [editName, setEditName] = useState("");
  const [editType, setEditType] = useState<EventType>("WEDDING");
  const [editDate, setEditDate] = useState("");
  const [editStartTime, setEditStartTime] = useState("");
  const [editEndTime, setEditEndTime] = useState("");
  const [editVenue, setEditVenue] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editIsCompleted, setEditIsCompleted] = useState(false);

  // Load Events from Backend
  async function loadEvents(activeToken: string, tId: string) {
    if (!tId) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/events?tenantId=${encodeURIComponent(tId)}`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        setEvents(data.events || []);
      } else {
        throw new Error(data.message || "Failed to load events");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Load events error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token && selectedTenantId) {
      loadEvents(token, selectedTenantId);
      if (weddings.length > 0 && !createWeddingId) {
        setCreateWeddingId(weddings[0].id);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, selectedTenantId, weddings]);

  // Handle Create Event Submission
  async function handleCreateEventSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!createWeddingId || !createName.trim() || !createDate) {
      setErrorMsg("Please fill in wedding, event name, and date.");
      return;
    }
    setErrorMsg("");
    setStatusMsg("");

    try {
      const res = await fetch(`${API_BASE}/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId: createWeddingId,
          name: createName.trim(),
          eventType: createType,
          eventDate: createDate,
          startTime: createStartTime.trim() || null,
          endTime: createEndTime.trim() || null,
          venue: createVenue.trim() || null,
          address: createAddress.trim() || null,
          description: createDescription.trim() || null,
          isCompleted: createIsCompleted,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to create event");
      }

      setStatusMsg(`Event "${createName}" successfully added to timeline`);
      setShowCreateModal(false);
      resetCreateForm();
      await loadEvents(token, selectedTenantId);
      await loadAuditLogs(token, selectedTenantId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error creating event");
    }
  }

  // Open Edit Modal with Pre-filled Data
  function openEditModal(event: EventItem) {
    setEditingEvent(event);
    setEditWeddingId(event.weddingId);
    setEditName(event.name);
    setEditType(event.eventType);
    setEditDate(event.eventDate ? event.eventDate.split("T")[0] : "");
    setEditStartTime(event.startTime || "");
    setEditEndTime(event.endTime || "");
    setEditVenue(event.venue || "");
    setEditAddress(event.address || "");
    setEditDescription(event.description || "");
    setEditIsCompleted(event.isCompleted);
  }

  // Handle Edit Event Submission
  async function handleEditEventSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEvent) return;
    setErrorMsg("");
    setStatusMsg("");

    try {
      const res = await fetch(`${API_BASE}/events/${editingEvent.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId: editWeddingId,
          name: editName.trim(),
          eventType: editType,
          eventDate: editDate,
          startTime: editStartTime.trim() || null,
          endTime: editEndTime.trim() || null,
          venue: editVenue.trim() || null,
          address: editAddress.trim() || null,
          description: editDescription.trim() || null,
          isCompleted: editIsCompleted,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update event");
      }

      setStatusMsg(`Event "${editName}" updated successfully`);
      setEditingEvent(null);
      await loadEvents(token, selectedTenantId);
      await loadAuditLogs(token, selectedTenantId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error updating event");
    }
  }

  // Quick Toggle Event Completion Status
  async function handleToggleCompletion(event: EventItem) {
    try {
      const updatedStatus = !event.isCompleted;
      const res = await fetch(`${API_BASE}/events/${event.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          isCompleted: updatedStatus,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to update completion status");
      }

      setStatusMsg(
        updatedStatus
          ? `Marked "${event.name}" as Completed`
          : `Marked "${event.name}" as Upcoming`
      );
      await loadEvents(token, selectedTenantId);
      await loadAuditLogs(token, selectedTenantId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error toggling status");
    }
  }

  // Handle Delete Event
  async function handleDeleteConfirm() {
    if (!deletingEvent) return;
    setErrorMsg("");
    setStatusMsg("");

    try {
      const res = await fetch(`${API_BASE}/events/${deletingEvent.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to delete event");
      }

      setStatusMsg(`Event "${deletingEvent.name}" was removed from the timeline`);
      setDeletingEvent(null);
      await loadEvents(token, selectedTenantId);
      await loadAuditLogs(token, selectedTenantId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error deleting event");
    }
  }

  function resetCreateForm() {
    setCreateName("");
    setCreateType("WEDDING");
    setCreateDate("2026-12-15");
    setCreateStartTime("10:00 AM");
    setCreateEndTime("02:00 PM");
    setCreateVenue("");
    setCreateAddress("");
    setCreateDescription("");
    setCreateIsCompleted(false);
  }

  // Summary Metrics
  const totalEventsCount = events.length;
  const completedEventsCount = events.filter((e) => e.isCompleted).length;
  const upcomingEventsCount = events.filter((e) => !e.isCompleted).length;

  // Filtered Events
  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      // Wedding Filter
      if (selectedWeddingFilter !== "ALL" && event.weddingId !== selectedWeddingFilter) {
        return false;
      }
      // Type Filter
      if (selectedTypeFilter !== "ALL" && event.eventType !== selectedTypeFilter) {
        return false;
      }
      // Status Filter
      if (statusFilter === "UPCOMING" && event.isCompleted) return false;
      if (statusFilter === "COMPLETED" && !event.isCompleted) return false;

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = event.name.toLowerCase().includes(q);
        const matchesVenue = (event.venue || "").toLowerCase().includes(q);
        const matchesDesc = (event.description || "").toLowerCase().includes(q);
        const matchesWedding = (event.wedding?.title || "").toLowerCase().includes(q);
        const matchesType = event.eventType.toLowerCase().includes(q);
        if (!matchesName && !matchesVenue && !matchesDesc && !matchesWedding && !matchesType) {
          return false;
        }
      }

      return true;
    });
  }, [events, selectedWeddingFilter, selectedTypeFilter, statusFilter, searchQuery]);

  // Group events by Date for Timeline View
  const eventsByDate = useMemo(() => {
    const map = new Map<string, EventItem[]>();
    for (const evt of filteredEvents) {
      const d = evt.eventDate ? evt.eventDate.split("T")[0] : "Undated";
      if (!map.has(d)) {
        map.set(d, []);
      }
      map.get(d)!.push(evt);
    }
    return Array.from(map.entries());
  }, [filteredEvents]);

  const activeWedding = weddings.find((w) => w.id === selectedWeddingFilter);

  return (
    <AppLayout
      activeNav="Events"
      tenants={tenants}
      selectedTenantId={selectedTenantId}
      setSelectedTenantId={setSelectedTenantId}
      weddingsCount={weddings.length}
      handleLogout={handleLogout}
      loadWeddings={loadWeddings}
      loadAuditLogs={loadAuditLogs}
      token={token}
      isPlatformAdmin={isPlatformAdmin}
      pageTitle="Events & Timelines"
      breadcrumb="Dashboard / Events & Timelines"
    >
      <div className="events-page-container">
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

        {/* Top Header Section */}
        <div className="events-header-bar">
          <div>
            <h1 className="events-title">Events & Timeline Management</h1>
            <p className="events-subtitle">
              Orchestrate itineraries, venues, and ceremony timelines across all weddings with precision.
            </p>
          </div>
          {canManageEvents && (
            <div className="header-action-group">
              <button
                type="button"
                className="btn-create-event"
                onClick={() => {
                  if (weddings.length === 0) {
                    setErrorMsg("Please create at least one wedding before scheduling events.");
                    return;
                  }
                  setShowCreateModal(true);
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>+ Create Event</span>
              </button>
            </div>
          )}
        </div>

        {/* Summary KPI Cards */}
        <div className="events-summary-grid">
          <div className="summary-card">
            <div className="summary-card-inner">
              <div>
                <div className="summary-card-title">Total Scheduled Events</div>
                <div className="summary-card-value">{totalEventsCount}</div>
                <div className="summary-card-meta">All ceremony & party milestones</div>
              </div>
              <div className="summary-icon-box" style={{ background: "rgba(197, 160, 89, 0.15)", color: "#C5A059" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-card-inner">
              <div>
                <div className="summary-card-title">Upcoming Celebrations</div>
                <div className="summary-card-value" style={{ color: "#D97706" }}>
                  {upcomingEventsCount}
                </div>
                <div className="summary-card-meta">Pending or active festivities</div>
              </div>
              <div className="summary-icon-box" style={{ background: "rgba(217, 119, 6, 0.12)", color: "#D97706" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-card-inner">
              <div>
                <div className="summary-card-title">Completed Milestones</div>
                <div className="summary-card-value" style={{ color: "#059669" }}>
                  {completedEventsCount}
                </div>
                <div className="summary-card-meta">Successfully concluded rituals</div>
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
                <div className="summary-card-title">Active Wedding Focus</div>
                <div className="summary-card-value" style={{ fontSize: "1.2rem", fontWeight: 600 }}>
                  {activeWedding ? activeWedding.title : "All Weddings"}
                </div>
                <div className="summary-card-meta">
                  {weddings.length} registered wedding package{weddings.length === 1 ? "" : "s"}
                </div>
              </div>
              <div className="summary-icon-box" style={{ background: "rgba(59, 18, 53, 0.12)", color: "#3B1235" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Toolbar: Filters, Search & View Switcher */}
        <div className="events-toolbar">
          <div className="toolbar-search-wrapper">
            <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="toolbar-search-input"
              placeholder="Search by event name, venue, type or wedding..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button className="clear-search-btn" onClick={() => setSearchQuery("")}>×</button>
            )}
          </div>

          <div className="toolbar-filter-group">
            {/* Wedding Filter */}
            <select
              className="toolbar-select"
              value={selectedWeddingFilter}
              onChange={(e) => setSelectedWeddingFilter(e.target.value)}
              title="Filter by Wedding"
            >
              <option value="ALL">All Weddings ({weddings.length})</option>
              {weddings.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.title}
                </option>
              ))}
            </select>

            {/* Event Type Filter */}
            <select
              className="toolbar-select"
              value={selectedTypeFilter}
              onChange={(e) => setSelectedTypeFilter(e.target.value)}
              title="Filter by Event Type"
            >
              <option value="ALL">All Event Types</option>
              <option value="ENGAGEMENT">💍 Engagement</option>
              <option value="MEHENDI">🌿 Mehendi</option>
              <option value="HALDI">✨ Haldi</option>
              <option value="SANGEET">🎶 Sangeet</option>
              <option value="WEDDING">👑 Wedding Ceremony</option>
              <option value="RECEPTION">🥂 Reception</option>
              <option value="OTHER">🎉 Other Celebrations</option>
            </select>

            {/* Status Filter */}
            <select
              className="toolbar-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              title="Filter by Status"
            >
              <option value="ALL">All Statuses</option>
              <option value="UPCOMING">Upcoming Only</option>
              <option value="COMPLETED">Completed Only</option>
            </select>

            {/* View Mode Switcher */}
            <div className="view-mode-toggle" role="group" aria-label="View switcher">
              <button
                type="button"
                className={`toggle-view-btn ${viewMode === "timeline" ? "active" : ""}`}
                onClick={() => setViewMode("timeline")}
                title="Timeline View"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="2" x2="12" y2="22" />
                  <circle cx="12" cy="6" r="3" />
                  <circle cx="12" cy="18" r="3" />
                </svg>
                <span>Timeline</span>
              </button>
              <button
                type="button"
                className={`toggle-view-btn ${viewMode === "cards" ? "active" : ""}`}
                onClick={() => setViewMode("cards")}
                title="Cards Grid View"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="7" height="7" />
                  <rect x="14" y="3" width="7" height="7" />
                  <rect x="14" y="14" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" />
                </svg>
                <span>Cards</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        {loading ? (
          <div className="events-loading-box">
            <div className="loading-spinner" />
            <p>Loading celebratory events & schedules...</p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="events-empty-state">
            <div className="empty-state-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
                <path d="M12 14v4" />
                <path d="M10 16h4" />
              </svg>
            </div>
            <h3>No Events Found</h3>
            <p>
              {searchQuery || selectedWeddingFilter !== "ALL" || selectedTypeFilter !== "ALL" || statusFilter !== "ALL"
                ? "No celebration matches your current search or filters. Try adjusting the filters above."
                : "No celebration events have been scheduled yet. Create your first wedding timeline milestone!"}
            </p>
            {canManageEvents && weddings.length > 0 && (
              <button
                type="button"
                className="btn-create-event"
                onClick={() => setShowCreateModal(true)}
              >
                + Schedule First Event
              </button>
            )}
          </div>
        ) : viewMode === "timeline" ? (
          /* ================= TIMELINE VIEW ================= */
          <div className="timeline-container">
            {eventsByDate.map(([dateStr, dateEvents]) => {
              const formattedDate = dateStr !== "Undated"
                ? new Date(dateStr + "T00:00:00").toLocaleDateString(undefined, {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                : "Undated Events";

              return (
                <div key={dateStr} className="timeline-date-group">
                  <div className="timeline-date-header">
                    <span className="timeline-date-badge">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                      </svg>
                      {formattedDate}
                    </span>
                    <span className="timeline-count-badge">
                      {dateEvents.length} event{dateEvents.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="timeline-stream">
                    {dateEvents.map((event) => {
                      const typeConfig = EVENT_TYPE_CONFIG[event.eventType] || EVENT_TYPE_CONFIG.OTHER;
                      return (
                        <div key={event.id} className={`timeline-item ${event.isCompleted ? "is-completed" : ""}`}>
                          {/* Dot on spine */}
                          <div className="timeline-node">
                            <span className="node-icon">{typeConfig.icon}</span>
                          </div>

                          {/* Event Card */}
                          <div className="timeline-card">
                            <div className="timeline-card-header">
                              <div className="timeline-card-tags">
                                <span
                                  className="event-type-badge"
                                  style={{
                                    backgroundColor: typeConfig.bg,
                                    color: typeConfig.color,
                                    borderColor: typeConfig.border,
                                  }}
                                >
                                  {typeConfig.icon} {typeConfig.label}
                                </span>
                                <span className="wedding-scope-pill">
                                  {event.wedding?.title || "Wedding"}
                                </span>
                              </div>

                              <div className="timeline-actions">
                                {canManageEvents && (
                                  <button
                                    type="button"
                                    className={`action-btn-toggle-status ${event.isCompleted ? "active" : ""}`}
                                    onClick={() => handleToggleCompletion(event)}
                                    title={event.isCompleted ? "Mark as Upcoming" : "Mark as Completed"}
                                  >
                                    {event.isCompleted ? "✓ Completed" : "Mark Completed"}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="action-icon-btn"
                                  onClick={() => setViewingEvent(event)}
                                  title="View Details"
                                >
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                    <circle cx="12" cy="12" r="3" />
                                  </svg>
                                </button>
                                {canManageEvents && (
                                  <>
                                    <button
                                      type="button"
                                      className="action-icon-btn"
                                      onClick={() => openEditModal(event)}
                                      title="Edit Event"
                                    >
                                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M12 20h9" />
                                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                      </svg>
                                    </button>
                                    <button
                                      type="button"
                                      className="action-icon-btn delete-btn"
                                      onClick={() => setDeletingEvent(event)}
                                      title="Delete Event"
                                    >
                                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <polyline points="3 6 5 6 21 6" />
                                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                      </svg>
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>

                            <h3 className="timeline-card-title">{event.name}</h3>

                            <div className="timeline-card-meta-row">
                              {(event.startTime || event.endTime) && (
                                <div className="meta-item">
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="12" cy="12" r="10" />
                                    <polyline points="12 6 12 12 16 14" />
                                  </svg>
                                  <span>
                                    {event.startTime || "--"} {event.endTime ? `to ${event.endTime}` : ""}
                                  </span>
                                </div>
                              )}
                              {event.venue && (
                                <div className="meta-item">
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                    <circle cx="12" cy="10" r="3" />
                                  </svg>
                                  <span>{event.venue}</span>
                                </div>
                              )}
                            </div>

                            {event.address && (
                              <p className="timeline-card-address">
                                <strong>Location:</strong> {event.address}
                              </p>
                            )}

                            {event.description && (
                              <p className="timeline-card-desc">{event.description}</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* ================= CARDS / GRID VIEW ================= */
          <div className="cards-grid">
            {filteredEvents.map((event) => {
              const typeConfig = EVENT_TYPE_CONFIG[event.eventType] || EVENT_TYPE_CONFIG.OTHER;
              return (
                <div key={event.id} className={`event-grid-card ${event.isCompleted ? "is-completed" : ""}`}>
                  <div className="event-grid-card-header">
                    <span
                      className="event-type-badge"
                      style={{
                        backgroundColor: typeConfig.bg,
                        color: typeConfig.color,
                        borderColor: typeConfig.border,
                      }}
                    >
                      {typeConfig.icon} {typeConfig.label}
                    </span>
                    <span className={`status-pill ${event.isCompleted ? "completed" : "upcoming"}`}>
                      {event.isCompleted ? "Completed" : "Upcoming"}
                    </span>
                  </div>

                  <h3 className="event-grid-card-title">{event.name}</h3>
                  <div className="event-grid-wedding">{event.wedding?.title}</div>

                  <div className="event-grid-info-list">
                    <div className="grid-info-item">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                      </svg>
                      <span>{event.eventDate ? event.eventDate.split("T")[0] : "No date"}</span>
                    </div>

                    {(event.startTime || event.endTime) && (
                      <div className="grid-info-item">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12 6 12 12 16 14" />
                        </svg>
                        <span>
                          {event.startTime || "--"} {event.endTime ? `- ${event.endTime}` : ""}
                        </span>
                      </div>
                    )}

                    {event.venue && (
                      <div className="grid-info-item">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                        <span>{event.venue}</span>
                      </div>
                    )}
                  </div>

                  {event.description && (
                    <p className="event-grid-desc">{event.description}</p>
                  )}

                  <div className="event-grid-card-footer">
                    {canManageEvents ? (
                      <button
                        type="button"
                        className={`action-btn-toggle-status ${event.isCompleted ? "active" : ""}`}
                        onClick={() => handleToggleCompletion(event)}
                      >
                        {event.isCompleted ? "✓ Completed" : "Mark Done"}
                      </button>
                    ) : (
                      <span className="wedding-scope-pill">
                        {event.isCompleted ? "✓ Completed" : "Scheduled"}
                      </span>
                    )}

                    <div className="footer-actions">
                      <button
                        type="button"
                        className="action-icon-btn"
                        onClick={() => setViewingEvent(event)}
                        title="View Details"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      </button>
                      {canManageEvents && (
                        <>
                          <button
                            type="button"
                            className="action-icon-btn"
                            onClick={() => openEditModal(event)}
                            title="Edit Event"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            className="action-icon-btn delete-btn"
                            onClick={() => setDeletingEvent(event)}
                            title="Delete Event"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ================= CREATE EVENT MODAL ================= */}
      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Schedule New Event</h3>
                <p className="modal-subtitle">Add a ceremonial milestone to your wedding itinerary</p>
              </div>
              <button className="modal-close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>

            <form onSubmit={handleCreateEventSubmit} className="modal-form">
              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">
                    Wedding Celebration <span className="req">*</span>
                  </label>
                  <select
                    className="form-control"
                    value={createWeddingId}
                    onChange={(e) => setCreateWeddingId(e.target.value)}
                    required
                  >
                    {weddings.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.title} ({w.groomName || "Groom"} & {w.brideName || "Bride"})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">
                    Event Type <span className="req">*</span>
                  </label>
                  <select
                    className="form-control"
                    value={createType}
                    onChange={(e) => setCreateType(e.target.value as EventType)}
                    required
                  >
                    <option value="ENGAGEMENT">💍 Engagement Ceremony</option>
                    <option value="MEHENDI">🌿 Mehendi Celebration</option>
                    <option value="HALDI">✨ Haldi Ritual</option>
                    <option value="SANGEET">🎶 Sangeet & Musical Night</option>
                    <option value="WEDDING">👑 Wedding Ceremony (Muhurtham)</option>
                    <option value="RECEPTION">🥂 Grand Reception</option>
                    <option value="OTHER">🎉 Other Festive Gathering</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-2">
                  <label className="form-label">
                    Event Name <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Traditional Haldi & Floral Shower"
                    value={createName}
                    onChange={(e) => setCreateName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">
                    Event Date <span className="req">*</span>
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={createDate}
                    onChange={(e) => setCreateDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">Start Time</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 10:00 AM"
                    value={createStartTime}
                    onChange={(e) => setCreateStartTime(e.target.value)}
                  />
                </div>
                <div className="form-group flex-1">
                  <label className="form-label">End Time</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 02:00 PM"
                    value={createEndTime}
                    onChange={(e) => setCreateEndTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">Venue / Banquet Hall</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. The Taj Palace Ballroom"
                    value={createVenue}
                    onChange={(e) => setCreateVenue(e.target.value)}
                  />
                </div>
                <div className="form-group flex-1">
                  <label className="form-label">Address / Landmark</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Koregaon Park, Pune"
                    value={createAddress}
                    onChange={(e) => setCreateAddress(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Event Notes & Itinerary Description</label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Ceremony dress codes, coordinator contacts, special musical performances, etc."
                  value={createDescription}
                  onChange={(e) => setCreateDescription(e.target.value)}
                />
              </div>

              <div className="form-group checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={createIsCompleted}
                    onChange={(e) => setCreateIsCompleted(e.target.checked)}
                  />
                  <span>Mark as already completed celebration</span>
                </label>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-modal-submit">
                  Schedule Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= EDIT EVENT MODAL ================= */}
      {editingEvent && (
        <div className="modal-backdrop" onClick={() => setEditingEvent(null)}>
          <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Edit Event Details</h3>
                <p className="modal-subtitle">Modify timeline schedule, venue, or descriptions</p>
              </div>
              <button className="modal-close-btn" onClick={() => setEditingEvent(null)}>×</button>
            </div>

            <form onSubmit={handleEditEventSubmit} className="modal-form">
              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">Wedding</label>
                  <select
                    className="form-control"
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

                <div className="form-group flex-1">
                  <label className="form-label">Event Type</label>
                  <select
                    className="form-control"
                    value={editType}
                    onChange={(e) => setEditType(e.target.value as EventType)}
                    required
                  >
                    <option value="ENGAGEMENT">💍 Engagement Ceremony</option>
                    <option value="MEHENDI">🌿 Mehendi Celebration</option>
                    <option value="HALDI">✨ Haldi Ritual</option>
                    <option value="SANGEET">🎶 Sangeet & Musical Night</option>
                    <option value="WEDDING">👑 Wedding Ceremony (Muhurtham)</option>
                    <option value="RECEPTION">🥂 Grand Reception</option>
                    <option value="OTHER">🎉 Other Festive Gathering</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-2">
                  <label className="form-label">Event Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Event Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">Start Time</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editStartTime}
                    onChange={(e) => setEditStartTime(e.target.value)}
                  />
                </div>
                <div className="form-group flex-1">
                  <label className="form-label">End Time</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editEndTime}
                    onChange={(e) => setEditEndTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">Venue</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editVenue}
                    onChange={(e) => setEditVenue(e.target.value)}
                  />
                </div>
                <div className="form-group flex-1">
                  <label className="form-label">Address</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description & Itinerary Notes</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              </div>

              <div className="form-group checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={editIsCompleted}
                    onChange={(e) => setEditIsCompleted(e.target.checked)}
                  />
                  <span>Mark as completed milestone</span>
                </label>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={() => setEditingEvent(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-modal-submit">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= VIEW EVENT MODAL ================= */}
      {viewingEvent && (
        <div className="modal-backdrop" onClick={() => setViewingEvent(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Event Overview</h3>
                <p className="modal-subtitle">Milestone details and celebration briefing</p>
              </div>
              <button className="modal-close-btn" onClick={() => setViewingEvent(null)}>×</button>
            </div>

            <div className="modal-body-details">
              <div className="details-header-banner">
                <span
                  className="event-type-badge lg"
                  style={{
                    backgroundColor: EVENT_TYPE_CONFIG[viewingEvent.eventType]?.bg,
                    color: EVENT_TYPE_CONFIG[viewingEvent.eventType]?.color,
                    borderColor: EVENT_TYPE_CONFIG[viewingEvent.eventType]?.border,
                  }}
                >
                  {EVENT_TYPE_CONFIG[viewingEvent.eventType]?.icon} {EVENT_TYPE_CONFIG[viewingEvent.eventType]?.label}
                </span>
                <span className={`status-pill ${viewingEvent.isCompleted ? "completed" : "upcoming"}`}>
                  {viewingEvent.isCompleted ? "✓ Completed Celebration" : "⏳ Upcoming Milestone"}
                </span>
              </div>

              <h2 className="details-event-name">{viewingEvent.name}</h2>
              <div className="details-wedding-tag">
                Celebration for: <strong>{viewingEvent.wedding?.title}</strong>
              </div>

              <div className="details-grid-specs">
                <div className="details-spec-item">
                  <span className="spec-label">Date:</span>
                  <span className="spec-value">
                    {viewingEvent.eventDate ? viewingEvent.eventDate.split("T")[0] : "Not specified"}
                  </span>
                </div>

                <div className="details-spec-item">
                  <span className="spec-label">Time Window:</span>
                  <span className="spec-value">
                    {viewingEvent.startTime || "--"} {viewingEvent.endTime ? `to ${viewingEvent.endTime}` : ""}
                  </span>
                </div>

                <div className="details-spec-item">
                  <span className="spec-label">Venue:</span>
                  <span className="spec-value">{viewingEvent.venue || "TBD"}</span>
                </div>

                <div className="details-spec-item">
                  <span className="spec-label">Address:</span>
                  <span className="spec-value">{viewingEvent.address || "TBD"}</span>
                </div>
              </div>

              {viewingEvent.description && (
                <div className="details-section">
                  <h4 className="details-section-title">Itinerary & Special Instructions</h4>
                  <div className="details-description-box">{viewingEvent.description}</div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setViewingEvent(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn-modal-submit"
                onClick={() => {
                  const ev = viewingEvent;
                  setViewingEvent(null);
                  openEditModal(ev);
                }}
              >
                Edit Event
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= DELETE CONFIRMATION MODAL ================= */}
      {deletingEvent && (
        <div className="modal-backdrop" onClick={() => setDeletingEvent(null)}>
          <div className="modal-card modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title" style={{ color: "#BE123C" }}>Delete Event</h3>
              <button className="modal-close-btn" onClick={() => setDeletingEvent(null)}>×</button>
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
                Are you sure you want to remove <strong>"{deletingEvent.name}"</strong> from the wedding timeline?
              </p>
              <p className="delete-warning-sub">
                This will delete all scheduled timing and venue records for this event.
              </p>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setDeletingEvent(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-delete-confirm"
                onClick={handleDeleteConfirm}
              >
                Yes, Delete Event
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};

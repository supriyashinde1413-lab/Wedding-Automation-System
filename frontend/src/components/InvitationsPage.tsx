import React, { useState, useEffect, useMemo } from "react";
import { AppLayout } from "./AppLayout";
import type { TenantInfo, Wedding, AuditLog } from "./Dashboard";
import "./InvitationsPage.css";
import { API_BASE } from "../config";

export type InvitationChannel = "EMAIL" | "WHATSAPP" | "SMS";
export type CampaignStatus = "DRAFT" | "SCHEDULED" | "SENT";

interface ApiInvitationCampaign {
  id: string;
  tenantId: string;
  weddingId: string;
  title: string;
  channel: InvitationChannel;
  subject: string | null;
  message: string;
  targetGroup: string;
  status: CampaignStatus;
  sentCount: number;
  openedCount: number;
  matchingGuestCount?: number;
  scheduledAt: string | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
  wedding?: {
    id: string;
    title: string;
    slug: string;
    brideName: string | null;
    groomName: string | null;
    weddingDate: string | null;
  };
}

export interface InvitationCampaign {
  id: string;
  tenantId: string;
  weddingId: string;
  title: string;
  weddingTitle: string;
  weddingSlug: string;
  coupleNames: string;
  weddingDateLabel: string;
  channel: InvitationChannel;
  subject: string;
  message: string;
  targetGroup: string;
  status: CampaignStatus;
  sentCount: number;
  openedCount: number;
  matchingGuestCount: number;
  scheduledAt: string | null;
  sentAt: string | null;
  createdAt: string;
}

interface InvitationsPageProps {
  tenants: TenantInfo[];
  selectedTenantId: string;
  setSelectedTenantId: (id: string) => void;
  weddings: Wedding[];
  logs: AuditLog[];
  token: string;
  activeRole?: string;
  isPlatformAdmin?: boolean;
  assignedWeddings?: { weddingId: string; tenantId: string; canMessage: boolean }[];
  loadWeddings: (token: string, tenantId: string) => Promise<void>;
  loadAuditLogs: (token: string, tenantId: string) => Promise<void>;
  handleLogout: () => void;
  statusMsg: string;
  setStatusMsg: (msg: string) => void;
  errorMsg: string;
  setErrorMsg: (msg: string) => void;
}

const STANDARD_TARGET_GROUPS = [
  "ALL",
  "Public RSVP",
  "Family",
  "VIP",
  "Bride's Friends",
  "Groom's Friends",
  "Colleagues",
  "General",
];

function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function mapApiCampaign(c: ApiInvitationCampaign, weddings: Wedding[]): InvitationCampaign {
  const matchedW = weddings.find((w) => w.id === c.weddingId);
  const bride = c.wedding?.brideName || matchedW?.brideName || "Bride";
  const groom = c.wedding?.groomName || matchedW?.groomName || "Groom";
  const weddingDateRaw = c.wedding?.weddingDate || matchedW?.weddingDate || null;

  return {
    id: c.id,
    tenantId: c.tenantId,
    weddingId: c.weddingId,
    title: c.title,
    weddingTitle: c.wedding?.title || matchedW?.title || "Wedding Celebration",
    weddingSlug: c.wedding?.slug || matchedW?.slug || "",
    coupleNames: `${bride} & ${groom}`,
    weddingDateLabel: formatDateShort(weddingDateRaw),
    channel: c.channel,
    subject: c.subject || "",
    message: c.message,
    targetGroup: c.targetGroup || "ALL",
    status: c.status,
    sentCount: Number(c.sentCount) || 0,
    openedCount: Number(c.openedCount) || 0,
    matchingGuestCount: Number(c.matchingGuestCount ?? c.sentCount) || 0,
    scheduledAt: c.scheduledAt,
    sentAt: c.sentAt,
    createdAt: c.createdAt,
  };
}

export const InvitationsPage: React.FC<InvitationsPageProps> = ({
  tenants,
  selectedTenantId,
  setSelectedTenantId,
  weddings,
  token,
  activeRole,
  isPlatformAdmin = false,
  assignedWeddings = [],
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
  const isOwnerOrSuper = resolvedRole === "OWNER" || resolvedRole === "SUPER_ADMIN";

  const canMessageWedding = (weddingId: string): boolean => {
    if (isOwnerOrSuper) return true;
    const match = assignedWeddings.find((a) => a.weddingId === weddingId);
    return Boolean(match?.canMessage);
  };

  const messagableWeddings = useMemo(() => {
    if (isOwnerOrSuper) return weddings;
    return weddings.filter((w) => {
      const match = assignedWeddings.find((a) => a.weddingId === w.id);
      return Boolean(match?.canMessage);
    });
  }, [isOwnerOrSuper, weddings, assignedWeddings]);
  const canCreateAnyCampaign = messagableWeddings.length > 0;
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [channelFilter, setChannelFilter] = useState<"ALL" | InvitationChannel>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | CampaignStatus>("ALL");
  const [weddingFilter, setWeddingFilter] = useState("ALL");

  const effectiveWeddingFilter =
    weddingFilter !== "ALL" && weddings.some((w) => w.id === weddingFilter)
      ? weddingFilter
      : "ALL";

  // Live Campaigns & Tenant Guest Groups State
  const [campaignsState, setCampaignsState] = useState<{
    key: string;
    items: InvitationCampaign[];
    guests: Array<{ weddingId: string; guestGroup: string }>;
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
    const invUrl =
      effectiveWeddingFilter !== "ALL"
        ? `${API_BASE}/invitations?tenantId=${encodeURIComponent(selectedTenantId)}&weddingId=${encodeURIComponent(effectiveWeddingFilter)}`
        : `${API_BASE}/invitations?tenantId=${encodeURIComponent(selectedTenantId)}`;
    const guestsUrl = `${API_BASE}/guests?tenantId=${encodeURIComponent(selectedTenantId)}`;

    Promise.all([
      fetch(invUrl, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      }),
      fetch(guestsUrl, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      }),
    ])
      .then(async ([invRes, guestsRes]) => {
        const invData = await invRes.json().catch(() => ({}));
        if (!invRes.ok) {
          throw new Error(invData?.message || "Failed to load invitation campaigns");
        }
        const guestsData = guestsRes.ok ? await guestsRes.json().catch(() => ({})) : {};
        const rawCampaigns: ApiInvitationCampaign[] = Array.isArray(invData.campaigns)
          ? invData.campaigns
          : [];
        const rawGuests: Array<{ weddingId: string; guestGroup: string }> = Array.isArray(
          guestsData.guests
        )
          ? guestsData.guests
          : [];

        setCampaignsState({
          key: fetchKey,
          items: rawCampaigns.map((c) => mapApiCampaign(c, weddings)),
          guests: rawGuests,
        });
      })
      .catch((err) => {
        if ((err as Error)?.name === "AbortError") return;
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load invitation campaigns"
        );
        setCampaignsState({ key: fetchKey, items: [], guests: [] });
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchKey]);

  const loading = Boolean(fetchKey && campaignsState?.key !== fetchKey);
  const campaigns = useMemo(
    () => (campaignsState?.key === fetchKey ? campaignsState.items : []),
    [campaignsState, fetchKey]
  );
  const tenantGuests = useMemo(
    () => (campaignsState?.key === fetchKey ? campaignsState.guests : []),
    [campaignsState, fetchKey]
  );

  // Target Group options combining standard presets + live DB groups
  const targetGroupOptions = useMemo(() => {
    const set = new Set<string>(STANDARD_TARGET_GROUPS);
    for (const g of tenantGuests) {
      if (g.guestGroup) set.add(g.guestGroup);
    }
    return Array.from(set);
  }, [tenantGuests]);

  // Modals & Panels State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [previewCampaign, setPreviewCampaign] = useState<InvitationCampaign | null>(null);
  const [previewFormat, setPreviewFormat] = useState<"CARD" | "WHATSAPP" | "EMAIL">("CARD");
  const [editingCampaign, setEditingCampaign] = useState<InvitationCampaign | null>(null);
  const [deletingCampaign, setDeletingCampaign] = useState<InvitationCampaign | null>(null);

  // Form State: Create Campaign
  const [createTitle, setCreateTitle] = useState("");
  const [createWeddingId, setCreateWeddingId] = useState("");
  const [createChannel, setCreateChannel] = useState<InvitationChannel>("WHATSAPP");
  const [createSubject, setCreateSubject] = useState("");
  const [createTargetGroup, setCreateTargetGroup] = useState("ALL");
  const [createStatus, setCreateStatus] = useState<CampaignStatus>("DRAFT");
  const [createScheduledAt, setCreateScheduledAt] = useState("");
  const [createMessage, setCreateMessage] = useState(
    "Together with our families, we cordially invite you to grace our wedding celebration with your love, prayers, and warm presence."
  );

  const effectiveCreateWeddingId = messagableWeddings.some((w) => w.id === createWeddingId)
    ? createWeddingId
    : effectiveWeddingFilter !== "ALL" &&
        messagableWeddings.some((w) => w.id === effectiveWeddingFilter)
      ? effectiveWeddingFilter
      : messagableWeddings[0]?.id || "";

  // Live count of matching guests for the Create form selection
  const createMatchingCount = useMemo(() => {
    if (!effectiveCreateWeddingId) return 0;
    return tenantGuests.filter(
      (g) =>
        g.weddingId === effectiveCreateWeddingId &&
        (createTargetGroup === "ALL" || g.guestGroup === createTargetGroup)
    ).length;
  }, [tenantGuests, effectiveCreateWeddingId, createTargetGroup]);

  // Form State: Edit Campaign
  const [editTitle, setEditTitle] = useState("");
  const [editWeddingId, setEditWeddingId] = useState("");
  const [editChannel, setEditChannel] = useState<InvitationChannel>("WHATSAPP");
  const [editSubject, setEditSubject] = useState("");
  const [editTargetGroup, setEditTargetGroup] = useState("ALL");
  const [editStatus, setEditStatus] = useState<CampaignStatus>("DRAFT");
  const [editScheduledAt, setEditScheduledAt] = useState("");
  const [editMessage, setEditMessage] = useState("");

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    const totalCampaigns = campaigns.length;
    const sentCampaigns = campaigns.filter((c) => c.status === "SENT").length;
    const queuedCampaigns = campaigns.filter((c) => c.status !== "SENT").length;
    const totalSentGuests = campaigns.reduce((sum, c) => sum + c.sentCount, 0);
    const totalTargetGuests = campaigns.reduce((sum, c) => sum + c.matchingGuestCount, 0);
    const totalOpened = campaigns.reduce((sum, c) => sum + c.openedCount, 0);
    const openRate =
      totalSentGuests > 0 ? Math.round((totalOpened / totalSentGuests) * 100) : 0;

    return {
      totalCampaigns,
      sentCampaigns,
      queuedCampaigns,
      totalSentGuests,
      totalTargetGuests,
      totalOpened,
      openRate,
    };
  }, [campaigns]);

  // Filtered Campaigns
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (channelFilter !== "ALL" && c.channel !== channelFilter) return false;
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (effectiveWeddingFilter !== "ALL" && c.weddingId !== effectiveWeddingFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = c.title.toLowerCase().includes(q);
        const matchWedding = c.weddingTitle.toLowerCase().includes(q);
        const matchGroup = c.targetGroup.toLowerCase().includes(q);
        const matchCouple = c.coupleNames.toLowerCase().includes(q);
        const matchSubject = c.subject.toLowerCase().includes(q);
        if (!matchTitle && !matchWedding && !matchGroup && !matchCouple && !matchSubject) {
          return false;
        }
      }
      return true;
    });
  }, [campaigns, channelFilter, statusFilter, effectiveWeddingFilter, searchQuery]);

  // Create Campaign -> POST /invitations
  async function handleCreateCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveCreateWeddingId) {
      setErrorMsg("Please select an authorized wedding before creating an invitation campaign.");
      return;
    }
    if (!canMessageWedding(effectiveCreateWeddingId)) {
      setErrorMsg("You do not have permission to send invitation campaigns for this wedding.");
      return;
    }
    if (!createTitle.trim() || !createMessage.trim()) {
      setErrorMsg("Please fill in campaign title and invitation message.");
      return;
    }

    setErrorMsg("");
    setStatusMsg("");
    setSaving(true);

    try {
      const res = await fetch(`${API_BASE}/invitations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId: effectiveCreateWeddingId,
          title: createTitle.trim(),
          channel: createChannel,
          subject: createSubject.trim() || null,
          message: createMessage.trim(),
          targetGroup: createTargetGroup,
          status: createStatus,
          scheduledAt:
            createStatus === "SCHEDULED" && createScheduledAt
              ? new Date(createScheduledAt).toISOString()
              : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || "Failed to create invitation campaign");
      }

      setStatusMsg(data?.message || `Campaign "${createTitle.trim()}" saved.`);
      setShowCreateModal(false);
      resetCreateForm();
      setRefreshTick((n) => n + 1);
      await loadAuditLogs(token, selectedTenantId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create campaign");
    } finally {
      setSaving(false);
    }
  }

  function resetCreateForm() {
    setCreateTitle("");
    setCreateChannel("WHATSAPP");
    setCreateSubject("");
    setCreateTargetGroup("ALL");
    setCreateStatus("DRAFT");
    setCreateScheduledAt("");
    setCreateMessage(
      "Together with our families, we cordially invite you to grace our wedding celebration with your love, prayers, and warm presence."
    );
  }

  // Send Campaign Now -> PATCH /invitations/:id { status: "SENT" }
  async function handleSendCampaign(c: InvitationCampaign) {
    setErrorMsg("");
    setStatusMsg("");
    setSaving(true);

    try {
      const res = await fetch(`${API_BASE}/invitations/${c.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: "SENT", sendNow: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || "Failed to send invitation campaign");
      }

      setStatusMsg(
        data?.message ||
          `Campaign "${c.title}" sent to ${data?.campaign?.sentCount ?? c.matchingGuestCount} guest(s).`
      );
      setRefreshTick((n) => n + 1);
      await loadAuditLogs(token, selectedTenantId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to send campaign");
    } finally {
      setSaving(false);
    }
  }

  // Open Edit Modal
  function openEditModal(c: InvitationCampaign) {
    setEditingCampaign(c);
    setEditTitle(c.title);
    setEditWeddingId(c.weddingId);
    setEditChannel(c.channel);
    setEditSubject(c.subject);
    setEditTargetGroup(c.targetGroup);
    setEditStatus(c.status);
    setEditScheduledAt(toDatetimeLocalValue(c.scheduledAt));
    setEditMessage(c.message);
  }

  // Save Edit -> PATCH /invitations/:id
  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCampaign || !editTitle.trim() || !editMessage.trim()) return;

    setErrorMsg("");
    setStatusMsg("");
    setSaving(true);

    try {
      const res = await fetch(`${API_BASE}/invitations/${editingCampaign.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId: editWeddingId,
          title: editTitle.trim(),
          channel: editChannel,
          subject: editSubject.trim() || null,
          targetGroup: editTargetGroup,
          status: editStatus,
          scheduledAt:
            editStatus === "SCHEDULED" && editScheduledAt
              ? new Date(editScheduledAt).toISOString()
              : null,
          message: editMessage.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || "Failed to update campaign");
      }

      setStatusMsg(data?.message || `Campaign "${editTitle.trim()}" updated.`);
      setEditingCampaign(null);
      setRefreshTick((n) => n + 1);
      await loadAuditLogs(token, selectedTenantId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update campaign");
    } finally {
      setSaving(false);
    }
  }

  // Delete Campaign -> DELETE /invitations/:id
  async function handleDeleteCampaign() {
    if (!deletingCampaign) return;

    setErrorMsg("");
    setStatusMsg("");
    setSaving(true);

    try {
      const res = await fetch(`${API_BASE}/invitations/${deletingCampaign.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || "Failed to delete campaign");
      }

      if (previewCampaign?.id === deletingCampaign.id) {
        setPreviewCampaign(null);
      }
      setStatusMsg(`Campaign "${deletingCampaign.title}" deleted.`);
      setDeletingCampaign(null);
      setRefreshTick((n) => n + 1);
      await loadAuditLogs(token, selectedTenantId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete campaign");
    } finally {
      setSaving(false);
    }
  }

  // Copy Preview Message
  function handleCopyInviteText() {
    if (!previewCampaign) return;
    const rsvpUrl = previewCampaign.weddingSlug
      ? `${window.location.origin}/wedding/${previewCampaign.weddingSlug}`
      : window.location.origin;
    const fullText =
      `*${previewCampaign.weddingTitle.toUpperCase()}*\n` +
      (previewCampaign.subject ? `${previewCampaign.subject}\n\n` : "\n") +
      `Dearest Guest,\n\n${previewCampaign.message}\n\n` +
      `🗓 *Date:* ${previewCampaign.weddingDateLabel}\n` +
      `🔗 *RSVP Online:* ${rsvpUrl}\n\n` +
      `With warm regards,\n${previewCampaign.coupleNames}`;

    navigator.clipboard?.writeText(fullText).catch(() => {});
    setStatusMsg("Invitation message copied to clipboard!");
  }

  return (
    <AppLayout
      activeNav="Invitations"
      tenants={tenants}
      selectedTenantId={selectedTenantId}
      setSelectedTenantId={setSelectedTenantId}
      weddingsCount={weddings.length}
      handleLogout={handleLogout}
      loadWeddings={loadWeddings}
      loadAuditLogs={loadAuditLogs}
      token={token}
      isPlatformAdmin={isPlatformAdmin}
      pageTitle="Invitation Management"
      breadcrumb="Dashboard / Invitations"
    >
      <div className="invitations-page-container">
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
        <div className="invitations-header-bar">
          <div>
            <h1 className="invitations-title">Digital Invitation Campaigns</h1>
            <p className="invitations-subtitle">
              Create, schedule, and dispatch royal e-invitations across Email, WhatsApp, and SMS channels.
            </p>
          </div>
          {canCreateAnyCampaign && (
            <div className="header-action-group">
              <button
                type="button"
                className="btn-create-campaign"
                disabled={messagableWeddings.length === 0}
                onClick={() => setShowCreateModal(true)}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>+ Create Invitation Campaign</span>
              </button>
            </div>
          )}
        </div>

        {/* Summary Metric Cards */}
        <div className="invitations-summary-grid">
          <div className="summary-card">
            <div className="summary-card-inner">
              <div>
                <div className="summary-card-title">Total Campaigns</div>
                <div className="summary-card-value">{summaryMetrics.totalCampaigns}</div>
                <div className="summary-card-meta">
                  {summaryMetrics.totalTargetGuests.toLocaleString()} matching guest recipients
                </div>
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
                <div className="summary-card-title">Campaigns Sent</div>
                <div className="summary-card-value" style={{ color: "#059669" }}>
                  {summaryMetrics.sentCampaigns}
                </div>
                <div className="summary-card-meta">
                  {summaryMetrics.totalCampaigns > 0
                    ? `${Math.round((summaryMetrics.sentCampaigns / summaryMetrics.totalCampaigns) * 100)}% of campaigns dispatched`
                    : "No campaigns dispatched yet"}
                </div>
              </div>
              <div className="summary-icon-box" style={{ background: "rgba(16, 185, 129, 0.12)", color: "#059669" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </div>
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-card-inner">
              <div>
                <div className="summary-card-title">Guests Reached</div>
                <div className="summary-card-value" style={{ color: "#3B1235" }}>
                  {summaryMetrics.totalSentGuests.toLocaleString()}
                </div>
                <div className="summary-card-meta">
                  {summaryMetrics.totalOpened.toLocaleString()} opened ({summaryMetrics.openRate}% open rate)
                </div>
              </div>
              <div className="summary-icon-box" style={{ background: "rgba(59, 18, 53, 0.12)", color: "#3B1235" }}>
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
                <div className="summary-card-title">Drafts &amp; Scheduled</div>
                <div className="summary-card-value" style={{ color: "#D97706" }}>
                  {summaryMetrics.queuedCampaigns}
                </div>
                <div className="summary-card-meta">Awaiting dispatch or review</div>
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

        {/* Toolbar: Search & Filters */}
        <div className="invitations-toolbar">
          <div className="toolbar-search-wrapper">
            <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="toolbar-search-input"
              placeholder="Search campaigns by title, wedding, subject, or target group..."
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
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value as "ALL" | InvitationChannel)}
              title="Filter by Channel"
            >
              <option value="ALL">All Channels</option>
              <option value="EMAIL">✉️ Email</option>
              <option value="WHATSAPP">💬 WhatsApp</option>
              <option value="SMS">📱 SMS</option>
            </select>

            <select
              className="toolbar-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "ALL" | CampaignStatus)}
              title="Filter by Status"
            >
              <option value="ALL">All Statuses</option>
              <option value="SENT">🚀 Sent</option>
              <option value="SCHEDULED">⏳ Scheduled</option>
              <option value="DRAFT">📝 Draft</option>
            </select>
          </div>
        </div>

        {/* Campaigns Table */}
        <div className="campaigns-table-card">
          <div className="table-card-header">
            <div>
              <h3 className="table-card-title">Invitation Campaigns Roster</h3>
              <p className="table-card-subtitle">
                {loading
                  ? "Syncing invitation campaigns from MySQL..."
                  : `Showing ${filteredCampaigns.length} of ${campaigns.length} campaigns`}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="campaigns-empty-state" role="status">
              <div className="empty-state-icon">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <h3>Loading Invitation Campaigns...</h3>
              <p>Fetching campaigns and matching guest counts from the database.</p>
            </div>
          ) : filteredCampaigns.length === 0 ? (
            <div className="campaigns-empty-state">
              <div className="empty-state-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
              </div>
              <h3>No Invitation Campaigns Found</h3>
              <p>
                {weddings.length === 0
                  ? "Create a wedding first to start crafting and dispatching invitation campaigns."
                  : campaigns.length === 0
                    ? "Create your first invitation campaign to reach your wedding guests via Email, WhatsApp, or SMS."
                    : "No invitation campaigns match your current filters. Adjust your search or create a new campaign."}
              </p>
              {weddings.length > 0 && canCreateAnyCampaign && (
                <button
                  type="button"
                  className="btn-create-campaign"
                  onClick={() => setShowCreateModal(true)}
                >
                  + Create Invitation Campaign
                </button>
              )}
            </div>
          ) : (
            <div className="table-responsive">
              <table className="campaigns-table">
                <thead>
                  <tr>
                    <th>Campaign Title</th>
                    <th>Wedding &amp; Target Group</th>
                    <th>Channel</th>
                    <th>Schedule / Sent</th>
                    <th>Recipients</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCampaigns.map((c) => {
                    const targetCount = Math.max(c.matchingGuestCount, c.sentCount);
                    const sentPct =
                      targetCount > 0 ? Math.min(100, Math.round((c.sentCount / targetCount) * 100)) : 0;

                    return (
                      <tr key={c.id}>
                        <td>
                          <div className="campaign-name-cell">
                            <span className="campaign-primary-name">{c.title}</span>
                            <span className="campaign-couple-sub">
                              {c.subject || `for ${c.coupleNames}`}
                            </span>
                          </div>
                        </td>

                        <td>
                          <div className="wedding-event-cell">
                            <span className="cell-wedding-title">{c.weddingTitle}</span>
                            <span className="cell-event-badge">
                              {c.targetGroup === "ALL" ? "All Guests" : c.targetGroup}
                            </span>
                          </div>
                        </td>

                        <td>
                          <div className="channel-pill-group">
                            {c.channel === "WHATSAPP" && (
                              <span className="channel-badge whatsapp">💬 WhatsApp</span>
                            )}
                            {c.channel === "EMAIL" && (
                              <span className="channel-badge email">✉️ Email</span>
                            )}
                            {c.channel === "SMS" && (
                              <span className="channel-badge sms">📱 SMS</span>
                            )}
                          </div>
                        </td>

                        <td>
                          <div className="date-cell">
                            <span className="date-primary">
                              {c.status === "SENT"
                                ? formatDateShort(c.sentAt || c.createdAt)
                                : c.status === "SCHEDULED" && c.scheduledAt
                                  ? formatDateShort(c.scheduledAt)
                                  : formatDateShort(c.createdAt)}
                            </span>
                            <span className="date-sub">
                              {c.status === "SENT"
                                ? "Dispatched"
                                : c.status === "SCHEDULED"
                                  ? "Scheduled"
                                  : "Created"}
                            </span>
                          </div>
                        </td>

                        <td>
                          <div className="recipients-progress-box">
                            <div className="recipients-count-text">
                              <strong>{c.sentCount}</strong> / {targetCount} guests
                            </div>
                            <div className="recipients-progress-bar">
                              <div
                                className="progress-fill"
                                style={{
                                  width: `${c.status === "SENT" ? sentPct : 0}%`,
                                  backgroundColor: c.status === "SENT" ? "#059669" : "#D97706",
                                }}
                              />
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className={`campaign-status-badge status-${c.status.toLowerCase()}`}>
                            {c.status === "SENT" && "✓ Sent"}
                            {c.status === "SCHEDULED" && "⏳ Scheduled"}
                            {c.status === "DRAFT" && "📝 Draft"}
                          </span>
                        </td>

                        <td style={{ textAlign: "right" }}>
                          <div className="table-actions-cell">
                            {c.status !== "SENT" && canMessageWedding(c.weddingId) && (
                              <button
                                type="button"
                                className="btn-action-send"
                                disabled={saving}
                                onClick={() => handleSendCampaign(c)}
                                title="Send campaign to matching guests now"
                              >
                                Send
                              </button>
                            )}

                            <button
                              type="button"
                              className="btn-action-preview"
                              onClick={() => {
                                setPreviewCampaign(c);
                                setPreviewFormat(
                                  c.channel === "EMAIL"
                                    ? "EMAIL"
                                    : c.channel === "WHATSAPP"
                                      ? "WHATSAPP"
                                      : "CARD"
                                );
                              }}
                              title="Preview Invitation"
                            >
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                <circle cx="12" cy="12" r="3" />
                              </svg>
                              <span>Preview</span>
                            </button>

                            {canMessageWedding(c.weddingId) && (
                              <button
                                type="button"
                                className="action-icon-btn"
                                onClick={() => openEditModal(c)}
                                title="Edit Campaign"
                              >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M12 20h9" />
                                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                </svg>
                              </button>
                            )}

                            {isOwnerOrSuper && (
                              <button
                                type="button"
                                className="action-icon-btn delete-btn"
                                onClick={() => setDeletingCampaign(c)}
                                title="Delete Campaign"
                              >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <polyline points="3 6 5 6 21 6" />
                                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                </svg>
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
        </div>
      </div>

      {/* ================= INVITATION PREVIEW MODAL ================= */}
      {previewCampaign && (
        <div className="modal-backdrop" onClick={() => setPreviewCampaign(null)}>
          <div className="modal-card modal-preview" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Wedding Invitation Preview</h3>
                <p className="modal-subtitle">
                  {previewCampaign.title} • Audience:{" "}
                  {previewCampaign.targetGroup === "ALL"
                    ? "All Guests"
                    : previewCampaign.targetGroup}
                </p>
              </div>
              <button className="modal-close-btn" onClick={() => setPreviewCampaign(null)}>×</button>
            </div>

            <div className="preview-mode-bar">
              <span className="preview-mode-label">Viewing Format:</span>
              <div className="preview-toggle-group">
                <button
                  type="button"
                  className={`preview-toggle-btn ${previewFormat === "CARD" ? "active" : ""}`}
                  onClick={() => setPreviewFormat("CARD")}
                >
                  👑 Royal Invite Card
                </button>
                <button
                  type="button"
                  className={`preview-toggle-btn ${previewFormat === "WHATSAPP" ? "active" : ""}`}
                  onClick={() => setPreviewFormat("WHATSAPP")}
                >
                  💬 WhatsApp / SMS View
                </button>
                <button
                  type="button"
                  className={`preview-toggle-btn ${previewFormat === "EMAIL" ? "active" : ""}`}
                  onClick={() => setPreviewFormat("EMAIL")}
                >
                  ✉️ Email View
                </button>
              </div>
            </div>

            <div className="preview-display-viewport">
              {previewFormat === "CARD" && (
                <div className="royal-invite-card">
                  <div className="royal-card-border-ornament">
                    <div className="royal-monogram-seal">
                      <div className="seal-crest">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                          <circle cx="9" cy="12" r="5" />
                          <circle cx="15" cy="12" r="5" />
                          <path d="M12 4.5 L12.8 6.5 L15 7.2 L13.2 8.8 L13.8 11 L12 9.8 L10.2 11 L10.8 8.8 L9 7.2 L11.2 6.5 Z" fill="#DFC27E" stroke="none" />
                        </svg>
                      </div>
                      <span className="seal-banner">AURA WEDDING INVITATION</span>
                    </div>

                    <div className="royal-card-header-text">
                      <p className="royal-invoc-text">Together with their families</p>
                      <h2 className="royal-couple-names">{previewCampaign.coupleNames}</h2>
                      <p className="royal-invite-phrase">
                        cordially request the honor of your presence at
                      </p>
                      <div className="royal-event-highlight">
                        <span className="royal-event-name">{previewCampaign.weddingTitle}</span>
                      </div>
                    </div>

                    <div className="royal-divider-crest">
                      <span>❖</span>
                      <div className="divider-line" />
                      <span>✦</span>
                      <div className="divider-line" />
                      <span>❖</span>
                    </div>

                    <div className="royal-message-text">
                      <p>&ldquo;{previewCampaign.message}&rdquo;</p>
                    </div>

                    <div className="royal-itinerary-box">
                      <div className="itinerary-item">
                        <span className="itin-label">WEDDING DATE</span>
                        <span className="itin-val">{previewCampaign.weddingDateLabel}</span>
                      </div>
                      <div className="itinerary-item">
                        <span className="itin-label">TARGET AUDIENCE</span>
                        <span className="itin-val">
                          {previewCampaign.targetGroup === "ALL"
                            ? "All Invited Guests"
                            : previewCampaign.targetGroup}
                        </span>
                      </div>
                    </div>

                    <div className="royal-rsvp-block">
                      <div className="royal-mockup-rsvp-btn">
                        <span>CONFIRM RSVP ATTENDANCE</span>
                      </div>
                      <p className="royal-blessings-tag">
                        Warm Regards &amp; Blessings • With Best Compliments from Both Families
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {previewFormat === "WHATSAPP" && (
                <div className="whatsapp-phone-mockup">
                  <div className="wa-header">
                    <div className="wa-avatar">
                      <span>👑</span>
                    </div>
                    <div className="wa-header-info">
                      <div className="wa-contact-name">{previewCampaign.weddingTitle}</div>
                      <div className="wa-status">Official Wedding Desk • {previewCampaign.channel}</div>
                    </div>
                  </div>

                  <div className="wa-chat-canvas">
                    <div className="wa-bubble">
                      <div className="wa-card-preview-thumb">
                        <div className="thumb-seal">✨ {previewCampaign.title} ✨</div>
                        <div className="thumb-couple">{previewCampaign.coupleNames}</div>
                      </div>

                      <div className="wa-message-content">
                        <p><strong>Dearest Guest,</strong></p>
                        <p>{previewCampaign.message}</p>
                        <p>
                          📅 <strong>Date:</strong> {previewCampaign.weddingDateLabel}<br />
                          🔗 <strong>RSVP Online:</strong>{" "}
                          {previewCampaign.weddingSlug
                            ? `/wedding/${previewCampaign.weddingSlug}`
                            : "/"}
                        </p>
                      </div>

                      <div className="wa-bubble-footer">
                        <span className="wa-time">
                          {previewCampaign.status === "SENT" ? "Sent" : "Draft"}
                        </span>
                        <span className="wa-check">✓✓</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {previewFormat === "EMAIL" && (
                <div className="email-client-mockup">
                  <div className="email-header-bar">
                    <div className="email-field">
                      <span className="email-lbl">From:</span>
                      <span className="email-val">invitations@auraweddings.com</span>
                    </div>
                    <div className="email-field">
                      <span className="email-lbl">Subject:</span>
                      <span className="email-val">
                        {previewCampaign.subject ||
                          `Wedding Invitation: ${previewCampaign.coupleNames} — ${previewCampaign.weddingTitle}`}
                      </span>
                    </div>
                  </div>

                  <div className="email-body-content">
                    <div className="email-banner">
                      <div className="email-crest">AURA WEDDINGS</div>
                      <h1>{previewCampaign.weddingTitle}</h1>
                    </div>

                    <div className="email-text-section">
                      <p className="email-salutation">Dear Esteemed Guest,</p>
                      <p>{previewCampaign.message}</p>

                      <div className="email-details-card">
                        <h3>{previewCampaign.coupleNames}</h3>
                        <p><strong>Date:</strong> {previewCampaign.weddingDateLabel}</p>
                        <p>
                          <strong>Guest Group:</strong>{" "}
                          {previewCampaign.targetGroup === "ALL"
                            ? "All Guests"
                            : previewCampaign.targetGroup}
                        </p>
                        <button type="button" className="email-rsvp-action-btn">
                          Click Here to RSVP &amp; Select Dietary Needs
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={handleCopyInviteText}
              >
                📋 Copy Invitation Text
              </button>
              {previewCampaign.status !== "SENT" && canMessageWedding(previewCampaign.weddingId) && (
                <button
                  type="button"
                  className="btn-action-send"
                  style={{ padding: "0.65rem 1.2rem" }}
                  disabled={saving}
                  onClick={async () => {
                    const target = previewCampaign;
                    setPreviewCampaign(null);
                    await handleSendCampaign(target);
                  }}
                >
                  🚀 Send Campaign Now
                </button>
              )}
              <button
                type="button"
                className="btn-modal-submit"
                onClick={() => setPreviewCampaign(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= CREATE INVITATION CAMPAIGN MODAL ================= */}
      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Create Invitation Campaign</h3>
                <p className="modal-subtitle">
                  Save as draft, schedule dispatch, or send immediately to matching wedding guests
                </p>
              </div>
              <button className="modal-close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>

            <form onSubmit={handleCreateCampaign} className="modal-form">
              <div className="form-row">
                <div className="form-group flex-2">
                  <label className="form-label">
                    Campaign Title <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Royal Sangeet WhatsApp Invite"
                    value={createTitle}
                    onChange={(e) => setCreateTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">
                    Channel <span className="req">*</span>
                  </label>
                  <select
                    className="form-control"
                    value={createChannel}
                    onChange={(e) => setCreateChannel(e.target.value as InvitationChannel)}
                    required
                  >
                    <option value="WHATSAPP">💬 WhatsApp</option>
                    <option value="EMAIL">✉️ Email</option>
                    <option value="SMS">📱 SMS</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">
                    Wedding Celebration <span className="req">*</span>
                  </label>
                  <select
                    className="form-control"
                    value={effectiveCreateWeddingId}
                    onChange={(e) => setCreateWeddingId(e.target.value)}
                    required
                  >
                    {messagableWeddings.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.title} ({w.brideName || "Bride"} &amp; {w.groomName || "Groom"})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">
                    Target Guest Group <span className="req">*</span>
                  </label>
                  <select
                    className="form-control"
                    value={createTargetGroup}
                    onChange={(e) => setCreateTargetGroup(e.target.value)}
                    required
                  >
                    {targetGroupOptions.map((grp) => (
                      <option key={grp} value={grp}>
                        {grp === "ALL" ? "All Guests" : grp}
                      </option>
                    ))}
                  </select>
                  <span className="form-hint">
                    Matches {createMatchingCount} guest(s) in MySQL for this wedding
                  </span>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-2">
                  <label className="form-label">Subject / Header Line</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. You are cordially invited to our Royal Wedding"
                    value={createSubject}
                    onChange={(e) => setCreateSubject(e.target.value)}
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Status</label>
                  <select
                    className="form-control"
                    value={createStatus}
                    onChange={(e) => setCreateStatus(e.target.value as CampaignStatus)}
                  >
                    <option value="DRAFT">📝 Save as Draft</option>
                    <option value="SCHEDULED">⏳ Schedule</option>
                    <option value="SENT">🚀 Send Immediately</option>
                  </select>
                </div>
              </div>

              {createStatus === "SCHEDULED" && (
                <div className="form-group">
                  <label className="form-label">Scheduled Dispatch Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={createScheduledAt}
                    onChange={(e) => setCreateScheduledAt(e.target.value)}
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label">
                  Invitation Message &amp; Greetings <span className="req">*</span>
                </label>
                <textarea
                  className="form-control"
                  rows={4}
                  value={createMessage}
                  onChange={(e) => setCreateMessage(e.target.value)}
                  placeholder="Personalized wedding invitation greetings, blessings, and schedule highlights..."
                  required
                />
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-modal-submit" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : createStatus === "SENT"
                      ? `Send to ${createMatchingCount} Guest(s)`
                      : createStatus === "SCHEDULED"
                        ? "Schedule Campaign"
                        : "Save Draft"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= EDIT CAMPAIGN MODAL ================= */}
      {editingCampaign && (
        <div className="modal-backdrop" onClick={() => setEditingCampaign(null)}>
          <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Edit Invitation Campaign</h3>
                <p className="modal-subtitle">Update campaign details, target group, or dispatch status</p>
              </div>
              <button className="modal-close-btn" onClick={() => setEditingCampaign(null)}>×</button>
            </div>

            <form onSubmit={handleSaveEdit} className="modal-form">
              <div className="form-row">
                <div className="form-group flex-2">
                  <label className="form-label">Campaign Title <span className="req">*</span></label>
                  <input
                    type="text"
                    className="form-control"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Status</label>
                  <select
                    className="form-control"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as CampaignStatus)}
                  >
                    <option value="DRAFT">Draft</option>
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="SENT">Sent</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">Channel</label>
                  <select
                    className="form-control"
                    value={editChannel}
                    onChange={(e) => setEditChannel(e.target.value as InvitationChannel)}
                  >
                    <option value="EMAIL">✉️ Email</option>
                    <option value="WHATSAPP">💬 WhatsApp</option>
                    <option value="SMS">📱 SMS</option>
                  </select>
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Wedding Celebration</label>
                  <select
                    className="form-control"
                    value={editWeddingId}
                    onChange={(e) => setEditWeddingId(e.target.value)}
                  >
                    {messagableWeddings.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Target Guest Group</label>
                  <select
                    className="form-control"
                    value={editTargetGroup}
                    onChange={(e) => setEditTargetGroup(e.target.value)}
                  >
                    {targetGroupOptions.map((grp) => (
                      <option key={grp} value={grp}>
                        {grp === "ALL" ? "All Guests" : grp}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-2">
                  <label className="form-label">Subject / Header Line</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editSubject}
                    onChange={(e) => setEditSubject(e.target.value)}
                  />
                </div>

                {editStatus === "SCHEDULED" && (
                  <div className="form-group flex-1">
                    <label className="form-label">Scheduled Time</label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={editScheduledAt}
                      onChange={(e) => setEditScheduledAt(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Invitation Message <span className="req">*</span></label>
                <textarea
                  className="form-control"
                  rows={4}
                  value={editMessage}
                  onChange={(e) => setEditMessage(e.target.value)}
                  required
                />
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={() => setEditingCampaign(null)}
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
      {deletingCampaign && (
        <div className="modal-backdrop" onClick={() => setDeletingCampaign(null)}>
          <div className="modal-card modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title" style={{ color: "#BE123C" }}>Delete Campaign</h3>
              <button className="modal-close-btn" onClick={() => setDeletingCampaign(null)}>×</button>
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
                Are you sure you want to delete campaign <strong>&ldquo;{deletingCampaign.title}&rdquo;</strong>?
              </p>
              <p className="delete-warning-sub">
                This will permanently remove the campaign from the database.
              </p>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setDeletingCampaign(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-delete-confirm"
                disabled={saving}
                onClick={handleDeleteCampaign}
              >
                {saving ? "Deleting..." : "Yes, Delete Campaign"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};

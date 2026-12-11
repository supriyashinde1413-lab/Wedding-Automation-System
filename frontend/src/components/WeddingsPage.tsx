import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "./AppLayout";
import { WEDDING_LIFECYCLE_STAGES, getWeddingStatusLabel } from "./weddingLifecycle";
import type { TenantInfo, Wedding, AuditLog } from "./Dashboard";
import "./WeddingsPage.css";
import { API_BASE } from "../config";

interface WeddingProfileFormState {
  title: string;
  slug: string;
  status: string;
  brideName: string;
  groomName: string;
  bridePhoto: string;
  groomPhoto: string;
  brideFamily: string;
  groomFamily: string;
  weddingDate: string;
  weddingEndDate: string;
  description: string;
  coverImage: string;
  venueName: string;
  venueAddress: string;
  primaryContactName: string;
  primaryContactPhone: string;
  primaryContactEmail: string;
  theme: string;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  logoUrl: string;
  privacyMode: string;
  accessCode: string;
  note: string;
}

function createEmptyWeddingForm(): WeddingProfileFormState {
  return {
    title: "",
    slug: "",
    status: "DRAFT",
    brideName: "",
    groomName: "",
    bridePhoto: "",
    groomPhoto: "",
    brideFamily: "",
    groomFamily: "",
    weddingDate: "2026-12-20",
    weddingEndDate: "",
    description: "",
    coverImage: "",
    venueName: "",
    venueAddress: "",
    primaryContactName: "",
    primaryContactPhone: "",
    primaryContactEmail: "",
    theme: "ROYAL_MARATHI",
    primaryColor: "#4A0E1C",
    secondaryColor: "#C59B27",
    fontFamily: "Playfair Display",
    logoUrl: "",
    privacyMode: "PUBLIC",
    accessCode: "",
    note: "",
  };
}

function formFromWedding(w: Wedding): WeddingProfileFormState {
  return {
    title: w.title || "",
    slug: w.slug || "",
    status: w.status || "DRAFT",
    brideName: w.brideName || "",
    groomName: w.groomName || "",
    bridePhoto: w.bridePhoto || "",
    groomPhoto: w.groomPhoto || "",
    brideFamily: w.brideFamily || "",
    groomFamily: w.groomFamily || "",
    weddingDate: w.weddingDate ? w.weddingDate.split("T")[0] : "",
    weddingEndDate: w.weddingEndDate ? w.weddingEndDate.split("T")[0] : "",
    description: w.description || "",
    coverImage: w.coverImage || "",
    venueName: w.venueName || "",
    venueAddress: w.venueAddress || "",
    primaryContactName: w.primaryContactName || "",
    primaryContactPhone: w.primaryContactPhone || "",
    primaryContactEmail: w.primaryContactEmail || "",
    theme: w.theme || "ROYAL_MARATHI",
    primaryColor: w.primaryColor || "#4A0E1C",
    secondaryColor: w.secondaryColor || "#C59B27",
    fontFamily: w.fontFamily || "Playfair Display",
    logoUrl: w.logoUrl || "",
    privacyMode: w.privacyMode || "PUBLIC",
    accessCode: w.accessCode || "",
    note: "",
  };
}

type ProfileSectionTab = "CORE" | "COUPLE" | "BRANDING" | "CONTACT";

interface WeddingAssignmentItem {
  id: string;
  userId: string;
  canMessage: boolean;
  user: { id: string; fullName: string; email: string; isActive: boolean };
}

interface TenantMemberOption {
  userId: string;
  fullName: string;
  email: string;
  role: string;
}

interface WeddingsPageProps {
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

export const WeddingsPage: React.FC<WeddingsPageProps> = ({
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
  const canManageWeddings = resolvedRole === "OWNER" || resolvedRole === "SUPER_ADMIN";

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewingWedding, setViewingWedding] = useState<Wedding | null>(null);
  const [editingWedding, setEditingWedding] = useState<Wedding | null>(null);
  const [deletingWedding, setDeletingWedding] = useState<Wedding | null>(null);
  const [assigningWedding, setAssigningWedding] = useState<Wedding | null>(null);
  const [assignments, setAssignments] = useState<WeddingAssignmentItem[]>([]);
  const [tenantMembers, setTenantMembers] = useState<TenantMemberOption[]>([]);
  const [assignUserId, setAssignUserId] = useState("");
  const [assignCanMessage, setAssignCanMessage] = useState(true);
  const [loadingAssignments, setLoadingAssignments] = useState(false);

  // Wedding Audit History & Quick Status Transition state (Section 3.3)
  const [weddingAuditLogs, setWeddingAuditLogs] = useState<AuditLog[]>([]);
  const [loadingAuditHistory, setLoadingAuditHistory] = useState(false);
  const [transitionStatus, setTransitionStatus] = useState("DRAFT");
  const [transitionNote, setTransitionNote] = useState("");
  const [savingTransition, setSavingTransition] = useState(false);

  // Unified Profile Form State & Slug Checker
  const [profileTab, setProfileTab] = useState<ProfileSectionTab>("CORE");
  const [createForm, setCreateForm] = useState<WeddingProfileFormState>(() => createEmptyWeddingForm());
  const [editForm, setEditForm] = useState<WeddingProfileFormState>(() => createEmptyWeddingForm());
  const [slugCheckMsg, setSlugCheckMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Filtered Weddings List
  const filteredWeddings = weddings.filter((w) => {
    const matchesSearch =
      w.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (w.brideName && w.brideName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (w.groomName && w.groomName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      w.slug.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "ALL" || w.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Metrics
  const totalCount = weddings.length;
  const planningCount = weddings.filter((w) => w.status === "PLANNING").length;
  const confirmedCount = weddings.filter((w) =>
    ["INVITATIONS_STARTED", "RSVP_IN_PROGRESS", "WEDDING_IN_PROGRESS"].includes(w.status)
  ).length;
  const completedCount = weddings.filter(
    (w) => w.status === "COMPLETED" || w.status === "ARCHIVED"
  ).length;

  async function checkSlugAvailability(slugInput: string, excludeId?: string) {
    if (!slugInput.trim()) {
      setSlugCheckMsg({ ok: false, text: "Enter a custom slug or leave blank for auto-slug." });
      return;
    }
    const activeTenantId = selectedTenantId || currentTenant?.id || "";
    if (!activeTenantId) {
      setSlugCheckMsg({ ok: false, text: "Select a tenant workspace before checking slug availability." });
      return;
    }
    try {
      const qs = new URLSearchParams({
        slug: slugInput.trim(),
        tenantId: activeTenantId,
      });
      if (excludeId) qs.set("excludeId", excludeId);
      const res = await fetch(`${API_BASE}/weddings/check-slug?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message =
          res.status === 401 || res.status === 403
            ? "You do not have permission to check slug availability for this workspace."
            : typeof data.message === "string" && data.message.trim()
              ? data.message
              : "Validation failed";
        throw new Error(message);
      }
      setSlugCheckMsg({
        ok: Boolean(data.available),
        text: data.available
          ? `Available: /v/${data.normalizedSlug}`
          : data.reason || `Already taken: /v/${data.normalizedSlug}`,
      });
    } catch (err) {
      setSlugCheckMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Slug validation error",
      });
    }
  }

  // Handle Create Wedding Submission
  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTenantId || !createForm.title.trim()) return;
    setErrorMsg("");
    setStatusMsg("");

    try {
      const res = await fetch(`${API_BASE}/weddings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tenantId: selectedTenantId,
          ...createForm,
          weddingDate: createForm.weddingDate || null,
          weddingEndDate: createForm.weddingEndDate || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to create wedding celebration");
      }

      setCreateForm(createEmptyWeddingForm());
      setSlugCheckMsg(null);
      setProfileTab("CORE");
      setShowCreateModal(false);
      setStatusMsg(data.message || "Wedding celebration created successfully!");
      await Promise.all([loadWeddings(token, selectedTenantId), loadAuditLogs(token, selectedTenantId)]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Create error");
    }
  }

  async function openViewModal(wedding: Wedding) {
    setViewingWedding(wedding);
    setTransitionStatus(wedding.status);
    setTransitionNote("");
    setLoadingAuditHistory(true);
    try {
      const res = await fetch(`${API_BASE}/weddings/${wedding.id}/audit-logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setWeddingAuditLogs(data.logs || []);
      } else {
        setWeddingAuditLogs([]);
      }
    } catch {
      setWeddingAuditLogs([]);
    } finally {
      setLoadingAuditHistory(false);
    }
  }

  async function handleLifecycleTransition(e: React.FormEvent) {
    e.preventDefault();
    if (!viewingWedding) return;
    setSavingTransition(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch(`${API_BASE}/weddings/${viewingWedding.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: transitionStatus,
          note: transitionNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to transition status");
      const updatedWedding = data.wedding as Wedding;
      setViewingWedding(updatedWedding);
      setTransitionNote("");
      setStatusMsg(data.message || "Lifecycle status updated");
      await Promise.all([
        openViewModal(updatedWedding),
        loadWeddings(token, selectedTenantId),
        loadAuditLogs(token, selectedTenantId),
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Status transition failed");
    } finally {
      setSavingTransition(false);
    }
  }

  // Open Edit Modal
  function openEditModal(wedding: Wedding) {
    setEditingWedding(wedding);
    setEditForm(formFromWedding(wedding));
    setProfileTab("CORE");
    setSlugCheckMsg(null);
  }

  // Handle Edit Wedding Submission
  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingWedding) return;
    setErrorMsg("");
    setStatusMsg("");

    try {
      const res = await fetch(`${API_BASE}/weddings/${editingWedding.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...editForm,
          weddingDate: editForm.weddingDate || null,
          weddingEndDate: editForm.weddingEndDate || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update wedding");
      }

      setEditingWedding(null);
      setSlugCheckMsg(null);
      setStatusMsg(data.message || "Wedding details updated successfully!");
      await Promise.all([loadWeddings(token, selectedTenantId), loadAuditLogs(token, selectedTenantId)]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Update error");
    }
  }

  // Handle Inline Status Change
  async function handleInlineStatusChange(weddingId: string, newStatus: string) {
    setErrorMsg("");
    try {
      const res = await fetch(`${API_BASE}/weddings/${weddingId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Status update failed");
      }
      setStatusMsg(data.message || "Wedding status updated!");
      await Promise.all([loadWeddings(token, selectedTenantId), loadAuditLogs(token, selectedTenantId)]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Status update error");
    }
  }

  function renderProfileFormSections(
    form: WeddingProfileFormState,
    setForm: React.Dispatch<React.SetStateAction<WeddingProfileFormState>>,
    isEdit: boolean,
    excludeId?: string
  ) {
    return (
      <>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
          {(
            [
              { id: "CORE", label: "1. Core & Lifecycle" },
              { id: "COUPLE", label: "2. Couple & Families" },
              { id: "BRANDING", label: "3. Slug & Theme" },
              { id: "CONTACT", label: "4. Venue & Contact" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`filter-pill-btn ${profileTab === tab.id ? "active" : ""}`}
              onClick={() => setProfileTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {profileTab === "CORE" && (
          <div style={{ display: "grid", gap: "0.85rem" }}>
            <div className="form-col">
              <label className="form-label">Wedding Title *</label>
              <input
                className="form-input"
                placeholder="e.g. Royal Deshmukh & Kulkarni Vivah"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                required
              />
            </div>

            <div className="details-grid">
              <div className="form-col">
                <label className="form-label">Wedding Start Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.weddingDate}
                  onChange={(e) => setForm((f) => ({ ...f, weddingDate: e.target.value }))}
                />
              </div>
              <div className="form-col">
                <label className="form-label">Wedding End Date (Optional Range)</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.weddingEndDate}
                  onChange={(e) => setForm((f) => ({ ...f, weddingEndDate: e.target.value }))}
                />
              </div>
            </div>

            <div className="details-grid">
              <div className="form-col">
                <label className="form-label">Lifecycle Status</label>
                <select
                  className="form-input"
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                >
                  {WEDDING_LIFECYCLE_STAGES.map((stage) => (
                    <option key={stage.value} value={stage.value}>
                      {stage.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-col">
                <label className="form-label">Privacy Mode</label>
                <select
                  className="form-input"
                  value={form.privacyMode}
                  onChange={(e) => setForm((f) => ({ ...f, privacyMode: e.target.value }))}
                >
                  <option value="PUBLIC">PUBLIC (Guest Portal Accessible)</option>
                  <option value="PRIVATE">PRIVATE (Passcode / Restricted)</option>
                </select>
              </div>
            </div>

            {form.privacyMode === "PRIVATE" && (
              <div className="form-col">
                <label className="form-label">Private Access Code</label>
                <input
                  className="form-input"
                  placeholder="Optional guest passcode"
                  value={form.accessCode}
                  onChange={(e) => setForm((f) => ({ ...f, accessCode: e.target.value }))}
                />
              </div>
            )}

            <div className="form-col">
              <label className="form-label">Wedding Description / Story</label>
              <textarea
                className="form-input"
                rows={3}
                placeholder="Share celebration welcome note, story, or traditions..."
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>

            <div className="form-col">
              <label className="form-label">
                {isEdit ? "Audit Log Note (Optional)" : "Initial Lifecycle Note (Optional)"}
              </label>
              <input
                className="form-input"
                placeholder="e.g. Moving to Invitations Started after venue lock"
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              />
            </div>
          </div>
        )}

        {profileTab === "COUPLE" && (
          <div style={{ display: "grid", gap: "0.85rem" }}>
            <div className="details-grid">
              <div className="form-col">
                <label className="form-label">Bride&apos;s Full Name</label>
                <input
                  className="form-input"
                  placeholder="e.g. Aarohi Kulkarni"
                  value={form.brideName}
                  onChange={(e) => setForm((f) => ({ ...f, brideName: e.target.value }))}
                />
              </div>
              <div className="form-col">
                <label className="form-label">Groom&apos;s Full Name</label>
                <input
                  className="form-input"
                  placeholder="e.g. Siddharth Deshmukh"
                  value={form.groomName}
                  onChange={(e) => setForm((f) => ({ ...f, groomName: e.target.value }))}
                />
              </div>
            </div>

            <div className="details-grid">
              <div className="form-col">
                <label className="form-label">Bride Profile Photo URL</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://.../bride.jpg"
                  value={form.bridePhoto}
                  onChange={(e) => setForm((f) => ({ ...f, bridePhoto: e.target.value }))}
                />
              </div>
              <div className="form-col">
                <label className="form-label">Groom Profile Photo URL</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://.../groom.jpg"
                  value={form.groomPhoto}
                  onChange={(e) => setForm((f) => ({ ...f, groomPhoto: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-col">
              <label className="form-label">Bride&apos;s Family / Introduction</label>
              <textarea
                className="form-input"
                rows={2}
                placeholder="Parents, hometown, or loving family note..."
                value={form.brideFamily}
                onChange={(e) => setForm((f) => ({ ...f, brideFamily: e.target.value }))}
              />
            </div>

            <div className="form-col">
              <label className="form-label">Groom&apos;s Family / Introduction</label>
              <textarea
                className="form-input"
                rows={2}
                placeholder="Parents, hometown, or loving family note..."
                value={form.groomFamily}
                onChange={(e) => setForm((f) => ({ ...f, groomFamily: e.target.value }))}
              />
            </div>
          </div>
        )}

        {profileTab === "BRANDING" && (
          <div style={{ display: "grid", gap: "0.85rem" }}>
            <div className="form-col">
              <label className="form-label">
                Website Slug {isEdit ? "*" : "(Leave blank to auto-generate)"}
              </label>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <input
                  className="form-input"
                  placeholder="e.g. aarohi-weds-siddharth"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugCheckMsg(null);
                    setForm((f) => ({ ...f, slug: e.target.value }));
                  }}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ whiteSpace: "nowrap" }}
                  onClick={() => checkSlugAvailability(form.slug, excludeId)}
                >
                  Check Slug
                </button>
              </div>
              {slugCheckMsg && (
                <span
                  style={{
                    fontSize: 12,
                    color: slugCheckMsg.ok ? "#237804" : "#CF1322",
                    fontWeight: 600,
                  }}
                >
                  {slugCheckMsg.text}
                </span>
              )}
            </div>

            <div className="details-grid">
              <div className="form-col">
                <label className="form-label">Theme Preset</label>
                <select
                  className="form-input"
                  value={form.theme}
                  onChange={(e) => setForm((f) => ({ ...f, theme: e.target.value }))}
                >
                  <option value="ROYAL_MARATHI">Royal Marathi Burgundy &amp; Gold</option>
                  <option value="IVORY_CHAMPAGNE">Ivory &amp; Champagne Heritage</option>
                  <option value="EMERALD_PALACE">Royal Emerald Palace</option>
                </select>
              </div>
              <div className="form-col">
                <label className="form-label">Font Family</label>
                <select
                  className="form-input"
                  value={form.fontFamily}
                  onChange={(e) => setForm((f) => ({ ...f, fontFamily: e.target.value }))}
                >
                  <option value="Playfair Display">Playfair Display</option>
                  <option value="Cormorant Garamond">Cormorant Garamond</option>
                  <option value="Noto Serif Devanagari">Noto Serif Devanagari</option>
                  <option value="Inter">Inter</option>
                </select>
              </div>
            </div>

            <div className="details-grid">
              <div className="form-col">
                <label className="form-label">Primary Color</label>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <input
                    type="color"
                    value={form.primaryColor}
                    onChange={(e) => setForm((f) => ({ ...f, primaryColor: e.target.value }))}
                    style={{ width: 40, height: 36, border: "none", background: "none" }}
                  />
                  <input
                    className="form-input"
                    value={form.primaryColor}
                    onChange={(e) => setForm((f) => ({ ...f, primaryColor: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-col">
                <label className="form-label">Secondary / Gold Color</label>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <input
                    type="color"
                    value={form.secondaryColor}
                    onChange={(e) => setForm((f) => ({ ...f, secondaryColor: e.target.value }))}
                    style={{ width: 40, height: 36, border: "none", background: "none" }}
                  />
                  <input
                    className="form-input"
                    value={form.secondaryColor}
                    onChange={(e) => setForm((f) => ({ ...f, secondaryColor: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            <div className="details-grid">
              <div className="form-col">
                <label className="form-label">Cover Image URL</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://.../hero-cover.jpg"
                  value={form.coverImage}
                  onChange={(e) => setForm((f) => ({ ...f, coverImage: e.target.value }))}
                />
              </div>
              <div className="form-col">
                <label className="form-label">Wedding Logo / Monogram URL</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://.../crest.png"
                  value={form.logoUrl}
                  onChange={(e) => setForm((f) => ({ ...f, logoUrl: e.target.value }))}
                />
              </div>
            </div>
          </div>
        )}

        {profileTab === "CONTACT" && (
          <div style={{ display: "grid", gap: "0.85rem" }}>
            <div className="form-col">
              <label className="form-label">Venue Name</label>
              <input
                className="form-input"
                placeholder="e.g. Royal Peshwa Lawns & Banquet"
                value={form.venueName}
                onChange={(e) => setForm((f) => ({ ...f, venueName: e.target.value }))}
              />
            </div>
            <div className="form-col">
              <label className="form-label">Venue Full Address</label>
              <textarea
                className="form-input"
                rows={2}
                placeholder="Street, Landmark, City, PIN"
                value={form.venueAddress}
                onChange={(e) => setForm((f) => ({ ...f, venueAddress: e.target.value }))}
              />
            </div>
            <div className="form-col">
              <label className="form-label">Primary Host / Contact Name</label>
              <input
                className="form-input"
                placeholder="e.g. Rajesh Kulkarni"
                value={form.primaryContactName}
                onChange={(e) => setForm((f) => ({ ...f, primaryContactName: e.target.value }))}
              />
            </div>
            <div className="details-grid">
              <div className="form-col">
                <label className="form-label">Primary Contact Phone</label>
                <input
                  className="form-input"
                  placeholder="+91 98XXXXXXXX"
                  value={form.primaryContactPhone}
                  onChange={(e) => setForm((f) => ({ ...f, primaryContactPhone: e.target.value }))}
                />
              </div>
              <div className="form-col">
                <label className="form-label">Primary Contact Email</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="family@example.com"
                  value={form.primaryContactEmail}
                  onChange={(e) => setForm((f) => ({ ...f, primaryContactEmail: e.target.value }))}
                />
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // Handle Delete Confirmation
  async function handleDeleteConfirm() {
    if (!deletingWedding) return;
    setErrorMsg("");
    setStatusMsg("");

    try {
      const res = await fetch(`${API_BASE}/weddings/${deletingWedding.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to delete wedding");
      }

      setDeletingWedding(null);
      setStatusMsg("Wedding removed from portfolio.");
      await Promise.all([loadWeddings(token, selectedTenantId), loadAuditLogs(token, selectedTenantId)]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete error");
    }
  }

  async function openAssignmentModal(w: Wedding) {
    setAssigningWedding(w);
    setLoadingAssignments(true);
    setErrorMsg("");
    try {
      const [assignRes, membersRes] = await Promise.all([
        fetch(`${API_BASE}/weddings/${w.id}/assignments`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_BASE}/tenants/${w.tenantId}/members`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      const assignData = await assignRes.json();
      const membersData = await membersRes.json();
      if (!assignRes.ok) throw new Error(assignData.message || "Failed to load assignments");
      if (!membersRes.ok) throw new Error(membersData.message || "Failed to load members");

      const membersList: TenantMemberOption[] = membersData.members || [];
      setAssignments(assignData.assignments || []);
      setTenantMembers(membersList);
      const coordinatorOpt = membersList.find((m) => m.role === "COORDINATOR") || membersList[0];
      setAssignUserId(coordinatorOpt?.userId || "");
      setAssignCanMessage(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load coordinator assignments");
    } finally {
      setLoadingAssignments(false);
    }
  }

  async function handleAssignCoordinator(e: React.FormEvent) {
    e.preventDefault();
    if (!assigningWedding || !assignUserId) return;
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch(`${API_BASE}/weddings/${assigningWedding.id}/assignments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ userId: assignUserId, canMessage: assignCanMessage }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Assignment failed");
      setStatusMsg(data.message || "Coordinator assigned");
      await openAssignmentModal(assigningWedding);
      await loadWeddings(token, selectedTenantId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Assignment error");
    }
  }

  async function handleRemoveAssignment(userId: string) {
    if (!assigningWedding) return;
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch(
        `${API_BASE}/weddings/${assigningWedding.id}/assignments/${userId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Remove failed");
      setStatusMsg(data.message || "Assignment removed");
      await openAssignmentModal(assigningWedding);
      await loadWeddings(token, selectedTenantId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Remove error");
    }
  }

  return (
    <AppLayout
      activeNav="Weddings"
      tenants={tenants}
      selectedTenantId={selectedTenantId}
      setSelectedTenantId={setSelectedTenantId}
      weddingsCount={weddings.length}
      handleLogout={handleLogout}
      loadWeddings={loadWeddings}
      loadAuditLogs={loadAuditLogs}
      token={token}
      isPlatformAdmin={isPlatformAdmin}
      pageTitle="Weddings Management"
      breadcrumb="Operations / Weddings"
    >
      <main className="weddings-page-content">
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
        <div className="weddings-header-bar">
          <div className="weddings-header-left">
            <nav className="weddings-breadcrumb" aria-label="Breadcrumb">
              <span className="breadcrumb-link" onClick={() => navigate("/dashboard")}>Dashboard</span>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-current">Weddings Management</span>
            </nav>
            <h1 className="weddings-page-title">Wedding Celebrations Directory</h1>
            <p className="weddings-page-subtitle">
              Manage client portfolios, wedding timelines, couples, and celebration statuses.
            </p>
          </div>

          {canManageWeddings && (
            <button
              type="button"
              className="create-wedding-btn"
              onClick={() => setShowCreateModal(true)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>+ Create Wedding</span>
            </button>
          )}
        </div>

        {/* Quick Metrics Strip */}
        <div className="weddings-metrics-strip">
          <div className="metric-strip-card">
            <div className="metric-strip-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="12" r="5" />
                <circle cx="15" cy="12" r="5" />
              </svg>
            </div>
            <div className="metric-strip-info">
              <span className="metric-strip-label">Total Portfolio</span>
              <span className="metric-strip-value">{totalCount}</span>
            </div>
          </div>

          <div className="metric-strip-card">
            <div className="metric-strip-icon" style={{ color: "#D48806", background: "rgba(212, 136, 6, 0.12)" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </div>
            <div className="metric-strip-info">
              <span className="metric-strip-label">In Planning</span>
              <span className="metric-strip-value">{planningCount}</span>
            </div>
          </div>

          <div className="metric-strip-card">
            <div className="metric-strip-icon" style={{ color: "#389E0D", background: "rgba(56, 158, 13, 0.12)" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <div className="metric-strip-info">
              <span className="metric-strip-label">Active Invites &amp; RSVP</span>
              <span className="metric-strip-value">{confirmedCount}</span>
            </div>
          </div>

          <div className="metric-strip-card">
            <div className="metric-strip-icon" style={{ color: "#722ED1", background: "rgba(114, 46, 209, 0.12)" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="7" />
                <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
              </svg>
            </div>
            <div className="metric-strip-info">
              <span className="metric-strip-label">Completed</span>
              <span className="metric-strip-value">{completedCount}</span>
            </div>
          </div>
        </div>

        {/* Search & Filters Toolbar */}
        <div className="weddings-toolbar-card">
          <div className="toolbar-left-filters">
            <div className="search-box-large">
              <span className="search-box-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
              <input
                type="text"
                className="search-input-large"
                placeholder="Search by wedding title, bride, groom, or slug..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Status Filter Segmented Buttons */}
            <div className="status-filter-pills" role="tablist">
              {[{ value: "ALL", label: "All Celebrations" }, ...WEDDING_LIFECYCLE_STAGES].map((st) => (
                <button
                  key={st.value}
                  type="button"
                  className={`filter-pill-btn ${statusFilter === st.value ? "active" : ""}`}
                  onClick={() => setStatusFilter(st.value)}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Weddings Table Card */}
        <div className="weddings-table-card">
          <div className="table-header-meta">
            <span className="results-count-text">
              Showing <strong>{filteredWeddings.length}</strong> of {weddings.length} registered weddings
            </span>
          </div>

          {filteredWeddings.length === 0 ? (
            <div className="empty-weddings-state">
              <div className="empty-state-crest">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="12" r="5" />
                  <circle cx="15" cy="12" r="5" />
                </svg>
              </div>
              <h4 className="empty-title">No Weddings Found</h4>
              <p className="empty-desc">
                {searchQuery || statusFilter !== "ALL"
                  ? "No celebrations match your current search or filter criteria."
                  : canManageWeddings
                    ? "Start curating by creating your first wedding celebration above."
                    : "No weddings have been assigned to you yet."}
              </p>
              {canManageWeddings && (
                <button
                  type="button"
                  className="btn-primary"
                  style={{ marginTop: 12 }}
                  onClick={() => setShowCreateModal(true)}
                >
                  + Create Wedding
                </button>
              )}
            </div>
          ) : (
            <div className="table-responsive-wrapper">
              <table className="weddings-main-table">
                <thead>
                  <tr>
                    <th>Wedding Celebration &amp; Couple</th>
                    <th>Wedding Date</th>
                    <th>Status</th>
                    <th>Privacy</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWeddings.map((w) => {
                    const bride = w.brideName || "Bride";
                    const groom = w.groomName || "Groom";
                    const initials = `${groom.charAt(0)}&${bride.charAt(0)}`;
                    const formattedDate = w.weddingDate
                      ? new Date(w.weddingDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "TBD";

                    return (
                      <tr key={w.id}>
                        <td>
                          <div className="couple-cell">
                            <div className="couple-avatar">{initials}</div>
                            <div className="couple-text">
                              <span
                                className="wedding-title-link"
                                style={{ cursor: "pointer" }}
                                onClick={() => openViewModal(w)}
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
                            <span>{formattedDate}</span>
                          </div>
                        </td>
                        <td>
                          <span className={`status-pill status-${w.status}`}>
                            {getWeddingStatusLabel(w.status)}
                          </span>
                        </td>
                        <td>
                          <span className="privacy-badge">{w.privacyMode || "PUBLIC"}</span>
                        </td>
                        <td>
                          <div className="action-buttons-group">
                            {/* View Details Action */}
                            <button
                              type="button"
                              className="action-btn action-btn-view"
                              onClick={() => openViewModal(w)}
                              title="View full wedding details & status history"
                            >
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                <circle cx="12" cy="12" r="3" />
                              </svg>
                              <span>View</span>
                            </button>

                            {/* Edit, Coordinators & Delete Actions (OWNER / SUPER_ADMIN only) */}
                            {canManageWeddings && (
                              <>
                                <button
                                  type="button"
                                  className="action-btn action-btn-view"
                                  onClick={() => openAssignmentModal(w)}
                                  title="Assign coordinators to this wedding"
                                >
                                  <span>Team</span>
                                </button>

                                <button
                                  type="button"
                                  className="action-btn action-btn-edit"
                                  onClick={() => openEditModal(w)}
                                  title="Edit celebration details"
                                >
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                                  </svg>
                                  <span>Edit</span>
                                </button>

                                <select
                                  className="status-dropdown-select"
                                  value={w.status}
                                  onChange={(e) => handleInlineStatusChange(w.id, e.target.value)}
                                  title="Quick lifecycle status change"
                                >
                                  {WEDDING_LIFECYCLE_STAGES.map((stage) => (
                                    <option key={stage.value} value={stage.value}>
                                      {stage.label}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  type="button"
                                  className="action-btn action-btn-delete"
                                  onClick={() => setDeletingWedding(w)}
                                  title="Delete wedding"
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
        </div>
      </main>

      {/* ================= MODAL: CREATE WEDDING ================= */}
      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <div className="modal-crest-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </div>
                <div>
                  <h3 className="modal-title">Create New Wedding Celebration</h3>
                  <div className="modal-subtitle">Register a luxury couple &amp; reserve calendar date</div>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setShowCreateModal(false)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                {renderProfileFormSections(createForm, setCreateForm, false)}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  + Create Celebration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: VIEW DETAILS & LIFECYCLE AUDIT LOGS ================= */}
      {viewingWedding && (
        <div className="modal-backdrop" onClick={() => setViewingWedding(null)}>
          <div className="modal-dialog modal-dialog-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <div className="modal-crest-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="9" cy="12" r="5" />
                    <circle cx="15" cy="12" r="5" />
                  </svg>
                </div>
                <div>
                  <h3 className="modal-title">{viewingWedding.title}</h3>
                  <div className="modal-subtitle">
                    Slug: {viewingWedding.slug} • Theme: {viewingWedding.theme || "ROYAL_MARATHI"}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setViewingWedding(null)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="modal-body" style={{ display: "grid", gap: "1rem", maxHeight: "70vh", overflowY: "auto" }}>
              <div className="details-grid">
                <div className="detail-item">
                  <span className="detail-label">Bride</span>
                  <span className="detail-value">{viewingWedding.brideName || "Not specified"}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Groom</span>
                  <span className="detail-value">{viewingWedding.groomName || "Not specified"}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Wedding Dates</span>
                  <span className="detail-value">
                    {viewingWedding.weddingDate
                      ? new Date(viewingWedding.weddingDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "TBD"}
                    {viewingWedding.weddingEndDate
                      ? ` — ${new Date(viewingWedding.weddingEndDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}`
                      : ""}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Lifecycle Status</span>
                  <div>
                    <span className={`status-pill status-${viewingWedding.status}`}>
                      {getWeddingStatusLabel(viewingWedding.status)}
                    </span>
                  </div>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Venue</span>
                  <span className="detail-value">
                    {viewingWedding.venueName || "Not specified"}
                    {viewingWedding.venueAddress ? ` (${viewingWedding.venueAddress})` : ""}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Primary Contact</span>
                  <span className="detail-value">
                    {[viewingWedding.primaryContactName, viewingWedding.primaryContactPhone, viewingWedding.primaryContactEmail]
                      .filter(Boolean)
                      .join(" • ") || "Not specified"}
                  </span>
                </div>
                <div className="detail-item detail-item-full">
                  <span className="detail-label">Public Portal Link</span>
                  <span className="detail-value" style={{ color: "var(--gold-dark)", wordBreak: "break-all" }}>
                    <a
                      href={`/v/${viewingWedding.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: "inherit", fontWeight: 600 }}
                    >
                      /v/{viewingWedding.slug}
                    </a>
                  </span>
                </div>
              </div>

              {canManageWeddings && (
                <form
                  onSubmit={handleLifecycleTransition}
                  style={{
                    background: "#FAF6EE",
                    border: "1px solid rgba(197, 160, 89, 0.35)",
                    borderRadius: 10,
                    padding: "0.85rem",
                    display: "grid",
                    gap: "0.6rem",
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 13 }}>
                    Update Wedding Lifecycle Stage (Audit Recorded)
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr auto", gap: "0.5rem" }}>
                    <select
                      className="form-input"
                      value={transitionStatus}
                      onChange={(e) => setTransitionStatus(e.target.value)}
                    >
                      {WEDDING_LIFECYCLE_STAGES.map((stage) => (
                        <option key={stage.value} value={stage.value}>
                          {stage.label}
                        </option>
                      ))}
                    </select>
                    <input
                      className="form-input"
                      placeholder="Optional transition note..."
                      value={transitionNote}
                      onChange={(e) => setTransitionNote(e.target.value)}
                    />
                    <button type="submit" className="btn-primary" disabled={savingTransition}>
                      {savingTransition ? "Saving..." : "Record Stage"}
                    </button>
                  </div>
                </form>
              )}

              <div>
                <div style={{ fontWeight: 600, fontSize: 13, marginBottom: "0.45rem" }}>
                  Lifecycle &amp; Profile Audit History ({weddingAuditLogs.length})
                </div>
                {loadingAuditHistory ? (
                  <p style={{ fontSize: 13 }}>Loading audit history...</p>
                ) : weddingAuditLogs.length === 0 ? (
                  <p style={{ fontSize: 13, color: "#6E5A4F" }}>No lifecycle events recorded yet.</p>
                ) : (
                  <div style={{ display: "grid", gap: "0.45rem" }}>
                    {weddingAuditLogs.map((log) => (
                      <div
                        key={log.id}
                        style={{
                          padding: "0.5rem 0.75rem",
                          borderRadius: 8,
                          background: "#FFFDF9",
                          border: "1px solid rgba(197, 160, 89, 0.25)",
                          fontSize: 12.5,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}>
                          <span>
                            {log.action}
                            {log.fromStatus || log.toStatus
                              ? `: ${log.fromStatus ? `${getWeddingStatusLabel(log.fromStatus)} → ` : ""}${
                                  log.toStatus ? getWeddingStatusLabel(log.toStatus) : ""
                                }`
                              : ""}
                          </span>
                          <span style={{ color: "#7C675A", fontWeight: 400 }}>
                            {new Date(log.createdAt).toLocaleString()}
                          </span>
                        </div>
                        {log.note && (
                          <div style={{ color: "#4A0E1C", marginTop: 2 }}>Note: {log.note}</div>
                        )}
                        <div style={{ color: "#6E5A4F", marginTop: 2 }}>
                          Changed by: {log.actor?.fullName || log.actor?.email || "System"}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setViewingWedding(null)}
              >
                Close
              </button>
              {canManageWeddings && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    const target = viewingWedding;
                    setViewingWedding(null);
                    openEditModal(target);
                  }}
                >
                  ✏️ Edit Full Profile
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT WEDDING ================= */}
      {editingWedding && (
        <div className="modal-backdrop" onClick={() => setEditingWedding(null)}>
          <div className="modal-dialog modal-dialog-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <div className="modal-crest-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </div>
                <div>
                  <h3 className="modal-title">Edit Wedding Profile</h3>
                  <div className="modal-subtitle">Update couple details, slug, theme, contact, and lifecycle status</div>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setEditingWedding(null)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                {renderProfileFormSections(editForm, setEditForm, true, editingWedding.id)}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setEditingWedding(null)}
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
      {deletingWedding && (
        <div className="modal-backdrop" onClick={() => setDeletingWedding(null)}>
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
                  <h3 className="modal-title">Delete Wedding Celebration</h3>
                  <div className="modal-subtitle">Permanent action warning</div>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setDeletingWedding(null)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="modal-body">
              <p style={{ fontSize: 14, color: "var(--plum-text)", lineHeight: 1.5 }}>
                Are you sure you want to permanently delete{" "}
                <strong>&ldquo;{deletingWedding.title}&rdquo;</strong>?
              </p>
              <p style={{ fontSize: 13, color: "#CF1322", background: "#FFF1F0", padding: "10px 14px", borderRadius: 8, border: "1px solid #FFA39E" }}>
                ⚠️ This will remove all celebration itineraries, guest rosters, and RSVP data associated with this wedding.
              </p>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setDeletingWedding(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={handleDeleteConfirm}
              >
                Yes, Delete Wedding
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: COORDINATOR ASSIGNMENTS ================= */}
      {assigningWedding && (
        <div className="modal-backdrop" onClick={() => setAssigningWedding(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Wedding Coordinators: {assigningWedding.title}</h3>
                <p className="modal-subtitle">
                  Explicitly grant Coordinators access to this wedding and messaging permissions.
                </p>
              </div>
              <button className="modal-close-btn" onClick={() => setAssigningWedding(null)}>
                &times;
              </button>
            </div>

            <div className="modal-body" style={{ display: "grid", gap: "1rem" }}>
              <form onSubmit={handleAssignCoordinator} style={{ display: "grid", gap: "0.75rem" }}>
                <div className="form-group">
                  <label className="form-label">Select Team Member</label>
                  <select
                    className="form-input"
                    value={assignUserId}
                    onChange={(e) => setAssignUserId(e.target.value)}
                    required
                  >
                    {tenantMembers.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.fullName} ({m.role}) — {m.email}
                      </option>
                    ))}
                  </select>
                </div>

                <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={assignCanMessage}
                    onChange={(e) => setAssignCanMessage(e.target.checked)}
                  />
                  <span>Allow sending Invitation Campaigns for this wedding</span>
                </label>

                <button type="submit" className="btn-primary" disabled={!assignUserId || loadingAssignments}>
                  Assign Coordinator
                </button>
              </form>

              <div style={{ borderTop: "1px solid rgba(197, 160, 89, 0.25)", paddingTop: "0.75rem" }}>
                <div style={{ fontWeight: 600, marginBottom: "0.5rem", fontSize: 13 }}>
                  Assigned Coordinators ({assignments.length})
                </div>
                {loadingAssignments ? (
                  <p style={{ fontSize: 13 }}>Loading assignments...</p>
                ) : assignments.length === 0 ? (
                  <p style={{ fontSize: 13, color: "#7C675A" }}>
                    No coordinators explicitly assigned yet.
                  </p>
                ) : (
                  <div style={{ display: "grid", gap: "0.5rem" }}>
                    {assignments.map((a) => (
                      <div
                        key={a.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "0.55rem 0.75rem",
                          borderRadius: 8,
                          background: "#FAF6EE",
                          border: "1px solid rgba(197, 160, 89, 0.3)",
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{a.user.fullName}</div>
                          <div style={{ fontSize: 12, color: "#6E5A4F" }}>
                            {a.user.email} • {a.canMessage ? "Can message guests" : "Read/Roster only"}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="action-btn action-btn-delete"
                          onClick={() => handleRemoveAssignment(a.userId)}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};

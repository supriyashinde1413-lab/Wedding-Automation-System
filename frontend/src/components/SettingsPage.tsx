import React, { useEffect, useState } from "react";
import { AppLayout } from "./AppLayout";
import type { TenantInfo, Wedding, AuditLog } from "./Dashboard";
import "./SettingsPage.css";

const API_BASE = "http://localhost:4000";

export type TeamRole = "OWNER" | "COORDINATOR" | "SUPER_ADMIN";

export interface TeamMember {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  role: TeamRole;
  status: "ACTIVE" | "INVITED";
  avatarBg: string;
}

interface MeTenantDetail extends TenantInfo {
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

interface SettingsLocalPrefs {
  jobTitle?: string;
  language?: string;
  timezone?: string;
  twoFactorEnabled?: boolean;
  notifyRsvpEmail?: boolean;
  notifyDailyDigest?: boolean;
  notifyItineraryUpdate?: boolean;
  notifyVipWhatsapp?: boolean;
  notifyDietaryAlerts?: boolean;
  notifySound?: boolean;
  notifyBrowserPush?: boolean;
}

interface SettingsPageProps {
  tenants: TenantInfo[];
  selectedTenantId: string;
  setSelectedTenantId: (id: string) => void;
  weddings: Wedding[];
  logs: AuditLog[];
  token: string;
  loadWeddings: (token: string, tenantId: string) => Promise<void>;
  loadAuditLogs: (token: string, tenantId: string) => Promise<void>;
  onWorkspaceRefresh?: () => Promise<void>;
  handleLogout: () => void;
  statusMsg: string;
  setStatusMsg: (msg: string) => void;
  errorMsg: string;
  setErrorMsg: (msg: string) => void;
}

function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
  return initials || "US";
}

function getAvatarBg(role: TeamRole): string {
  if (role === "OWNER") {
    return "linear-gradient(135deg, #2A0D26 0%, #4A154B 100%)";
  }
  if (role === "SUPER_ADMIN") {
    return "linear-gradient(135deg, #1D4ED8 0%, #3B82F6 100%)";
  }
  return "linear-gradient(135deg, #059669 0%, #10B981 100%)";
}

function readLocalPrefs(userId: string): SettingsLocalPrefs {
  if (!userId) return {};
  try {
    const raw = localStorage.getItem(`aura_settings_prefs_${userId}`);
    return raw ? (JSON.parse(raw) as SettingsLocalPrefs) : {};
  } catch {
    return {};
  }
}

function writeLocalPrefs(userId: string, patch: SettingsLocalPrefs) {
  if (!userId) return;
  try {
    const existing = readLocalPrefs(userId);
    localStorage.setItem(`aura_settings_prefs_${userId}`, JSON.stringify({ ...existing, ...patch }));
  } catch {
    // ignore storage errors
  }
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  tenants,
  selectedTenantId,
  setSelectedTenantId,
  weddings,
  token,
  loadWeddings,
  loadAuditLogs,
  onWorkspaceRefresh,
  handleLogout,
  statusMsg,
  setStatusMsg,
  errorMsg,
  setErrorMsg,
}) => {
  // Navigation Section Tab
  const [activeTab, setActiveTab] = useState<"profile" | "organization" | "security" | "notifications">("profile");

  // Loaded Identity State
  const [currentUserId, setCurrentUserId] = useState("");
  const [meTenants, setMeTenants] = useState<MeTenantDetail[]>([]);
  const [loadedMeToken, setLoadedMeToken] = useState("");
  const [loadedTeamKey, setLoadedTeamKey] = useState("");

  // Profile Form State
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [jobTitle, setJobTitle] = useState("Managing Director & Lead Wedding Curator");
  const [language, setLanguage] = useState("en-IN");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [avatarInitials, setAvatarInitials] = useState("US");

  // Profile Saved Snapshot
  const [savedProfile, setSavedProfile] = useState({
    fullName: "",
    email: "",
    phone: "",
    jobTitle: "Managing Director & Lead Wedding Curator",
    language: "en-IN",
    timezone: "Asia/Kolkata",
  });

  // Organization Form State
  const resolvedTenantList = meTenants.length > 0 ? meTenants : (tenants as MeTenantDetail[]);
  const activeTenant = resolvedTenantList.find((t) => t.id === selectedTenantId) || resolvedTenantList[0];
  const activeTenantId = activeTenant?.id || selectedTenantId || "";
  const activeRole: TeamRole = (activeTenant?.role as TeamRole) || "COORDINATOR";
  const canManageOrgAndTeam = activeRole === "OWNER" || activeRole === "SUPER_ADMIN";

  const [orgName, setOrgName] = useState(() => activeTenant?.name || "");
  const [orgSlug, setOrgSlug] = useState(() => activeTenant?.slug || "");
  const [orgEmail, setOrgEmail] = useState("");
  const [orgPhone, setOrgPhone] = useState("");
  const [orgAddress, setOrgAddress] = useState("");
  const [orgLogoUrl, setOrgLogoUrl] = useState("");
  const [orgWebsiteUrl, setOrgWebsiteUrl] = useState("");
  const [orgBrandTagline, setOrgBrandTagline] = useState("");
  const [orgPrimaryColor, setOrgPrimaryColor] = useState("#4A0E1C");
  const [orgAccentColor, setOrgAccentColor] = useState("#C59B27");
  const [orgBrandFont, setOrgBrandFont] = useState("Playfair Display");
  const [tier] = useState("Enterprise SaaS Tier • Multi-Tenant Enabled");

  // Security Form State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);

  // Notification Preferences State
  const [notifyRsvpEmail, setNotifyRsvpEmail] = useState(true);
  const [notifyDailyDigest, setNotifyDailyDigest] = useState(true);
  const [notifyItineraryUpdate, setNotifyItineraryUpdate] = useState(true);
  const [notifyVipWhatsapp, setNotifyVipWhatsapp] = useState(true);
  const [notifyDietaryAlerts, setNotifyDietaryAlerts] = useState(true);
  const [notifySound, setNotifySound] = useState(false);
  const [notifyBrowserPush, setNotifyBrowserPush] = useState(true);

  // Team Members State
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [invitePhone, setInvitePhone] = useState("");
  const [invitePassword, setInvitePassword] = useState("");
  const [inviteRole, setInviteRole] = useState<TeamRole>("COORDINATOR");

  // Request States
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingOrg, setIsSavingOrg] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [removingUserId, setRemovingUserId] = useState<string | null>(null);

  const isLoadingProfile = Boolean(token) && loadedMeToken !== token;
  const isLoadingTeam = Boolean(token && activeTenantId) && loadedTeamKey !== `${token}:${activeTenantId}`;

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();

    fetch(`${API_BASE}/me`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Failed to load profile");
        }
        return data;
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        const u = data.user;
        const loadedTenants: MeTenantDetail[] = data.tenants || [];
        const prefs = readLocalPrefs(u.id);

        const resolvedFullName = u.fullName || "";
        const resolvedEmail = u.email || "";
        const resolvedPhone = u.phone || "";
        const resolvedJobTitle = prefs.jobTitle || "Managing Director & Lead Wedding Curator";
        const resolvedLanguage = prefs.language || "en-IN";
        const resolvedTimezone = prefs.timezone || "Asia/Kolkata";

        setCurrentUserId(u.id);
        setMeTenants(loadedTenants);
        setFullName(resolvedFullName);
        setEmail(resolvedEmail);
        setPhone(resolvedPhone);
        setJobTitle(resolvedJobTitle);
        setLanguage(resolvedLanguage);
        setTimezone(resolvedTimezone);
        setAvatarInitials(getInitials(resolvedFullName));
        setSavedProfile({
          fullName: resolvedFullName,
          email: resolvedEmail,
          phone: resolvedPhone,
          jobTitle: resolvedJobTitle,
          language: resolvedLanguage,
          timezone: resolvedTimezone,
        });

        if (prefs.twoFactorEnabled !== undefined) setTwoFactorEnabled(prefs.twoFactorEnabled);
        if (prefs.notifyRsvpEmail !== undefined) setNotifyRsvpEmail(prefs.notifyRsvpEmail);
        if (prefs.notifyDailyDigest !== undefined) setNotifyDailyDigest(prefs.notifyDailyDigest);
        if (prefs.notifyItineraryUpdate !== undefined) setNotifyItineraryUpdate(prefs.notifyItineraryUpdate);
        if (prefs.notifyVipWhatsapp !== undefined) setNotifyVipWhatsapp(prefs.notifyVipWhatsapp);
        if (prefs.notifyDietaryAlerts !== undefined) setNotifyDietaryAlerts(prefs.notifyDietaryAlerts);
        if (prefs.notifySound !== undefined) setNotifySound(prefs.notifySound);
        if (prefs.notifyBrowserPush !== undefined) setNotifyBrowserPush(prefs.notifyBrowserPush);

        const matchedTenant =
          loadedTenants.find((t) => t.id === selectedTenantId) || loadedTenants[0];
        if (matchedTenant) {
          setOrgName(matchedTenant.name || "");
          setOrgSlug(matchedTenant.slug || "");
          setOrgEmail(matchedTenant.contactEmail || resolvedEmail || "");
          setOrgPhone(matchedTenant.contactPhone || "");
          setOrgLogoUrl(matchedTenant.logoUrl || "");
          setOrgWebsiteUrl(matchedTenant.websiteUrl || "");
          setOrgBrandTagline(matchedTenant.brandTagline || "");
          setOrgPrimaryColor(matchedTenant.brandPrimaryColor || "#4A0E1C");
          setOrgAccentColor(matchedTenant.brandAccentColor || "#C59B27");
          setOrgBrandFont(matchedTenant.brandFont || "Playfair Display");
          try {
            setOrgAddress(
              matchedTenant.address ||
                localStorage.getItem(`aura_org_addr_${matchedTenant.id}`) ||
                ""
            );
          } catch {
            setOrgAddress(matchedTenant.address || "");
          }
        }

        setLoadedMeToken(token);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setErrorMsg(err instanceof Error ? err.message : "Failed to load account settings");
        setLoadedMeToken(token);
      });

    return () => controller.abort();
  }, [token, selectedTenantId, setErrorMsg]);

  useEffect(() => {
    if (!token || !activeTenantId || !canManageOrgAndTeam) return;
    const controller = new AbortController();
    const scopeKey = `${token}:${activeTenantId}`;

    fetch(`${API_BASE}/tenants/${encodeURIComponent(activeTenantId)}/members`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Failed to load team members");
        }
        return data;
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        const rows = Array.isArray(data.members) ? data.members : [];
        setTeamMembers(
          rows.map(
            (m: {
              id: string;
              userId: string;
              fullName?: string;
              email: string;
              phone?: string | null;
              role: TeamRole;
              isActive?: boolean;
            }) => ({
              id: m.id,
              userId: m.userId,
              name: m.fullName || m.email.split("@")[0],
              email: m.email,
              phone: m.phone || "—",
              role: m.role,
              status: m.isActive === false ? "INVITED" : "ACTIVE",
              avatarBg: getAvatarBg(m.role),
            })
          )
        );
        setLoadedTeamKey(scopeKey);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setErrorMsg(err instanceof Error ? err.message : "Failed to load team members");
        setLoadedTeamKey(scopeKey);
      });

    return () => controller.abort();
  }, [token, activeTenantId, canManageOrgAndTeam, setErrorMsg]);

  async function reloadMembers(targetTenantId: string) {
    if (!token || !targetTenantId) return;
    const res = await fetch(`${API_BASE}/tenants/${encodeURIComponent(targetTenantId)}/members`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.members)) {
      setTeamMembers(
        data.members.map(
          (m: {
            id: string;
            userId: string;
            fullName?: string;
            email: string;
            phone?: string | null;
            role: TeamRole;
            isActive?: boolean;
          }) => ({
            id: m.id,
            userId: m.userId,
            name: m.fullName || m.email.split("@")[0],
            email: m.email,
            phone: m.phone || "—",
            role: m.role,
            status: m.isActive === false ? "INVITED" : "ACTIVE",
            avatarBg: getAvatarBg(m.role),
          })
        )
      );
    }
  }

  // Save Handlers
  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    if (!fullName.trim() || !email.trim()) {
      setErrorMsg("Full name and email address are required.");
      return;
    }

    setIsSavingProfile(true);
    try {
      const res = await fetch(`${API_BASE}/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          tenantId: activeTenantId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update profile");
      }

      const updated = data.user;
      const updatedName = updated.fullName || fullName.trim();
      const updatedEmail = updated.email || email.trim();
      const updatedPhone = updated.phone || "";

      setFullName(updatedName);
      setEmail(updatedEmail);
      setPhone(updatedPhone);
      setAvatarInitials(getInitials(updatedName));
      setSavedProfile({
        fullName: updatedName,
        email: updatedEmail,
        phone: updatedPhone,
        jobTitle,
        language,
        timezone,
      });

      writeLocalPrefs(updated.id || currentUserId, { jobTitle, language, timezone });
      if (activeTenantId) {
        await Promise.all([reloadMembers(activeTenantId), loadAuditLogs(token, activeTenantId)]);
      }
      await onWorkspaceRefresh?.();
      setStatusMsg(data.message || "Account profile details updated successfully.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleSaveOrganization(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    if (!activeTenantId) {
      setErrorMsg("No active organization selected.");
      return;
    }
    if (!orgName.trim() || !orgEmail.trim()) {
      setErrorMsg("Organization name and email are required.");
      return;
    }

    setIsSavingOrg(true);
    try {
      const res = await fetch(`${API_BASE}/tenants/${encodeURIComponent(activeTenantId)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: orgName.trim(),
          contactEmail: orgEmail.trim(),
          contactPhone: orgPhone.trim(),
          address: orgAddress.trim(),
          logoUrl: orgLogoUrl.trim(),
          websiteUrl: orgWebsiteUrl.trim(),
          brandTagline: orgBrandTagline.trim(),
          brandPrimaryColor: orgPrimaryColor.trim(),
          brandAccentColor: orgAccentColor.trim(),
          brandFont: orgBrandFont.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update organization settings");
      }

      if (data.tenant) {
        setOrgName(data.tenant.name || orgName.trim());
        setOrgSlug(data.tenant.slug || orgSlug);
        setOrgEmail(data.tenant.contactEmail || orgEmail.trim());
        setOrgPhone(data.tenant.contactPhone || "");
        setOrgAddress(data.tenant.address || "");
        setOrgLogoUrl(data.tenant.logoUrl || "");
        setOrgWebsiteUrl(data.tenant.websiteUrl || "");
        setOrgBrandTagline(data.tenant.brandTagline || "");
        setOrgPrimaryColor(data.tenant.brandPrimaryColor || "#4A0E1C");
        setOrgAccentColor(data.tenant.brandAccentColor || "#C59B27");
        setOrgBrandFont(data.tenant.brandFont || "Playfair Display");
        setMeTenants((prev) =>
          prev.map((t) => (t.id === activeTenantId ? { ...t, ...data.tenant } : t))
        );
      }

      await loadAuditLogs(token, activeTenantId);
      await onWorkspaceRefresh?.();
      setStatusMsg(data.message || `Organization profile "${orgName.trim()}" saved successfully.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save organization details");
    } finally {
      setIsSavingOrg(false);
    }
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    if (!currentPassword) {
      setErrorMsg("Please enter your current password.");
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setErrorMsg("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and confirmation do not match.");
      return;
    }

    setIsSavingPassword(true);
    try {
      const res = await fetch(`${API_BASE}/me/password`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          tenantId: activeTenantId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update password");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      if (activeTenantId) {
        await loadAuditLogs(token, activeTenantId);
      }
      setStatusMsg(data.message || "Security credentials updated! Your new password is now active.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update password");
    } finally {
      setIsSavingPassword(false);
    }
  }

  function handleSaveNotifications(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    writeLocalPrefs(currentUserId, {
      notifyRsvpEmail,
      notifyDailyDigest,
      notifyItineraryUpdate,
      notifyVipWhatsapp,
      notifyDietaryAlerts,
      notifySound,
      notifyBrowserPush,
    });
    setStatusMsg("Automated notification preferences and dispatch channels updated.");
  }

  async function handleInviteMember(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    if (!activeTenantId) {
      setErrorMsg("No active organization selected.");
      return;
    }
    if (!inviteName.trim() || !inviteEmail.trim()) {
      setErrorMsg("Team member name and email are required.");
      return;
    }
    if (invitePassword && invitePassword.length < 8) {
      setErrorMsg("Temporary password must be at least 8 characters when provided.");
      return;
    }

    setIsInviting(true);
    try {
      const res = await fetch(`${API_BASE}/tenants/${encodeURIComponent(activeTenantId)}/members`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: inviteName.trim(),
          email: inviteEmail.trim(),
          phone: invitePhone.trim(),
          role: inviteRole,
          password: invitePassword.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to invite team member");
      }

      await Promise.all([reloadMembers(activeTenantId), loadAuditLogs(token, activeTenantId)]);
      setStatusMsg(data.message || `Team invitation sent to ${inviteEmail.trim()} with role ${inviteRole}.`);
      setShowInviteModal(false);
      setInviteName("");
      setInviteEmail("");
      setInvitePhone("");
      setInvitePassword("");
      setInviteRole("COORDINATOR");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to invite team member");
    } finally {
      setIsInviting(false);
    }
  }

  async function handleRemoveMember(member: TeamMember) {
    setErrorMsg("");
    setStatusMsg("");

    if (!activeTenantId) return;
    if (member.userId === currentUserId) {
      setErrorMsg("Cannot remove your own active account from the workspace.");
      return;
    }

    setRemovingUserId(member.userId);
    try {
      const res = await fetch(
        `${API_BASE}/tenants/${encodeURIComponent(activeTenantId)}/members/${encodeURIComponent(member.userId)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to remove team member");
      }

      setTeamMembers((prev) => prev.filter((m) => m.userId !== member.userId));
      await loadAuditLogs(token, activeTenantId);
      setStatusMsg(data.message || `Team member "${member.name}" was removed from the organization.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to remove team member");
    } finally {
      setRemovingUserId(null);
    }
  }

  async function handleRoleChangeMember(member: TeamMember, nextRole: TeamRole) {
    setErrorMsg("");
    setStatusMsg("");
    if (!activeTenantId || member.role === nextRole) return;
    try {
      const res = await fetch(
        `${API_BASE}/tenants/${encodeURIComponent(activeTenantId)}/members/${encodeURIComponent(member.userId)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ role: nextRole }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update role");
      }
      setTeamMembers((prev) =>
        prev.map((m) => (m.userId === member.userId ? { ...m, role: nextRole } : m))
      );
      await loadAuditLogs(token, activeTenantId);
      setStatusMsg(data.message || `Updated ${member.name}'s role to ${nextRole}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update role");
    }
  }

  return (
    <AppLayout
      activeNav="Settings"
      tenants={tenants}
      selectedTenantId={selectedTenantId}
      setSelectedTenantId={setSelectedTenantId}
      weddingsCount={weddings.length}
      handleLogout={handleLogout}
      loadWeddings={loadWeddings}
      loadAuditLogs={loadAuditLogs}
      token={token}
      isPlatformAdmin={activeRole === "SUPER_ADMIN"}
      pageTitle="Settings & Profile"
      breadcrumb="Dashboard / Settings"
    >
      <div className="settings-page-container">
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
        <div className="settings-header-bar">
          <div>
            <h1 className="settings-title">Settings & Organization Profile</h1>
            <p className="settings-subtitle">
              Manage your personal credentials, wedding enterprise organization, security, and notification preferences.
            </p>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="settings-tabs-bar">
          <button
            type="button"
            className={`settings-tab-btn ${activeTab === "profile" ? "active" : ""}`}
            onClick={() => setActiveTab("profile")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>Profile & Account</span>
          </button>

          {canManageOrgAndTeam && (
            <button
              type="button"
              className={`settings-tab-btn ${activeTab === "organization" ? "active" : ""}`}
              onClick={() => setActiveTab("organization")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
              </svg>
              <span>Organization & Team</span>
            </button>
          )}

          <button
            type="button"
            className={`settings-tab-btn ${activeTab === "security" ? "active" : ""}`}
            onClick={() => setActiveTab("security")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span>Security & Password</span>
          </button>

          <button
            type="button"
            className={`settings-tab-btn ${activeTab === "notifications" ? "active" : ""}`}
            onClick={() => setActiveTab("notifications")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span>Notification Preferences</span>
          </button>
        </div>

        {/* ================= TAB 1: PROFILE & ACCOUNT ================= */}
        {activeTab === "profile" && (
          <div className="settings-section-card">
            {/* Profile Avatar Card */}
            <div className="profile-identity-card">
              <div className="avatar-preview-box">
                <div className="avatar-crest">{avatarInitials}</div>
                <div className="avatar-meta">
                  <h3 className="avatar-user-name">
                    {isLoadingProfile ? "Loading profile..." : fullName || "Account Member"}
                  </h3>
                  <p className="avatar-user-email">{email || "—"}</p>
                  <div className="avatar-role-pill">
                    {activeRole === "SUPER_ADMIN"
                      ? "Super Admin • Verified"
                      : activeRole === "COORDINATOR"
                      ? "Coordinator • Verified"
                      : "Organization Owner • Verified"}
                  </div>
                </div>
              </div>
              <div className="avatar-actions">
                <button
                  type="button"
                  className="btn-change-avatar"
                  onClick={() => setStatusMsg("Avatar updated to royal crest monogram.")}
                >
                  Change Profile Monogram
                </button>
              </div>
            </div>

            {/* Editable Profile Form */}
            <form onSubmit={handleSaveProfile} className="settings-form">
              <div className="form-card-title">
                <h3>Personal Information</h3>
                <p>Update your contact details and dashboard preferences</p>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">
                    Full Name <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">
                    Email Address <span className="req">*</span>
                  </label>
                  <input
                    type="email"
                    className="form-control"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">Direct Phone Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Executive Job Title</label>
                  <input
                    type="text"
                    className="form-control"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">Preferred Platform Language</label>
                  <select
                    className="form-control"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    <option value="en-IN">English (India)</option>
                    <option value="en-GB">English (UK)</option>
                    <option value="mr-IN">मराठी (Marathi)</option>
                    <option value="hi-IN">हिन्दी (Hindi)</option>
                  </select>
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Operational Timezone</label>
                  <select
                    className="form-control"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST - UTC+05:30)</option>
                    <option value="Asia/Dubai">Asia/Dubai (GST - UTC+04:00)</option>
                    <option value="Europe/London">Europe/London (GMT - UTC+00:00)</option>
                    <option value="America/New_York">America/New_York (EST - UTC-05:00)</option>
                  </select>
                </div>
              </div>

              <div className="form-actions-footer">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => {
                    setFullName(savedProfile.fullName);
                    setEmail(savedProfile.email);
                    setPhone(savedProfile.phone);
                    setJobTitle(savedProfile.jobTitle);
                    setLanguage(savedProfile.language);
                    setTimezone(savedProfile.timezone);
                    setAvatarInitials(getInitials(savedProfile.fullName));
                    setStatusMsg("Reset personal form to saved values.");
                  }}
                >
                  Cancel / Reset
                </button>
                <button type="submit" className="btn-save" disabled={isSavingProfile || isLoadingProfile}>
                  {isSavingProfile ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ================= TAB 2: ORGANIZATION & TEAM ================= */}
        {activeTab === "organization" && (
          <div className="settings-section-card">
            {/* Organization Metadata Form */}
            <form onSubmit={handleSaveOrganization} className="settings-form">
              <div className="form-card-title">
                <h3>Wedding Enterprise Organization</h3>
                <p>Company branding, business contacts, and multi-tenant credentials</p>
              </div>

              <div className="form-row">
                <div className="form-group flex-2">
                  <label className="form-label">
                    Organization Name <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Unique Tenant Slug</label>
                  <input
                    type="text"
                    className="form-control"
                    value={orgSlug}
                    disabled
                  />
                  <span className="form-hint">Unique identifier for tenant isolation</span>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">
                    Business Concierge Email <span className="req">*</span>
                  </label>
                  <input
                    type="email"
                    className="form-control"
                    value={orgEmail}
                    onChange={(e) => setOrgEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Business Contact Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={orgPhone}
                    onChange={(e) => setOrgPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Headquarters Office Address</label>
                <input
                  type="text"
                  className="form-control"
                  value={orgAddress}
                  onChange={(e) => setOrgAddress(e.target.value)}
                />
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">Workspace Logo URL</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://.../logo.png"
                    value={orgLogoUrl}
                    onChange={(e) => setOrgLogoUrl(e.target.value)}
                  />
                </div>
                <div className="form-group flex-1">
                  <label className="form-label">Agency Website URL</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://your-agency.com"
                    value={orgWebsiteUrl}
                    onChange={(e) => setOrgWebsiteUrl(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Brand Tagline</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Curating Royal Maharashtrian Celebrations"
                  value={orgBrandTagline}
                  onChange={(e) => setOrgBrandTagline(e.target.value)}
                />
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">Primary Brand Color</label>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <input
                      type="color"
                      value={orgPrimaryColor}
                      onChange={(e) => setOrgPrimaryColor(e.target.value)}
                      style={{ width: 42, height: 38, border: "none", background: "none", cursor: "pointer" }}
                    />
                    <input
                      type="text"
                      className="form-control"
                      value={orgPrimaryColor}
                      onChange={(e) => setOrgPrimaryColor(e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-group flex-1">
                  <label className="form-label">Accent Color</label>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <input
                      type="color"
                      value={orgAccentColor}
                      onChange={(e) => setOrgAccentColor(e.target.value)}
                      style={{ width: 42, height: 38, border: "none", background: "none", cursor: "pointer" }}
                    />
                    <input
                      type="text"
                      className="form-control"
                      value={orgAccentColor}
                      onChange={(e) => setOrgAccentColor(e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-group flex-1">
                  <label className="form-label">Display Typography Font</label>
                  <select
                    className="form-control"
                    value={orgBrandFont}
                    onChange={(e) => setOrgBrandFont(e.target.value)}
                  >
                    <option value="Playfair Display">Playfair Display</option>
                    <option value="Cormorant Garamond">Cormorant Garamond</option>
                    <option value="Noto Serif Devanagari">Noto Serif Devanagari</option>
                    <option value="Inter">Inter</option>
                  </select>
                </div>
              </div>

              <div className="org-tier-highlight">
                <div className="tier-icon">💎</div>
                <div>
                  <div className="tier-name">Subscription: {tier}</div>
                  <div className="tier-sub">Unlimited wedding projects, RSVP tracking, and automated digital invitation broadcasts</div>
                </div>
              </div>

              <div className="form-actions-footer">
                <button
                  type="submit"
                  className="btn-save"
                  disabled={isSavingOrg || !canManageOrgAndTeam}
                  title={
                    canManageOrgAndTeam
                      ? "Save organization details"
                      : "Only Owners or Super Admins can edit organization details"
                  }
                >
                  {isSavingOrg ? "Saving..." : "Save Organization"}
                </button>
              </div>
            </form>

            {/* Team Members Roster */}
            <div className="team-roster-section">
              <div className="team-header-row">
                <div>
                  <h3 className="team-section-title">Team Members & Role Access</h3>
                  <p className="team-section-subtitle">
                    Authorized wedding planners, coordinators, and administrators in this workspace
                  </p>
                </div>
                {canManageOrgAndTeam && (
                  <button
                    type="button"
                    className="btn-invite-member"
                    onClick={() => setShowInviteModal(true)}
                  >
                    + Invite Team Member
                  </button>
                )}
              </div>

              <div className="team-table-wrapper">
                <table className="team-table">
                  <thead>
                    <tr>
                      <th>Team Member</th>
                      <th>Direct Contact</th>
                      <th>Assigned Role</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingTeam ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: "center", padding: "24px", color: "#6B7280" }}>
                          Loading team members...
                        </td>
                      </tr>
                    ) : teamMembers.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: "center", padding: "24px", color: "#6B7280" }}>
                          No team members found for this organization yet.
                        </td>
                      </tr>
                    ) : (
                      teamMembers.map((m) => {
                        const initials = getInitials(m.name);
                        const isSelf = m.userId === currentUserId;
                        const ownerCount = teamMembers.filter(
                          (member) => member.role === "OWNER" || member.role === "SUPER_ADMIN"
                        ).length;
                        const isLastOwner =
                          (m.role === "OWNER" || m.role === "SUPER_ADMIN") && ownerCount <= 1;
                        return (
                          <tr key={m.id}>
                            <td>
                              <div className="member-cell">
                                <div className="member-avatar" style={{ background: m.avatarBg }}>
                                  {initials}
                                </div>
                                <div className="member-name-box">
                                  <span className="member-name">
                                    {m.name} {isSelf ? "(You)" : ""}
                                  </span>
                                  <span className="member-email">{m.email}</span>
                                </div>
                              </div>
                            </td>

                            <td>
                              <span className="member-phone">{m.phone}</span>
                            </td>

                            <td>
                              {canManageOrgAndTeam && !isSelf && !isLastOwner ? (
                                <select
                                  className="form-control"
                                  style={{ padding: "4px 8px", fontSize: 12, width: "auto" }}
                                  value={m.role}
                                  onChange={(e) =>
                                    handleRoleChangeMember(m, e.target.value as TeamRole)
                                  }
                                  title="Assign tenant role"
                                >
                                  <option value="COORDINATOR">Coordinator</option>
                                  <option value="OWNER">Owner</option>
                                  {activeRole === "SUPER_ADMIN" && (
                                    <option value="SUPER_ADMIN">Super Admin</option>
                                  )}
                                </select>
                              ) : (
                                <span className={`role-badge role-${m.role.toLowerCase()}`}>
                                  {m.role === "OWNER" && "👑 Owner"}
                                  {m.role === "COORDINATOR" && "🌿 Coordinator"}
                                  {m.role === "SUPER_ADMIN" && "⚡ Super Admin"}
                                </span>
                              )}
                            </td>

                            <td>
                              <span className="member-status-active">
                                {m.status === "ACTIVE" ? "● Active" : "○ Pending"}
                              </span>
                            </td>

                            <td style={{ textAlign: "right" }}>
                              {canManageOrgAndTeam && !isSelf && !isLastOwner ? (
                                <button
                                  type="button"
                                  className="btn-remove-member"
                                  disabled={removingUserId === m.userId}
                                  onClick={() => handleRemoveMember(m)}
                                  title="Remove team member"
                                >
                                  {removingUserId === m.userId ? "Removing..." : "Remove"}
                                </button>
                              ) : (
                                <span className="owner-locked-tag">
                                  {isSelf ? "You" : isLastOwner ? "Primary" : "Read Only"}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: SECURITY & PASSWORD ================= */}
        {activeTab === "security" && (
          <div className="settings-section-card">
            <form onSubmit={handleUpdatePassword} className="settings-form">
              <div className="form-card-title">
                <h3>Authentication & Security</h3>
                <p>Safeguard your wedding enterprise with robust password controls and multi-factor auth</p>
              </div>

              <div className="form-group max-w-480">
                <label className="form-label">
                  Current Password <span className="req">*</span>
                </label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>

              <div className="form-row max-w-720">
                <div className="form-group flex-1">
                  <label className="form-label">
                    New Password <span className="req">*</span>
                  </label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Minimum 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">
                    Confirm New Password <span className="req">*</span>
                  </label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Re-type new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="security-notice-box">
                <div className="notice-icon">🛡️</div>
                <div className="notice-text">
                  <strong>Password Requirements:</strong> Must contain at least 8 characters with a combination of uppercase letters, numbers, and symbols.
                </div>
              </div>

              {/* 2FA Toggle */}
              <div className="security-2fa-card">
                <div className="two-fa-info">
                  <div className="two-fa-title">Two-Factor Authentication (2FA)</div>
                  <div className="two-fa-desc">
                    Require a verification code from your authenticator app (Google Authenticator, Authy) upon sign-in.
                  </div>
                </div>
                <label className="switch-toggle" title="Toggle 2FA">
                  <input
                    type="checkbox"
                    checked={twoFactorEnabled}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setTwoFactorEnabled(checked);
                      writeLocalPrefs(currentUserId, { twoFactorEnabled: checked });
                      setStatusMsg(
                        checked
                          ? "Two-Factor Authentication enabled."
                          : "Two-Factor Authentication disabled."
                      );
                    }}
                  />
                  <span className="slider round" />
                </label>
              </div>

              <div className="form-actions-footer">
                <button type="submit" className="btn-save" disabled={isSavingPassword}>
                  {isSavingPassword ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ================= TAB 4: NOTIFICATIONS ================= */}
        {activeTab === "notifications" && (
          <div className="settings-section-card">
            <form onSubmit={handleSaveNotifications} className="settings-form">
              <div className="form-card-title">
                <h3>Automated Notification Preferences</h3>
                <p>Configure which wedding milestones, guest responses, and alerts are dispatched to your team</p>
              </div>

              {/* Group 1: Email Notifications */}
              <div className="notif-category-box">
                <h4 className="notif-category-title">✉️ Email Notifications</h4>
                <div className="notif-items-list">
                  <div className="notif-item">
                    <div className="notif-details">
                      <span className="notif-label">New Guest RSVP Confirmations</span>
                      <span className="notif-sub">Receive instant email whenever a guest accepts or declines an invitation</span>
                    </div>
                    <label className="switch-toggle">
                      <input
                        type="checkbox"
                        checked={notifyRsvpEmail}
                        onChange={(e) => setNotifyRsvpEmail(e.target.checked)}
                      />
                      <span className="slider round" />
                    </label>
                  </div>

                  <div className="notif-item">
                    <div className="notif-details">
                      <span className="notif-label">Daily Operations & Timeline Digest</span>
                      <span className="notif-sub">Morning summary of celebrations, pending tasks, and catering headcounts</span>
                    </div>
                    <label className="switch-toggle">
                      <input
                        type="checkbox"
                        checked={notifyDailyDigest}
                        onChange={(e) => setNotifyDailyDigest(e.target.checked)}
                      />
                      <span className="slider round" />
                    </label>
                  </div>

                  <div className="notif-item">
                    <div className="notif-details">
                      <span className="notif-label">Ceremony Timeline & Venue Updates</span>
                      <span className="notif-sub">Alerts when coordinators adjust start/end times or venue locations</span>
                    </div>
                    <label className="switch-toggle">
                      <input
                        type="checkbox"
                        checked={notifyItineraryUpdate}
                        onChange={(e) => setNotifyItineraryUpdate(e.target.checked)}
                      />
                      <span className="slider round" />
                    </label>
                  </div>
                </div>
              </div>

              {/* Group 2: WhatsApp & SMS Alerts */}
              <div className="notif-category-box">
                <h4 className="notif-category-title">💬 WhatsApp & SMS High-Priority Alerts</h4>
                <div className="notif-items-list">
                  <div className="notif-item">
                    <div className="notif-details">
                      <span className="notif-label">VIP Guest Arrivals & Check-in Alerts</span>
                      <span className="notif-sub">Instant WhatsApp dispatch when VIP family members confirm arrival</span>
                    </div>
                    <label className="switch-toggle">
                      <input
                        type="checkbox"
                        checked={notifyVipWhatsapp}
                        onChange={(e) => setNotifyVipWhatsapp(e.target.checked)}
                      />
                      <span className="slider round" />
                    </label>
                  </div>

                  <div className="notif-item">
                    <div className="notif-details">
                      <span className="notif-label">Urgent Dietary & Medical Allergy Notifications</span>
                      <span className="notif-sub">Real-time alerts directly to the head catering chef for severe food allergies</span>
                    </div>
                    <label className="switch-toggle">
                      <input
                        type="checkbox"
                        checked={notifyDietaryAlerts}
                        onChange={(e) => setNotifyDietaryAlerts(e.target.checked)}
                      />
                      <span className="slider round" />
                    </label>
                  </div>
                </div>
              </div>

              {/* Group 3: App & Push Notifications */}
              <div className="notif-category-box">
                <h4 className="notif-category-title">🔔 Dashboard & Audio Preferences</h4>
                <div className="notif-items-list">
                  <div className="notif-item">
                    <div className="notif-details">
                      <span className="notif-label">Browser Push Notifications</span>
                      <span className="notif-sub">Show desktop push popups while working in the AURA workspace</span>
                    </div>
                    <label className="switch-toggle">
                      <input
                        type="checkbox"
                        checked={notifyBrowserPush}
                        onChange={(e) => setNotifyBrowserPush(e.target.checked)}
                      />
                      <span className="slider round" />
                    </label>
                  </div>

                  <div className="notif-item">
                    <div className="notif-details">
                      <span className="notif-label">Subtle Audio Alerts for Live RSVPs</span>
                      <span className="notif-sub">Play a soft chime when live RSVP responses land in the manifest</span>
                    </div>
                    <label className="switch-toggle">
                      <input
                        type="checkbox"
                        checked={notifySound}
                        onChange={(e) => setNotifySound(e.target.checked)}
                      />
                      <span className="slider round" />
                    </label>
                  </div>
                </div>
              </div>

              <div className="form-actions-footer">
                <button type="submit" className="btn-save">
                  Save Notification Preferences
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* ================= INVITE TEAM MEMBER MODAL ================= */}
      {showInviteModal && (
        <div className="modal-backdrop" onClick={() => setShowInviteModal(false)}>
          <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Invite Team Member</h3>
                <p className="modal-subtitle">Add a coordinator or administrator to this wedding workspace</p>
              </div>
              <button className="modal-close-btn" onClick={() => setShowInviteModal(false)}>×</button>
            </div>

            <form onSubmit={handleInviteMember} className="modal-form">
              <div className="form-row">
                <div className="form-group flex-2">
                  <label className="form-label">
                    Full Name <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Ananya Deshpande"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">
                    Role Privilege <span className="req">*</span>
                  </label>
                  <select
                    className="form-control"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as TeamRole)}
                    required
                  >
                    <option value="COORDINATOR">🌿 Coordinator (Events & RSVPs)</option>
                    {activeRole === "SUPER_ADMIN" && (
                      <option value="SUPER_ADMIN">⚡ Super Admin (Full Suite Access)</option>
                    )}
                    <option value="OWNER">👑 Owner (Enterprise Manager)</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label className="form-label">
                    Work Email <span className="req">*</span>
                  </label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="colleague@royalweddings.in"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group flex-1">
                  <label className="form-label">Direct Phone</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="+91 98220 00000"
                    value={invitePhone}
                    onChange={(e) => setInvitePhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Initial Login Password (Optional)</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Min. 8 characters (leave blank to auto-generate)"
                  value={invitePassword}
                  onChange={(e) => setInvitePassword(e.target.value)}
                />
              </div>

              <div className="role-description-card">
                <div className="role-desc-header">Role Privileges:</div>
                {inviteRole === "COORDINATOR" && (
                  <p className="role-desc-text">
                    Coordinators can manage weddings, guests, ceremonial timeline milestones, and update RSVPs. They cannot delete the organization or alter enterprise billing.
                  </p>
                )}
                {inviteRole === "SUPER_ADMIN" && (
                  <p className="role-desc-text">
                    Super Admins possess comprehensive administrative access across all client weddings, audit logs, team management, and workspace settings.
                  </p>
                )}
                {inviteRole === "OWNER" && (
                  <p className="role-desc-text">
                    Enterprise Owners maintain full structural ownership, team provisioning, organization profile, and security controls.
                  </p>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={() => setShowInviteModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-modal-submit" disabled={isInviting}>
                  {isInviting ? "Sending Invitation..." : "Send Invitation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
};

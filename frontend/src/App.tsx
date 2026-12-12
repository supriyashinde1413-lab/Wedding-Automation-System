import { useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { LoginPage } from "./components/LoginPage";
import { Dashboard, type TenantInfo, type Wedding, type AuditLog } from "./components/Dashboard";
import { WeddingsPage } from "./components/WeddingsPage";
import { GuestsPage } from "./components/GuestsPage";
import { EventsPage } from "./components/EventsPage";
import { InvitationsPage } from "./components/InvitationsPage";
import { RsvpPage } from "./components/RsvpPage";
import { SettingsPage } from "./components/SettingsPage";
import { SuperAdminPage } from "./components/SuperAdminPage";
import { PublicWeddingHome } from "./components/PublicWeddingHome";
import { API_BASE } from "./config";
import { useLanguage } from "./i18n/useLanguage";

export interface AssignedWeddingPermission {
  weddingId: string;
  tenantId: string;
  canMessage: boolean;
}

export function App() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const isLoggingOutRef = useRef(false);
  const [token, setToken] = useState<string>(() => localStorage.getItem("ws_token") || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [tenantName, setTenantName] = useState("");
  const [isRegister, setIsRegister] = useState(false);

  const [tenants, setTenants] = useState<TenantInfo[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState("");
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);
  const [assignedWeddings, setAssignedWeddings] = useState<AssignedWeddingPermission[]>([]);
  const [weddings, setWeddings] = useState<Wedding[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);

  const [title, setTitle] = useState("");
  const [brideName, setBrideName] = useState("");
  const [groomName, setGroomName] = useState("");
  const [weddingDate, setWeddingDate] = useState("2026-12-15");

  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  async function loadWorkspace(activeToken: string, preferredTenantId?: string) {
    setErrorMsg("");
    try {
      const meRes = await fetch(`${API_BASE}/me`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      const meData = await meRes.json();
      if (!meRes.ok) {
        if (meRes.status === 401) {
          localStorage.removeItem("ws_token");
          setToken("");
          setTenants([]);
          setSelectedTenantId("");
          setIsPlatformAdmin(false);
          setAssignedWeddings([]);
          setWeddings([]);
          setLogs([]);
        }
        throw new Error(meData.message || "Profile load error");
      }

      const userTenants: TenantInfo[] = meData.tenants || [];
      const superFlag = Boolean(meData.user?.isPlatformAdmin);
      setTenants(userTenants);
      setIsPlatformAdmin(superFlag);
      setAssignedWeddings(meData.assignedWeddings || []);

      const tId = preferredTenantId || selectedTenantId || userTenants[0]?.id || "";
      setSelectedTenantId(tId);

      const resolvedTenant = userTenants.find((t) => t.id === tId) || userTenants[0];
      const resolvedRole = superFlag ? "SUPER_ADMIN" : resolvedTenant?.role || "COORDINATOR";

      if (tId) {
        if (resolvedRole === "OWNER" || resolvedRole === "SUPER_ADMIN") {
          await Promise.all([loadWeddings(activeToken, tId), loadAuditLogs(activeToken, tId)]);
        } else {
          setLogs([]);
          await loadWeddings(activeToken, tId);
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load workspace");
    }
  }

  async function loadWeddings(activeToken: string, tId: string) {
    const res = await fetch(`${API_BASE}/weddings?tenantId=${encodeURIComponent(tId)}`, {
      headers: { Authorization: `Bearer ${activeToken}` },
    });
    const data = await res.json();
    if (res.ok) {
      setWeddings(data.weddings || []);
    }
  }

  async function loadAuditLogs(activeToken: string, tId: string) {
    const res = await fetch(`${API_BASE}/audit-logs?tenantId=${encodeURIComponent(tId)}`, {
      headers: { Authorization: `Bearer ${activeToken}` },
    });
    const data = await res.json();
    if (res.ok) {
      setLogs(data.logs || []);
    }
  }

  useEffect(() => {
    if (token) {
      loadWorkspace(token);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    const endpoint = isRegister ? "/auth/register" : "/auth/login";
    const payload = isRegister
      ? { email, password, fullName, tenantName }
      : { email, password };

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || t.auth.authFailedFallback);
      }

      localStorage.setItem("ws_token", data.token);
      setToken(data.token);
      setPassword("");
      setStatusMsg(data.message || t.auth.authSuccessFallback);
      navigate("/dashboard");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.auth.authErrorFallback);
    }
  }

  async function handleCreateWedding(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTenantId || !title.trim()) return;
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
          title,
          brideName,
          groomName,
          weddingDate,
          privacyMode: "PUBLIC",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || t.dashboard.weddingCreateFailedFallback);
      }

      setTitle("");
      setBrideName("");
      setGroomName("");
      setStatusMsg(data.message || t.dashboard.weddingCreatedFallback);
      await Promise.all([loadWeddings(token, selectedTenantId), loadAuditLogs(token, selectedTenantId)]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.dashboard.weddingCreateFailedFallback);
    }
  }

  async function handleStatusChange(weddingId: string, newStatus: string) {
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
        throw new Error(data.message || t.dashboard.weddingUpdateFailedFallback);
      }
      setStatusMsg(data.message || t.dashboard.weddingStatusUpdatedFallback);
      await Promise.all([loadWeddings(token, selectedTenantId), loadAuditLogs(token, selectedTenantId)]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.dashboard.weddingUpdateFailedFallback);
    }
  }

  async function handleDeleteWedding(weddingId: string) {
    setErrorMsg("");
    try {
      const res = await fetch(`${API_BASE}/weddings/${weddingId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || t.dashboard.weddingDeleteFailedFallback);
      }
      setStatusMsg(data.message || t.dashboard.weddingDeletedFallback);
      await Promise.all([loadWeddings(token, selectedTenantId), loadAuditLogs(token, selectedTenantId)]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.dashboard.weddingDeleteFailedFallback);
    }
  }

  async function handleLogout() {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;

    const activeToken = token || localStorage.getItem("ws_token") || "";
    try {
      if (activeToken) {
        await fetch(`${API_BASE}/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${activeToken}` },
        });
      }
    } catch {
      // Clear local session even if the backend logout request fails.
    } finally {
      localStorage.removeItem("ws_token");
      setToken("");
      setTenants([]);
      setSelectedTenantId("");
      setIsPlatformAdmin(false);
      setAssignedWeddings([]);
      setWeddings([]);
      setLogs([]);
      setStatusMsg("");
      setErrorMsg("");
      setPassword("");
      isLoggingOutRef.current = false;
      navigate("/login");
    }
  }

  const currentTenant = tenants.find((t) => t.id === selectedTenantId) || tenants[0];
  const activeRole = isPlatformAdmin ? "SUPER_ADMIN" : currentTenant?.role || "COORDINATOR";

  const loginComponent = (
    <LoginPage
      email={email}
      setEmail={setEmail}
      password={password}
      setPassword={setPassword}
      fullName={fullName}
      setFullName={setFullName}
      tenantName={tenantName}
      setTenantName={setTenantName}
      isRegister={isRegister}
      setIsRegister={setIsRegister}
      onSubmit={handleAuthSubmit}
      errorMsg={errorMsg}
      statusMsg={statusMsg}
    />
  );

  return (
    <Routes>
      {/* Public Wedding Website Homepage */}
      <Route
        path="/"
        element={<PublicWeddingHome weddings={weddings} token={token} />}
      />
      <Route
        path="/wedding"
        element={<PublicWeddingHome weddings={weddings} token={token} />}
      />
      <Route
        path="/wedding/:slug"
        element={<PublicWeddingHome weddings={weddings} token={token} />}
      />
      <Route
        path="/v/:slug"
        element={<PublicWeddingHome weddings={weddings} token={token} />}
      />

      {/* Login Route */}
      <Route
        path="/login"
        element={token ? <Navigate to="/dashboard" replace /> : loginComponent}
      />

      {/* Protected Dashboard Routes */}
      <Route
        path="/dashboard"
        element={
          token ? (
            <Dashboard
              tenants={tenants}
              selectedTenantId={selectedTenantId}
              setSelectedTenantId={setSelectedTenantId}
              weddings={weddings}
              logs={logs}
              title={title}
              setTitle={setTitle}
              brideName={brideName}
              setBrideName={setBrideName}
              groomName={groomName}
              setGroomName={setGroomName}
              weddingDate={weddingDate}
              setWeddingDate={setWeddingDate}
              handleCreateWedding={handleCreateWedding}
              handleStatusChange={handleStatusChange}
              handleDeleteWedding={handleDeleteWedding}
              handleLogout={handleLogout}
              loadWeddings={loadWeddings}
              loadAuditLogs={loadAuditLogs}
              token={token}
              activeRole={activeRole}
              isPlatformAdmin={isPlatformAdmin}
              statusMsg={statusMsg}
              setStatusMsg={setStatusMsg}
              errorMsg={errorMsg}
              setErrorMsg={setErrorMsg}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/weddings"
        element={
          token ? (
            <WeddingsPage
              tenants={tenants}
              selectedTenantId={selectedTenantId}
              setSelectedTenantId={setSelectedTenantId}
              weddings={weddings}
              logs={logs}
              token={token}
              activeRole={activeRole}
              isPlatformAdmin={isPlatformAdmin}
              loadWeddings={loadWeddings}
              loadAuditLogs={loadAuditLogs}
              handleLogout={handleLogout}
              statusMsg={statusMsg}
              setStatusMsg={setStatusMsg}
              errorMsg={errorMsg}
              setErrorMsg={setErrorMsg}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/guests"
        element={
          token ? (
            <GuestsPage
              tenants={tenants}
              selectedTenantId={selectedTenantId}
              setSelectedTenantId={setSelectedTenantId}
              weddings={weddings}
              logs={logs}
              token={token}
              activeRole={activeRole}
              isPlatformAdmin={isPlatformAdmin}
              loadWeddings={loadWeddings}
              loadAuditLogs={loadAuditLogs}
              handleLogout={handleLogout}
              statusMsg={statusMsg}
              setStatusMsg={setStatusMsg}
              errorMsg={errorMsg}
              setErrorMsg={setErrorMsg}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/events"
        element={
          token ? (
            <EventsPage
              tenants={tenants}
              selectedTenantId={selectedTenantId}
              setSelectedTenantId={setSelectedTenantId}
              weddings={weddings}
              logs={logs}
              token={token}
              activeRole={activeRole}
              isPlatformAdmin={isPlatformAdmin}
              loadWeddings={loadWeddings}
              loadAuditLogs={loadAuditLogs}
              handleLogout={handleLogout}
              statusMsg={statusMsg}
              setStatusMsg={setStatusMsg}
              errorMsg={errorMsg}
              setErrorMsg={setErrorMsg}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/invitations"
        element={
          token ? (
            <InvitationsPage
              tenants={tenants}
              selectedTenantId={selectedTenantId}
              setSelectedTenantId={setSelectedTenantId}
              weddings={weddings}
              logs={logs}
              token={token}
              activeRole={activeRole}
              isPlatformAdmin={isPlatformAdmin}
              assignedWeddings={assignedWeddings}
              loadWeddings={loadWeddings}
              loadAuditLogs={loadAuditLogs}
              handleLogout={handleLogout}
              statusMsg={statusMsg}
              setStatusMsg={setStatusMsg}
              errorMsg={errorMsg}
              setErrorMsg={setErrorMsg}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/rsvp"
        element={
          token ? (
            <RsvpPage
              tenants={tenants}
              selectedTenantId={selectedTenantId}
              setSelectedTenantId={setSelectedTenantId}
              weddings={weddings}
              logs={logs}
              token={token}
              activeRole={activeRole}
              isPlatformAdmin={isPlatformAdmin}
              loadWeddings={loadWeddings}
              loadAuditLogs={loadAuditLogs}
              handleLogout={handleLogout}
              statusMsg={statusMsg}
              setStatusMsg={setStatusMsg}
              errorMsg={errorMsg}
              setErrorMsg={setErrorMsg}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/settings"
        element={
          token ? (
            <SettingsPage
              tenants={tenants}
              selectedTenantId={selectedTenantId}
              setSelectedTenantId={setSelectedTenantId}
              weddings={weddings}
              logs={logs}
              token={token}
              activeRole={activeRole}
              isPlatformAdmin={isPlatformAdmin}
              loadWeddings={loadWeddings}
              loadAuditLogs={loadAuditLogs}
              onWorkspaceRefresh={() => loadWorkspace(token, selectedTenantId)}
              handleLogout={handleLogout}
              statusMsg={statusMsg}
              setStatusMsg={setStatusMsg}
              errorMsg={errorMsg}
              setErrorMsg={setErrorMsg}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/admin"
        element={
          token ? (
            isPlatformAdmin || activeRole === "SUPER_ADMIN" ? (
              <SuperAdminPage
                tenants={tenants}
                selectedTenantId={selectedTenantId}
                setSelectedTenantId={setSelectedTenantId}
                weddingsCount={weddings.length}
                token={token}
                isPlatformAdmin={isPlatformAdmin}
                loadWeddings={loadWeddings}
                loadAuditLogs={loadAuditLogs}
                onWorkspaceRefresh={() => loadWorkspace(token, selectedTenantId)}
                handleLogout={handleLogout}
                statusMsg={statusMsg}
                setStatusMsg={setStatusMsg}
                errorMsg={errorMsg}
                setErrorMsg={setErrorMsg}
              />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
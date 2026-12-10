import React, { useState } from "react";
import "./LoginPage.css";

interface LoginPageProps {
  email: string;
  setEmail: (val: string) => void;
  password: string;
  setPassword: (val: string) => void;
  fullName: string;
  setFullName: (val: string) => void;
  tenantName: string;
  setTenantName: (val: string) => void;
  isRegister: boolean;
  setIsRegister: React.Dispatch<React.SetStateAction<boolean>>;
  onSubmit: (e: React.FormEvent) => void;
  errorMsg: string;
  statusMsg: string;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  email,
  setEmail,
  password,
  setPassword,
  fullName,
  setFullName,
  tenantName,
  setTenantName,
  isRegister,
  setIsRegister,
  onSubmit,
  errorMsg,
  statusMsg,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  return (
    <div className="login-viewport">
      {/* ================= LEFT SIDE: WEDDING VISUAL & WELCOME ================= */}
      <section className="login-hero">
        {/* Brand Crest & Title */}
        <div className="hero-brand">
          <div className="brand-crest" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {/* Interlocking Rings Emblem */}
              <circle cx="9" cy="12" r="5" />
              <circle cx="15" cy="12" r="5" />
              <path d="M12 4.5 L12.8 6.5 L15 7.2 L13.2 8.8 L13.8 11 L12 9.8 L10.2 11 L10.8 8.8 L9 7.2 L11.2 6.5 Z" fill="#DFC27E" stroke="none" />
            </svg>
          </div>
          <div className="brand-text-wrap">
            <span className="brand-title">AURA</span>
            <span className="brand-sub">Wedding Management OS</span>
          </div>
        </div>

        {/* Hero Narrative Content */}
        <div className="hero-body">
          <div className="hero-pill">
            <span>✦ Bespoke Multi-Tenant SaaS</span>
          </div>
          <h1 className="hero-heading">
            Where Timeless Romance Meets <em>Precision</em> Orchestration.
          </h1>
          <p className="hero-description">
            The premier multi-tenant management platform built for luxury wedding planners,
            curators, and coordinators to deliver unforgettable celebrations with complete confidence.
          </p>
        </div>

        {/* Hero Bottom Testimonial / Stats Card */}
        <div className="hero-footer">
          <div className="hero-card">
            <div className="card-stars">★ ★ ★ ★ ★</div>
            <p className="card-quote">
              &ldquo;Aura streamlined our high-profile destination weddings across Lake Como and Provence. The tenant isolation and elegance are simply unmatched.&rdquo;
            </p>
            <div className="card-author-row">
              <span className="card-author">Genevieve &amp; Co. Luxury Events</span>
              <div className="card-metrics">
                <span>✦ 10,000+ Celebrations</span>
                <span>• 99.9% Uptime</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= RIGHT SIDE: PREMIUM LOGIN FORM ================= */}
      <main className="login-form-panel">
        <div className="form-container">
          {/* Header */}
          <div className="form-header">
            <div className="form-portal-badge">
              Enterprise Access Portal
            </div>
            <h2 className="form-title">
              {isRegister ? "Register Organization" : "Welcome Back"}
            </h2>
            <p className="form-subtitle">
              {isRegister
                ? "Provision a dedicated tenant workspace for your event management team."
                : "Enter your credentials to access your luxury wedding dashboard."}
            </p>
          </div>

          {/* Segmented Mode Switcher */}
          <div className="auth-segmented-switch" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              className={`auth-tab-btn ${!isRegister ? "active" : ""}`}
              onClick={() => setIsRegister(false)}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <polyline points="10 17 15 12 10 7" />
                <line x1="15" y1="12" x2="3" y2="12" />
              </svg>
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              className={`auth-tab-btn ${isRegister ? "active" : ""}`}
              onClick={() => setIsRegister(true)}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="8.5" cy="7" r="4" />
                <line x1="20" y1="8" x2="20" y2="14" />
                <line x1="23" y1="11" x2="17" y2="11" />
              </svg>
              Register Tenant
            </button>
          </div>

          {/* Alert Messages */}
          {errorMsg && (
            <div className="auth-alert auth-alert-error" role="alert">
              <span className="alert-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </span>
              <span>{errorMsg}</span>
            </div>
          )}

          {statusMsg && (
            <div className="auth-alert auth-alert-success" role="status">
              <span className="alert-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </span>
              <span>{statusMsg}</span>
            </div>
          )}

          {/* Authentication Form */}
          <form className="auth-form" onSubmit={onSubmit}>
            {isRegister && (
              <>
                <div className="form-field-group">
                  <label className="field-label" htmlFor="fullName">Full Name</label>
                  <div className="field-input-wrapper">
                    <span className="field-icon">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </span>
                    <input
                      id="fullName"
                      type="text"
                      className="field-input"
                      placeholder="e.g. Julianne Vance"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-field-group">
                  <label className="field-label" htmlFor="tenantName">Organization / Tenant Name</label>
                  <div className="field-input-wrapper">
                    <span className="field-icon">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
                        <path d="M9 22v-4h6v4" />
                        <path d="M8 6h.01" />
                        <path d="M16 6h.01" />
                        <path d="M8 10h.01" />
                        <path d="M16 10h.01" />
                        <path d="M8 14h.01" />
                        <path d="M16 14h.01" />
                      </svg>
                    </span>
                    <input
                      id="tenantName"
                      type="text"
                      className="field-input"
                      placeholder="e.g. Vance &amp; Co. Luxury Events"
                      value={tenantName}
                      onChange={(e) => setTenantName(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </>
            )}

            {/* Email Field */}
            <div className="form-field-group">
              <label className="field-label" htmlFor="email">Corporate Email</label>
              <div className="field-input-wrapper">
                <span className="field-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                </span>
                <input
                  id="email"
                  type="email"
                  className="field-input"
                  placeholder="name@organization.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password Field with Toggle */}
            <div className="form-field-group">
              <label className="field-label" htmlFor="password">Password</label>
              <div className="field-input-wrapper">
                <span className="field-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="field-input"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete={isRegister ? "new-password" : "current-password"}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  title={showPassword ? "Hide password" : "Show password"}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Options Row: Remember Me & Forgot Password */}
            <div className="form-options-row">
              <label className="remember-label">
                <input
                  type="checkbox"
                  className="remember-checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember this device
              </label>

              {!isRegister && (
                <button
                  type="button"
                  className="forgot-link"
                  onClick={() => alert("Password reset assistance has been sent to your administrator.")}
                >
                  Forgot password?
                </button>
              )}
            </div>

            {/* Submit Button */}
            <button type="submit" className="submit-btn">
              <span>{isRegister ? "Create Account & Provision Tenant" : "Sign In to Workspace"}</span>
              <svg className="btn-arrow-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </form>

          {/* Toggle Register/Login Link */}
          <div className="form-footer-switch">
            <span>
              {isRegister ? "Already part of an active tenant?" : "Need an organization workspace?"}
            </span>
            <button
              type="button"
              className="switch-mode-btn"
              onClick={() => setIsRegister((prev) => !prev)}
            >
              {isRegister ? "Sign in to existing account" : "Register a New Tenant"}
            </button>
          </div>

          {/* Corporate Footer & Security */}
          <footer className="form-corporate-footer">
            <div className="security-badge">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <span>Bank-Grade 256-Bit SSL • Isolated Multi-Tenant Architecture</span>
            </div>
            <p className="copyright-text">
              &copy; 2026 Aura Wedding SaaS Technologies Inc. All rights reserved.
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
};

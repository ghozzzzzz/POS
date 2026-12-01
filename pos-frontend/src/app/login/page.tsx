"use client";

import { useState, useEffect } from "react";
import { api } from "@/services/api";
import { useRouter } from "next/navigation";
import { jwtDecode } from "jwt-decode";
import Cookies from "js-cookie";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      setError("Email dan password wajib diisi");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await api.post("/auth/login", { email, password });
      const token = res.data.access_token;
      Cookies.set("access_token", token, { path: "/" });
      const decoded: any = jwtDecode(token);
      if (decoded.role === "admin") {
        router.push("/admin/dashboard");
      } else {
        router.push("/kasir/pos");
      }
    } catch (e: any) {
      setError(e?.response?.data?.message || "Email atau password salah");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleLogin();
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700;800&family=DM+Sans:wght@300;400;500;600&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        .login-root {
          min-height: 100vh;
          display: flex;
          font-family: 'DM Sans', sans-serif;
          background-color: #faf7f2;
          overflow: hidden;
          position: relative;
        }

        /* ── Left decorative panel ── */
        .login-panel {
          display: none;
          width: 52%;
          position: relative;
          background: #1a1108;
          overflow: hidden;
        }
        @media (min-width: 900px) {
          .login-panel { display: flex; flex-direction: column; justify-content: space-between; padding: 48px; }
        }

        .panel-bg {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(ellipse 80% 60% at 20% 80%, rgba(245,166,35,0.25) 0%, transparent 60%),
            radial-gradient(ellipse 60% 50% at 80% 10%, rgba(245,166,35,0.12) 0%, transparent 55%),
            #1a1108;
        }

        .panel-grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(245,166,35,0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(245,166,35,0.06) 1px, transparent 1px);
          background-size: 48px 48px;
        }

        .panel-content {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          height: 100%;
          justify-content: space-between;
        }

        .panel-logo {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .panel-logo-icon {
          width: 44px;
          height: 44px;
          background: #f5a623;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 32px rgba(245,166,35,0.5);
        }

        .panel-logo-text {
          font-family: 'Sora', sans-serif;
          font-size: 20px;
          font-weight: 700;
          color: #fff;
          letter-spacing: -0.3px;
        }

        .panel-hero {
          padding-bottom: 12px;
        }

        .panel-tagline {
          font-family: 'Sora', sans-serif;
          font-size: clamp(32px, 3.5vw, 48px);
          font-weight: 700;
          color: #fff;
          line-height: 1.15;
          letter-spacing: -1px;
          margin-bottom: 20px;
        }

        .panel-tagline span {
          color: #f5a623;
        }

        .panel-desc {
          font-size: 15px;
          color: rgba(255,255,255,0.45);
          line-height: 1.65;
          max-width: 360px;
        }

        .panel-stats {
          display: flex;
          gap: 32px;
          margin-top: 40px;
        }

        .stat-item {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .stat-number {
          font-family: 'Sora', sans-serif;
          font-size: 28px;
          font-weight: 700;
          color: #f5a623;
        }

        .stat-label {
          font-size: 12px;
          color: rgba(255,255,255,0.35);
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.8px;
        }

        .panel-footer {
          font-size: 12px;
          color: rgba(255,255,255,0.2);
          letter-spacing: 0.3px;
        }

        /* ── Floating orbs ── */
        .orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          animation: orb-float 8s ease-in-out infinite;
        }
        .orb-1 {
          width: 320px; height: 320px;
          background: rgba(245,166,35,0.12);
          top: -80px; right: -80px;
          animation-delay: 0s;
        }
        .orb-2 {
          width: 200px; height: 200px;
          background: rgba(245,166,35,0.08);
          bottom: 20%; left: -60px;
          animation-delay: 3s;
        }
        @keyframes orb-float {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-30px) scale(1.05); }
        }

        /* ── Right form area ── */
        .login-form-area {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px 24px;
          background: #faf7f2;
          position: relative;
        }

        /* Subtle texture */
        .login-form-area::before {
          content: '';
          position: absolute;
          inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23c8a86b' fill-opacity='0.04'%3E%3Ccircle cx='30' cy='30' r='1'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
          pointer-events: none;
        }

        .form-card {
          width: 100%;
          max-width: 420px;
          position: relative;
          z-index: 1;
          opacity: 0;
          transform: translateY(24px);
          animation: card-in 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.1s forwards;
        }
        @keyframes card-in {
          to { opacity: 1; transform: translateY(0); }
        }

        /* Mobile logo (shown only on mobile) */
        .mobile-logo {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 36px;
          justify-content: center;
        }
        @media (min-width: 900px) {
          .mobile-logo { display: none; }
        }

        .mobile-logo-icon {
          width: 40px; height: 40px;
          background: #f5a623;
          border-radius: 13px;
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 4px 20px rgba(245,166,35,0.35);
        }

        .mobile-logo-text {
          font-family: 'Sora', sans-serif;
          font-size: 18px;
          font-weight: 700;
          color: #1a1108;
        }

        .form-heading {
          font-family: 'Sora', sans-serif;
          font-size: 30px;
          font-weight: 700;
          color: #1a1108;
          letter-spacing: -0.8px;
          margin-bottom: 8px;
        }

        .form-subheading {
          font-size: 14px;
          color: #9a8c7a;
          margin-bottom: 36px;
          line-height: 1.5;
        }

        .field-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 18px;
        }

        .field-label {
          font-size: 13px;
          font-weight: 600;
          color: #4a3f32;
          letter-spacing: 0.2px;
        }

        .field-input-wrap {
          position: relative;
        }

        .field-input {
          width: 100%;
          padding: 13px 16px;
          padding-left: 44px;
          font-size: 15px;
          font-family: 'DM Sans', sans-serif;
          border: 1.5px solid #e8dfd2;
          border-radius: 14px;
          background: #fff;
          color: #1a1108;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
          -webkit-appearance: none;
        }

        .field-input::placeholder { color: #c4b8a8; }

        .field-input:focus {
          border-color: #f5a623;
          box-shadow: 0 0 0 4px rgba(245,166,35,0.12);
        }

        .field-icon {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: #c4b8a8;
          pointer-events: none;
          display: flex;
          align-items: center;
        }

        .field-input:focus ~ .field-icon { color: #f5a623; }

        .show-pass-btn {
          position: absolute;
          right: 14px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: #c4b8a8;
          display: flex;
          align-items: center;
          padding: 4px;
          transition: color 0.2s;
        }
        .show-pass-btn:hover { color: #f5a623; }

        .error-msg {
          background: #fff5f5;
          border: 1px solid #fecaca;
          color: #dc2626;
          border-radius: 12px;
          padding: 11px 14px;
          font-size: 13px;
          font-weight: 500;
          margin-bottom: 18px;
          display: flex;
          align-items: center;
          gap: 8px;
          animation: shake 0.3s ease;
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-6px); }
          75% { transform: translateX(6px); }
        }

        .login-btn {
          width: 100%;
          padding: 14px;
          background: #f5a623;
          color: #fff;
          font-family: 'Sora', sans-serif;
          font-size: 15px;
          font-weight: 600;
          border: none;
          border-radius: 14px;
          cursor: pointer;
          letter-spacing: 0.2px;
          transition: all 0.2s;
          margin-top: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          box-shadow: 0 4px 20px rgba(245,166,35,0.35);
          position: relative;
          overflow: hidden;
        }

        .login-btn::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(to bottom, rgba(255,255,255,0.12), transparent);
          pointer-events: none;
        }

        .login-btn:hover:not(:disabled) {
          background: #e8962a;
          transform: translateY(-1px);
          box-shadow: 0 6px 28px rgba(245,166,35,0.45);
        }

        .login-btn:active:not(:disabled) {
          transform: translateY(0);
        }

        .login-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .spinner {
          width: 18px; height: 18px;
          border: 2.5px solid rgba(255,255,255,0.4);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        .divider {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 24px 0 20px;
        }
        .divider-line {
          flex: 1;
          height: 1px;
          background: #e8dfd2;
        }
        .divider-text {
          font-size: 12px;
          color: #c4b8a8;
          font-weight: 500;
        }

        .hint-box {
          background: #fff;
          border: 1px solid #e8dfd2;
          border-radius: 14px;
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .hint-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 12.5px;
        }

        .hint-role {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #7a6e62;
          font-weight: 500;
        }

        .hint-role-dot {
          width: 6px; height: 6px;
          border-radius: 50%;
        }

        .hint-cred {
          color: #c4b8a8;
          font-family: monospace;
          font-size: 12px;
          letter-spacing: 0.3px;
        }

        .form-bottom {
          margin-top: 32px;
          text-align: center;
          font-size: 12px;
          color: #c4b8a8;
          letter-spacing: 0.2px;
        }
      `}</style>

      <div className="login-root">
        {/* ── Left decorative panel ── */}
        <div className="login-panel">
          <div className="panel-bg" />
          <div className="panel-grid" />
          <div className="orb orb-1" />
          <div className="orb orb-2" />

          <div className="panel-content">
            {/* Logo */}
            <div className="panel-logo">
              <div className="panel-logo-icon">
                <svg width="22" height="22" fill="none" stroke="#1a1108" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/>
                </svg>
              </div>
              <span className="panel-logo-text">POS System</span>
            </div>

            {/* Hero */}
            <div className="panel-hero">
              <h2 className="panel-tagline">
                Kelola toko<br />
                dengan <span>lebih cepat</span><br />
                & efisien
              </h2>
              <p className="panel-desc">
                Platform kasir modern untuk bisnis Anda. Catat transaksi, kelola stok, dan pantau laporan dalam satu tempat.
              </p>

              <div className="panel-stats">
                <div className="stat-item">
                  <span className="stat-number">99%</span>
                  <span className="stat-label">Uptime</span>
                </div>
                <div className="stat-item">
                  <span className="stat-number">&lt;1s</span>
                  <span className="stat-label">Proses</span>
                </div>
                <div className="stat-item">
                  <span className="stat-number">24/7</span>
                  <span className="stat-label">Tersedia</span>
                </div>
              </div>
            </div>

            <div className="panel-footer">© 2026 POS System · Hak cipta dilindungi</div>
          </div>
        </div>

        {/* ── Right form area ── */}
        <div className="login-form-area">
          <div className="form-card">
            {/* Mobile logo */}
            <div className="mobile-logo">
              <div className="mobile-logo-icon">
                <svg width="20" height="20" fill="none" stroke="#1a1108" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/>
                </svg>
              </div>
              <span className="mobile-logo-text">POS System</span>
            </div>

            <h1 className="form-heading">Selamat datang 👋</h1>
            <p className="form-subheading">Masuk untuk mulai mengelola toko Anda hari ini</p>

            {/* Error */}
            {error && (
              <div className="error-msg">
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                {error}
              </div>
            )}

            {/* Email */}
            <div className="field-group">
              <label className="field-label">Email</label>
              <div className="field-input-wrap">
                <input
                  className="field-input"
                  type="email"
                  placeholder="kasir@warung.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={handleKeyDown}
                  autoComplete="email"
                />
                <span className="field-icon">
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
                  </svg>
                </span>
              </div>
            </div>

            {/* Password */}
            <div className="field-group">
              <label className="field-label">Password</label>
              <div className="field-input-wrap">
                <input
                  className="field-input"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={handleKeyDown}
                  autoComplete="current-password"
                  style={{ paddingRight: "46px" }}
                />
                <span className="field-icon">
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
                  </svg>
                </span>
                <button
                  type="button"
                  className="show-pass-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24">
                      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>
                    </svg>
                  ) : (
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button className="login-btn" onClick={handleLogin} disabled={loading}>
              {loading ? (
                <><div className="spinner" />Memproses...</>
              ) : (
                <>
                  Masuk Sekarang
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                  </svg>
                </>
              )}
            </button>

            {/* Hint section */}
            <div className="divider">
              <div className="divider-line" />
              <span className="divider-text">Akun demo</span>
              <div className="divider-line" />
            </div>

            <div className="hint-box">
              <div className="hint-row">
                <span className="hint-role">
                  <span className="hint-role-dot" style={{ background: "#f5a623" }} />
                  Admin
                </span>
                <span className="hint-cred">admin@mail.com · 123456</span>
              </div>
              <div className="hint-row">
                <span className="hint-role">
                  <span className="hint-role-dot" style={{ background: "#22c55e" }} />
                  Kasir
                </span>
                <span className="hint-cred">kasir@mail.com · 123456</span>
              </div>
            </div>

            <div className="form-bottom">
              {new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
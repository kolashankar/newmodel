import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { ArrowUpRight } from "lucide-react";

import { useAuth } from "../lib/auth";
import { formatErr } from "../lib/api";
import { Logo, LogoMark } from "../components/Logo";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState("demo@asko.dev");
  const [pwd, setPwd] = useState("DemoDeveloper@2026");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await login(email, pwd);
      const to = loc.state?.from || "/app";
      nav(to);
      toast.success("Welcome back to ASKO Ʌ");
    } catch (e) {
      setErr(formatErr(e?.response?.data?.detail) || e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      <div className="relative hidden md:flex flex-col justify-between p-10 border-r border-bd bg-grid bg-hero-glow overflow-hidden">
        <Link to="/"><Logo size={22} /></Link>
        <div>
          <div className="font-head text-7xl tracking-tightest leading-[0.9]">
            One key.<br />
            <span className="text-ink-dim">Seven engines.</span>
          </div>
          <p className="mt-8 max-w-md text-ink-dim">
            ASKO is the AI infrastructure layer for fashion teams that ship
            production catalogues at the speed of imagination.
          </p>
        </div>
        <div className="font-mono text-[11px] text-ink-mute uppercase tracking-widest">
          status: <span className="text-green-400">all engines green</span>
        </div>
      </div>

      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="md:hidden mb-8"><Logo /></div>
          <div className="font-mono text-xs text-flame uppercase tracking-widest" data-testid="login-eyebrow">// authenticate</div>
          <h1 className="font-head text-4xl tracking-tightest mt-2">Sign in</h1>
          <p className="text-ink-dim text-sm mt-2">
            Don’t have an account? <Link to="/signup" className="text-flame hover:underline" data-testid="login-to-signup">Create one</Link>
          </p>

          <form onSubmit={submit} className="mt-10 space-y-4">
            <div>
              <label className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Email</label>
              <input
                data-testid="login-email"
                className="field mt-2"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
                required
              />
            </div>
            <div>
              <label className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Password</label>
              <input
                data-testid="login-password"
                className="field mt-2"
                type="password"
                value={pwd}
                onChange={(e) => setPwd(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            {err && <div className="font-mono text-xs text-red-400" data-testid="login-error">{err}</div>}
            <button data-testid="login-submit" disabled={busy} className="btn btn-primary w-full mt-6">
              {busy ? "Signing in…" : <>Sign in <ArrowUpRight size={14} /></>}
            </button>
          </form>

          <div className="mt-10 p-4 border border-bd font-mono text-[11px] text-ink-mute leading-relaxed">
            <span className="text-flame">demo /</span> demo@asko.dev<br />
            <span className="text-flame">password /</span> DemoDeveloper@2026
          </div>
        </div>
      </div>
    </div>
  );
}

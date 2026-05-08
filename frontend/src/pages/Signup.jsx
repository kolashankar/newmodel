import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowUpRight } from "lucide-react";
import { useAuth } from "../lib/auth";
import { formatErr } from "../lib/api";
import { Logo } from "../components/Logo";

export default function Signup() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      await register(email, pwd, name);
      toast.success("Account ready · welcome to ASKO");
      nav("/app");
    } catch (e) {
      setErr(formatErr(e?.response?.data?.detail) || e.message);
    } finally { setBusy(false); }
  }

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      <div className="hidden md:flex flex-col justify-between p-10 border-r border-bd bg-grid bg-hero-glow">
        <Link to="/"><Logo size={22} /></Link>
        <div>
          <div className="font-head text-7xl tracking-tightest leading-[0.9]">
            Build. Ship.<br />
            <span className="text-ink-dim">Iterate at light-speed.</span>
          </div>
          <p className="mt-8 max-w-md text-ink-dim">
            250 free credits at signup. No card. No phone calls. Just a key.
          </p>
        </div>
        <div className="font-mono text-[11px] text-ink-mute uppercase tracking-widest">
          enterprise · soc2-ready · gdpr · audit logs
        </div>
      </div>

      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="md:hidden mb-8"><Logo /></div>
          <div className="font-mono text-xs text-flame uppercase tracking-widest">// register</div>
          <h1 className="font-head text-4xl tracking-tightest mt-2">Create developer account</h1>
          <p className="text-ink-dim text-sm mt-2">
            Already have an account? <Link to="/login" className="text-flame hover:underline" data-testid="signup-to-login">Sign in</Link>
          </p>

          <form onSubmit={submit} className="mt-10 space-y-4">
            <div>
              <label className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Name</label>
              <input data-testid="signup-name" className="field mt-2" value={name} onChange={(e)=>setName(e.target.value)} placeholder="Ada Lovelace" required />
            </div>
            <div>
              <label className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Work email</label>
              <input data-testid="signup-email" type="email" className="field mt-2" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="you@studio.com" required />
            </div>
            <div>
              <label className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Password</label>
              <input data-testid="signup-password" type="password" className="field mt-2" value={pwd} onChange={(e)=>setPwd(e.target.value)} placeholder="min 8 characters" required minLength={8} />
            </div>
            {err && <div className="font-mono text-xs text-red-400" data-testid="signup-error">{err}</div>}
            <button data-testid="signup-submit" disabled={busy} className="btn btn-primary w-full mt-6">
              {busy ? "Creating…" : <>Create account <ArrowUpRight size={14} /></>}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Key, Activity, Zap, AlertCircle } from "lucide-react";
import { api, staticUrl } from "../../lib/api";
import { useAuth } from "../../lib/auth";

const ENGINES = [
  { id: "tryon", name: "Try-On" },
  { id: "bg-remove", name: "BG Remove" },
  { id: "bg-replace", name: "BG Replace" },
  { id: "enhance", name: "Enhance" },
  { id: "color-shift", name: "Color Shift" },
  { id: "model-swap", name: "Swap" },
  { id: "parallax", name: "Parallax" },
];

function PageHead({ title, subtitle, action }) {
  return (
    <div className="border-b border-bd px-8 py-6 flex items-center justify-between bg-bg-elev/30">
      <div>
        <div className="font-mono text-[10px] uppercase tracking-widest text-flame">// dashboard</div>
        <h1 className="font-head text-3xl tracking-tightest mt-1">{title}</h1>
        {subtitle && <p className="text-ink-dim text-sm mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function Stat({ label, value, sub, accent }) {
  return (
    <div className="card p-6">
      <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">{label}</div>
      <div className={`font-head text-4xl tracking-tightest mt-3 ${accent ? "text-flame" : ""}`}>{value}</div>
      <div className="font-mono text-[11px] text-ink-dim mt-1">{sub}</div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [usage, setUsage] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [keys, setKeys] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get("/v1/usage").then((r) => setUsage(r.data)).catch(() => {}),
      api.get("/v1/jobs", { params: { limit: 6 } }).then((r) => setJobs(r.data)).catch(() => {}),
      api.get("/keys").then((r) => setKeys(r.data)).catch(() => {}),
    ]);
  }, []);

  return (
    <div>
      <PageHead
        title={`Welcome back, ${user?.name || "developer"}.`}
        subtitle="A live snapshot of your fashion-AI infrastructure."
        action={
          <Link to="/app/playground/bg-remove" className="btn btn-primary" data-testid="dashboard-cta-playground">
            Open Playground <ArrowUpRight size={14} />
          </Link>
        }
      />

      <div className="p-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Stat label="API requests · 30d" value={usage?.total_requests ?? "—"} sub="across all engines" />
          <Stat label="Credits used · 30d" value={usage?.total_credits ?? "—"} sub="of 5,000 monthly" accent />
          <Stat label="API keys" value={keys?.filter((k) => !k.revoked).length ?? "—"} sub={`${keys?.length ?? 0} total`} />
          <Stat label="Latest job" value={jobs?.[0]?.kind || "—"} sub={jobs?.[0]?.status || "no jobs yet"} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="card md:col-span-7 p-6">
            <div className="flex items-center justify-between">
              <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute flex items-center gap-2">
                <Activity size={12} className="text-flame" /> Recent jobs
              </div>
              <Link to="/app/jobs" className="font-mono text-[11px] text-ink-dim hover:text-flame" data-testid="dashboard-all-jobs">view all →</Link>
            </div>
            <div className="mt-4 divide-y divide-bd">
              {(jobs || []).map((j) => (
                <div key={j.id} className="py-3 flex items-center gap-4 font-mono text-xs">
                  <span className={`tag ${j.status === "succeeded" ? "tag-flame" : ""}`}>{j.kind}</span>
                  <span className="text-ink-dim">{j.duration_ms}ms</span>
                  <span className="text-ink-mute">{j.created_at?.replace("T", " ").slice(0, 19)}</span>
                  <span className="ml-auto text-ink">{j.credits} cr</span>
                  {j.result_url && (
                    <a href={staticUrl(j.result_url)} target="_blank" rel="noreferrer" className="text-flame hover:underline" data-testid={`dashboard-job-link-${j.id}`}>
                      open
                    </a>
                  )}
                </div>
              ))}
              {(!jobs || jobs.length === 0) && (
                <div className="py-10 text-center font-mono text-xs text-ink-mute">
                  No jobs yet. Try the playground to fire your first request.
                </div>
              )}
            </div>
          </div>

          <div className="card md:col-span-5 p-6">
            <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute flex items-center gap-2">
              <Zap size={12} className="text-flame" /> Engines
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              {ENGINES.map((e) => (
                <Link
                  key={e.id}
                  to={`/app/playground/${e.id}`}
                  data-testid={`dashboard-engine-${e.id}`}
                  className="px-3 py-3 border border-bd bg-bg hover:border-flame transition-colors text-sm flex items-center justify-between group"
                >
                  <span>{e.name}</span>
                  <span className="font-mono text-[10px] text-ink-mute group-hover:text-flame">/v1/{e.id}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {keys?.length === 0 && (
          <div className="card p-6 flex items-start gap-4 border-flame/40">
            <AlertCircle className="text-flame mt-0.5" size={18} />
            <div>
              <div className="font-head text-lg tracking-tightest">Generate your first API key</div>
              <p className="text-ink-dim text-sm mt-1">
                You can call our APIs from a server using <span className="font-mono text-flame">X-API-Key</span> headers.
              </p>
              <Link to="/app/keys" className="btn btn-flame mt-4 inline-flex" data-testid="dashboard-cta-create-key">
                <Key size={14} /> Create API key
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

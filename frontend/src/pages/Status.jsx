import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../components/Logo";
import { api } from "../lib/api";

export default function Status() {
  const [s, setS] = useState(null);
  useEffect(() => { api.get("/v1/status").then((r) => setS(r.data)).catch(()=>{}); }, []);

  return (
    <div className="min-h-screen">
      <header className="border-b border-bd px-6 h-14 flex items-center justify-between">
        <Link to="/"><Logo size={20}/></Link>
        <div className="font-mono text-[11px] text-ink-mute uppercase tracking-widest">/ status</div>
      </header>
      <div className="max-w-4xl mx-auto p-8 space-y-8">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-widest text-flame">// real-time</div>
          <h1 className="font-head text-5xl tracking-tightest mt-2">All systems operational</h1>
          <p className="text-ink-dim mt-2">Updated {s?.ts?.replace("T", " ").slice(0,19)}</p>
        </div>

        <div className="card p-6">
          <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute mb-4">Core</div>
          <div className="grid grid-cols-2 gap-3">
            <div className="border border-bd p-4 flex items-center justify-between">
              <span>API gateway</span>
              <span className="tag tag-flame"><span className="dot dot-green"/> ok</span>
            </div>
            <div className="border border-bd p-4 flex items-center justify-between">
              <span>MongoDB</span>
              <span className={`tag ${s?.mongo === "ok" ? "tag-flame" : ""}`}>
                <span className={`dot ${s?.mongo === "ok" ? "dot-green" : "dot-red"}`}/> {s?.mongo || "—"}
              </span>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute mb-4">Engines</div>
          <div className="space-y-2">
            {s && Object.entries(s.engines).map(([id, e]) => (
              <div key={id} className="border border-bd p-4 flex items-center justify-between" data-testid={`status-engine-${id}`}>
                <div>
                  <div className="font-medium">{e.name}</div>
                  <div className="font-mono text-[11px] text-ink-mute">{e.engine} · {e.tier}</div>
                </div>
                <span className={`tag ${e.ready ? "tag-flame" : ""}`}>
                  <span className={`dot ${e.ready ? "dot-green" : "dot-orange"}`}/> {e.ready ? "ready" : "warming"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

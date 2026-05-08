import React, { useEffect, useState } from "react";
import { api, staticUrl } from "../../lib/api";

export default function Jobs() {
  const [jobs, setJobs] = useState([]);
  const [kind, setKind] = useState("");
  useEffect(() => {
    api.get("/v1/jobs", { params: kind ? { kind } : {} }).then((r) => setJobs(r.data));
  }, [kind]);

  return (
    <div>
      <div className="border-b border-bd px-8 py-6 bg-bg-elev/30">
        <div className="font-mono text-[10px] uppercase tracking-widest text-flame">// history</div>
        <h1 className="font-head text-3xl tracking-tightest mt-1">Jobs</h1>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">filter</span>
          {["", "tryon", "bg-remove", "bg-replace", "enhance", "color-shift", "model-swap", "parallax"].map((k) => (
            <button
              key={k || "all"}
              onClick={() => setKind(k)}
              data-testid={`jobs-filter-${k || "all"}`}
              className={`px-3 py-1 border text-xs font-mono uppercase tracking-widest ${
                kind === k ? "border-flame text-flame bg-flame/10" : "border-bd text-ink-dim hover:border-ink-dim"
              }`}
            >
              {k || "all"}
            </button>
          ))}
        </div>
      </div>

      <div className="p-8">
        <div className="card overflow-hidden">
          <div className="grid grid-cols-12 px-6 py-3 border-b border-bd font-mono text-[10px] uppercase tracking-widest text-ink-mute">
            <div className="col-span-2">Engine</div>
            <div className="col-span-3">ID</div>
            <div className="col-span-2">Created</div>
            <div className="col-span-2">Latency</div>
            <div className="col-span-1">Cr</div>
            <div className="col-span-2 text-right">Result</div>
          </div>
          {jobs.length === 0 && (
            <div className="px-6 py-12 text-center font-mono text-xs text-ink-mute" data-testid="jobs-empty">
              No jobs found.
            </div>
          )}
          {jobs.map((j) => (
            <div key={j.id} className="grid grid-cols-12 items-center px-6 py-3 border-b border-bd text-sm" data-testid={`jobs-row-${j.id}`}>
              <div className="col-span-2"><span className="tag tag-flame">{j.kind}</span></div>
              <div className="col-span-3 font-mono text-xs text-ink-dim truncate">{j.id}</div>
              <div className="col-span-2 font-mono text-xs text-ink-mute">{j.created_at?.replace("T", " ").slice(0, 19)}</div>
              <div className="col-span-2 font-mono text-xs">{j.duration_ms}ms</div>
              <div className="col-span-1 font-mono text-xs">{j.credits}</div>
              <div className="col-span-2 text-right">
                {j.result_url && (
                  <a href={staticUrl(j.result_url)} target="_blank" rel="noreferrer" className="text-flame hover:underline font-mono text-xs">
                    open ↗
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

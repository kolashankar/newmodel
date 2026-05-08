import React, { useEffect, useState } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { api } from "../../lib/api";

export default function Usage() {
  const [u, setU] = useState(null);
  useEffect(() => { api.get("/v1/usage").then((r) => setU(r.data)); }, []);
  if (!u) return <div className="p-8 text-ink-mute">Loading…</div>;

  return (
    <div>
      <div className="border-b border-bd px-8 py-6 bg-bg-elev/30">
        <div className="font-mono text-[10px] uppercase tracking-widest text-flame">// usage · last 30 days</div>
        <h1 className="font-head text-3xl tracking-tightest mt-1">Usage analytics</h1>
      </div>

      <div className="p-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card p-6">
            <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Total requests</div>
            <div className="font-head text-5xl tracking-tightest mt-3">{u.total_requests}</div>
          </div>
          <div className="card p-6">
            <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Total credits</div>
            <div className="font-head text-5xl tracking-tightest mt-3 text-flame">{u.total_credits}</div>
          </div>
          <div className="card p-6">
            <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Top engine</div>
            <div className="font-head text-3xl tracking-tightest mt-3">
              {Object.entries(u.by_kind).sort((a,b)=>b[1]-a[1])[0]?.[0] || "—"}
            </div>
          </div>
        </div>

        <div className="card p-6" data-testid="usage-chart">
          <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute mb-4">Daily requests</div>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={u.daily}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F97316" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#27272A" vertical={false} />
              <XAxis dataKey="day" stroke="#71717A" tickLine={false} axisLine={false} fontSize={11} />
              <YAxis stroke="#71717A" tickLine={false} axisLine={false} fontSize={11} />
              <Tooltip contentStyle={{ background: "#0c0c0e", border: "1px solid #27272A", fontFamily: "JetBrains Mono", fontSize: 12 }} />
              <Area type="monotone" dataKey="requests" stroke="#F97316" fill="url(#g1)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-6">
          <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute mb-4">By engine</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(u.by_kind).map(([k, v]) => (
              <div key={k} className="border border-bd p-4">
                <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">{k}</div>
                <div className="font-head text-2xl tracking-tightest mt-2">{v}</div>
              </div>
            ))}
            {Object.keys(u.by_kind).length === 0 && (
              <div className="font-mono text-xs text-ink-mute">No data yet — fire some jobs in the playground.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

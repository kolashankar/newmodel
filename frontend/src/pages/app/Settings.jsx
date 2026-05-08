import React from "react";
import { useAuth } from "../../lib/auth";

export default function Settings() {
  const { user } = useAuth();
  return (
    <div>
      <div className="border-b border-bd px-8 py-6 bg-bg-elev/30">
        <div className="font-mono text-[10px] uppercase tracking-widest text-flame">// account</div>
        <h1 className="font-head text-3xl tracking-tightest mt-1">Settings</h1>
      </div>
      <div className="p-8 space-y-6 max-w-2xl">
        <div className="card p-6 space-y-4">
          <div>
            <label className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Email</label>
            <input className="field mt-2" value={user?.email || ""} disabled data-testid="settings-email" />
          </div>
          <div>
            <label className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Name</label>
            <input className="field mt-2" value={user?.name || ""} disabled data-testid="settings-name" />
          </div>
          <div>
            <label className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Role</label>
            <input className="field mt-2 font-mono" value={user?.role || ""} disabled />
          </div>
        </div>
        <div className="card p-6">
          <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute mb-2">API Base URL</div>
          <code className="font-mono text-sm text-flame break-all">{process.env.REACT_APP_BACKEND_URL}/api/v1</code>
        </div>
      </div>
    </div>
  );
}

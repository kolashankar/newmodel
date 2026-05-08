import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Copy, Trash2, Check } from "lucide-react";
import { api, formatErr } from "../../lib/api";

export default function Keys() {
  const [keys, setKeys] = useState([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [revealed, setRevealed] = useState(null);
  const [copied, setCopied] = useState("");

  async function load() {
    const { data } = await api.get("/keys");
    setKeys(data);
  }
  useEffect(() => { load(); }, []);

  async function create(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const { data } = await api.post("/keys", { name });
      setRevealed(data);
      setName("");
      await load();
      toast.success("Key generated · copy it now");
    } catch (e) {
      toast.error(formatErr(e?.response?.data?.detail) || e.message);
    } finally { setBusy(false); }
  }

  async function revoke(id) {
    if (!window.confirm("Revoke this key? Existing requests will fail immediately.")) return;
    try {
      await api.delete(`/keys/${id}`);
      await load();
      toast.success("Revoked");
    } catch (e) {
      toast.error(formatErr(e?.response?.data?.detail) || e.message);
    }
  }

  function copyKey(text, idTag) {
    navigator.clipboard.writeText(text);
    setCopied(idTag);
    setTimeout(() => setCopied(""), 1600);
  }

  return (
    <div>
      <div className="border-b border-bd px-8 py-6 bg-bg-elev/30">
        <div className="font-mono text-[10px] uppercase tracking-widest text-flame">// authentication</div>
        <h1 className="font-head text-3xl tracking-tightest mt-1">API Keys</h1>
        <p className="text-ink-dim text-sm mt-1">Use <span className="font-mono text-flame">X-API-Key</span> header on any /api/v1 endpoint.</p>
      </div>

      <div className="p-8 space-y-8">
        <form onSubmit={create} className="card p-6 flex flex-wrap items-end gap-4" data-testid="keys-form">
          <div className="flex-1 min-w-[260px]">
            <label className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Key name</label>
            <input data-testid="keys-name-input" className="field mt-2" value={name} onChange={(e) => setName(e.target.value)} placeholder="prod-server-eu-west" />
          </div>
          <button data-testid="keys-create-btn" disabled={busy} className="btn btn-primary">
            <Plus size={14} /> Generate key
          </button>
        </form>

        {revealed && (
          <div className="card p-6 border-flame/50 bg-flame/5" data-testid="keys-reveal-banner">
            <div className="font-mono text-[10px] uppercase tracking-widest text-flame">Copy now — shown once</div>
            <div className="mt-3 flex items-center gap-3">
              <code className="flex-1 font-mono text-sm bg-bg p-3 break-all border border-bd" data-testid="keys-reveal-text">
                {revealed.plaintext}
              </code>
              <button
                onClick={() => copyKey(revealed.plaintext, "reveal")}
                className="btn btn-ghost"
                data-testid="keys-reveal-copy"
              >
                {copied === "reveal" ? <Check size={14} /> : <Copy size={14} />} Copy
              </button>
            </div>
            <p className="font-mono text-[11px] text-ink-mute mt-3">
              We store only a SHA-256 hash. If you lose the key, revoke it and create a new one.
            </p>
          </div>
        )}

        <div className="card overflow-hidden">
          <div className="grid grid-cols-12 px-6 py-3 border-b border-bd font-mono text-[10px] uppercase tracking-widest text-ink-mute">
            <div className="col-span-3">Name</div>
            <div className="col-span-4">Key</div>
            <div className="col-span-2">Last used</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-1 text-right"></div>
          </div>
          {keys.length === 0 && (
            <div className="px-6 py-12 text-center font-mono text-xs text-ink-mute" data-testid="keys-empty">
              No keys yet. Generate your first one above.
            </div>
          )}
          {keys.map((k) => (
            <div key={k.id} className="grid grid-cols-12 items-center px-6 py-4 border-b border-bd text-sm" data-testid={`keys-row-${k.id}`}>
              <div className="col-span-3 truncate">{k.name}</div>
              <div className="col-span-4 font-mono text-xs text-ink-dim flex items-center gap-2">
                {k.masked}
              </div>
              <div className="col-span-2 font-mono text-xs text-ink-mute">
                {k.last_used_at ? new Date(k.last_used_at).toLocaleString() : "never"}
              </div>
              <div className="col-span-2">
                <span className={`tag ${k.revoked ? "" : "tag-flame"}`}>
                  <span className={`dot ${k.revoked ? "dot-red" : "dot-green"}`} /> {k.revoked ? "revoked" : "active"}
                </span>
              </div>
              <div className="col-span-1 text-right">
                {!k.revoked && (
                  <button
                    onClick={() => revoke(k.id)}
                    className="text-ink-mute hover:text-red-400"
                    data-testid={`keys-revoke-${k.id}`}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

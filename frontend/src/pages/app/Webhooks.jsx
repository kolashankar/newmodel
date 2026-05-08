import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { api, formatErr } from "../../lib/api";

export default function Webhooks() {
  const [list, setList] = useState([]);
  const [url, setUrl] = useState("");
  const [secret, setSecret] = useState(null);

  async function load() {
    const { data } = await api.get("/webhooks");
    setList(data);
  }
  useEffect(() => { load(); }, []);

  async function create(e) {
    e.preventDefault();
    if (!url) return;
    try {
      const { data } = await api.post("/webhooks", { url });
      setSecret(data);
      setUrl("");
      load();
      toast.success("Webhook registered");
    } catch (e) {
      toast.error(formatErr(e?.response?.data?.detail) || e.message);
    }
  }

  async function del(id) {
    if (!window.confirm("Delete webhook?")) return;
    await api.delete(`/webhooks/${id}`);
    load();
  }

  return (
    <div>
      <div className="border-b border-bd px-8 py-6 bg-bg-elev/30">
        <div className="font-mono text-[10px] uppercase tracking-widest text-flame">// async events</div>
        <h1 className="font-head text-3xl tracking-tightest mt-1">Webhooks</h1>
        <p className="text-ink-dim text-sm mt-1">Receive HMAC-signed POSTs on <code className="font-mono text-flame">job.completed</code> / <code className="font-mono text-flame">job.failed</code>.</p>
      </div>
      <div className="p-8 space-y-6">
        <form onSubmit={create} className="card p-6 flex flex-wrap items-end gap-3" data-testid="wh-form">
          <div className="flex-1 min-w-[260px]">
            <label className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Endpoint URL</label>
            <input data-testid="wh-url" className="field mt-2" value={url} onChange={(e)=>setUrl(e.target.value)} placeholder="https://api.your-app.com/asko/webhook" />
          </div>
          <button data-testid="wh-create" className="btn btn-primary"><Plus size={14}/> Register</button>
        </form>

        {secret && (
          <div className="card p-6 border-flame/40 bg-flame/5" data-testid="wh-secret">
            <div className="font-mono text-[10px] uppercase tracking-widest text-flame">Secret — shown once</div>
            <code className="block mt-3 font-mono text-sm bg-bg p-3 break-all border border-bd">{secret.secret}</code>
            <p className="font-mono text-[11px] text-ink-mute mt-2">Verify <span className="text-flame">X-ASKO-Signature</span> header using HMAC-SHA256.</p>
          </div>
        )}

        <div className="card overflow-hidden">
          <div className="grid grid-cols-12 px-6 py-3 border-b border-bd font-mono text-[10px] uppercase tracking-widest text-ink-mute">
            <div className="col-span-7">URL</div>
            <div className="col-span-3">Events</div>
            <div className="col-span-2 text-right"></div>
          </div>
          {list.length === 0 && (
            <div className="px-6 py-12 text-center font-mono text-xs text-ink-mute">No webhooks registered.</div>
          )}
          {list.map((w) => (
            <div key={w.id} className="grid grid-cols-12 items-center px-6 py-3 border-b border-bd text-sm">
              <div className="col-span-7 font-mono text-xs text-ink truncate">{w.url}</div>
              <div className="col-span-3 font-mono text-xs text-ink-dim">{(w.events||[]).join(", ")}</div>
              <div className="col-span-2 text-right">
                <button onClick={()=>del(w.id)} className="text-ink-mute hover:text-red-400" data-testid={`wh-del-${w.id}`}><Trash2 size={14}/></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Upload, Play, Loader2, Image as ImgIcon, X } from "lucide-react";
import { api, staticUrl, formatErr } from "../../lib/api";

const ENGINES = {
  "tryon": {
    title: "Try-On",
    desc: "Generate a photorealistic try-on from a person photo and a garment.",
    inputs: [
      { name: "person", label: "Person", type: "file", accept: "image/*", required: true },
      { name: "garment", label: "Garment", type: "file", accept: "image/*", required: true },
    ],
    params: [
      { name: "category", label: "Category", type: "select",
        options: [{ v: "tops", l: "Top" }, { v: "bottoms", l: "Bottom" }, { v: "full-outfit", l: "Full Outfit" }],
        default: "tops" },
    ],
    credits: 10,
  },
  "bg-remove": {
    title: "Background Removal",
    desc: "Extract a clean transparent matte. Pure classical CV — no AI bias.",
    inputs: [{ name: "image", label: "Image", type: "file", accept: "image/*", required: true }],
    params: [],
    credits: 1,
  },
  "bg-replace": {
    title: "Background Replacement",
    desc: "Composite the subject over any custom backdrop with histogram-matched lighting.",
    inputs: [
      { name: "image", label: "Subject", type: "file", accept: "image/*", required: true },
      { name: "background", label: "New background", type: "file", accept: "image/*", required: true },
    ],
    params: [
      { name: "fit", label: "Fit", type: "select",
        options: [{ v: "cover", l: "Cover" }, { v: "contain", l: "Contain" }], default: "cover" },
    ],
    credits: 2,
  },
  "enhance": {
    title: "Enhance",
    desc: "Sharpen detail, recover textures, optional 2× / 4× upscale.",
    inputs: [{ name: "image", label: "Image", type: "file", accept: "image/*", required: true }],
    params: [
      { name: "scale", label: "Upscale", type: "select",
        options: [{ v: "1", l: "1× (clarity only)" }, { v: "2", l: "2×" }, { v: "4", l: "4×" }], default: "2" },
    ],
    credits: 4,
  },
  "color-shift": {
    title: "Shift Colors",
    desc: "Recolor a garment in LAB/HSV — preserve folds, shadows, gradients.",
    inputs: [{ name: "image", label: "Image", type: "file", accept: "image/*", required: true }],
    params: [
      { name: "target_color", label: "Target color (HEX)", type: "color", default: "#F97316" },
      { name: "region", label: "Region", type: "select",
        options: [{ v: "full", l: "Full garment" }, { v: "top", l: "Top only" }, { v: "bottom", l: "Bottom only" }], default: "full" },
    ],
    credits: 2,
  },
  "model-swap": {
    title: "Model Swap",
    desc: "Identity swap with InsightFace — lighting and pose preserved.",
    inputs: [
      { name: "source", label: "Source face", type: "file", accept: "image/*", required: true },
      { name: "target", label: "Target body / scene", type: "file", accept: "image/*", required: true },
    ],
    params: [],
    credits: 6,
  },
  "parallax": {
    title: "2.5D Parallax",
    desc: "Cinematic depth illusion from a single image. Outputs MP4.",
    inputs: [{ name: "image", label: "Image", type: "file", accept: "image/*", required: true }],
    params: [
      { name: "motion", label: "Motion", type: "select",
        options: [{ v: "orbit", l: "Orbit" }, { v: "zoom", l: "Zoom" }, { v: "pan", l: "Pan" }], default: "orbit" },
      { name: "duration", label: "Duration (s)", type: "number", default: "3", min: 1, max: 8, step: 0.5 },
    ],
    credits: 5,
  },
};

const ENGINE_LIST = ["bg-remove", "bg-replace", "color-shift", "enhance", "tryon", "model-swap", "parallax"];

function FileSlot({ slot, file, onChange, onClear }) {
  const ref = useRef();
  const url = file ? URL.createObjectURL(file) : null;
  return (
    <div className="border border-bd bg-bg p-4">
      <div className="flex items-center justify-between">
        <label className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">{slot.label}</label>
        {file && (
          <button onClick={onClear} className="text-ink-mute hover:text-flame" data-testid={`pg-clear-${slot.name}`}>
            <X size={14} />
          </button>
        )}
      </div>
      <div
        onClick={() => ref.current?.click()}
        className="mt-3 aspect-[4/5] flex items-center justify-center cursor-pointer border border-dashed border-bd hover:border-flame transition-colors relative overflow-hidden"
        data-testid={`pg-slot-${slot.name}`}
      >
        {url ? (
          <img src={url} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="text-center font-mono text-[11px] text-ink-mute">
            <Upload size={20} className="mx-auto mb-2 text-flame" />
            click or drop
            <div className="mt-1 text-[10px]">{slot.accept}</div>
          </div>
        )}
        <input
          ref={ref}
          type="file"
          accept={slot.accept}
          className="hidden"
          onChange={(e) => onChange(e.target.files?.[0])}
          data-testid={`pg-file-${slot.name}`}
        />
      </div>
    </div>
  );
}

function Result({ engine, result }) {
  if (!result) {
    return (
      <div className="border border-dashed border-bd aspect-square flex items-center justify-center">
        <div className="text-center font-mono text-xs text-ink-mute">
          <ImgIcon size={28} className="mx-auto mb-2 text-flame" />
          Result preview will appear here.
        </div>
      </div>
    );
  }
  const isVideo = engine === "parallax";
  return (
    <div className="border border-bd overflow-hidden">
      {isVideo ? (
        <video src={staticUrl(result.result_url)} controls autoPlay loop className="w-full" data-testid="pg-result-video" />
      ) : (
        <img src={staticUrl(result.result_url)} alt="" className="w-full" data-testid="pg-result-image" />
      )}
      <div className="px-4 py-3 border-t border-bd flex items-center justify-between font-mono text-[11px] text-ink-mute">
        <span>id · {result.id}</span>
        <span>{result.duration_ms}ms · {result.credits}cr · {result.engine}</span>
      </div>
    </div>
  );
}

export default function Playground() {
  const { apiId } = useParams();
  const nav = useNavigate();
  const cfg = ENGINES[apiId];
  const [files, setFiles] = useState({});
  const [params, setParams] = useState({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    setFiles({}); setParams({}); setResult(null); setErr("");
    if (!cfg) return;
    const init = {};
    cfg.params.forEach((p) => { init[p.name] = p.default; });
    setParams(init);
  }, [apiId]);

  if (!cfg) return <div className="p-8 text-ink-mute">Unknown API</div>;

  async function run() {
    setBusy(true); setErr(""); setResult(null);
    try {
      const fd = new FormData();
      for (const inp of cfg.inputs) {
        if (!files[inp.name] && inp.required) throw new Error(`Missing file: ${inp.label}`);
        if (files[inp.name]) fd.append(inp.name, files[inp.name]);
      }
      for (const p of cfg.params) fd.append(p.name, params[p.name]);
      const { data } = await api.post(`/v1/${apiId}`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      setResult(data);
      toast.success(`Job ${data.id.slice(-6)} · ${data.duration_ms}ms`);
    } catch (e) {
      setErr(formatErr(e?.response?.data?.detail) || e.message);
      toast.error("Job failed");
    } finally { setBusy(false); }
  }

  const snippet = useMemo(() => {
    const fileLines = cfg.inputs.map((i) => `  -F "${i.name}=@/path/to/${i.name}.png" \\`).join("\n");
    const paramLines = cfg.params.map((p) => `  -F "${p.name}=${params[p.name] ?? p.default}" \\`).join("\n");
    return `curl -X POST ${process.env.REACT_APP_BACKEND_URL}/api/v1/${apiId} \\
  -H "X-API-Key: asko_live_••••••••" \\
${fileLines}
${paramLines}`.trim();
  }, [apiId, params, cfg]);

  return (
    <div>
      <div className="border-b border-bd px-8 py-6 bg-bg-elev/30">
        <div className="font-mono text-[10px] uppercase tracking-widest text-flame">// playground · POST /api/v1/{apiId}</div>
        <h1 className="font-head text-3xl tracking-tightest mt-1" data-testid="pg-title">{cfg.title}</h1>
        <p className="text-ink-dim text-sm mt-1">{cfg.desc}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {ENGINE_LIST.map((id) => (
            <button
              key={id}
              onClick={() => nav(`/app/playground/${id}`)}
              data-testid={`pg-tab-${id}`}
              className={`px-3 py-1.5 border text-xs font-mono uppercase tracking-widest ${
                id === apiId
                  ? "border-flame text-flame bg-flame/10"
                  : "border-bd text-ink-dim hover:border-ink-dim"
              }`}
            >
              {id}
            </button>
          ))}
        </div>
      </div>

      <div className="p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Inputs */}
        <div className="lg:col-span-5 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {cfg.inputs.map((i) => (
              <FileSlot
                key={i.name}
                slot={i}
                file={files[i.name]}
                onChange={(f) => setFiles((x) => ({ ...x, [i.name]: f }))}
                onClear={() => setFiles((x) => { const c = { ...x }; delete c[i.name]; return c; })}
              />
            ))}
          </div>

          {cfg.params.length > 0 && (
            <div className="card p-5 space-y-4">
              <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Parameters</div>
              {cfg.params.map((p) => (
                <div key={p.name}>
                  <label className="font-mono text-[11px] uppercase tracking-widest text-ink-dim">{p.label}</label>
                  {p.type === "select" && (
                    <select
                      data-testid={`pg-param-${p.name}`}
                      value={params[p.name] ?? p.default}
                      onChange={(e) => setParams((x) => ({ ...x, [p.name]: e.target.value }))}
                      className="field mt-2"
                    >
                      {p.options.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
                    </select>
                  )}
                  {p.type === "color" && (
                    <div className="flex items-center gap-3 mt-2">
                      <input
                        data-testid={`pg-param-${p.name}`}
                        type="color"
                        value={params[p.name] ?? p.default}
                        onChange={(e) => setParams((x) => ({ ...x, [p.name]: e.target.value }))}
                        className="w-12 h-10 bg-bg border border-bd cursor-pointer"
                      />
                      <input
                        type="text"
                        value={params[p.name] ?? p.default}
                        onChange={(e) => setParams((x) => ({ ...x, [p.name]: e.target.value }))}
                        className="field flex-1 font-mono"
                      />
                    </div>
                  )}
                  {p.type === "number" && (
                    <input
                      data-testid={`pg-param-${p.name}`}
                      type="number" min={p.min} max={p.max} step={p.step}
                      value={params[p.name] ?? p.default}
                      onChange={(e) => setParams((x) => ({ ...x, [p.name]: e.target.value }))}
                      className="field mt-2"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          <button
            onClick={run}
            disabled={busy}
            data-testid="pg-run"
            className="btn btn-flame w-full"
          >
            {busy ? <><Loader2 className="animate-spin" size={14} /> Processing…</> : <><Play size={14} /> Run · {cfg.credits} credit{cfg.credits>1?"s":""}</>}
          </button>
          {err && <div className="font-mono text-xs text-red-400" data-testid="pg-error">{err}</div>}
        </div>

        {/* Result + Snippet */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute mb-3">Result</div>
            <Result engine={apiId} result={result} />
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute mb-3">Reproduce in your terminal</div>
            <pre className="code-block p-5 overflow-x-auto whitespace-pre text-ink"><code>{snippet}</code></pre>
          </div>
        </div>
      </div>
    </div>
  );
}

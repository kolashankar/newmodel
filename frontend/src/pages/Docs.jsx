import React, { useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Logo } from "../components/Logo";
import { ArrowUpRight } from "lucide-react";

const API_DOCS = {
  "tryon": {
    title: "Try-On",
    method: "POST", path: "/api/v1/tryon",
    desc: "Render a person photo wearing the supplied garment. Maskless, identity-preserving FASHN-VTON 1.5 + CodeFormer post-process.",
    fields: [
      ["person", "file", "Person image (JPEG / PNG)", true],
      ["garment", "file", "Garment image — flatlay or on-model", true],
      ["category", "string", "tops · bottoms · full-outfit", false],
    ],
    credits: 10,
  },
  "bg-remove": {
    title: "Background Removal",
    method: "POST", path: "/api/v1/bg-remove",
    desc: "Returns a transparent PNG with refined alpha matte. Uses GrabCut + saliency + guided edge feathering.",
    fields: [["image", "file", "Subject image", true]],
    credits: 1,
  },
  "bg-replace": {
    title: "Background Replacement",
    method: "POST", path: "/api/v1/bg-replace",
    desc: "Composite the subject over a custom background with histogram-matched scene tone and soft contact shadow.",
    fields: [
      ["image", "file", "Subject image", true],
      ["background", "file", "New background image", true],
      ["fit", "string", "cover (default) | contain", false],
    ],
    credits: 2,
  },
  "enhance": {
    title: "Enhance",
    method: "POST", path: "/api/v1/enhance",
    desc: "Detail recovery + clarity boost. Optional 2× / 4× upscale.",
    fields: [
      ["image", "file", "Image to enhance", true],
      ["scale", "int", "1 · 2 · 4", false],
    ],
    credits: 4,
  },
  "color-shift": {
    title: "Shift Colors",
    method: "POST", path: "/api/v1/color-shift",
    desc: "Recolor a garment region while preserving texture, folds, shadows, gradients.",
    fields: [
      ["image", "file", "Image with garment", true],
      ["target_color", "string", "Hex color (e.g. #FF0044)", true],
      ["region", "string", "full · top · bottom", false],
    ],
    credits: 2,
  },
  "model-swap": {
    title: "Model Swap",
    method: "POST", path: "/api/v1/model-swap",
    desc: "Identity replacement using InsightFace + inswapper_128 (with Poisson-clone fallback).",
    fields: [
      ["source", "file", "Source face image", true],
      ["target", "file", "Target body / scene", true],
    ],
    credits: 6,
  },
  "parallax": {
    title: "2.5D Parallax",
    method: "POST", path: "/api/v1/parallax",
    desc: "Cinematic depth-illusion video. Returns an MP4 with subtle camera motion across depth-decomposed layers.",
    fields: [
      ["image", "file", "Source still", true],
      ["motion", "string", "orbit · zoom · pan", false],
      ["duration", "float", "1.0 – 8.0 seconds", false],
    ],
    credits: 5,
  },
};

const ORDER = ["tryon", "bg-remove", "bg-replace", "enhance", "color-shift", "model-swap", "parallax"];

function CodeTabs({ doc }) {
  const [t, setT] = useState("curl");
  const fileLines = doc.fields.filter(f => f[1] === "file").map(f => `  -F "${f[0]}=@/path/${f[0]}.png"`).join(" \\\n");
  const otherLines = doc.fields.filter(f => f[1] !== "file").map(f => `  -F "${f[0]}=${f[1] === "int" ? "2" : f[1] === "float" ? "3.0" : "value"}"`).join(" \\\n");

  const curl = `curl -X POST ${process.env.REACT_APP_BACKEND_URL}${doc.path} \\\n  -H "X-API-Key: $ASKO_KEY" \\\n${fileLines}${otherLines ? " \\\n" + otherLines : ""}`;

  const py = `import requests

r = requests.post(
    "${process.env.REACT_APP_BACKEND_URL}${doc.path}",
    headers={"X-API-Key": ASKO_KEY},
    files={${doc.fields.filter(f=>f[1]==="file").map(f=>`"${f[0]}": open("${f[0]}.png","rb")`).join(", ")}},
    data={${doc.fields.filter(f=>f[1]!=="file").map(f=>`"${f[0]}": "value"`).join(", ")}},
)
print(r.json())`;

  const node = `import fs from "fs";
import FormData from "form-data";
import axios from "axios";

const fd = new FormData();
${doc.fields.filter(f=>f[1]==="file").map(f=>`fd.append("${f[0]}", fs.createReadStream("${f[0]}.png"));`).join("\n")}
${doc.fields.filter(f=>f[1]!=="file").map(f=>`fd.append("${f[0]}", "value");`).join("\n")}
const { data } = await axios.post("${process.env.REACT_APP_BACKEND_URL}${doc.path}", fd, {
  headers: { ...fd.getHeaders(), "X-API-Key": process.env.ASKO_KEY },
});
console.log(data);`;

  const code = t === "curl" ? curl : t === "py" ? py : node;
  return (
    <div className="border border-bd">
      <div className="flex items-center border-b border-bd bg-bg-elev">
        {[["curl","curl"],["py","python"],["node","node"]].map(([id,l])=>(
          <button key={id} onClick={()=>setT(id)} data-testid={`docs-tab-${id}`}
            className={`px-4 py-2.5 font-mono text-xs uppercase tracking-widest border-r border-bd ${t===id?"text-flame bg-bg":"text-ink-mute hover:text-ink"}`}>
            {l}
          </button>
        ))}
        <div className="ml-auto pr-4 font-mono text-[10px] text-ink-mute uppercase tracking-widest">{doc.method} {doc.path}</div>
      </div>
      <pre className="code-block p-6 overflow-x-auto whitespace-pre text-ink"><code>{code}</code></pre>
    </div>
  );
}

export default function Docs() {
  const { apiId } = useParams();
  const nav = useNavigate();
  const active = apiId && API_DOCS[apiId] ? apiId : ORDER[0];
  const doc = API_DOCS[active];

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-72 border-r border-bd bg-bg-elev/40 hidden md:flex md:flex-col">
        <Link to="/" className="px-5 h-14 flex items-center border-b border-bd"><Logo size={18}/></Link>
        <div className="p-4">
          <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute mb-3 px-2">API Reference</div>
          {ORDER.map((id) => (
            <button
              key={id}
              onClick={() => nav(`/docs/${id}`)}
              data-testid={`docs-nav-${id}`}
              className={`w-full text-left px-3 py-2.5 text-sm border-l-2 transition-colors ${
                id === active ? "border-flame text-ink bg-bg" : "border-transparent text-ink-dim hover:text-ink"
              }`}
            >
              <div>{API_DOCS[id].title}</div>
              <div className="font-mono text-[10px] text-ink-mute mt-0.5">{API_DOCS[id].path}</div>
            </button>
          ))}

          <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute mt-6 mb-3 px-2">Resources</div>
          <a href="/api/docs" target="_blank" rel="noreferrer" className="block px-3 py-2 text-sm text-ink-dim hover:text-flame" data-testid="docs-swagger">Swagger UI ↗</a>
          <a href="/api/openapi.json" target="_blank" rel="noreferrer" className="block px-3 py-2 text-sm text-ink-dim hover:text-flame" data-testid="docs-openapi">openapi.json ↗</a>
        </div>
      </aside>

      <main className="flex-1 min-w-0 max-w-4xl">
        <div className="border-b border-bd px-8 h-14 flex items-center justify-between">
          <div className="font-mono text-xs text-ink-mute">/ docs / {active}</div>
          <Link to="/login" className="btn btn-ghost"><ArrowUpRight size={12}/> Get key</Link>
        </div>

        <div className="p-8 space-y-8">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-flame">{doc.method} {doc.path}</div>
            <h1 className="font-head text-4xl tracking-tightest mt-2">{doc.title}</h1>
            <p className="text-ink-dim mt-3 max-w-2xl">{doc.desc}</p>
            <div className="mt-4 flex items-center gap-3 font-mono text-xs">
              <span className="tag tag-flame">{doc.credits} credits</span>
              <span className="tag">multipart/form-data</span>
              <span className="tag">JSON response</span>
            </div>
          </div>

          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute mb-3">Body</div>
            <div className="border border-bd">
              <div className="grid grid-cols-12 px-4 py-2 border-b border-bd font-mono text-[10px] uppercase tracking-widest text-ink-mute">
                <div className="col-span-3">Field</div>
                <div className="col-span-2">Type</div>
                <div className="col-span-2">Required</div>
                <div className="col-span-5">Description</div>
              </div>
              {doc.fields.map((f) => (
                <div key={f[0]} className="grid grid-cols-12 px-4 py-3 border-b border-bd text-sm">
                  <div className="col-span-3 font-mono text-flame">{f[0]}</div>
                  <div className="col-span-2 font-mono text-ink-dim">{f[1]}</div>
                  <div className="col-span-2 font-mono text-ink-mute">{f[3] ? "yes" : "no"}</div>
                  <div className="col-span-5 text-ink-dim">{f[2]}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute mb-3">Example request</div>
            <CodeTabs doc={doc} />
          </div>

          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute mb-3">Example response</div>
            <pre className="code-block p-5 overflow-x-auto whitespace-pre text-ink"><code>{`{
  "id": "65f3a4...",
  "kind": "${active}",
  "status": "succeeded",
  "engine": "${active === "tryon" ? "fashn-vton-1.5" : active === "bg-remove" ? "opencv-grabcut" : "asko-internal"}",
  "result_url": "/static/results/20260108-123100-aa11.png",
  "credits": ${doc.credits},
  "duration_ms": 412,
  "created_at": "2026-01-08T12:31:00Z"
}`}</code></pre>
          </div>
        </div>
      </main>
    </div>
  );
}

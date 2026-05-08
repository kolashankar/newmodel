import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight, Zap, Shield, Activity, Layers, GitBranch, Sparkles,
  Scissors, Image as ImgIcon, Wand2, Palette, Users, Film, Gauge,
} from "lucide-react";
import { Logo, LogoMark } from "../components/Logo";

const APIS = [
  { id: "tryon", name: "Try-On", engine: "FASHN-VTON 1.5", desc: "Photorealistic virtual try-on. Maskless, identity-preserving, garment-aware.", icon: Layers, tier: "GPU", credits: 10 },
  { id: "bg-remove", name: "Background Removal", engine: "OpenCV · scikit-image", desc: "Sub-100ms matte extraction with hair-edge fidelity and zero AI bias.", icon: Scissors, tier: "CPU", credits: 1 },
  { id: "bg-replace", name: "Background Replacement", engine: "Composite + LAB Match", desc: "Studio-grade scene replacement with histogram-matched lighting.", icon: ImgIcon, tier: "CPU", credits: 2 },
  { id: "enhance", name: "Enhance", engine: "CodeFormer · ESRGAN", desc: "Restore micro-detail. Upscale 2× / 4× without plasticky over-sharpening.", icon: Wand2, tier: "GPU", credits: 4 },
  { id: "color-shift", name: "Shift Colors", engine: "LAB · HSV pipeline", desc: "Surgical garment recoloring. Texture, folds and shadows fully retained.", icon: Palette, tier: "CPU", credits: 2 },
  { id: "model-swap", name: "Model Swap", engine: "InsightFace · inswapper_128", desc: "Identity replacement that holds lighting, pose and skin-tone harmony.", icon: Users, tier: "GPU", credits: 6 },
  { id: "parallax", name: "2.5D Parallax", engine: "Depth-layer renderer", desc: "Cinematic depth from a single still. Ships as MP4. Mobile-ready.", icon: Film, tier: "CPU", credits: 5 },
];

const SAMPLE_CURL = `curl -X POST https://api.asko.dev/api/v1/tryon \\
  -H "X-API-Key: asko_live_••••••••••••••••" \\
  -F "person=@model.jpg" \\
  -F "garment=@hoodie.png" \\
  -F "category=tops"`;

const SAMPLE_PY = `from asko import Asko
client = Asko(api_key="asko_live_••••••••")

job = client.tryon(
    person=open("model.jpg", "rb"),
    garment=open("hoodie.png", "rb"),
    category="tops",
)
print(job.result_url)`;

const SAMPLE_NODE = `import Asko from "asko-sdk";
const a = new Asko({ apiKey: process.env.ASKO_KEY });

const job = await a.tryon({
  person: fs.readFileSync("model.jpg"),
  garment: fs.readFileSync("hoodie.png"),
  category: "tops",
});
console.log(job.result_url);`;

function Header() {
  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-bg/70 border-b border-bd">
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
        <Link to="/" data-testid="header-home"><Logo size={20} /></Link>
        <nav className="hidden md:flex items-center gap-8 text-sm text-ink-dim">
          <Link to="/docs" className="hover:text-ink transition-colors" data-testid="nav-docs">Docs</Link>
          <a href="#products" className="hover:text-ink transition-colors" data-testid="nav-products">APIs</a>
          <a href="#pricing" className="hover:text-ink transition-colors" data-testid="nav-pricing">Pricing</a>
          <Link to="/status" className="hover:text-ink transition-colors flex items-center gap-2" data-testid="nav-status">
            <span className="dot dot-green" /> Status
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link to="/login" className="btn btn-ghost" data-testid="header-login">Sign in</Link>
          <Link to="/signup" className="btn btn-primary" data-testid="header-signup">
            Get keys <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden bg-grid">
      <div className="absolute inset-0 bg-hero-glow pointer-events-none" />
      <div className="relative max-w-7xl mx-auto px-6 pt-24 pb-32">
        <div className="flex items-center gap-2 mb-6">
          <span className="tag tag-flame" data-testid="hero-tag">
            <span className="dot dot-orange" /> v1.0 · 7 endpoints live
          </span>
          <span className="tag font-mono">Ʌ &nbsp;Build 2026.01</span>
        </div>
        <h1 className="font-head text-5xl md:text-7xl lg:text-8xl tracking-tightest leading-[0.92] max-w-5xl">
          The fashion AI
          <br />
          <span className="text-ink-dim">infrastructure layer.</span>
        </h1>
        <p className="mt-8 max-w-xl text-base md:text-lg text-ink-dim leading-relaxed">
          Try-on, background, enhance, recolor, swap, parallax — seven ruthlessly fast
          endpoints behind a single API. Ship the next Zara, ASOS or Vinted feature
          this afternoon.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link to="/signup" className="btn btn-primary" data-testid="hero-cta-signup">
            Generate API key <ArrowUpRight size={14} />
          </Link>
          <Link to="/docs" className="btn btn-ghost" data-testid="hero-cta-docs">Read docs</Link>
          <span className="font-mono text-xs text-ink-mute uppercase tracking-widest ml-2">
            no card required · 250 free credits
          </span>
        </div>

        {/* Stats strip */}
        <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-px bg-bd border border-bd">
          {[
            { k: "p50 latency", v: "138ms", sub: "bg-remove" },
            { k: "uptime · 90d", v: "99.97%", sub: "all engines" },
            { k: "endpoints", v: "07", sub: "+ webhooks" },
            { k: "max payload", v: "32 MB", sub: "stream-uploaded" },
          ].map((s) => (
            <div key={s.k} className="bg-bg p-6">
              <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">{s.k}</div>
              <div className="font-head text-3xl md:text-4xl tracking-tighter mt-3">{s.v}</div>
              <div className="font-mono text-[11px] text-ink-dim mt-1">{s.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProductCard({ a, large = false }) {
  const Icon = a.icon;
  return (
    <Link
      to={`/docs/${a.id}`}
      className={`card relative noise group p-6 flex flex-col justify-between min-h-[200px] ${large ? "md:col-span-8 md:row-span-2 md:min-h-[420px]" : "md:col-span-4"}`}
      data-testid={`product-card-${a.id}`}
    >
      <div className="relative z-10 flex items-start justify-between">
        <Icon size={22} className="text-ink-dim group-hover:text-flame transition-colors" />
        <span className={`tag ${a.tier === "GPU" ? "tag-flame" : ""}`}>{a.tier}</span>
      </div>
      <div className="relative z-10 mt-12">
        <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">{a.engine}</div>
        <h3 className={`font-head ${large ? "text-4xl md:text-5xl" : "text-2xl"} tracking-tightest mt-2`}>{a.name}</h3>
        <p className={`text-ink-dim mt-3 ${large ? "max-w-md text-base" : "text-sm"}`}>{a.desc}</p>
        <div className="mt-6 flex items-center gap-4 font-mono text-xs text-ink-mute">
          <span>POST /v1/{a.id}</span>
          <span>·</span>
          <span>{a.credits} credit{a.credits > 1 ? "s" : ""}</span>
        </div>
      </div>
    </Link>
  );
}

function Bento() {
  return (
    <section id="products" className="relative py-32 border-t border-bd">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-end justify-between flex-wrap gap-4 mb-12">
          <div>
            <div className="font-mono text-xs text-flame uppercase tracking-widest">// 01 · endpoints</div>
            <h2 className="font-head text-4xl md:text-5xl tracking-tightest mt-3">Seven engines.<br />One key.</h2>
          </div>
          <Link to="/docs" className="btn btn-ghost" data-testid="bento-docs">All docs <ArrowUpRight size={14} /></Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <ProductCard a={APIS[0]} large />
          <ProductCard a={APIS[1]} />
          <ProductCard a={APIS[2]} />
          <ProductCard a={APIS[3]} />
          <ProductCard a={APIS[4]} />
          <ProductCard a={APIS[5]} />
          <ProductCard a={APIS[6]} />
        </div>
      </div>
    </section>
  );
}

function CodeShow() {
  const [tab, setTab] = React.useState("curl");
  const code = tab === "curl" ? SAMPLE_CURL : tab === "py" ? SAMPLE_PY : SAMPLE_NODE;
  return (
    <section className="relative py-32 border-t border-bd">
      <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-12 gap-10 items-center">
        <div className="md:col-span-5">
          <div className="font-mono text-xs text-flame uppercase tracking-widest">// 02 · ergonomics</div>
          <h2 className="font-head text-4xl md:text-5xl tracking-tightest mt-3">Built for<br />the terminal.</h2>
          <p className="text-ink-dim mt-6 leading-relaxed">
            Predictable JSON. Streaming uploads. SDK-ready idempotency keys.
            Designed for engineers who treat fashion as a system, not a vibe.
          </p>
          <ul className="mt-8 space-y-3 text-sm">
            {["JWT cookies + scoped API keys", "Webhooks with HMAC-SHA256 signatures", "OpenAPI 3.1 spec at /api/openapi.json", "Idempotent retries via X-Idempotency-Key"].map((t) => (
              <li key={t} className="flex items-center gap-3 text-ink">
                <span className="text-flame font-mono">›</span>{t}
              </li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-7">
          <div className="border border-bd">
            <div className="flex items-center gap-1 border-b border-bd bg-bg-elev">
              {[
                { id: "curl", label: "curl" },
                { id: "py", label: "python" },
                { id: "node", label: "node" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  data-testid={`code-tab-${t.id}`}
                  className={`px-4 py-2.5 font-mono text-xs uppercase tracking-widest border-r border-bd ${
                    tab === t.id ? "text-flame bg-bg" : "text-ink-mute hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <div className="ml-auto pr-4 font-mono text-[10px] text-ink-mute uppercase tracking-widest">
                POST /api/v1/tryon
              </div>
            </div>
            <pre className="code-block p-6 overflow-x-auto whitespace-pre text-ink"><code>{code}</code></pre>
          </div>
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  const tiers = [
    { name: "Hobby", price: "$0", credits: "250", per: "one-time", best: false, features: ["All 7 endpoints", "Community Discord", "Standard rate limit"] },
    { name: "Studio", price: "$49", credits: "5,000", per: "month", best: true, features: ["All 7 endpoints", "60 req/min per key", "Webhooks + status page", "Email support"] },
    { name: "Scale", price: "Custom", credits: "Unlimited", per: "annual", best: false, features: ["Dedicated GPU pool", "Private model fine-tuning", "SLA 99.99%", "Solutions engineer"] },
  ];
  return (
    <section id="pricing" className="relative py-32 border-t border-bd">
      <div className="max-w-7xl mx-auto px-6">
        <div className="font-mono text-xs text-flame uppercase tracking-widest">// 03 · pricing</div>
        <h2 className="font-head text-4xl md:text-5xl tracking-tightest mt-3 mb-12">Pay per pixel,<br />not per promise.</h2>
        <div className="grid md:grid-cols-3 gap-px bg-bd border border-bd">
          {tiers.map((t) => (
            <div key={t.name} className={`bg-bg p-8 ${t.best ? "ring-1 ring-flame" : ""}`}>
              {t.best && <div className="tag tag-flame mb-4">Most adopted</div>}
              <div className="font-head text-2xl tracking-tightest">{t.name}</div>
              <div className="mt-6 flex items-baseline gap-2">
                <span className="font-head text-5xl tracking-tightest">{t.price}</span>
                <span className="font-mono text-xs text-ink-mute">/ {t.per}</span>
              </div>
              <div className="mt-2 font-mono text-xs text-ink-dim">{t.credits} credits</div>
              <ul className="mt-8 space-y-3 text-sm text-ink-dim">
                {t.features.map((f) => (<li key={f} className="flex items-center gap-3"><span className="text-flame">›</span>{f}</li>))}
              </ul>
              <Link to="/signup" className={`mt-8 ${t.best ? "btn btn-flame" : "btn btn-ghost"} w-full`} data-testid={`pricing-cta-${t.name.toLowerCase()}`}>
                Choose {t.name}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-bd bg-bg-elev">
      <div className="max-w-7xl mx-auto px-6 py-12 flex flex-wrap items-start justify-between gap-8">
        <div>
          <Logo size={22} />
          <p className="mt-4 text-sm text-ink-dim max-w-sm">
            ASKO API — Production-grade fashion AI infrastructure. Built for the
            engineers behind catalogues, marketplaces and creator tools.
          </p>
          <div className="mt-6 flex items-center gap-4 font-mono text-xs text-ink-mute">
            <span className="dot dot-green" /> all systems operational
          </div>
        </div>
        <div className="grid grid-cols-2 gap-12 text-sm">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute mb-3">Product</div>
            <ul className="space-y-2">
              <li><Link to="/docs" className="hover:text-flame">Docs</Link></li>
              <li><a href="#products" className="hover:text-flame">APIs</a></li>
              <li><a href="#pricing" className="hover:text-flame">Pricing</a></li>
              <li><Link to="/status" className="hover:text-flame">Status</Link></li>
            </ul>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute mb-3">Company</div>
            <ul className="space-y-2">
              <li><a href="#" className="hover:text-flame">About</a></li>
              <li><a href="#" className="hover:text-flame">Engineering blog</a></li>
              <li><a href="#" className="hover:text-flame">Privacy</a></li>
              <li><a href="#" className="hover:text-flame">Terms</a></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-bd">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between font-mono text-[11px] text-ink-mute uppercase tracking-widest">
          <span>© 2026 ASKO Labs</span>
          <span>Ʌ · build 1.0.0</span>
        </div>
      </div>
    </footer>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen">
      <Header />
      <Hero />
      <Bento />
      <CodeShow />
      <Pricing />
      <Footer />
    </div>
  );
}

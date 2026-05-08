import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Key, Beaker, History, BarChart3, Webhook, Settings as SettingsIcon,
  LogOut, BookOpen, Activity,
} from "lucide-react";
import { Logo } from "./Logo";
import { useAuth } from "../lib/auth";

const NAV = [
  { to: "/app",           icon: LayoutDashboard, label: "Overview",   end: true },
  { to: "/app/keys",      icon: Key,             label: "API Keys" },
  { to: "/app/playground/bg-remove", icon: Beaker, label: "Playground", match: "/app/playground" },
  { to: "/app/jobs",      icon: History,         label: "Jobs" },
  { to: "/app/usage",     icon: BarChart3,       label: "Usage" },
  { to: "/app/webhooks",  icon: Webhook,         label: "Webhooks" },
  { to: "/app/settings",  icon: SettingsIcon,    label: "Settings" },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="min-h-screen flex">
      <aside className="w-64 border-r border-bd bg-bg-elev/40 flex flex-col" data-testid="app-sidebar">
        <div className="px-5 h-14 flex items-center border-b border-bd">
          <Logo size={18} />
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          {NAV.map((n) => {
            const Icon = n.icon;
            return (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                data-testid={`nav-${n.label.toLowerCase().replace(/\s/g, "-")}`}
                className={({ isActive }) => {
                  const active = n.match
                    ? window.location.pathname.startsWith(n.match)
                    : isActive;
                  return `group flex items-center gap-3 px-3 py-2.5 text-sm transition-colors border-l-2 ${
                    active
                      ? "border-flame bg-bg text-ink"
                      : "border-transparent text-ink-dim hover:text-ink hover:bg-bg"
                  }`;
                }}
              >
                <Icon size={15} />
                <span>{n.label}</span>
              </NavLink>
            );
          })}

          <div className="px-3 mt-6 mb-2 font-mono text-[10px] uppercase tracking-widest text-ink-mute">External</div>
          <a href="/api/docs" target="_blank" rel="noreferrer" className="group flex items-center gap-3 px-3 py-2.5 text-sm text-ink-dim hover:text-ink" data-testid="nav-swagger">
            <BookOpen size={15} /> Swagger
          </a>
          <a href="/status" target="_blank" rel="noreferrer" className="group flex items-center gap-3 px-3 py-2.5 text-sm text-ink-dim hover:text-ink" data-testid="nav-public-status">
            <Activity size={15} /> Public Status
          </a>
        </nav>

        <div className="border-t border-bd p-3">
          <div className="px-2 py-2">
            <div className="text-[11px] font-mono text-ink-mute uppercase tracking-widest">Signed in</div>
            <div className="text-sm text-ink truncate" data-testid="sidebar-user-email">{user?.email}</div>
          </div>
          <button
            data-testid="sidebar-logout"
            onClick={async () => { await logout(); nav("/"); }}
            className="mt-1 w-full flex items-center gap-2 px-3 py-2 text-sm text-ink-dim hover:text-flame hover:bg-bg transition-colors"
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  );
}

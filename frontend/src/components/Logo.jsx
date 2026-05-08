import React from "react";

export function Logo({ size = 22, className = "" }) {
  return (
    <span
      className={`logo-mark inline-flex items-baseline gap-2 ${className}`}
      style={{ fontSize: size }}
      data-testid="brand-logo"
    >
      <span className="text-flame" style={{ fontWeight: 700 }}>Ʌ</span>
      <span className="tracking-tightest text-ink">ASKO</span>
    </span>
  );
}

export function LogoMark({ size = 28, className = "" }) {
  return (
    <span
      className={`logo-mark text-flame ${className}`}
      style={{ fontSize: size, fontWeight: 700, letterSpacing: "-0.06em" }}
    >
      Ʌ
    </span>
  );
}

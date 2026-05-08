/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
  theme: {
    extend: {
      colors: {
        bg:    { DEFAULT: "#09090B", elev: "#121214", up: "#18181B", hover: "#27272A" },
        bd:    { DEFAULT: "#27272A", muted: "#1F1F22", focus: "#52525B" },
        ink:   { DEFAULT: "#FAFAFA", dim: "#A1A1AA", mute: "#71717A" },
        flame: "#F97316",
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', "system-ui", "sans-serif"],
        head: ['"Outfit"', '"Cabinet Grotesk"', "sans-serif"],
        mono: ['"JetBrains Mono"', '"IBM Plex Mono"', "monospace"],
      },
      letterSpacing: {
        tightest: "-0.04em",
      },
      keyframes: {
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
        scan:    { "0%": { transform: "translateY(-100%)" }, "100%": { transform: "translateY(100%)" } },
      },
      animation: {
        shimmer: "shimmer 2.4s linear infinite",
        scan: "scan 2.6s linear infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

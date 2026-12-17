import type { Config } from "tailwindcss";

export default {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        village: {
          navy: "#0c2340",
          "navy-deep": "#071525",
          "navy-mid": "#153a5e",
          gold: "#c9a84c",
          "gold-light": "#e8d9a8",
          cream: "#f6f3ea",
          "cream-dark": "#e8e2d4",
          forest: "#1a4d3e",
          saffron: "#e8923a",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        te: ["var(--font-te)", "Noto Sans Telugu", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 8px 32px -8px rgba(12, 35, 64, 0.14)",
        header: "0 1px 0 rgba(12, 35, 64, 0.06)",
      },
      backgroundImage: {
        "hero-glow":
          "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(201, 168, 76, 0.15), transparent 60%)",
        "hero-dots":
          "radial-gradient(circle at 20% 30%, rgba(255,255,255,0.06) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(201,168,76,0.08) 0%, transparent 45%)",
      },
    },
  },
  plugins: [],
} satisfies Config;
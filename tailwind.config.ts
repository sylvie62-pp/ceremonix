import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        aub: { DEFAULT: "#4B2A7B", dark: "#2E1754" },
        ink: "#1B1530",
        gold: "#F2B54A",
        lil: "#F4F0FA",
        muted: "#4A4360",
        ok: "#0B6B37",
        wait: "#8A5300",
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;

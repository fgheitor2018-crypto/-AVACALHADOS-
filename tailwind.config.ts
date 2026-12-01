import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: { 900: "#0f1a3d", 800: "#16244f", 700: "#1d3070" },
        brand: { red: "#d9262c", redDark: "#b01c21" },
        gold: { 400: "#f7cf5a", 500: "#e8b23a", 600: "#c8921f" },
      },
      fontFamily: { display: ["var(--font-display)", "sans-serif"], body: ["var(--font-body)", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;

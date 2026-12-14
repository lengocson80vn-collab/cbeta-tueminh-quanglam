import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Ceremonial Vietnamese Buddhist Palette inspired by GHPGVN Hải Phòng
        dharma: {
          green: "#00843D",
          greenDark: "#006830",
          greenSoft: "#E8F5EE",
          maroon: "#4A1A0C",
          maroonMid: "#5E2411",
          maroonDeep: "#361106",
          crimson: "#8E1B22",
          crimsonDark: "#70141A",
          gold: "#F5C663",
          goldLight: "#FFE7A8",
          saffron: "#D97706",
          parchment: "#F6EFE0",
          paper: "#F7F8F5",
        },
      },
      fontFamily: {
        serif: ["'Noto Serif'", "'Times New Roman'", "Georgia", "serif"],
        sans: ["'Inter'", "system-ui", "-apple-system", "sans-serif"],
        han: ["'Noto Serif TC'", "'PMingLiU'", "'Songti TC'", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;

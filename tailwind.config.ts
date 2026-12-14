import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Mọi nền "trắng" dùng màu nâu kem; chữ trắng trên nền đậm giữ nguyên.
      backgroundColor: { white: "#F3E5CA" },
      colors: {
        // Pure 3-Color Ceremonial Buddhist Monastic Palette (Maroon-Brown · Crimson · Lotus Gold)
        dharma: {
          maroon: "#4A1A0C",
          maroonMid: "#5E2411",
          maroonDeep: "#361106",
          crimson: "#8E1B22",
          crimsonDark: "#70141A",
          crimsonSoft: "#FBF0EE",
          gold: "#F5C663",
          goldLight: "#FFE7A8",
          saffron: "#C47F17",
          saffronDark: "#9A600D",
          parchment: "#E8D4B0",
          paper: "#EDDDBF",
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

import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Nền thẻ sáng trắng / giấy kem vàng nhạt dễ đọc, tương phản cao.
      backgroundColor: { white: "#FFFFFF" },
      colors: {
        // Ceremonial Buddhist Monastic Palette (Bright Warm Parchment · Crimson · Lotus Gold)
        dharma: {
          maroon: "#4A1A0C",
          maroonMid: "#5E2411",
          maroonDeep: "#361106",
          crimson: "#8E1B22",
          crimsonDark: "#70141A",
          crimsonSoft: "#FBF0EE",
          gold: "#D97706",
          goldLight: "#FFE7A8",
          saffron: "#B45309",
          saffronDark: "#8A4B08",
          parchment: "#F8F2E6",
          paper: "#FFFDF8",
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

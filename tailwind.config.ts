import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        cream: "#faf7f2",
        ink: "#30271e",
        // Champagne gold and warm ivory from the ZahaED logo.
        brand: {
          50: "#fbf8f3",
          100: "#f3ede3",
          200: "#e6d7c4",
          300: "#d4c2ad",
          500: "#a98d6f",
          600: "#806448",
          700: "#5e4c3b",
        },
        // sage green - success
        sage: { 50: "#f2f8f4", 100: "#e0efe6", 200: "#c4dfcf", 500: "#5f9e7a", 600: "#4a8764", 700: "#376b4e" },
        // muted peach - warnings
        peach: { 50: "#fff6ef", 100: "#ffe9d9", 200: "#ffd5b8", 500: "#e8935a", 600: "#cf7a41", 700: "#a85a26" },
        // soft blue - info
        sky: { 50: "#f0f6fd", 100: "#dcebfa", 200: "#bcd8f3", 500: "#5b9bd5", 600: "#3b82c4", 700: "#2d68a0" },
      },
      boxShadow: {
        soft: "0 1px 2px rgba(42,36,56,0.04), 0 6px 20px rgba(42,36,56,0.05)",
      },
      borderRadius: { "2xl": "1rem", "3xl": "1.5rem" },
    },
  },
  plugins: [],
};
export default config;

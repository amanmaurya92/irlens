/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ["'JetBrains Mono'", "'Fira Code'", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        surface: {
          950: "#090b0f",
          900: "#0f1218",
          850: "#151922",
          800: "#1c222e",
          700: "#262e3d",
          600: "#354054",
        },
        paper: {
          50: "#ffffff",
          100: "#f6f6f3",
          200: "#ecece7",
          300: "#d7d7d0",
        },
      },
    },
  },
  plugins: [],
};

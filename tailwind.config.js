/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        background: "var(--app-background)",
        surface: "var(--app-surface)",
        elevated: "var(--app-elevated)",
        accent: "var(--app-accent)",
        primary: "var(--app-primary-text)",
        secondary: "var(--app-secondary-text)",
        muted: "var(--app-muted-text)",
        "theme-border": "var(--app-border)",
      },
    },
  },
  plugins: [],
};

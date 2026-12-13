/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        dash: {
          bg: "var(--dash-bg)",
          surface: "var(--dash-surface)",
          tile: "var(--dash-tile)",
          ink: "var(--dash-ink)",
          muted: "var(--dash-muted)",
          label: "var(--dash-label)",
          accent: "var(--dash-accent)",
          line: "var(--dash-line)",
          sidebar: "var(--dash-sidebar)",
          positive: "var(--dash-positive)",
          negative: "var(--dash-negative)",
          pink: {
            start: "var(--dash-pink-start)",
            end: "var(--dash-pink-end)",
          },
          sky: {
            start: "var(--dash-sky-start)",
            end: "var(--dash-sky-end)",
          },
          lavender: {
            start: "var(--dash-lavender-start)",
            end: "var(--dash-lavender-end)",
          },
          peach: "var(--dash-peach)",
          "blue-pale": "var(--dash-blue-pale)",
        },
        ink: "#172522",
        muted: "#74817c",
        canvas: "#f5f7f6",
        accent: "#147d64",
        "accent-soft": "#e4f2ed",
        line: "#e5ebe8",
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["Geist Mono", "ui-monospace", "monospace"],
      },
      boxShadow: {
        "dash-card": "0 8px 30px rgba(15, 23, 42, 0.06)",
        "dash-card-hover": "0 14px 36px rgba(15, 23, 42, 0.10)",
        panel: "0 18px 42px -26px rgba(31, 69, 57, 0.22)",
      },
      borderRadius: {
        "dash-card": "24px",
        "dash-tile": "16px",
      },
      keyframes: {
        rise: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        rise: "rise 550ms cubic-bezier(0.16, 1, 0.3, 1) both",
        shimmer: "shimmer 1.8s infinite",
      },
    },
  },
  plugins: [],
};

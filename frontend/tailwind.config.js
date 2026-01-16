/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html",
  ],
  theme: {
    extend: {
      colors: {
        background: "#050505",
        foreground: "#FFFFFF",
        card: {
          DEFAULT: "#0F0F10",
          foreground: "#FFFFFF"
        },
        popover: {
          DEFAULT: "#0F0F10",
          foreground: "#FFFFFF"
        },
        primary: {
          DEFAULT: "#00FF94",
          foreground: "#000000"
        },
        secondary: {
          DEFAULT: "#00E5FF",
          foreground: "#000000"
        },
        muted: {
          DEFAULT: "#1A1A1A",
          foreground: "#A1A1AA"
        },
        accent: {
          DEFAULT: "#1A1A1A",
          foreground: "#FFFFFF"
        },
        destructive: {
          DEFAULT: "#FF3B30",
          foreground: "#FFFFFF"
        },
        border: "#27272A",
        input: "#27272A",
        ring: "#00FF94",
        surface: "#0F0F10",
        "surface-highlight": "#1A1A1A"
      },
      borderRadius: {
        lg: "2px",
        md: "1px",
        sm: "0px"
      },
      fontFamily: {
        heading: ["Chakra Petch", "sans-serif"],
        body: ["IBM Plex Sans", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"]
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" }
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" }
        },
        "pulse-glow": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.5" }
        },
        "scan-line": {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100vh)" }
        }
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
        "scan-line": "scan-line 8s linear infinite"
      }
    }
  },
  plugins: [require("tailwindcss-animate")]
};

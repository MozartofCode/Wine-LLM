import type { Config } from "tailwindcss"

const config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
    "*.{js,ts,jsx,tsx,mdx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        ink: "#17251F",
        paper: "#F4F6F3",
        bottle: { 100: "#DCE7E0", 600: "#2A6450", 800: "#173F32", 900: "#102D24" },
        // Claret. Kept under Tailwind's "rose" name so existing classes follow it.
        rose: {
          50: "#F8F3F5",
          100: "#EDE2E6",
          200: "#DCC8CF",
          300: "#C39DAA",
          400: "#A86E80",
          500: "#92465E",
          600: "#84304C",
          700: "#761D3B",
          800: "#62142F",
          900: "#4A0E23",
          950: "#2B0713",
        },
        // Straw, the color of a white wine against paper.
        amber: {
          50: "#FAF7E8",
          100: "#F3ECC9",
          200: "#E8DC9F",
          300: "#DBC870",
          400: "#CBB149",
          500: "#AE9330",
          600: "#8B7423",
          700: "#6D5A1D",
          800: "#54451A",
          900: "#3F3416",
          950: "#2A220E",
        },
      },
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      // Separation comes from borders and space; only floating things cast a shadow.
      boxShadow: { sm: "none" },
      borderRadius: {
        "3xl": "14px",
        "2xl": "10px",
        xl: "8px",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config

export default config

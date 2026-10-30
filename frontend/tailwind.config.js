/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        surface: {
          DEFAULT: 'var(--surface)',
          secondary: 'var(--surface-secondary)',
          elevated: 'var(--surface-elevated)',
        },
        border: 'var(--border)',
        accent: {
          DEFAULT: '#C6F432', // Electric Lime
          hover: '#B5E422',
          muted: 'rgba(198, 244, 50, 0.15)',
          glow: 'rgba(198, 244, 50, 0.35)',
          foreground: '#0B0B0F',
        },
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)',
        },
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)',
        },
        success: '#10B981',
        warning: '#F59E0B',
        destructive: '#EF4444',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Space Grotesk', 'sans-serif'],
        serif: ['Instrument Serif', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'glow-accent': '0 0 30px -5px rgba(198, 244, 50, 0.3)',
        'glow-sm': '0 0 15px -3px rgba(198, 244, 50, 0.2)',
        'subtle': '0 4px 20px -2px rgba(0, 0, 0, 0.3)',
      },
      keyframes: {
        'marquee': {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'shimmer': {
          '100%': { transform: 'translateX(100%)' },
        },
        'stamp': {
          '0%': { transform: 'scale(2.5) rotate(-15deg)', opacity: '0' },
          '70%': { transform: 'scale(0.95) rotate(-3deg)', opacity: '1' },
          '100%': { transform: 'scale(1) rotate(-4deg)', opacity: '1' },
        },
      },
      animation: {
        'marquee': 'marquee 28s linear infinite',
        'marquee-fast': 'marquee 18s linear infinite',
        'shimmer': 'shimmer 2s infinite',
        'stamp': 'stamp 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
      },
    },
  },
  plugins: [],
}

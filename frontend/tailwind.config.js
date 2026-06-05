/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['Syne', 'sans-serif'],
        body: ['DM Sans', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace'],
      },
      colors: {
        bg: {
          primary: '#040d12',
          secondary: '#071620',
          tertiary: '#0b1e2d',
          panel: '#0d1f2e',
        },
        accent: {
          DEFAULT: '#00e5ff',
          dim: '#00b4cc',
          green: '#39ff8f',
        },
        risk: {
          critical: '#ff3d5a',
          high: '#ff8c42',
          moderate: '#7c83fd',
          low: '#39ff8f',
        },
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'slide-in': 'slideIn 0.3s ease forwards',
        ticker: 'ticker 30s linear infinite',
        shimmer: 'shimmer 1.5s infinite',
      },
      keyframes: {
        slideIn: {
          from: { opacity: 0, transform: 'translateY(10px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        ticker: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200%' },
          '100%': { backgroundPosition: '-200%' },
        },
      },
    },
  },
  plugins: [],
};

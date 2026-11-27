import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-outfit)', 'Outfit', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        serif: ['var(--font-outfit)', 'Outfit', 'sans-serif'],
        mono: ['var(--font-outfit)', 'Outfit', 'sans-serif'],
      },
      colors: {
        cpcb: {
          good: '#10b981',
          satisfactory: '#84cc16',
          moderate: '#eab308',
          poor: '#f97316',
          veryPoor: '#ef4444',
          severe: '#881337',
        },
      },
      animation: {
        'subtle-pulse': 'subtlePulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'ambient-drift': 'ambientDrift 28s ease-in-out infinite alternate',
      },
      keyframes: {
        subtlePulse: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.45', transform: 'scale(0.92)' },
        },
        ambientDrift: {
          '0%': { transform: 'translate(-4%, -3%) scale(1)' },
          '100%': { transform: 'translate(5%, 4%) scale(1.08)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;

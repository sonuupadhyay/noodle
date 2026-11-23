/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        brand: {
          50: '#edf7ff',
          100: '#d9ecff',
          200: '#bedfff',
          300: '#93c7ff',
          400: '#60a7ff',
          500: '#387ef5',
          600: '#225edf', // QUREO Primary Interactive Blue
          700: '#1e45b2', // Deep Royal Blue
          800: '#1f3b8c',
          900: '#1d356f',
          950: '#081426', // Deep Midnight
          DEFAULT: '#225edf',
        },
        slate: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
        },
        qureoTeal: {
          400: '#20c8c0',
          500: '#0fb5af',
        },
        maroon: {
          DEFAULT: '#225edf',
          deep: '#1e45b2',
          dark: '#081426',
          light: '#60a7ff',
        },
        jainGreen: {
          DEFAULT: '#059669',
          deep: '#047857',
          dark: '#064e3b',
          light: '#10b981',
          bg: '#ecfdf5',
        },
        gold: {
          DEFAULT: '#F59E0B',
          amber: '#F59E0B',
          light: '#FEF3C7',
          dark: '#B45309',
        },
        saffron: {
          DEFAULT: '#F59E0B',
          gold: '#F59E0B',
          light: '#FFFBEB',
          dark: '#B45309',
        },
        green: {
          DEFAULT: '#059669',
          pure: '#047857',
          light: '#ecfdf5',
          dark: '#064e3b',
        },
        cream: {
          DEFAULT: '#f8fafc',
          dark: '#e2e8f0',
          light: '#ffffff',
        },
        railBlue: {
          DEFAULT: '#225edf',
          light: '#60a7ff',
          dark: '#1e45b2',
        },
        ink: {
          DEFAULT: '#0f172a',
          light: '#475569',
          dark: '#020617',
        }
      },
      boxShadow: {
        'panel': '0 30px 60px -42px rgba(16, 45, 97, 0.45)',
        'card': '0 10px 30px -15px rgba(15, 23, 42, 0.08)',
        'card-hover': '0 20px 50px -20px rgba(34, 94, 223, 0.18)',
        'floating': '0 40px 80px -30px rgba(8, 20, 38, 0.45)',
        'glow': '0 0 35px rgba(34, 94, 223, 0.25)',
        'glow-teal': '0 0 35px rgba(15, 181, 175, 0.3)',
      }
    },
  },
  plugins: [],
}

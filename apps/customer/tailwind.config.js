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
          50: '#FCE8E8',   // Primary Light Red
          100: '#F8D7DA',  // Soft Rose
          200: '#F1D9DC',  // Soft Border
          300: '#E8A0A8',  // Premium Rose
          400: '#D9727E',  // Warm Rose
          500: '#C94C5A',  // Primary Red
          600: '#C94C5A',  // Primary Button & Accent
          700: '#A93647',  // Primary Button Hover
          800: '#8F2638',  // Deep Burgundy
          900: '#651B2B',  // Dark Wine
          950: '#24151A',  // Headings / Deep Plum
          DEFAULT: '#C94C5A',
        },
        pjm: {
          primary: 'var(--primary)',
          hover: 'var(--primary-hover)',
          light: 'var(--primary-light)',
          soft: 'var(--soft-rose)',
          rose: 'var(--secondary)',
          burgundy: 'var(--burgundy)',
          wine: 'var(--dark-wine)',
          bg: 'var(--background)',
          bgSecondary: 'var(--background-secondary)',
          section: 'var(--section-bg)',
          surface: 'var(--surface)',
          text: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
          heading: 'var(--heading)',
          border: 'var(--border)',
          inputBorder: 'var(--input-border)',
        },
        slate: {
          50: '#FFFAFA',   // Main Background
          100: '#FFF3F3',  // Secondary Background
          200: '#F1D9DC',  // Soft Border
          300: '#EBD0D4',  // Input Border
          400: '#94858A',  // Muted Text
          500: '#7D6B70',  // Subtle Secondary
          600: '#66565A',  // Secondary Text
          700: '#4A3A3E',  // Rich Secondary
          800: '#24151A',  // Headings
          900: '#24151A',  // Headings
          950: '#171219',  // Primary Text
        },
        qureoTeal: {
          400: '#E8A0A8',
          500: '#C94C5A',
        },
        maroon: {
          DEFAULT: '#8F2638',
          deep: '#651B2B',
          dark: '#651B2B',
          light: '#FCE8E8',
        },
        jainGreen: {
          DEFAULT: '#059669',
          deep: '#047857',
          dark: '#064e3b',
          light: '#10b981',
          bg: '#ecfdf5',
        },
        gold: {
          DEFAULT: '#D97706',
          amber: '#F59E0B',
          light: '#FEF3C7',
          dark: '#B45309',
        },
        saffron: {
          DEFAULT: '#E8A0A8',
          gold: '#C94C5A',
          light: '#FFF3F3',
          dark: '#8F2638',
        },
        green: {
          DEFAULT: '#059669',
          pure: '#047857',
          light: '#ecfdf5',
          dark: '#064e3b',
        },
        cream: {
          DEFAULT: '#FFF3F3',
          dark: '#FCEBEC',
          light: '#FFFAFA',
        },
        brandAccent: {
          DEFAULT: '#8F2638',
          light: '#C94C5A',
          dark: '#651B2B',
        },
        ink: {
          DEFAULT: '#171219',
          light: '#66565A',
          dark: '#24151A',
        }
      },
      boxShadow: {
        'panel': '0 30px 60px -42px rgba(101, 27, 43, 0.35)',
        'card': '0 10px 30px -15px rgba(143, 38, 56, 0.08)',
        'card-hover': '0 20px 50px -20px rgba(143, 38, 56, 0.16)',
        'floating': '0 40px 80px -30px rgba(36, 21, 26, 0.25)',
        'glow': '0 0 35px rgba(201, 76, 90, 0.22)',
        'glow-rose': '0 0 35px rgba(232, 160, 168, 0.28)',
      }
    },
  },
  plugins: [],
}

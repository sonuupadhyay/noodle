/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        maroon: {
          DEFAULT: '#0284C7', // Sky Blue 600
          deep: '#0369A1',    // Sky Blue 700
          dark: '#0C4A6E',    // Sky Blue 900
          light: '#38BDF8',   // Sky Blue 400
        },
        jainGreen: {
          DEFAULT: '#0A5C2C',
          deep: '#063D1D',
          dark: '#0A5326',
          light: '#10B981',
          bg: '#ECFDF5',
        },
        gold: {
          DEFAULT: '#D4AF37',
          amber: '#F59E0B',
          light: '#FEF3C7',
          dark: '#B45309',
        },
        saffron: {
          DEFAULT: '#D4AF37',
          gold: '#F59E0B',
          light: '#FFFBEB',
          dark: '#B45309',
        },
        green: {
          DEFAULT: '#0A5C2C',
          pure: '#0D6E33',
          light: '#ECFDF5',
          dark: '#063D1D',
        },
        cream: {
          DEFAULT: '#F0F9FF', // Sky Blue tint (replaces yellow background)
          dark: '#E0F2FE',    // Sky 100
          light: '#F8FCFF',   // Subtle Sky 50
        },
        railBlue: {
          DEFAULT: '#0284C7',
          light: '#38BDF8',
          dark: '#0369A1',
        },
        ink: {
          DEFAULT: '#1F2937',
          light: '#4B5563',
          dark: '#111827',
        }
      }
    },
  },
  plugins: [],
}


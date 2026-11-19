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
          DEFAULT: '#800020',
          deep: '#8B1A1A',
          dark: '#5E0F14',
          light: '#9E1B32',
        },
        saffron: {
          DEFAULT: '#E6A23C',
          gold: '#F2B84B',
          light: '#FDF6EC',
          dark: '#B88230',
        },
        green: {
          DEFAULT: '#315B40',
          pure: '#1F6B3A',
          light: '#E8F5E9',
          dark: '#144626',
        },
        cream: {
          DEFAULT: '#F0F9FF', // Sky Blue tint (replaces yellow background)
          dark: '#E0F2FE',    // Sky 100
          light: '#F8FCFF',   // Subtle Sky 50
        },
        railBlue: {
          DEFAULT: '#1E4FA3',
          light: '#3B82F6',
          dark: '#14356D',
        },
        ink: {
          DEFAULT: '#2B2B2B',
          light: '#4B5563',
          dark: '#111827',
        }
      }
    },
  },
  plugins: [],
}


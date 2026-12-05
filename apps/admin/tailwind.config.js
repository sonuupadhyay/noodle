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
          DEFAULT: '#C94C5A', // Primary Red
          deep: '#8F2638',    // Deep Burgundy
          dark: '#651B2B',    // Dark Wine
          light: '#E8A0A8',   // Premium Rose
        },
        saffron: {
          DEFAULT: '#E8A0A8',
          gold: '#C94C5A',
          light: '#FFF3F3',
          dark: '#8F2638',
        },
        green: {
          DEFAULT: '#315B40',
          pure: '#1F6B3A',
          light: '#E8F5E9',
          dark: '#144626',
        },
        cream: {
          DEFAULT: '#FFFAFA', // Main Background
          dark: '#FCE8E8',    // Light Red Surface
          light: '#FFF3F3',   // Secondary Background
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
      }
    },
  },
  plugins: [],
}


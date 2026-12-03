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
          dark: '#A93647',    // Button Hover / Dark Rose
          deep: '#651B2B',    // Dark Wine
          light: '#E8A0A8',   // Premium Rose
        },
        saffron: {
          DEFAULT: '#8F2638', // Deep Burgundy accent
          gold: '#C94C5A',
          light: '#FCE8E8',   // Primary Light Red
          dark: '#651B2B',
        },
        cream: {
          DEFAULT: '#FFFAFA', // Main Background
          dark: '#FFF3F3',    // Secondary Background
        },
        green: {
          DEFAULT: '#166534',
          pure: '#15803D',
          light: '#ECFDF5',
        },
      }
    },
  },
  plugins: [],
}


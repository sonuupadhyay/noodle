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
          dark: '#0369A1',    // Sky Blue 700
          deep: '#0C4A6E',    // Sky Blue 900
          light: '#38BDF8',   // Sky Blue 400
        },
        saffron: {
          DEFAULT: '#E6A23C',
          gold: '#F2B84B',
          light: '#FDF6EC',
          dark: '#B88230',
        },
        cream: {
          DEFAULT: '#F0F9FF', // Sky 50
          dark: '#E0F2FE',    // Sky 100
        },
        green: {
          DEFAULT: '#315B40',
          pure: '#1F6B3A',
          light: '#E8F5E9',
        },
        railBlue: '#1E4FA3',
      }
    },
  },
  plugins: [],
}


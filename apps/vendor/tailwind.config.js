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
          dark: '#5E0F14',
          light: '#9E1B32',
        },
        saffron: {
          DEFAULT: '#E6A23C',
          gold: '#F2B84B',
          light: '#FDF6EC',
          dark: '#B88230',
        },
        cream: {
          DEFAULT: '#FFF8EC',
          dark: '#F7E7CD',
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


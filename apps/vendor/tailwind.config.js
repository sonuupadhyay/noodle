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
          DEFAULT: '#C94C5A',
          dark: '#A93647',
          deep: '#651B2B',
          light: '#E8A0A8',
        },
        saffron: {
          DEFAULT: '#8F2638',
          gold: '#C94C5A',
          light: '#FCE8E8',
          dark: '#651B2B',
        },
        cream: {
          DEFAULT: '#FFFAFA',
          dark: '#FFF3F3',
        },
        green: {
          DEFAULT: '#16A34A',
          pure: '#15803D',
          light: '#DCFCE7',
        },
        brandAccent: '#8F2638',
      }
    },
  },
  plugins: [],
}

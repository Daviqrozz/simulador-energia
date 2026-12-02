/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sunne: {
          orange: '#FF5F00',
          'orange-hover': '#E55500',
          'orange-light': '#FF873D',
          amber: '#FFB000',
          forest: '#193B34',
          dark: '#0A1916',
          ink: '#1F2B33',
          surface: '#F4F8F8',
          border: '#E6EDED',
        },
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        agri: {
          dark: '#14532d',
          primary: '#166534',
          fresh: '#22c55e',
          light: '#dcfce7',
          cream: '#fdfcf7',
          sand: '#f5f2e8',
          gold: '#eab308',
          amber: '#ca8a04',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(20, 83, 45, 0.08)',
        card: '0 2px 12px -1px rgba(15, 23, 42, 0.06)',
      },
    },
  },
  plugins: [],
};

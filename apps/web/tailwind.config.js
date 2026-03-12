/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        roam: {
          purple: '#6D28D9',
          dark: '#111827',
        },
      },
    },
  },
  plugins: [],
};

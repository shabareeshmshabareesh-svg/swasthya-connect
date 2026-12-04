/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#ecf6f1', 100: '#d3eadf', 600: '#1a6b4a', 700: '#14583f', 800: '#0f4532', 900: '#0b3326' },
        accent: { 50: '#e6f7f6', 500: '#14a39a', 600: '#0d8a82' },
        surface: '#f4f6f5',
      },
      boxShadow: { card: '0 1px 2px rgba(11,51,38,.05), 0 4px 14px rgba(11,51,38,.06)' },
      fontFamily: { sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'] },
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        police: {
          dark: '#070A13',
          card: '#0F172A',
          accent: '#3B82F6',
          emerald: '#10B981',
          gold: '#F59E0B',
          crimson: '#EF4444',
          slate: '#1E293B',
        }
      }
    },
  },
  plugins: [],
}

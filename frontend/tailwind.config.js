/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#0F172A', // Slate 900 - Primary Brand color
          800: '#1e293b',
          900: '#0f172a',
        },
        accent: {
          500: '#3B82F6', // Blue 500 - Accent Brand color
        }
      }
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#07080C',
          900: '#0C0E14',
          800: '#13151D',
          700: '#1B1E29',
        },
        accent: {
          DEFAULT: '#3B82F6',
          bright: '#5BA3FF',
          glow: 'rgba(59, 130, 246, 0.35)',
        },
        mint: {
          DEFAULT: '#34D399',
          glow: 'rgba(52, 211, 153, 0.28)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(0, 0, 0, 0.35)',
        fab: '0 12px 28px rgba(59, 130, 246, 0.45)',
        nav: '0 -8px 40px rgba(0, 0, 0, 0.45)',
      },
      maxWidth: {
        app: '430px',
      },
    },
  },
  plugins: [],
}

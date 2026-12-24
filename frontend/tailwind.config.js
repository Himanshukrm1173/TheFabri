/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#F9F8F5',
          100: '#F4F3EF',
          200: '#ECEAE4',
          300: '#DFDCD4',
        },
        studio: {
          bg: '#F4F3EF',
          surface: '#EAE8E2',
          border: '#E2E0D8',
          text: '#111111',
          muted: '#666666',
        },
        darkbg: {
          900: '#0A0A0A',
          800: '#121212',
          700: '#1C1C1C',
          600: '#2A2A2A',
        },
        ink: {
          900: '#111111',
          800: '#1C1C1C',
          700: '#2E2E2E',
          600: '#4A4A4A',
          500: '#666666',
          400: '#8E8E8E',
          300: '#CCCCCC',
        },
        burgundy: {
          DEFAULT: '#7B1427',
          dark: '#5C0D1B',
          light: '#911B30',
        },
        champagne: {
          DEFAULT: '#D4AF6A',
          light: '#E6C98E',
          dark: '#9A7B3E',
        },
        'accent-lime': '#D4AF6A',
        accent: {
          lime: '#D4AF6A',
          gold: '#D4AF6A',
        },
        brand: {
          red: '#D92638',
          crimson: '#7B1427',
          gold: '#D4AF6A',
          lime: '#D4AF6A',
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        mono: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      letterSpacing: {
        tighter: '-0.04em',
        tight: '-0.025em',
      },
      boxShadow: {
        'pill': '0 1px 4px rgba(0, 0, 0, 0.04)',
        'nav': '0 2px 10px rgba(0, 0, 0, 0.04)',
        'card': '0 4px 20px rgba(0, 0, 0, 0.05)',
      }
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Poppins', 'Roboto', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
        },
        accent: {
          50: '#fefce8',
          100: '#fef9c3',
          200: '#fef08a',
          300: '#fde047',
          400: '#facc15',
          500: '#eab308',
          600: '#ca8a04',
          700: '#a16207',
          800: '#854d0e',
          900: '#713f12',
        },
        cream: {
          50: '#fdfbf7',
          100: '#faf6eb',
          200: '#f5edd6',
          300: '#efe3bc',
          400: '#e8d69d',
          500: '#dfc57b',
          600: '#d4af52',
          700: '#c4933a',
          800: '#a67732',
          900: '#8a622c',
        },
        brown: {
          50: '#f5f0eb',
          100: '#e8ddd3',
          200: '#d4c4b0',
          300: '#bba380',
          400: '#9e7d51',
          500: '#8a6b42',
          600: '#705636',
          700: '#5c452e',
          800: '#4d3a27',
          900: '#423123',
        },
        dark: {
          50: '#fafafa',
          100: '#f5f5f5',
          200: '#e5e5e5',
          300: '#d4d4d4',
          400: '#a3a3a3',
          500: '#737373',
          600: '#525252',
          700: '#404040',
          800: '#262626',
          900: '#171717',
          950: '#0a0a0a',
        }
      }
    },
  },
  plugins: [],
}

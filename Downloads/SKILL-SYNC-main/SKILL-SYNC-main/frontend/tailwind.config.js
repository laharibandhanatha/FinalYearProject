/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        primary: {
          50: '#fdf8f0',
          100: '#faecd8',
          200: '#f5d7b5',
          300: '#edbe8a',
          400: '#e5a264',
          500: '#d98b45',
          600: '#b56f37',
          700: '#8f562d',
          800: '#6f4227',
          900: '#563420',
          950: '#2d1a0f',
        },
        accent: {
          50: '#fdf8f0',
          100: '#faecd8',
          200: '#f5d7b5',
          300: '#edbe8a',
          400: '#e5a264',
          500: '#d98b45',
          600: '#b56f37',
          700: '#8f562d',
          800: '#6f4227',
          900: '#563420',
          950: '#2d1a0f',
        },
        gray: {
          50: '#fdfbf7',
          100: '#faf6ed',
          200: '#f3ebd6',
          300: '#e8d9b8',
          400: '#d9c294',
          500: '#c4a672',
          600: '#a88a58',
          700: '#8b6f47',
          800: '#6f563a',
          900: '#54422f',
          950: '#2e2218',
        },
      },
      boxShadow: {
        'soft': '0 2px 8px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.06)',
        'medium': '0 4px 16px rgba(0, 0, 0, 0.08), 0 2px 4px rgba(0, 0, 0, 0.06)',
        'large': '0 8px 32px rgba(0, 0, 0, 0.12), 0 4px 8px rgba(0, 0, 0, 0.08)',
        'glow': '0 0 20px rgba(181, 111, 55, 0.25)',
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      transitionDuration: {
        '400': '400ms',
      },
      transitionTimingFunction: {
        'smooth': 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Inter', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        mono: ['Inter', 'sans-serif'],
      },
      colors: {
        saffron: {
          50: '#fff1f4',
          100: '#ffe0e8',
          200: '#ffc2d1',
          300: '#ff8fab',
          400: '#ff5c7a',
          500: '#FF3355',
          600: '#e0244d',
          700: '#c2183f',
          800: '#9c1233',
          900: '#7a0e28',
        },
        azure: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#0284c7',
          500: '#00b4d8',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
        },
      },
      boxShadow: {
        saffron: '0 8px 28px rgba(255, 51, 85, 0.25)',
        azure: '0 8px 28px rgba(0, 180, 216, 0.25)',
      },
    },
  },
  plugins: [],
}

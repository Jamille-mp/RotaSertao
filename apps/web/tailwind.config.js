/** @type {import('tailwindcss').Config} */
export default {
  content: { relative: true, files: ['./index.html', './src/**/*.{js,jsx}'] },
  theme: {
    extend: {
      colors: {
        ink: '#17221b',
        canvas: '#f4f5f1',
        line: '#dfe3da',
        ember: '#d45d2c',
        sage: '#55705c',
      },
      fontFamily: {
        sans: ['"Public Sans"', 'sans-serif'],
        display: ['"Archivo"', 'sans-serif'],
      },
      boxShadow: {
        panel: '0 1px 2px rgb(23 34 27 / 0.05)',
      },
    },
  },
  plugins: [],
};

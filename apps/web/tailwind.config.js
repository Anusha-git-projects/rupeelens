export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['DM Sans Variable', 'ui-sans-serif', 'system-ui'] },
      colors: {
        ink: '#30243a',
        accent: '#694477',
        amberx: '#8a4e17',
        plum: { 900: '#503157' },
        slate: {
          50: '#faf6f3',
          100: '#f1eae7',
          200: '#e7dcd9',
          500: '#746776',
          600: '#65566c',
          900: '#30243a',
        },
      },
    },
  },
  plugins: [],
};

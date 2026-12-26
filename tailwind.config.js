/** Colours come from the BRAC University crest (royal blue, black, grey)
 *  and the BSRM School of Engineering mark (navy, yellow). */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff1fb', 100: '#dfe3f6', 200: '#c0c8ec', 300: '#96a3de', 400: '#6677c9', 500: '#4254b3',
          600: '#2b3c96', 700: '#24327d', 800: '#1d2965', 900: '#151e4b', 950: '#0b1233',
        },
        sun: { 50: '#fff9e6', 100: '#fff0bf', 200: '#ffe486', 300: '#ffd955', 400: '#ffcd34', 500: '#eab308', 700: '#7a5a00', 800: '#5c4400' },
      },
      fontFamily: {
        sans: ['"Public Sans Variable"', 'system-ui', 'sans-serif'],
        heading: ['"Archivo Variable"', 'system-ui', 'sans-serif'],
      },
      animation: { fade: 'fade 0.9s ease-out both' },
      keyframes: { fade: { from: { opacity: 0 }, to: { opacity: 1 } } },
      boxShadow: {
        card: '0 1px 2px rgb(21 30 75 / .06), 0 8px 24px -12px rgb(21 30 75 / .18)',
        lift: '0 2px 4px rgb(21 30 75 / .06), 0 24px 48px -20px rgb(21 30 75 / .35)',
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F3F0E6',
        paper: '#FFFDF7',
        ink: '#171717',
        muted: '#77736C',
        coral: '#FF7892',
        mint: '#A9EBC2',
        lavender: '#C8B5F2',
        peach: '#FFC9A8',
        butter: '#FFE69A',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        mono: ['"Space Mono"', 'ui-monospace', 'monospace'],
        sans: ['"DM Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        nb: '3px 3px 0px #171717',
        'nb-lg': '5px 5px 0px #171717',
        'nb-sm': '2px 2px 0px #171717',
      },
    },
  },
  plugins: [],
};

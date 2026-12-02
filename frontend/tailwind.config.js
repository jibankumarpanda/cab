/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        uber: {
          black: '#000000',
          charcoal: '#111111',
          gray900: '#1A1A1A',
          gray800: '#292929',
          gray600: '#545454',
          gray500: '#757575',
          gray200: '#EEEEEE',
          gray100: '#F6F6F6',
          green: '#05944F',
          blue: '#276EF1',
          red: '#E11900',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

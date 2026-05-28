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
        primary: {
          DEFAULT: '#003A70',
          50:  '#E6EEF7',
          100: '#C0D5E9',
          200: '#96B8D9',
          300: '#6B9BC9',
          400: '#4B82BD',
          500: '#2B6AB1',
          600: '#1F5A9E',
          700: '#0F4786',
          800: '#003A70',
          900: '#002650',
        },
        gold: {
          DEFAULT: '#D4AF37',
          50:  '#FBF6E2',
          100: '#F5E9B7',
          200: '#EDDA88',
          300: '#E5CB58',
          400: '#DFBF35',
          500: '#D4AF37',
          600: '#B8952A',
          700: '#9A7B1E',
          800: '#7C6215',
          900: '#5E4A0C',
        },
        slate: {
          750: '#293548',
          850: '#1a2535',
        }
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        display: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0,0,0,0.08), 0 1px 2px -1px rgba(0,0,0,0.08)',
        'card-md': '0 4px 6px -1px rgba(0,0,0,0.07), 0 2px 4px -2px rgba(0,0,0,0.07)',
        'gold': '0 0 0 3px rgba(212,175,55,0.25)',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.25s ease-out',
        'shimmer': 'shimmer 1.5s infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#effdfa',
          100: '#d6f8f1',
          200: '#b0efe4',
          300: '#7ce0d1',
          400: '#45c9b9',
          500: '#22b0a3',
          600: '#158d85',
          700: '#14716c',
          800: '#155a57',
          900: '#164b49',
        },
      },
      boxShadow: {
        card: '0 6px 24px -8px rgba(15, 118, 110, 0.18)',
        float: '0 18px 40px -12px rgba(15, 118, 110, 0.35)',
      },
      animation: {
        'pulse-ring': 'pulse-ring 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float-slow': 'float-slow 6s ease-in-out infinite',
        'fade-up': 'fade-up 0.35s ease-out both',
      },
      keyframes: {
        'pulse-ring': {
          '0%': { transform: 'scale(0.95)', opacity: '0.7' },
          '75%, 100%': { transform: 'scale(1.35)', opacity: '0' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-7px)' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};

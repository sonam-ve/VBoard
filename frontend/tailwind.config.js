/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#1B2A4A', light: '#253A62', dark: '#111D33' },
        brand: { DEFAULT: '#2E5FA3', light: '#3B74BF', dark: '#254F8F' },
        danger: { DEFAULT: '#C8202F', light: '#E53545', dark: '#A81A27' },
        surface: '#F0F4FF',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        display: ['"Syne"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        card: '0 2px 12px rgba(27,42,74,0.08)',
        modal: '0 20px 60px rgba(0,0,0,0.28)',
        nav: '0 4px 32px rgba(27,42,74,0.18)',
      },
    }
  },
  plugins: []
};

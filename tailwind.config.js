/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      colors: {
        cream: '#FDF8F3',
        blush: '#F4D4D4',
        sage: '#9BB09E',
        espresso: '#4A3228',
        warmwood: '#C89B7B',
        brandPrimary: 'var(--color-primary)',
        brandAccent: 'var(--color-accent)',
        brandBotanical: 'var(--color-botanical)',
        brandSurface: 'var(--color-surface)',
      },
    },
  },
  plugins: [],
};

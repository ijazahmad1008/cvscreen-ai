/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: '#2F6BFF',
          purple: '#7C5CFF',
          teal: '#19C2B5',
          navy: '#0B1530',
          bg: '#F5F8FF',
          surface: '#FFFFFF',
          darkBg: '#080E1E',
          darkSurface: '#0E172E',
          darkBorder: '#1E293B',
        },
        primary: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          fg: 'var(--primary-fg)',
          subtle: 'var(--primary-subtle)',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'sans-serif'],
        heading: ['var(--font-poppins)', 'Poppins', 'sans-serif'],
      },
      borderRadius: {
        'card': '16px',
        'subtle': '12px',
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(15, 23, 42, 0.05)',
        'card': '0 8px 30px rgba(0, 0, 0, 0.04)',
        'float': '0 20px 40px -10px rgba(47, 107, 255, 0.15)',
      },
    },
  },
  plugins: [],
};

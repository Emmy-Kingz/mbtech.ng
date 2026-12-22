/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './admin.html', './crm.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: '#0056b3',
          blueHover: '#004494',
          orange: '#f97316',
          dark: '#0f172a',
          green: '#059669',
          purple: '#7c3aed',
          // admin/CRM scale
          50: '#eff6ff', 100: '#dbeafe', 500: '#3b82f6', 600: '#0056b3', 700: '#004494',
        },
      },
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'] },
      animation: { float: 'float 6s ease-in-out infinite' },
      keyframes: {
        float: { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
      },
    },
  },
  plugins: [],
};

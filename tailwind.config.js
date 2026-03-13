/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Notion-style colors from CSS variables
        'bg-primary': '#ffffff',
        'bg-secondary': '#f7f6f3',
        'bg-hover': '#efefef',
        'bg-active': '#e8e8e8',
        'text-primary': '#37352f',
        'text-secondary': '#787774',
        'text-light': '#9b9a97',
        'border': '#e8e8e8',
        'accent-blue': '#2383e2',
        'accent-blue-light': '#e8f4fd',
        'accent-green': '#0f7b6c',
        'accent-green-light': '#dbeddb',
        'accent-orange': '#d9730d',
        'accent-orange-light': '#fae0b5',
        'accent-red': '#e03e3e',
        'accent-purple': '#9065b0',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Helvetica', 'Arial', 'sans-serif'],
        mono: ['SF Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      borderRadius: {
        'sm': '4px',
        'DEFAULT': '6px',
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.05)',
      }
    },
  },
  plugins: [],
}

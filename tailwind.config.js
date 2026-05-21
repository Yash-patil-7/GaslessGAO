/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          bg: "#0B0F19",
          card: "#151D30",
          border: "#1F2E4D",
          text: "#F3F4F6",
        },
        brand: {
          teal: "#0D9488",
          lightTeal: "#14B8A6",
          blue: "#3B82F6",
          cyan: "#06B6D4",
        }
      }
    },
  },
  plugins: [],
}


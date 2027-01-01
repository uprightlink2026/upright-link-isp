/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: "#f5820d",
        "brand-dark": "#d96b00",
        "brand-soft": "#fff4e6",
        "slate-brand": "#373e47",
        "slate-deep": "#1e242b",
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Hind Siliguri"', "system-ui", "-apple-system", "sans-serif"],
        bn: ['"Hind Siliguri"', '"Plus Jakarta Sans"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

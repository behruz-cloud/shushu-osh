export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: { brand: { DEFAULT: "#E53935", 600: "#D32F2F", 700: "#B71C1C", 50: "#FFF1F0", 100: "#FFE0DE" } },
      fontFamily: { sans: ['"Inter"', "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"], display: ['"Montserrat"', '"Inter"', "sans-serif"] },
    },
  },
  plugins: [],
};

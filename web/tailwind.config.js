import colors from "tailwindcss/colors";
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // butun loyiha bo'ylab sovuq-neytral kulrang (Tarnov uslubi)
        stone: { ...colors.zinc, 950: "#09090B" },
        ink: "#09090B",
        brand: { DEFAULT: "#E53935", 600: "#D32F2F", 700: "#B71C1C", 50: "#FFF1F0", 100: "#FFE0DE" },
      },
      fontFamily: { sans: ['"Onest"', "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"], display: ['"Montserrat"', '"Onest"', "sans-serif"] },
      borderRadius: { "4xl": "2rem" },
      boxShadow: { soft: "0 1px 2px rgba(9,9,11,.04), 0 6px 24px -8px rgba(9,9,11,.10)", float: "0 10px 30px -10px rgba(9,9,11,.35)" },
    },
  },
  plugins: [],
};

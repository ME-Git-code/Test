import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ielts: {
          navy: "#0B2545",
          blue: "#1A73C1",
          light: "#F4F7FB",
          border: "#D6DEE8",
          accent: "#C8102E",
          success: "#1E8E3E",
          warning: "#E8A400",
        },
      },
      fontFamily: {
        sans: ["Arial", "Helvetica", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;

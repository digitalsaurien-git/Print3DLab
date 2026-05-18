import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#18222f",
        panel: "#f6f7f9",
        accent: "#177c6b"
      }
    }
  },
  plugins: []
};

export default config;

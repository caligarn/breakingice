import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        body: ["system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        ink: "#0a0a0a",
        bone: "#f5f1ea",
        ember: "#e85d3d",
        moss: "#7da27a",
        gold: "#d9a441",
      },
      keyframes: {
        crossfade: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.45" },
        },
      },
      animation: {
        crossfade: "crossfade 1.8s ease-in-out",
        "pulse-soft": "pulseSoft 2.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;

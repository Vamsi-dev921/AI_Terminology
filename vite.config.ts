import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Relative base so the built site works from any path — a GitHub Pages
// project URL (/<repo>/), a custom domain root, or a plain file server.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
});

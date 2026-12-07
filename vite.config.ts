import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    server: {
      host: true,
      proxy: {
        "/api": env.API_PROXY_TARGET || "http://localhost:3000",
      },
    },
  };
});

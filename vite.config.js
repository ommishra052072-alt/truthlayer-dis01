import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { apiMiddleware } from "./server/verify.mjs";

export default defineConfig(({mode}) => {
  const env=loadEnv(mode,process.cwd(),'');
  for(const key of ['GEMINI_API_KEY','GEMINI_BACKUP_API_KEY','GOOGLE_MAPS_EMBED_API_KEY','GEMINI_MODEL','TRUTHLAYER_ENABLE_AI','TRUTHLAYER_DB']) {
    if(!process.env[key] && env[key]) process.env[key]=env[key];
  }
  return {
  plugins: [react(), {
    name: "truthlayer-api",
    configureServer(server) { server.middlewares.use(apiMiddleware); },
    configurePreviewServer(server) { server.middlewares.use(apiMiddleware); }
  }],
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
  preview: { host: "127.0.0.1", port: 4173, strictPort: true }
  };
});

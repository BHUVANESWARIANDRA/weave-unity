import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const nitroPreset = process.env.NITRO_PRESET || (process.env.VERCEL ? "vercel" : undefined);

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  // Use Vercel's Nitro output on Vercel, while preserving the existing default elsewhere.
  nitro: nitroPreset ? { preset: nitroPreset } : undefined,
});

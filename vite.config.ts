// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, cloudflare (build-only),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... } }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
// @cloudflare/vite-plugin builds from this — wrangler.jsonc main alone is insufficient.
export default defineConfig({
  vite: { preview: { host: "127.0.0.1" } },
  tanstackStart: {
    server: { entry: "server" },
    // نسخة ثابتة من كل الصفحات عشان الموقع ينرفع على أي استضافة مجانية بدون خادم
    prerender: { enabled: true, crawlLinks: true, failOnError: true },
    pages: ["/", "/splash", "/home", "/modes", "/chat", "/camera", "/talk", "/overview"].map((path) => ({
      path,
    })),
  },
});

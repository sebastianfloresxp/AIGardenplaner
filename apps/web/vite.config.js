import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "@gardenplanner/engine": fileURLToPath(new URL("../../packages/engine/src", import.meta.url)),
            "@gardenplanner/shared": fileURLToPath(new URL("../../packages/shared/src", import.meta.url))
        }
    },
    server: {
        port: 5173
    }
});
//# sourceMappingURL=vite.config.js.map
import { defineConfig } from "vite"
import vue from "@vitejs/plugin-vue"
import { fileURLToPath, URL } from "node:url"

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [vue()],
    build: {
        target: "es2015",
        minify: "terser",
    },
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url)),
        },
    },
    server: {
        proxy: {
            "/api": {
                target: "http://localhost:8082",
            },
        },
    },
    define: {
        "import.meta.env.GIT_VERSION": JSON.stringify(process.env.GIT_VERSION ?? "unknown"),
        "import.meta.env.GIT_AUTHOR_DATE": JSON.stringify(process.env.GIT_AUTHOR_DATE ?? "unknown"),
        "import.meta.env.BUILD_DATE": JSON.stringify(process.env.BUILD_DATE ?? "unknown"),
    },
})

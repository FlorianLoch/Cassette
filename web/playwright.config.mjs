import { defineConfig, devices } from "@playwright/test"

const baseURL = "http://127.0.0.1:4173"

export default defineConfig({
    testDir: "./tests",
    use: { baseURL, trace: "retain-on-failure" },
    projects: [
        { name: "desktop", use: { ...devices["Desktop Chrome"] } },
        { name: "mobile", use: { ...devices["Pixel 7"] } },
    ],
    webServer: {
        command: "bun run preview --host 127.0.0.1 --port 4173 --strictPort",
        url: baseURL,
    },
})

import { expect, test } from "@playwright/test"

const devices = [
    { id: "phone", name: "Phone", active: true },
    { id: "speaker", name: "Living room speaker", active: false },
]

const savedState = {
    trackName: "Chapter one",
    albumName: "A test audiobook",
    artistName: "The narrator",
    albumArtLargeURL: "/favicon-32x32.png",
    linkToContext: "https://open.spotify.com/album/example",
    progress: 72000,
    duration: 3705000,
    trackIndex: 2,
    totalTracks: 5,
    suspendedAtTs: 1,
}

async function mockAPI(page, { consent = true, states = [savedState], restoreError } = {}) {
    if (consent) {
        await page.context().addCookies([{
            name: "cassette_consent",
            value: String(Math.floor(Date.now() / 1000)),
            url: "http://127.0.0.1:4173",
        }])
    }

    await page.route("https://analytics.fdlo.ch/**", (route) => route.abort())
    await page.route("**/api/**", async (route) => {
        const request = route.request()
        const { pathname } = new URL(request.url())
        const method = request.method()

        if (pathname === "/api/csrfToken" && method === "HEAD") {
            return route.fulfill({ status: 200, headers: { "X-Cassette-CSRF": "test-token" } })
        }
        if (pathname === "/api/activeDevices" && method === "GET") {
            return route.fulfill({ json: devices })
        }
        if (pathname === "/api/playerStates" && method === "GET") {
            return route.fulfill({ json: states })
        }
        if (request.headers()["x-cassette-csrf"] !== "test-token") {
            return route.fulfill({ status: 403, body: "Missing CSRF token" })
        }
        if (pathname === "/api/playerStates" && method === "POST") {
            states = [...states, { ...savedState, trackName: "New recording", suspendedAtTs: 2 }]
        } else if (pathname === "/api/playerStates/0" && method === "PUT") {
            states = [{ ...states[0], trackName: "Updated chapter" }, ...states.slice(1)]
        } else if (pathname === "/api/playerStates/0" && method === "DELETE") {
            states = states.slice(1)
        } else if (pathname === "/api/playerStates/0/restore" && method === "POST") {
            if (restoreError) return route.fulfill({ status: 500, body: restoreError })
        } else if (pathname !== "/api/you" || method !== "DELETE") {
            return route.fulfill({ status: 404 })
        }

        return route.fulfill({ status: 204 })
    })
}

test("accepts consent, starts the tour, and advances after saving playback", async ({ page }) => {
    await mockAPI(page, { consent: false, states: [] })
    await page.goto("/")
    await expect(page).toHaveURL(/\/yourData$/)
    await expect(page.getByRole("heading", { name: "Welcome!" })).toBeVisible()

    await page.getByRole("button", { name: "Accept" }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByText("Welcome to Cassette!", { exact: false })).toBeVisible()
    await page.getByRole("button", { name: "Next" }).click()
    await expect(page.getByText("Suspend your current state", { exact: true })).toBeVisible()
    await page.locator("#suspend-btn").click()
    await expect(page.getByText("Your first slot/state", { exact: true })).toBeVisible()
    await expect(page.getByRole("heading", { name: "New recording" })).toBeVisible()
})

test("displays progress, resumes on either device, and supports overwriting and deleting a slot", async ({ page }) => {
    await mockAPI(page)
    await page.goto("/")
    const savedSlot = page.locator(".slot-card")
    await expect(savedSlot.getByText("01:12 / 1:01:45 (track 2 of 5)")).toBeVisible()
    await expect(savedSlot.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "2")
    await expect(page.getByText('Currently playing on "Phone".')).toBeVisible()

    const resume = savedSlot.locator(".resume-btn")
    const defaultRestore = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/playerStates/0/restore")
    await resume.getByRole("button").first().click()
    expect(new URL((await defaultRestore).url()).search).toBe("")

    await resume.locator(".dropdown-toggle").click()
    const specificRestore = page.waitForRequest((request) => new URL(request.url()).searchParams.get("deviceID") === "speaker")
    await page.getByText("Living room speaker", { exact: true }).click()
    expect((await specificRestore).method()).toBe("POST")

    await savedSlot.locator(".overwrite-btn").click()
    await expect(savedSlot.getByRole("heading", { name: "Updated chapter" })).toBeVisible()

    await savedSlot.locator(".delete-btn").click()
    await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click()
    await expect(page.getByRole("dialog")).toBeHidden()
    await expect(savedSlot).toBeVisible()
    await savedSlot.locator(".delete-btn").click()
    await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click()
    await expect(savedSlot).toHaveCount(0)
})

test("shows playback errors and lets the user expand the server details", async ({ page }) => {
    await mockAPI(page, { restoreError: "Device unavailable" })
    await page.goto("/")
    await page.locator(".resume-btn").getByRole("button").first().click()
    const dialog = page.getByRole("dialog")
    await expect(dialog.getByText(/Failed to restore player state/)).toBeVisible()
    const details = dialog.getByText("Device unavailable")
    await expect(details).toBeHidden()
    await dialog.getByRole("button", { name: "Show additional information" }).click()
    await expect(details).toBeVisible()
    await dialog.getByRole("button", { name: "OK", exact: true }).click()
    await expect(dialog).toBeHidden()
})

test("opens the privacy route, expands the controls, and withdraws consent after data deletion", async ({ page }) => {
    await mockAPI(page)
    await page.goto("/")
    await page.getByRole("link", { name: "Privacy policy / manage your data." }).click()
    await expect(page).toHaveURL(/\/yourData$/)
    await page.reload()
    const deleteData = page.getByRole("button", { name: "Delete my data & withdraw my consent" })
    await expect(deleteData).toBeHidden()
    await page.getByRole("button", { name: /Want to get additional details/ }).click()
    await deleteData.click()
    const dialog = page.getByRole("dialog")
    await expect(dialog.getByText(/Your data has successfully been removed/)).toBeVisible()
    await dialog.getByRole("button", { name: "OK", exact: true }).click()
    await expect(dialog).toBeHidden()
    await page.reload()
    await expect(page.getByRole("button", { name: "Accept" })).toBeVisible()
})

import { createApp } from "vue"
import App from "./App.vue"
import router from "./router"
import API from "./lib/API"
import axios from "axios"
import NProgress from "nprogress"
import {
    BApp,
    BButton,
    BCollapse,
    BDropdown,
    BDropdownDivider,
    BDropdownItem,
    BModal,
    BProgress,
    vBToggle,
} from "bootstrap-vue-next"

import "bootstrap-vue-next/dist/bootstrap-vue-next.css"
import "./styles.scss"

const gitVersion = import.meta.env.GIT_VERSION
const gitAuthorDate = import.meta.env.GIT_AUTHOR_DATE
const buildDate = import.meta.env.BUILD_DATE

console.info(
    `UI based on git commit: ${gitVersion}, authored at ${gitAuthorDate}, built at ${buildDate}`
)

axios.interceptors.request.use((config) => {
    NProgress.start()
    return config
})
axios.interceptors.response.use(
    (response) => {
        NProgress.done()
        return response
    },
    (err) => {
        NProgress.done()
        return Promise.reject(err)
    }
)

NProgress.configure({ showSpinner: false })

router.beforeEach((to) => {
    if (to.name !== "Consent" && !API.consentGiven()) {
        return { name: "Consent", replace: true }
    }
})

const app = createApp(App)
const components = {
    BApp,
    BButton,
    BCollapse,
    BDropdown,
    BDropdownDivider,
    BDropdownItem,
    BModal,
    BProgress,
}

for (const [name, component] of Object.entries(components)) {
    app.component(name, component)
}

app.directive("b-toggle", vBToggle)
app.use(API, { axios })
app.use(router)
app.mount("#app")

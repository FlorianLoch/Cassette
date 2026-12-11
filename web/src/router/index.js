import { createRouter, createWebHistory } from "vue-router"
import Main from "../views/Main.vue"
import Consent from "../views/Consent.vue"

const routes = [
    {
        path: "/",
        name: "Main",
        component: Main,
    },
    {
        path: "/yourData",
        name: "Consent",
        component: Consent,
    },
]

const router = createRouter({
    history: createWebHistory(),
    routes,
})

export default router

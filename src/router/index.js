import { createRouter, createWebHistory } from "vue-router";
import Resume from "../components/static-content/Resume.vue";
import MainPage from "../components/three/MainPage.vue";

const routes = [
    { path: "/", component: MainPage },
    { path: "/resume", component: Resume },
    { path: "/blog" },
];

const router = createRouter({
    history: createWebHistory(),
    routes,
});

export default router;

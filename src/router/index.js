import { createRouter, createWebHistory } from "vue-router";
import Landing from "../components/landing/Landing.vue";
import Resume from "../components/static-content/Resume.vue";
import Blog from "../components/static-content/Blog.vue";
import WorkPage from "../components/work/WorkPage.vue";

const routes = [
    { path: "/", component: Landing },
    { path: "/resume", component: Resume },
    { path: "/blog", component: Blog },
    { path: "/work", component: WorkPage },
];

const router = createRouter({
    history: createWebHistory(),
    routes,
});

export default router;

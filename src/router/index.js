import { createRouter, createWebHistory } from "vue-router";
import SpaceScene from "../components/three/SpaceScene.vue";
import Resume from "../components/static-content/Resume.vue";
import Blog from "../components/static-content/Blog.vue";

const routes = [
    { path: "/", component: SpaceScene },
    { path: "/resume", component: Resume },
    { path: "/blog", component: Blog },
];

const router = createRouter({
    history: createWebHistory(),
    routes,
});

export default router;

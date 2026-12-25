import { createRouter, createWebHistory } from "vue-router";
import Landing from "../components/landing/Landing.vue";
import SpaceScene from "../components/three/SpaceScene.vue";
import Resume from "../components/static-content/Resume.vue";
import Blog from "../components/static-content/Blog.vue";
import CatPreview from "../components/static-content/CatPreview.vue";

const routes = [
    { path: "/", component: Landing },
    { path: "/space", component: SpaceScene },
    { path: "/resume", component: Resume },
    { path: "/blog", component: Blog },
    // Close-up viewer for the ticker's walking cat.
    { path: "/cat", component: CatPreview },
];

const router = createRouter({
    history: createWebHistory(),
    routes,
});

export default router;

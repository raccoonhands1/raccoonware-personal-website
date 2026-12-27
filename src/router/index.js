import { createRouter, createWebHistory } from "vue-router";
import Landing from "../components/landing/Landing.vue";
import Resume from "../components/static-content/Resume.vue";
import BlogIndex from "../components/blog/BlogIndex.vue";
import BlogPost from "../components/blog/BlogPost.vue";
import WorkPage from "../components/work/WorkPage.vue";

const routes = [
    { path: "/", component: Landing },
    { path: "/resume", component: Resume },
    { path: "/blog", component: BlogIndex },
    { path: "/blog/:slug", component: BlogPost },
    { path: "/work", component: WorkPage },
];

const router = createRouter({
    history: createWebHistory(),
    routes,
    // new page: start at the top; #anchors (the footnote) jump to their target
    scrollBehavior(to, _from, saved) {
        if (saved) return saved;
        if (to.hash) return { el: to.hash };
        return { top: 0 };
    },
});

export default router;

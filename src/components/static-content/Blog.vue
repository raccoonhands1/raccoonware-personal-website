<script setup>
import PageShell from "../layout/PageShell.vue";
import SiteBar from "../layout/SiteBar.vue";
</script>

<template>
    <PageShell>
        <SiteBar />
        <article class="post">
            <h1>the 2026 cs education experience</h1>
            <p>
                As a full-time college student, I found the time spent going over
                fundamental concepts to be far too long for their own good. As a person,
                I am biased, but I also want to get my thoughts out into the world, so
                the formatting of this blog will be broken down into an objective
                breakdown and transition into opinions based review of material and/ or
                courses.

                <br />

                Let me begin by declaring the following: I am not encouraging nor
                discouraging anyone from going to college. According to the statistics,
                it's better to go to college than to not as an engineer. However, I do
                want to discourage the insulting view that engineers must be bred
                through the college system. I believe it is entirely possible for
                someone to have an upbringing that avoids college altogether. There is a
                high degree of variability among engineers, and I don't think a degree
                should be a measure of whether or not they're a qualified person.

                <br />

                With the environment surrounding degrees changing rapidly since the late
                2021 era, I thought it useful for individuals going into college as well
                as people looking back to review or critique exactly what was taught in
                an unbiased and long-form format. As a disclaimer, this blog is only
                being written AFTER completing a few fundamental courses such as data
                structures, and computer architecture, so for these courses, material
                will be mentioned as was recalled from my own memory and prior notes for
                which I will not be giving a lengthy review process because, frankly,
                that's unfair to the course as per the von restorff effect.

                <br />

                <br />
            </p>

            <temp> lambda calculus </temp>
        </article>
    </PageShell>
</template>

<style scoped>
.post {
    max-width: 72ch;
    padding: clamp(1rem, 4vh, 2.5rem) clamp(0.85rem, 2vw, 1.6rem);
    font-family: var(--font-mono);
    color: var(--page-ink);
    font-size: clamp(0.7rem, 0.95vw, 0.9rem);
    line-height: 1.75;
}

.post h1 {
    margin: 0 0 1.5rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid var(--page-ink);
    font-size: clamp(1.6rem, 4.5vw, 3.6rem);
    font-weight: 800;
    line-height: 0.95;
    letter-spacing: -0.05em;
    text-transform: uppercase;
    color: var(--page-ink-strong);
}
</style>


in your opinion what are today's prog langs lacking

<!-- src/App.vue -->
<template>
    <router-view></router-view>
</template>
  
<script setup>
    import { getProject } from '@theatre/core'

    const config = {}
    const raccoonwarePersonalSite = getProject('raccoonwarePersonalSite', config)
</script>

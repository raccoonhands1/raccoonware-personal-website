<!-- src/App.vue -->
<template>
    <router-view></router-view>
</template>
  
<script setup>

//setup theaterjs
import { setupTheater } from '@utils/theaterjs/setup.ts';
const theater = setupTheater();
import { provide } from 'vue'
provide('theater', theater);

</script>

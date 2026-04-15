<template>
    <router-view></router-view>

</template>


<script setup lang="ts" name="App">
//import HomeWindow from './views/homeWindow.vue';



</script>

<style>
html,
body {
    margin: 0;
    padding: 0;
    height: 100%;
    width: 100%;
    overflow: hidden;
    /* 核心：禁止最外层滚动 */
}

#app {
    height: 100%;
    width: 100%;
}
</style>

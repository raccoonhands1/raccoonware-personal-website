<template>
    <div id="scene-container"></div>
    <router-view></router-view>
</template>

<script setup lang="ts">

import * as THREE from "three";
import { types } from '@theatre/core'
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { inject } from 'vue';
import { onMounted, onBeforeUnmount } from "vue";
import { ThreeInteractionHandler } from '@utils/three-utils/interactable.ts';

//global theater state usage
const theater = inject('theater');
const sheet = theater.sheet('Animated scene');

onMounted(() => {
    const container = document.getElementById('scene-container');
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
    );
    const renderer = new THREE.WebGLRenderer();
    renderer.setSize(window.innerWidth, window.innerHeight);
    container?.appendChild(renderer.domElement);


    const clickHandler = new ThreeInteractionHandler(camera, scene);

    //make cube
    const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
    const cubeMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    const cube = new THREE.Mesh(cubeGeometry, cubeMaterial) as THREE.Mesh & { isRedirectObject?: boolean; };
    scene.add(cube);

    const openWindow = () => { window.open("https://www.youtube.com/watch?v=wdh2axFIXc0&pp=ygUJI2dheXNraXNz", "_blank"); }
    clickHandler.addInteractable(cube, openWindow);

    //setup theater with cube for animations
    const cubeTheaterObj = sheet.object('cubie', {
        rotation: types.compound({
            x: types.number(cube.rotation.x, { range: [-2, 2] }),
            y: types.number(cube.rotation.y, { range: [-2, 2] }),
            z: types.number(cube.rotation.z, { range: [-2, 2] }),
        }),
    })
    cubeTheaterObj.onValuesChange((values) => {
       const { x, y, z } = values.rotation
        cube.rotation.set(x * Math.PI, y * Math.PI, z * Math.PI)
    })
    
    //can be singleton
    const loader = new GLTFLoader();
    loader.load(
        "/scene.gltf",
        function (gltf: any) {
            gltf.scene.scale.set(20, 20, 20);
            scene.add(gltf.scene);
        },
        undefined,
        function (error: unknown) {
            console.error(error);
        }
    );

    const pointLight = new THREE.PointLight(0xff0000, 1, 100);
    pointLight.intensity = 1000;
    pointLight.position.set(0, 0, 10);
    scene.add(pointLight);

    camera.lookAt(0, 0, 0);
    camera.position.z = 10;

    function animate() {
        renderer.render(scene, camera);
    }

    renderer.setAnimationLoop(animate);

    onBeforeUnmount(() => {
       renderer.dispose();
    });
});

</script>

import { types } from '@theatre/core'
import * as THREE from 'three'

export function setupCube(sheet: any) {
    const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
    const cubeMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    const cube = new THREE.Mesh(cubeGeometry, cubeMaterial) as THREE.Mesh & { isRedirectObject?: boolean; };

    //setup theater with cube for animations
    const cubeTheaterObj = sheet.object('cubie', {
        rotation: types.compound({
            x: types.number(cube.rotation.x, { range: [-2, 2] }),
            y: types.number(cube.rotation.y, { range: [-2, 2] }),
            z: types.number(cube.rotation.z, { range: [-2, 2] }),
        }),
    })
    cubeTheaterObj.onValuesChange((values: any) => {
        const { x, y, z } = values.rotation
        cube.rotation.set(x * Math.PI, y * Math.PI, z * Math.PI)
    })

    return cube;
}

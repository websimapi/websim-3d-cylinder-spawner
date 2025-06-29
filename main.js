import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let scene, camera, renderer, controls;
let cylinderGroup = null;

const spawnBtn = document.getElementById('spawn-btn');
const clearBtn = document.getElementById('clear-btn');
const heightSlider = document.getElementById('height-slider');
const heightValue = document.getElementById('height-value');
const spacingSlider = document.getElementById('spacing-slider');
const spacingValue = document.getElementById('spacing-value');

function init() {
    // Scene setup
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);

    // Camera setup
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 2, 8);

    // Renderer setup
    const container = document.getElementById('scene-container');
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
    directionalLight.position.set(5, 10, 7.5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);
    
    // Ground plane
    const planeGeometry = new THREE.PlaneGeometry(30, 30);
    const planeMaterial = new THREE.MeshStandardMaterial({ color: 0x999999 });
    const plane = new THREE.Mesh(planeGeometry, planeMaterial);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -0.5;
    plane.receiveShadow = true;
    scene.add(plane);

    // Controls
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.target.set(0, 1, 0);
    controls.update();

    // Event Listeners
    window.addEventListener('resize', onWindowResize, false);
    spawnBtn.addEventListener('click', spawnCylinders);
    clearBtn.addEventListener('click', clearScene);

    heightSlider.addEventListener('input', (event) => {
        heightValue.textContent = parseFloat(event.target.value).toFixed(1);
        if (cylinderGroup) {
            spawnCylinders();
        }
    });
    spacingSlider.addEventListener('input', (event) => {
        spacingValue.textContent = parseFloat(event.target.value).toFixed(1);
        if (cylinderGroup) {
            spawnCylinders();
        }
    });

    animate();
}

function createCylindersObject() {
    const numCylinders = 8;
    const numSides = 5;
    const height = parseFloat(heightSlider.value);
    const radius = 0.3;
    const spacing = parseFloat(spacingSlider.value);

    const geometries = [];

    for (let i = 0; i < numCylinders; i++) {
        const geometry = new THREE.CylinderGeometry(radius, radius, height, numSides, 1, true); // openEnded = true
        
        // --- Calculate smooth normals ---
        const positions = geometry.attributes.position;
        const normals = geometry.attributes.normal;
        const vertexNormals = [];

        for (let j = 0; j < positions.count; j++) {
            const y = positions.getY(j);
            // Don't smooth top/bottom edges, keep them flat for a better look if they were capped.
            // For open-ended, we want smooth normals all around.
            const vec = new THREE.Vector3(positions.getX(j), 0, positions.getZ(j)).normalize();
            vertexNormals.push(vec.x, vec.y, vec.z);
        }
        geometry.setAttribute('normal', new THREE.Float32BufferAttribute(vertexNormals, 3));
        // --- End of normal calculation ---

        const offsetX = (i - (numCylinders - 1) / 2) * spacing;
        geometry.translate(offsetX, 0, 0);
        geometries.push(geometry);
    }
    
    if (geometries.length === 0) return null;

    const mergedGeometry = BufferGeometryUtils.mergeGeometries(geometries, true);
    if (!mergedGeometry) return null;

    const textureLoader = new THREE.TextureLoader();
    const lineTexture = textureLoader.load('line_texture.png');

    const material = new THREE.MeshStandardMaterial({
        map: lineTexture,
        transparent: true, // For the transparent parts of the texture
        metalness: 0.1,
        roughness: 0.2,
        flatShading: false, // Ensure smooth shading is used
        side: THREE.DoubleSide,
        alphaTest: 0.1
    });
    
    const mesh = new THREE.Mesh(mergedGeometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    
    return mesh;
}

// Import BufferGeometryUtils dynamically as it's not in the core module
let BufferGeometryUtils;
import('three/addons/utils/BufferGeometryUtils.js').then(module => {
    BufferGeometryUtils = module;
    spawnBtn.disabled = false; // Enable button after dependency is loaded
}).catch(error => {
    console.error("Could not load BufferGeometryUtils", error);
});


function spawnCylinders() {
    if (cylinderGroup) {
        clearScene();
    }
    
    if (!BufferGeometryUtils) {
        console.error("BufferGeometryUtils not loaded yet.");
        return;
    }

    cylinderGroup = createCylindersObject();
    if (cylinderGroup) {
        scene.add(cylinderGroup);
        spawnBtn.style.display = 'none';
        clearBtn.style.display = 'block';
    }
}

function clearScene() {
    if (cylinderGroup) {
        scene.remove(cylinderGroup);
        cylinderGroup.geometry.dispose();
        cylinderGroup.material.dispose();
        cylinderGroup = null;
    }
    spawnBtn.style.display = 'block';
    clearBtn.style.display = 'none';
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}

// Initial state for buttons
spawnBtn.disabled = true;

init();
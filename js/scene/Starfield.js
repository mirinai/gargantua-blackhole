import * as THREE from 'three';
import { NOISE_GLSL } from '../shaders/noise.glsl.js';

const NEBULA_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const NEBULA_FRAG = /* glsl */ `
  ${NOISE_GLSL}
  varying vec3 vDir;

  void main() {
    float band = exp(-abs(vDir.y * 2.4 + vDir.x * 0.6) * 2.6);
    float n1 = fbm(vDir * 2.6);
    float n2 = fbm(vDir * 5.2 + vec3(4.2, 1.8, 9.1));

    vec3 deepSpace = vec3(0.005, 0.007, 0.015);
    vec3 nebulaBlue = vec3(0.025, 0.05, 0.12) * n1 * band;
    vec3 nebulaWarm = vec3(0.09, 0.03, 0.06) * safePow(n2, 2.2) * band;

    vec3 color = deepSpace + nebulaBlue + nebulaWarm;
    gl_FragColor = vec4(sanitizeHDR(color), 1.0);
  }
`;

const STAR_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;

  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = clamp(aSize * uPixelRatio * (180.0 / max(-mvPosition.z, 0.1)), 1.0, 7.0);

    vColor = aColor;
    vTwinkle = 0.65 + 0.35 * sin(uTime * 1.8 + aPhase);
  }
`;

const STAR_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float edge = max(1.0 - d * 2.0, 0.0001);
    float alpha = pow(edge, 2.2) * vTwinkle;
    gl_FragColor = vec4(clamp(vColor, vec3(0.0), vec3(4.0)), clamp(alpha, 0.0, 1.0));
  }
`;

export function createStarfield(starCount = 8000) {
  const group = new THREE.Group();

  const domeGeo = new THREE.SphereGeometry(190, 32, 32);
  const domeMat = new THREE.ShaderMaterial({
    vertexShader: NEBULA_VERT,
    fragmentShader: NEBULA_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
  });
  group.add(new THREE.Mesh(domeGeo, domeMat));

  const positions = new Float32Array(starCount * 3);
  const sizes = new Float32Array(starCount);
  const phases = new Float32Array(starCount);
  const colors = new Float32Array(starCount * 3);

  const starPalette = [
    new THREE.Color('#cce4ff'),
    new THREE.Color('#ffffff'),
    new THREE.Color('#ffe8c2'),
    new THREE.Color('#ffb888'),
  ];

  for (let i = 0; i < starCount; i++) {
    const r = 65 + Math.random() * 100;
    const theta = Math.random() * Math.PI * 2;
    const u = Math.random() * 2 - 1;
    const phi = Math.acos(Math.sign(u) * Math.pow(Math.abs(u), 1.35));

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    sizes[i] = Math.pow(Math.random(), 2.2) * 3.8 + 0.8;
    phases[i] = Math.random() * Math.PI * 2;

    const c = starPalette[Math.floor(Math.random() * starPalette.length)];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

  const starMat = new THREE.ShaderMaterial({
    vertexShader: STAR_VERT,
    fragmentShader: STAR_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
  });

  group.add(new THREE.Points(starGeo, starMat));

  return {
    group,
    update(elapsed) {
      starMat.uniforms.uTime.value = elapsed;
      group.rotation.y = elapsed * 0.008;
    },
  };
}
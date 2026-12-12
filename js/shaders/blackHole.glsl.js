import { NOISE_GLSL } from './noise.glsl.js';

// 1. 사건의 지평선
export const EVENT_HORIZON_VERT = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const EVENT_HORIZON_FRAG = /* glsl */ `
  uniform vec3 uColorCore;
  uniform vec3 uColorMid;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float ndotv = clamp(dot(normalize(vWorldNormal), viewDir), 0.0, 1.0);
    float fresnel = max(1.0 - ndotv, 0.0001);

    vec3 rim = uColorCore * pow(fresnel, 22.0) * 2.2 + uColorMid * pow(fresnel, 12.0) * 0.22;
    gl_FragColor = vec4(clamp(rim, vec3(0.0), vec3(12.0)), 1.0);
  }
`;

// 2. 위쪽 아치 + 아래쪽 언더아치 이중 중력 렌즈 헤일로
export const LENSING_HALO_VERT = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const LENSING_HALO_FRAG = /* glsl */ `
  ${NOISE_GLSL}

  uniform float uTime;
  uniform float uSpeed;
  uniform float uPolarFactor;
  uniform vec3 uColorCore;
  uniform vec3 uColorMid;
  uniform vec3 uColorOuter;
  uniform vec3 uColorRecede;
  uniform float uDopplerStrength;
  uniform float uRedshiftStrength;

  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    float shadowR = 0.238;
    if (r < shadowR || r > 1.0) discard;

    float verticalArch = safePow(abs(sin(angle)), 1.5);
    float isBottom = step(p.y, 0.0);
    float archWidth = mix(0.42, 0.34, isBottom);

    float distFromShadow = max(r - shadowR, 0.0);
    float ringCoords = distFromShadow * mix(48.0, 58.0, isBottom);
    float dirSign = mix(1.0, -1.0, isBottom);
    float swirl = angle - uTime * uSpeed * 0.75 * dirSign;

    float turb = fbm(vec3(cos(swirl) * 2.4, sin(swirl) * 2.4, distFromShadow * 8.0 - uTime * uSpeed * 0.4));
    float filaments = 0.55 + 0.45 * sin(ringCoords - turb * 5.5 - uTime * uSpeed * 2.2);

    float ringSpread = distFromShadow * 36.0;
    float photonRing = exp(-(ringSpread * ringSpread)) * 1.25;
    float innerRise = smoothstep(0.0, 0.025, distFromShadow);
    float outerDrop = safePow(1.0 - distFromShadow / archWidth, 2.2);
    float archBody = innerRise * outerDrop * filaments * (0.5 + turb * 1.1) * verticalArch * 0.95;

    float viewBlend = 1.0 - smoothstep(0.35, 0.85, uPolarFactor);
    archBody *= viewBlend;

    float dopplerSigned = -p.x * viewBlend;
    float dopplerBoost = clamp(1.0 + dopplerSigned * uDopplerStrength, 0.32, 1.8);
    float redshiftAmount = clamp(-dopplerSigned, 0.0, 1.0) * uRedshiftStrength;

    float intensity = (photonRing + archBody) * dopplerBoost * smoothstep(1.0, 0.68, r);

    float heat = clamp(filaments * outerDrop * 1.3 + photonRing * 0.65 + dopplerSigned * 0.18, 0.0, 1.0);
    vec3 baseOuter = mix(uColorOuter, uColorRecede, redshiftAmount);
    vec3 col = mix(baseOuter, uColorMid, smoothstep(0.12, 0.58, heat));
    col = mix(col, uColorCore, smoothstep(0.55, 0.95, heat));

    gl_FragColor = vec4(sanitizeHDR(col * intensity), 1.0);
  }
`;

// 3. 양극 상대론적 플라즈마 제트
export const POLAR_JET_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const POLAR_JET_FRAG = /* glsl */ `
  ${NOISE_GLSL}

  uniform float uTime;
  uniform float uSpeed;
  uniform vec3 uColorJet;
  uniform vec3 uColorCore;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float edgeFade = safePow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.7);
    float verticalFade = smoothstep(0.0, 0.16, vUv.y) * safePow(1.0 - vUv.y, 1.75);

    float angle = vUv.x * 6.2831853;
    float flow = fbm(vec3(cos(angle) * 1.8, sin(angle) * 1.8, vUv.y * 4.5 - uTime * uSpeed * 1.6));

    float intensity = edgeFade * verticalFade * (0.35 + flow * 0.85) * 0.16;
    vec3 color = mix(uColorJet, uColorCore, smoothstep(0.55, 1.0, flow) * (1.0 - vUv.y));

    gl_FragColor = vec4(sanitizeHDR(color * intensity), 1.0);
  }
`;
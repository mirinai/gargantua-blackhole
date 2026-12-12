import { NOISE_GLSL } from './noise.glsl.js';

// 1. 강착 원반 셰이더
export const DISK_VERT = /* glsl */ `
  varying vec3 vLocalPos;
  varying vec3 vWorldPos;

  void main() {
    vLocalPos = position;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const DISK_FRAG = /* glsl */ `
  ${NOISE_GLSL}

  uniform float uTime;
  uniform float uSpeed;
  uniform float uInnerRadius;
  uniform float uOuterRadius;
  uniform float uOpacity;
  uniform vec3 uColorCore;
  uniform vec3 uColorMid;
  uniform vec3 uColorOuter;
  uniform vec3 uColorRecede;
  uniform float uDopplerStrength;
  uniform float uRedshiftStrength;

  varying vec3 vLocalPos;
  varying vec3 vWorldPos;

  void main() {
    float r = length(vLocalPos.xy);
    float t = clamp((r - uInnerRadius) / max(uOuterRadius - uInnerRadius, 0.001), 0.0, 1.0);

    if (r < uInnerRadius || r > uOuterRadius) discard;

    float angle = atan(vLocalPos.y, vLocalPos.x);
    float angularVel = 1.6 / safePow(t + 0.35, 1.05);
    float spiralTwist = t * 2.2;
    float swirl = angle - uTime * uSpeed * angularVel - spiralTwist;

    vec3 flowCoord = vec3(
      cos(swirl) * (0.9 + t * 1.1),
      sin(swirl) * (0.9 + t * 1.1),
      t * 2.6 - uTime * uSpeed * 0.18
    );

    float warp = fbm(flowCoord * 1.1 + vec3(2.4, -1.7, 0.8));
    float gas = fbm(flowCoord * 1.85 + vec3(warp * 1.4, -warp * 1.1, t * 1.5));
    float fineMist = fbm(flowCoord * 3.4 - vec3(warp * 1.5, 0.0, uTime * uSpeed * 0.25));

    float cloudDensity = max(gas * 0.72 + fineMist * 0.35 - 0.12, 0.0);
    float streaks = safePow(cloudDensity, 1.35);

    float innerHotGlow = exp(-t * 9.0) * 0.82;

    vec3 radial = normalize(vec3(vWorldPos.x, 0.0, vWorldPos.z) + vec3(1e-5));
    vec3 tangent = vec3(radial.z, 0.0, -radial.x);
    vec3 toCamera = normalize(cameraPosition - vWorldPos);
    float doppler = dot(tangent, toCamera);

    float beaming = clamp(1.0 + doppler * (uDopplerStrength * 0.75), 0.28, 1.55);
    float redshift = clamp(-doppler, 0.0, 1.0) * uRedshiftStrength;

    float heat = clamp((1.0 - t) * 0.68 + streaks * 0.48 + doppler * 0.16, 0.0, 1.0);
    vec3 baseOuter = mix(uColorOuter, uColorRecede, redshift);
    vec3 color = mix(baseOuter, uColorMid, smoothstep(0.16, 0.66, heat) * (1.0 - redshift * 0.45));
    color = mix(color, uColorCore, (smoothstep(0.68, 0.98, heat) + innerHotGlow * 0.22) * (1.0 - redshift * 0.55));

    float innerFade = smoothstep(0.0, 0.07, t);
    float outerFade = safePow(1.0 - t, 1.7);
    float energy = max((streaks * 1.35 + innerHotGlow) * innerFade * outerFade * beaming * uOpacity, 0.0);

    gl_FragColor = vec4(sanitizeHDR(color * energy * 0.8), 1.0);
  }
`;

// 2. 미세 우주 먼지 파티클
export const PARTICLES_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uPixelRatio;

  attribute float aRadius;
  attribute float aAngle;
  attribute float aOrbitSpeed;
  attribute float aHeight;
  attribute float aSize;
  attribute float aColorMix;

  varying float vColorMix;
  varying float vAlpha;

  void main() {
    float currentAngle = aAngle + uTime * uSpeed * aOrbitSpeed;
    float wobble = sin(currentAngle * 3.0 + uTime * 1.5) * 0.06 * aRadius * 0.15;

    vec3 pos = vec3(
      cos(currentAngle) * aRadius,
      aHeight + wobble,
      -sin(currentAngle) * aRadius
    );

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    gl_PointSize = clamp(aSize * uPixelRatio * (30.0 / max(-mvPosition.z, 0.1)), 1.0, 3.2);
    vColorMix = aColorMix;
    vAlpha = smoothstep(14.0, 3.0, aRadius) * 0.5 + 0.08;
  }
`;

export const PARTICLES_FRAG = /* glsl */ `
  uniform vec3 uColorCore;
  uniform vec3 uColorMid;
  uniform vec3 uColorOuter;

  varying float vColorMix;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float dist = length(uv);
    if (dist > 0.5) discard;

    float glow = exp(-dist * dist * 18.0);
    vec3 col = mix(uColorOuter, uColorMid, smoothstep(0.0, 0.6, vColorMix));
    col = mix(col, uColorCore, smoothstep(0.6, 1.0, vColorMix));

    gl_FragColor = vec4(clamp(col * glow * vAlpha * 0.28, vec3(0.0), vec3(12.0)), 1.0);
  }
`;
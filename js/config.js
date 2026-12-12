export const THEMES = {
  interstellar: {
    badge: 'INTERSTELLAR // CINEMATIC EDITION',
    desc: '영화적 예술 각색: 따뜻한 황금·주황 플라즈마와 완화된 도플러 대비로 구현한 시네마틱 가르강튀아.',
    core: '#fff5e0',
    mid: '#ff7b1c',
    outer: '#7a1106',
    recede: '#4a0802',
    jet: '#ffae5e',
    dopplerStrength: 0.48,
    redshiftStrength: 0.15,
  },
  scientific: {
    badge: 'KERR SINGULARITY // RELATIVISTIC PHYSICS',
    desc: '실제 물리 고증: 수만~수백만 K 고온 플라즈마의 청백색·자외선 복사 + 강한 청색/적색편이 도플러 분수 효과.',
    core: '#ffffff',
    mid: '#5cc8ff',
    outer: '#16389c',
    recede: '#7a1a28',
    jet: '#8ce0ff',
    dopplerStrength: 0.82,
    redshiftStrength: 0.75,
  },
};

export const CAMERA_PRESETS = {
  cinematic: {
    position: [0, 3.1, 17.2],
    target: [0, 0, 0],
  },
  horizon: {
    position: [5.4, 1.15, 6.2],
    target: [0, 0.1, 0],
  },
  vortex: {
    position: [0, 20.5, 2.2],
    target: [0, 0, 0],
  },
  edge: {
    position: [16.5, 0.25, 2.8],
    target: [0, 0, 0],
  },
};

export const DEFAULT_PARAMS = {
  theme: 'interstellar',
  speed: 1.0,
  bloomStrength: 0.62,
  bloomRadius: 0.45,
  bloomThreshold: 0.35,
  exposure: 0.96,
  autoRotate: true,
  autoRotateSpeed: 0.42,
};
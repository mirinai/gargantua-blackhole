import * as THREE from 'three';
import { THEMES, DEFAULT_PARAMS } from '../config.js';
import {
  EVENT_HORIZON_VERT,
  EVENT_HORIZON_FRAG,
  LENSING_HALO_VERT,
  LENSING_HALO_FRAG,
  POLAR_JET_VERT,
  POLAR_JET_FRAG,
} from '../shaders/blackHole.glsl.js';
import {
  DISK_VERT,
  DISK_FRAG,
  PARTICLES_VERT,
  PARTICLES_FRAG,
} from '../shaders/accretion.glsl.js';

export class BlackHoleSystem {
  constructor(initialTheme = DEFAULT_PARAMS.theme) {
    this.group = new THREE.Group();
    this.speed = DEFAULT_PARAMS.speed;

    const palette = THEMES[initialTheme];

    this.currentState = {
      core: new THREE.Color(palette.core),
      mid: new THREE.Color(palette.mid),
      outer: new THREE.Color(palette.outer),
      recede: new THREE.Color(palette.recede),
      jet: new THREE.Color(palette.jet),
      dopplerStrength: palette.dopplerStrength,
      redshiftStrength: palette.redshiftStrength,
    };

    this.targetState = {
      core: new THREE.Color(palette.core),
      mid: new THREE.Color(palette.mid),
      outer: new THREE.Color(palette.outer),
      recede: new THREE.Color(palette.recede),
      jet: new THREE.Color(palette.jet),
      dopplerStrength: palette.dopplerStrength,
      redshiftStrength: palette.redshiftStrength,
    };

    this.materials = [];

    this._createEventHorizon();
    this._createLensingHalo();
    this._createAccretionDisk();
    this._createPolarJets();
    this._createOrbitalParticles(3500);
  }

  _createEventHorizon() {
    const geo = new THREE.SphereGeometry(2.25, 96, 96);
    const mat = new THREE.ShaderMaterial({
      vertexShader: EVENT_HORIZON_VERT,
      fragmentShader: EVENT_HORIZON_FRAG,
      depthWrite: true,
      depthTest: true,
      uniforms: {
        uColorCore: { value: this.currentState.core.clone() },
        uColorMid: { value: this.currentState.mid.clone() },
      },
    });

    this.eventHorizon = new THREE.Mesh(geo, mat);
    this.eventHorizon.renderOrder = 1;
    this.group.add(this.eventHorizon);
    this.materials.push(mat);
  }

  _createLensingHalo() {
    const geo = new THREE.PlaneGeometry(19, 19);
    const mat = new THREE.ShaderMaterial({
      vertexShader: LENSING_HALO_VERT,
      fragmentShader: LENSING_HALO_FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: this.speed },
        uPolarFactor: { value: 0 },
        uColorCore: { value: this.currentState.core.clone() },
        uColorMid: { value: this.currentState.mid.clone() },
        uColorOuter: { value: this.currentState.outer.clone() },
        uColorRecede: { value: this.currentState.recede.clone() },
        uDopplerStrength: { value: this.currentState.dopplerStrength },
        uRedshiftStrength: { value: this.currentState.redshiftStrength },
      },
    });

    this.lensingHalo = new THREE.Mesh(geo, mat);
    this.lensingHalo.renderOrder = 2;
    this.group.add(this.lensingHalo);
    this.materials.push(mat);
  }

  _createAccretionDisk() {
    const innerR = 2.45;
    const outerR = 12.2;

    const createLayer = (yOffset, opacity, scale = 1.0) => {
      const geo = new THREE.RingGeometry(innerR, outerR, 180, 28);
      const mat = new THREE.ShaderMaterial({
        vertexShader: DISK_VERT,
        fragmentShader: DISK_FRAG,
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: this.speed },
          uInnerRadius: { value: innerR },
          uOuterRadius: { value: outerR },
          uOpacity: { value: opacity },
          uColorCore: { value: this.currentState.core.clone() },
          uColorMid: { value: this.currentState.mid.clone() },
          uColorOuter: { value: this.currentState.outer.clone() },
          uColorRecede: { value: this.currentState.recede.clone() },
          uDopplerStrength: { value: this.currentState.dopplerStrength },
          uRedshiftStrength: { value: this.currentState.redshiftStrength },
        },
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = yOffset;
      mesh.scale.setScalar(scale);
      mesh.renderOrder = 3;
      this.group.add(mesh);
      this.materials.push(mat);
      return mesh;
    };

    createLayer(0.0, 0.78, 1.0);
    createLayer(0.12, 0.16, 1.03);
    createLayer(-0.12, 0.16, 1.03);
  }

  _createPolarJets() {
    const geo = new THREE.CylinderGeometry(2.8, 0.22, 18, 36, 1, true);
    const mat = new THREE.ShaderMaterial({
      vertexShader: POLAR_JET_VERT,
      fragmentShader: POLAR_JET_FRAG,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: this.speed },
        uColorJet: { value: this.currentState.jet.clone() },
        uColorCore: { value: this.currentState.core.clone() },
      },
    });

    const northJet = new THREE.Mesh(geo, mat);
    northJet.position.y = 11.2;
    northJet.renderOrder = 3;

    const southJet = new THREE.Mesh(geo, mat);
    southJet.rotation.x = Math.PI;
    southJet.position.y = -11.2;
    southJet.renderOrder = 3;

    this.group.add(northJet, southJet);
    this.materials.push(mat);
  }

  _createOrbitalParticles(count) {
    const positions = new Float32Array(count * 3);
    const radii = new Float32Array(count);
    const angles = new Float32Array(count);
    const speeds = new Float32Array(count);
    const heights = new Float32Array(count);
    const sizes = new Float32Array(count);
    const colorMixes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const t = Math.pow(Math.random(), 1.65);
      const r = 2.7 + t * 11.5;

      radii[i] = r;
      angles[i] = Math.random() * Math.PI * 2;
      speeds[i] = (1.9 / Math.pow(r * 0.35, 1.1)) * (0.85 + Math.random() * 0.3);
      heights[i] = (Math.random() - 0.5) * (0.25 + t * 1.45);
      sizes[i] = (0.6 + Math.random() * 1.8) * (1.15 - t * 0.4);
      colorMixes[i] = Math.min(1.0, (1.0 - t) * 0.85 + Math.random() * 0.3);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
    geo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
    geo.setAttribute('aOrbitSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aColorMix', new THREE.BufferAttribute(colorMixes, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: PARTICLES_VERT,
      fragmentShader: PARTICLES_FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: this.speed },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uColorCore: { value: this.currentState.core.clone() },
        uColorMid: { value: this.currentState.mid.clone() },
        uColorOuter: { value: this.currentState.outer.clone() },
      },
    });

    this.particles = new THREE.Points(geo, mat);
    this.particles.frustumCulled = false;
    this.particles.renderOrder = 3;
    this.group.add(this.particles);
    this.materials.push(mat);
  }

  setTheme(themeKey) {
    const palette = THEMES[themeKey];
    if (!palette) return;
    this.targetState.core.set(palette.core);
    this.targetState.mid.set(palette.mid);
    this.targetState.outer.set(palette.outer);
    this.targetState.recede.set(palette.recede);
    this.targetState.jet.set(palette.jet);
    this.targetState.dopplerStrength = palette.dopplerStrength;
    this.targetState.redshiftStrength = palette.redshiftStrength;
  }

  setSpeed(value) {
    this.speed = value;
    for (const mat of this.materials) {
      if (mat.uniforms.uSpeed) {
        mat.uniforms.uSpeed.value = value;
      }
    }
  }

  update(elapsed, camera) {
    this.currentState.core.lerp(this.targetState.core, 0.08);
    this.currentState.mid.lerp(this.targetState.mid, 0.08);
    this.currentState.outer.lerp(this.targetState.outer, 0.08);
    this.currentState.recede.lerp(this.targetState.recede, 0.08);
    this.currentState.jet.lerp(this.targetState.jet, 0.08);
    this.currentState.dopplerStrength +=
      (this.targetState.dopplerStrength - this.currentState.dopplerStrength) * 0.08;
    this.currentState.redshiftStrength +=
      (this.targetState.redshiftStrength - this.currentState.redshiftStrength) * 0.08;

    this.lensingHalo.quaternion.copy(camera.quaternion);
    const polarFactor = Math.abs(camera.position.y) / Math.max(camera.position.length(), 0.001);
    this.lensingHalo.material.uniforms.uPolarFactor.value = polarFactor;

    for (const mat of this.materials) {
      const u = mat.uniforms;
      if (u.uTime) u.uTime.value = elapsed;
      if (u.uColorCore) u.uColorCore.value.copy(this.currentState.core);
      if (u.uColorMid) u.uColorMid.value.copy(this.currentState.mid);
      if (u.uColorOuter) u.uColorOuter.value.copy(this.currentState.outer);
      if (u.uColorRecede) u.uColorRecede.value.copy(this.currentState.recede);
      if (u.uColorJet) u.uColorJet.value.copy(this.currentState.jet);
      if (u.uDopplerStrength !== undefined) u.uDopplerStrength.value = this.currentState.dopplerStrength;
      if (u.uRedshiftStrength !== undefined) u.uRedshiftStrength.value = this.currentState.redshiftStrength;
    }
  }
}
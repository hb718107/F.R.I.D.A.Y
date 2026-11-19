import * as THREE from 'three';

export interface ProtocolSphereConfig {
  container: HTMLElement;
  colorHex: string;
  colorInt: number;
  modelType: string; // 'gemini' | 'openai' | 'claude' | 'deepseek'
}

export class ProtocolSphere {
  container: HTMLElement;
  colorHex: string;
  colorInt: number;
  modelType: string;

  scene!: THREE.Scene;
  camera!: THREE.PerspectiveCamera;
  renderer!: THREE.WebGLRenderer;
  group!: THREE.Group;
  logoMesh!: THREE.Mesh;
  particleCloud!: THREE.Points;
  geo!: THREE.BufferGeometry;
  mat!: THREE.PointsMaterial;

  idleCoords: { x: number; y: number; z: number }[] = [];
  unitVectors: { x: number; y: number; z: number }[] = [];
  expansionProgress = 0.0;
  targetProgress = 0.0;
  isIgnited = false;

  // Calibrated Golden Parameters
  params = {
    baseSize: 0.18,
    intensity: 1.20,
    burstRadius: 0.75,
    orbitSpeed: 0.0065,
    logoSpinSpeed: 0.014
  };

  private animationFrameId: number | null = null;

  constructor(cfg: ProtocolSphereConfig) {
    this.container = cfg.container;
    this.colorHex = cfg.colorHex;
    this.colorInt = cfg.colorInt;
    this.modelType = cfg.modelType;

    this.init();
  }

  private init() {
    const width = this.container.clientWidth || 100;
    const height = this.container.clientHeight || 100;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    this.camera.position.z = 2.6; // Calibrated zoom level

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.group = new THREE.Group();
    this.scene.add(this.group);

    // 1. Revolving 3D Model Logo
    const logoTexture = this.createModelLogoTexture(this.modelType, this.colorHex);
    const logoGeo = new THREE.PlaneGeometry(0.85, 0.85);
    const logoMat = new THREE.MeshBasicMaterial({
      map: logoTexture,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    this.logoMesh = new THREE.Mesh(logoGeo, logoMat);
    this.group.add(this.logoMesh);

    // 2. Single-Body Particle Cloud (280 particles)
    const particleCount = 280;
    this.geo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      // Idle radius: snug around the center logo
      const rIdle = 0.15 + Math.cbrt(Math.random()) * 0.42;
      const ix = rIdle * Math.sin(phi) * Math.cos(theta);
      const iy = rIdle * Math.sin(phi) * Math.sin(theta);
      const iz = rIdle * Math.cos(phi);
      this.idleCoords.push({ x: ix, y: iy, z: iz });

      const dispersion = 0.85 + Math.random() * 0.35;
      this.unitVectors.push({
        x: Math.sin(phi) * Math.cos(theta) * dispersion,
        y: Math.sin(phi) * Math.sin(theta) * dispersion,
        z: Math.cos(phi) * dispersion
      });

      positions[i * 3] = ix;
      positions[i * 3 + 1] = iy;
      positions[i * 3 + 2] = iz;
    }

    this.geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    this.mat = new THREE.PointsMaterial({
      size: this.params.baseSize,
      map: this.createEntityParticleTexture(),
      transparent: true,
      opacity: this.params.intensity * 0.7,
      color: this.colorInt,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.particleCloud = new THREE.Points(this.geo, this.mat);
    this.group.add(this.particleCloud);

    this.animate = this.animate.bind(this);
    this.animate();
  }

  private createEntityParticleTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;

    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.2, 'rgba(255, 255, 255, 0.85)');
    gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.35)');
    gradient.addColorStop(0.8, 'rgba(255, 255, 255, 0.08)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);

    return new THREE.CanvasTexture(canvas);
  }

  private createModelLogoTexture(type: string, colorHex: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = colorHex;
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 24;

    if (type === 'gemini') {
      ctx.beginPath();
      ctx.moveTo(128, 20);
      ctx.quadraticCurveTo(128, 128, 20, 128);
      ctx.quadraticCurveTo(128, 128, 128, 236);
      ctx.quadraticCurveTo(128, 128, 236, 128);
      ctx.quadraticCurveTo(128, 128, 128, 20);
      ctx.closePath();
      ctx.fill();
    } else if (type === 'openai') {
      ctx.beginPath();
      ctx.arc(128, 128, 75, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(128, 128, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(128, 55); ctx.lineTo(128, 201);
      ctx.moveTo(55, 128); ctx.lineTo(201, 128);
      ctx.stroke();
    } else if (type === 'claude') {
      ctx.beginPath();
      ctx.moveTo(128, 30); ctx.lineTo(128, 226);
      ctx.moveTo(30, 128); ctx.lineTo(226, 128);
      ctx.moveTo(60, 60);  ctx.lineTo(196, 196);
      ctx.moveTo(196, 60); ctx.lineTo(60, 196);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(128, 128, 28, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Default: DeepSeek / Custom
      ctx.beginPath();
      ctx.arc(128, 128, 70, 0.2 * Math.PI, 1.8 * Math.PI);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(155, 100, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(70, 150);
      ctx.quadraticCurveTo(130, 80, 185, 150);
      ctx.stroke();
    }

    return new THREE.CanvasTexture(canvas);
  }

  public setModel(type: string) {
    this.modelType = type;
    const newTex = this.createModelLogoTexture(type, this.colorHex);
    (this.logoMesh.material as THREE.MeshBasicMaterial).map = newTex;
    (this.logoMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
  }

  public setZoom(z: number) {
    this.camera.position.z = z;
  }

  public setParticleSize(s: number) {
    this.params.baseSize = s;
  }

  public setIntensity(i: number) {
    this.params.intensity = i;
  }

  public setBurstRadius(r: number) {
    this.params.burstRadius = r;
  }

  public ignite() {
    this.isIgnited = true;
    this.targetProgress = 1.0;
  }

  public extinguish() {
    this.isIgnited = false;
    this.targetProgress = 0.0;
  }

  private animate() {
    this.animationFrameId = requestAnimationFrame(this.animate);

    const time = Date.now() * 0.001;

    // Expansion Lerp
    this.expansionProgress += (this.targetProgress - this.expansionProgress) * 0.07;
    const p = this.expansionProgress;

    const posAttr = this.geo.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    for (let i = 0; i < this.idleCoords.length; i++) {
      const idle = this.idleCoords[i];
      const dir = this.unitVectors[i];

      const ax = dir.x * this.params.burstRadius;
      const ay = dir.y * this.params.burstRadius;
      const az = dir.z * this.params.burstRadius;

      arr[i * 3] = idle.x + (ax - idle.x) * p;
      arr[i * 3 + 1] = idle.y + (ay - idle.y) * p;
      arr[i * 3 + 2] = idle.z + (az - idle.z) * p;
    }
    posAttr.needsUpdate = true;

    // Dynamic Sizing & Opacity
    this.mat.size = this.params.baseSize * (1.0 + p * 0.4);
    this.mat.opacity = Math.min(1.0, this.params.intensity * (0.65 + p * 0.35));

    // Cloud Orbit
    const speed = this.isIgnited ? this.params.orbitSpeed * 2.2 : this.params.orbitSpeed;
    this.particleCloud.rotation.y += speed;
    this.particleCloud.rotation.x = Math.sin(time * 0.5) * (this.isIgnited ? 0.18 : 0.05);

    // Revolving Logo on vertical axis
    const logoSpeed = this.isIgnited ? this.params.logoSpinSpeed * 1.8 : this.params.logoSpinSpeed;
    this.logoMesh.rotation.y += logoSpeed;
    this.logoMesh.rotation.x = Math.sin(time * 0.8) * 0.08;

    this.renderer.render(this.scene, this.camera);
  }

  public resize() {
    const width = this.container.clientWidth || 100;
    const height = this.container.clientHeight || 100;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  public destroy() {
    if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
    this.renderer.dispose();
  }
}

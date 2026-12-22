
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export class Scene3D {
  private renderer!: THREE.WebGLRenderer;

  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(48, 1, 0.1, 1000);

  private animationId = 0;
  private rocks: THREE.Group[] = [];
  private particles!: THREE.Points;

  private loader = new GLTFLoader();

  private mouseX = 0;
  private mouseY = 0;
  private scrollProgress = 0;

  private clock = new THREE.Clock();
  private started = false;
  private destroyed = false;

  constructor(private canvas: HTMLCanvasElement) {}

  private onPointerMove = (event: PointerEvent): void => {
    this.mouseX = (event.clientX / window.innerWidth - 0.5) * 2;
    this.mouseY = (event.clientY / window.innerHeight - 0.5) * 2;
  };

  private onScroll = (): void => {
    const maxScroll =
      document.documentElement.scrollHeight - window.innerHeight;

    this.scrollProgress = maxScroll > 0
      ? THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1)
      : 0;
  };

 private onResize = (): void => {
  const width = window.innerWidth;
  const height = window.innerHeight;

  this.camera.aspect = width / height;
  this.camera.updateProjectionMatrix();

  this.renderer.setSize(width, height, false);
  this.renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  );
};

  
start(): void {
  if (this.started || this.destroyed) return;

  this.started = true;

  this.renderer = new THREE.WebGLRenderer({
    canvas: this.canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance'
  });

  this.renderer.setClearColor(0x000000, 0);
  this.renderer.setClearAlpha(0);

  this.renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  );

  this.renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  this.renderer.toneMappingExposure = 1.2;

  this.scene.background = null;
  this.scene.fog = null;

  this.camera.position.set(0, 0, 19);
  this.camera.lookAt(0, 0, 0);

  this.addLights();
  this.addLasers();
  this.addAsteroids();
  this.addParticles();

  window.addEventListener('pointermove', this.onPointerMove);
  window.addEventListener('scroll', this.onScroll, { passive: true });
  window.addEventListener('resize', this.onResize);

  this.onScroll();
  this.animate();
}


  private addLights(): void {
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.5));

    const red = new THREE.PointLight(0xff002e, 100, 50);
    red.position.set(0, 1, 4);
    this.scene.add(red);

    const white = new THREE.PointLight(0xffffff, 100, 50);
    white.position.set(7, 8, 8);
    this.scene.add(white);

    const redLeft = new THREE.PointLight(0x99001f, 80, 40);
    redLeft.position.set(-9, 3, 2);
    this.scene.add(redLeft);
  }

  private createBeam(
    width: number,
    height: number,
    color: number,
    opacity: number,
    z: number
  ): void {
    const vertical = width < height;

    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,

      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
        uVertical: { value: vertical ? 1.0 : 0.0 }
      },

      vertexShader: `
        varying vec2 vUv;

        void main() {
          vUv = uv;
          gl_Position = projectionMatrix *
            modelViewMatrix * vec4(position, 1.0);
        }
      `,

      fragmentShader: `
        varying vec2 vUv;

        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uVertical;

        void main() {
          float axis = mix(vUv.y, vUv.x, uVertical);

          float distanceFromCenter =
            mix(vUv.x, vUv.y, uVertical) - 0.5;

          float glow = exp(-pow(distanceFromCenter / 0.10, 2.0));
          float core = exp(-pow(distanceFromCenter / 0.025, 2.0));

          float edgeFade =
            smoothstep(0.0, 0.12, axis) *
            smoothstep(1.0, 0.88, axis);

          float alpha = (glow * 0.35 + core * 0.65)
            * edgeFade * uOpacity;

          gl_FragColor = vec4(uColor, alpha);
        }
      `
    });

    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      material
    );

    mesh.position.z = z;
    this.scene.add(mesh);
  }

 
private addLasers(): void {
  // Vertical red laser
  this.createBeam(0.45, 32, 0x650013, 0.10, -1);
  this.createBeam(0.12, 32, 0x99001e, 0.15, -0.8);
  this.createBeam(0.025, 32, 0xff173f, 0.24, -0.6);

  // Horizontal red laser
  this.createBeam(38, 0.45, 0x650013, 0.10, -1);
  this.createBeam(38, 0.12, 0x99001e, 0.15, -0.8);
  this.createBeam(38, 0.025, 0xff173f, 0.24, -0.6);
}

  private addAsteroids(): void {
    this.loader.load(
      '/assets/models/asteroid_01.glb',

      (gltf) => {
        if (this.destroyed) return;

        const original = gltf.scene;

        const box = new THREE.Box3().setFromObject(original);
        const center = box.getCenter(new THREE.Vector3());
        const dimensions = box.getSize(new THREE.Vector3());

        const maxDimension = Math.max(
          dimensions.x,
          dimensions.y,
          dimensions.z
        );

        if (!maxDimension) {
          console.error('Invalid asteroid model dimensions');
          return;
        }

        original.position.sub(center);
        original.scale.setScalar(2.6 / maxDimension);

        const asteroidData = [
          { radius: 4.2, angle: 0.0, size: 0.75, z: -1 },
          { radius: 5.0, angle: 0.63, size: 0.90, z: -3 },
          { radius: 4.6, angle: 1.26, size: 0.65, z: -2 },
          { radius: 5.2, angle: 1.89, size: 0.85, z: -4 },
          { radius: 4.5, angle: 2.52, size: 0.70, z: -2 },
          { radius: 5.1, angle: 3.15, size: 0.95, z: -5 },
          { radius: 4.3, angle: 3.78, size: 0.65, z: -3 },
          { radius: 5.0, angle: 4.41, size: 0.80, z: -4 },
          { radius: 4.7, angle: 5.04, size: 0.70, z: -2 },
          { radius: 4.4, angle: 5.67, size: 0.85, z: -5 }
        ];

        asteroidData.forEach((data) => {
          const group = new THREE.Group();
          group.add(original.clone(true));

          group.scale.setScalar(data.size);

          group.userData['radius'] = data.radius;
          group.userData['angle'] = data.angle;
          group.userData['z'] = data.z;

          group.userData['rotationSpeed'] =
            THREE.MathUtils.randFloat(0.0003, 0.0012);

          this.rocks.push(group);
          this.scene.add(group);
        });

        console.log('10 asteroids loaded successfully');
      },

      undefined,

      (error) => {
        console.error('Asteroid loading error:', error);
      }
    );
  }

  private addParticles(): void {
    const count = 1800;
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = THREE.MathUtils.randFloatSpread(40);
      positions[i * 3 + 1] = THREE.MathUtils.randFloatSpread(28);
      positions[i * 3 + 2] = THREE.MathUtils.randFloatSpread(35);
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );

    const material = new THREE.PointsMaterial({
      color: 0xc47791,
      size: 0.045,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.particles = new THREE.Points(geometry, material);
    this.scene.add(this.particles);
  }

  private animate = (): void => {
    if (this.destroyed) return;

    this.animationId = requestAnimationFrame(this.animate);

    const delta = Math.min(this.clock.getDelta(), 0.05);

    for (const rock of this.rocks) {
      const radius = rock.userData['radius'] as number;
      const angle = rock.userData['angle'] as number;
      const z = rock.userData['z'] as number;

      const currentAngle =
        angle + this.scrollProgress * Math.PI * 2;

      const currentRadius =
        radius + Math.sin(currentAngle) * 0.2;

      rock.position.set(
        Math.cos(currentAngle) * currentRadius,
        Math.sin(currentAngle) * currentRadius,
        z
      );

      const speed = rock.userData['rotationSpeed'] as number;

      rock.rotation.x += speed * delta * 60;
      rock.rotation.y += speed * 0.8 * delta * 60;
      rock.rotation.z += speed * 0.35 * delta * 60;
    }

    this.particles.rotation.y += 0.0002 * delta * 60;

    this.camera.position.x = THREE.MathUtils.lerp(
      this.camera.position.x,
      this.mouseX * 0.4,
      0.025
    );

    this.camera.position.y = THREE.MathUtils.lerp(
      this.camera.position.y,
      -this.mouseY * 0.3,
      0.025
    );

    this.camera.position.z = 19;
    this.camera.lookAt(0, 0, 0);

    this.renderer.render(this.scene, this.camera);
  };

  destroy(): void {
    if (this.destroyed) return;

    this.destroyed = true;

    cancelAnimationFrame(this.animationId);

    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('resize', this.onResize);

    this.scene.traverse((object) => {
      if (
        object instanceof THREE.Mesh ||
        object instanceof THREE.Points
      ) {
        object.geometry.dispose();

        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        materials.forEach(material => material.dispose());
      }
    });

    this.renderer.dispose();
  }
}

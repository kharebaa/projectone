
import {
  Component,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy
} from '@angular/core';

import * as THREE from 'three';

@Component({
  selector: 'app-aurora-background',
  standalone: true,
  templateUrl: './aurora-background.html',
  styleUrl: './aurora-background.css'
})
export class AuroraBackgroundComponent
  implements AfterViewInit, OnDestroy {

  @ViewChild('container', { static: true })
  container!: ElementRef<HTMLDivElement>;

  private renderer?: THREE.WebGLRenderer;
  private scene?: THREE.Scene;
  private camera?: THREE.OrthographicCamera;
  private material?: THREE.ShaderMaterial;
  private resizeObserver?: ResizeObserver;
  private animationId = 0;

  private scrollProgress = 0;
  private currentScroll = 0;
  private destroyed = false;

  private clock = new THREE.Clock();

  private onScroll = () => {
    const maxScroll =
      document.documentElement.scrollHeight -
      window.innerHeight;

    this.scrollProgress = maxScroll > 0
      ? window.scrollY / maxScroll
      : 0;
  };

  ngAfterViewInit(): void {
    this.initAurora();
  }

  private initAurora(): void {
    const host = this.container.nativeElement;

    this.scene = new THREE.Scene();

    this.camera = new THREE.OrthographicCamera(
      -1, 1, 1, -1, 0.1, 10
    );

    this.camera.position.z = 1;

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uResolution: {
          value: new THREE.Vector2(
            host.clientWidth,
            host.clientHeight
          )
        }
      },

      vertexShader: `
        varying vec2 vUv;

        void main() {
          vUv = uv;

          gl_Position = projectionMatrix *
            modelViewMatrix *
            vec4(position, 1.0);
        }
      `,

      fragmentShader: `
        precision highp float;

        uniform float uTime;
        uniform float uScroll;
        uniform vec2 uResolution;

        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(
            sin(dot(p, vec2(127.1, 311.7))) *
            43758.5453
          );
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);

          f = f * f * (3.0 - 2.0 * f);

          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)),
                hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        float fbm(vec2 p) {
          float value = 0.0;
          float amplitude = 0.5;

          for (int i = 0; i < 5; i++) {
            value += noise(p) * amplitude;
            p *= 2.0;
            amplitude *= 0.5;
          }

          return value;
        }

        void main() {
          vec2 uv = vUv;

          float aspect = uResolution.x / uResolution.y;

          vec2 p = uv - 0.5;
          p.x *= aspect;

          float t = uTime * 0.10;
          float scroll = uScroll;

          vec2 noisePos = vec2(
            p.x * 1.5 + t + scroll * 1.5,
            p.y * 2.0 - t * 0.3
          );

          float n = fbm(noisePos * 2.0);

          float wave1 = sin(
            p.x * 3.0 + n * 5.0 + t + scroll * 3.0
          );

          float wave2 = sin(
            p.x * 5.0 - n * 4.0 - t * 0.7
          );

          float curtain =
            wave1 * 0.5 + wave2 * 0.25 + n * 0.8;

          float height = uv.y;

          float auroraMask = smoothstep(
            0.18, 0.48, height
          ) * smoothstep(
            1.0, 0.48, height
          );

          float rays = pow(
            max(0.0, sin(p.x * 12.0 + n * 8.0 + t)),
            5.0
          );

          float glow = exp(
            -abs(height - 0.65 - curtain * 0.12) * 7.0
          );

          float intensity = (glow + rays * 0.3)
            * auroraMask;

          vec3 green = vec3(0.08, 0.75, 0.40);
          vec3 purple = vec3(0.35, 0.16, 0.75);
          vec3 pink = vec3(0.65, 0.12, 0.40);

          vec3 auroraColor = mix(
            green,
            purple,
            smoothstep(-0.4, 0.6, curtain)
          );

          auroraColor = mix(
            auroraColor,
            pink,
            smoothstep(0.5, 1.0, n) * 0.35
          );

          float scrollIntensity =
            0.75 + abs(sin(scroll * 6.283)) * 0.35;

          vec3 background = vec3(0.006, 0.008, 0.018);

          vec3 finalColor = background +
            auroraColor * intensity *
            scrollIntensity * 0.45;

          float vignette = smoothstep(
            1.0, 0.15, length(p) * 0.9
          );

          finalColor *= 0.65 + vignette * 0.35;

          gl_FragColor = vec4(finalColor, 1.0);
        }
      `,

      depthWrite: false,
      depthTest: false
    });

    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      this.material
    );

    this.scene.add(plane);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false
    });

    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 2)
    );

    this.renderer.setSize(
      host.clientWidth,
      host.clientHeight
    );

    host.appendChild(this.renderer.domElement);

    window.addEventListener(
      'scroll',
      this.onScroll,
      { passive: true }
    );

    this.onScroll();

    this.resizeObserver = new ResizeObserver(() => {
      this.resize();
    });

    this.resizeObserver.observe(host);

    this.animate();
  }

  private animate = (): void => {
    if (this.destroyed) return;

    this.animationId = requestAnimationFrame(
      this.animate
    );

    if (!this.renderer || !this.scene ||
        !this.camera || !this.material) return;

    const delta = Math.min(this.clock.getDelta(), 0.05);

    const elapsed = this.clock.elapsedTime;

    this.currentScroll +=
      (this.scrollProgress - this.currentScroll) *
      Math.min(delta * 2.5, 1);

    this.material.uniforms['uTime'].value = elapsed;

    this.material.uniforms['uScroll'].value =
      this.currentScroll;

    this.renderer.render(
      this.scene,
      this.camera
    );
  };

  private resize(): void {
    if (!this.renderer || !this.material) return;

    const host = this.container.nativeElement;

    this.renderer.setSize(
      host.clientWidth,
      host.clientHeight
    );

    this.material.uniforms['uResolution'].value.set(
      host.clientWidth,
      host.clientHeight
    );
  }

  ngOnDestroy(): void {
    this.destroyed = true;

    cancelAnimationFrame(this.animationId);

    window.removeEventListener(
      'scroll',
      this.onScroll
    );

    this.resizeObserver?.disconnect();

    this.material?.dispose();

    this.scene?.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
      }
    });

    this.renderer?.dispose();
    this.renderer?.domElement.remove();
  }
}

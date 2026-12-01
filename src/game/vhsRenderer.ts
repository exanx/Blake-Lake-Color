import * as THREE from 'three';

export interface VhsUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  tDiffuse: THREE.IUniform<THREE.Texture | null>;
  uTime: THREE.IUniform<number>;
  uResolution: THREE.IUniform<THREE.Vector2>;
  uGrain: THREE.IUniform<number>;
  uTrackingTear: THREE.IUniform<number>;
  uNightVision: THREE.IUniform<number>;
  uFlash: THREE.IUniform<number>;
  uZoom: THREE.IUniform<number>;
  uBlackout: THREE.IUniform<number>;
  uSanityWarp: THREE.IUniform<number>;
  uLockerSlits: THREE.IUniform<number>;
}

const VHS_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// 1980s Sony Betamovie NTSC Analog Color Shader (YIQ chroma bleed, scanlines, tape grain)
const VHS_FRAGMENT_SHADER = `
  precision highp float;

  uniform sampler2D tDiffuse;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uGrain;
  uniform float uTrackingTear;
  uniform float uNightVision;
  uniform float uFlash;
  uniform float uZoom;
  uniform float uBlackout;
  uniform float uSanityWarp;
  uniform float uLockerSlits;

  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  vec2 barrelDistort(vec2 uv, float amt) {
    vec2 cc = uv - 0.5;
    float r2 = dot(cc, cc);
    return uv + cc * r2 * amt;
  }

  vec3 rgbToYiq(vec3 c) {
    return vec3(
      dot(c, vec3(0.299, 0.587, 0.114)),
      dot(c, vec3(0.596, -0.274, -0.322)),
      dot(c, vec3(0.211, -0.523, 0.312))
    );
  }

  vec3 yiqToRgb(vec3 yiq) {
    return vec3(
      yiq.x + 0.956 * yiq.y + 0.621 * yiq.z,
      yiq.x - 0.272 * yiq.y - 0.647 * yiq.z,
      yiq.x - 1.106 * yiq.y + 1.703 * yiq.z
    );
  }

  void main() {
    float sanityPulse = sin(uTime * 3.4) * 0.025 * uSanityWarp;
    vec2 uv = barrelDistort(vUv, 0.12 + 0.035 * (uZoom - 1.0) + sanityPulse);

    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      gl_FragColor = vec4(0.012, 0.014, 0.018, 1.0);
      return;
    }

    // Panic peripheral distortion when sanity drops
    float edgeFactor = length(uv - 0.5) * 2.0;
    uv.y = clamp(uv.y + sin(uv.x * 16.0 + uTime * 4.5) * 0.007 * uSanityWarp * edgeFactor, 0.001, 0.999);

    // Betamax horizontal tracking tear & tape wobble
    float tearBandPos = fract(uTime * 0.17);
    float tearBand = smoothstep(0.08, 0.0, abs(uv.y - tearBandPos));
    float rowJitter = (hash(vec2(floor(uv.y * 210.0), floor(uTime * 24.0))) - 0.5);

    float effectiveTear = max(uTrackingTear, uSanityWarp * 0.22);
    float wobble = sin(uv.y * 28.0 + uTime * 9.0) * (0.0009 + uSanityWarp * 0.0025);
    float tearOffset = rowJitter * (0.0014 + effectiveTear * 0.055)
                     + tearBand * sin(uTime * 60.0) * (0.003 + effectiveTear * 0.07);
    uv.x = clamp(uv.x + wobble + tearOffset, 0.001, 0.999);

    // Bottom Betamax tape head switching bar
    float bottomHeadBar = smoothstep(0.035, 0.0, uv.y);
    uv.x = clamp(uv.x + bottomHeadBar * (hash(vec2(uv.y * 50.0, uTime * 30.0)) - 0.5) * 0.03, 0.001, 0.999);

    // NTSC Betamax YIQ sampling: sharp Luma (Y), subtly smeared horizontal Chroma (I, Q)
    float lumaSpread = 0.0022 + uSanityWarp * 0.008;
    float chromaSpread = 0.0055 + effectiveTear * 0.012 + uSanityWarp * 0.014;

    vec3 colC = texture2D(tDiffuse, uv).rgb;
    vec3 colL = texture2D(tDiffuse, vec2(max(0.0, uv.x - lumaSpread), uv.y)).rgb;
    vec3 colR = texture2D(tDiffuse, vec2(min(1.0, uv.x + lumaSpread * 0.7), uv.y)).rgb;

    vec3 colChromaL = texture2D(tDiffuse, vec2(max(0.0, uv.x - chromaSpread), uv.y)).rgb;
    vec3 colChromaR = texture2D(tDiffuse, vec2(min(1.0, uv.x + chromaSpread), uv.y)).rgb;

    vec3 yiqC = rgbToYiq(colC);
    vec3 yiqL = rgbToYiq(colL);
    vec3 yiqR = rgbToYiq(colR);
    vec3 yiqChL = rgbToYiq(colChromaL);
    vec3 yiqChR = rgbToYiq(colChromaR);

    float yVal = yiqC.x * (0.76 - uSanityWarp * 0.12) + yiqL.x * 0.14 + yiqR.x * 0.10;
    vec2 iqVal = yiqC.yz * 0.44 + yiqChL.yz * 0.30 + yiqChR.yz * 0.26;

    // 1980s Betamax NTSC color response & saturation balance
    iqVal *= 1.18;

    if (uNightVision > 0.5) {
      // Sony Betamovie Low-Light / IR Gain mode: boosted exposure + cool emerald phosphor cast
      yVal = pow(clamp(yVal * 2.75 + 0.045, 0.0, 1.0), 0.78);
      iqVal *= 0.35;
    } else {
      float blackFloor = smoothstep(0.004, 0.030, yVal);
      yVal = clamp((yVal - 0.004) / 0.90, 0.0, 1.0);
      yVal = pow(yVal, 0.74) * blackFloor;
    }

    vec3 color = clamp(yiqToRgb(vec3(yVal, iqVal)), 0.0, 1.0);

    // Subtle 1980s analog warmth & emerald IR tint when NV active
    if (uNightVision > 0.5) {
      color = mix(color, vec3(color.r * 0.42, min(1.0, color.g * 1.18 + 0.04), color.b * 0.72), 0.72);
    } else {
      color *= vec3(1.02, 1.00, 0.97);
    }

    // Subtle NTSC CRT scanlines
    float scanline = sin(uv.y * uResolution.y * 1.5) * 0.5 + 0.5;
    color *= mix(0.89, 1.03, scanline);

    // Betamax magnetic color grain & snow
    float grainR = hash(uv * vec2(440.0, 330.0) + fract(uTime * 19.3) * 100.0) - 0.5;
    float grainG = hash(uv * vec2(440.0, 330.0) + fract(uTime * 23.7) * 100.0 + 7.1) - 0.5;
    float grainB = hash(uv * vec2(440.0, 330.0) + fract(uTime * 17.1) * 100.0 + 13.7) - 0.5;
    float grainStrength = (0.068 + uNightVision * 0.075 + effectiveTear * 0.18) * uGrain;
    color += vec3(grainR, grainG, grainB) * grainStrength;

    // Tracking snow line bursts
    float snowMask = step(0.986 - effectiveTear * 0.16, hash(vec2(floor(uv.y * 240.0), floor(uTime * 35.0))));
    float snowDot = step(0.65, hash(uv * 500.0 + uTime * 40.0));
    color = mix(color, vec3(0.92, 0.93, 0.95), snowMask * snowDot * (0.35 + effectiveTear * 0.65));

    // Lens & panic tunnel vignette
    vec2 vigCoord = vUv - 0.5;
    float vigDist = length(vigCoord);
    float vigOuter = 0.96 - uNightVision * 0.08 - uSanityWarp * 0.26;
    float vig = smoothstep(vigOuter, 0.28, vigDist);
    color *= mix(0.28, 1.0, vig);

    // Hiding locker viewing slits overlay
    if (uLockerSlits > 0.01) {
      float slitBand = abs(fract(vUv.y * 9.0) - 0.5);
      float slitOpen = smoothstep(0.16, 0.08, slitBand) * step(0.28, vUv.y) * step(vUv.y, 0.72);
      float centerFrame = step(0.22, vUv.x) * step(vUv.x, 0.78);
      float mask = mix(1.0, slitOpen * centerFrame + 0.04, uLockerSlits);
      color *= mask;
    }

    // Jumpscare flash & blackout fade
    color = mix(color, vec3(1.0) - color * 0.18, clamp(uFlash, 0.0, 1.0));
    color *= (1.0 - clamp(uBlackout, 0.0, 1.0));

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

export class VhsRenderPipeline {
  public readonly renderTarget: THREE.WebGLRenderTarget;
  private readonly postScene: THREE.Scene;
  private readonly postCamera: THREE.OrthographicCamera;
  private readonly postMaterial: THREE.ShaderMaterial;
  public readonly uniforms: VhsUniforms;
  private internalWidth = 480;
  private internalHeight = 360;

  constructor(aspect: number) {
    this.updateInternalSize(aspect);

    this.renderTarget = new THREE.WebGLRenderTarget(this.internalWidth, this.internalHeight, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
    });

    this.uniforms = {
      tDiffuse: { value: this.renderTarget.texture },
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(this.internalWidth, this.internalHeight) },
      uGrain: { value: 0.75 },
      uTrackingTear: { value: 0.04 },
      uNightVision: { value: 0 },
      uFlash: { value: 0 },
      uZoom: { value: 1.0 },
      uBlackout: { value: 0 },
      uSanityWarp: { value: 0 },
      uLockerSlits: { value: 0 },
    };

    this.postMaterial = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: VHS_VERTEX_SHADER,
      fragmentShader: VHS_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
    });

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadMesh = new THREE.Mesh(quadGeo, this.postMaterial);
    this.postScene = new THREE.Scene();
    this.postScene.add(quadMesh);
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  public updateInternalSize(aspect: number): void {
    const targetH = 360;
    const targetW = Math.max(360, Math.min(680, Math.round(targetH * aspect)));
    if (targetW !== this.internalWidth || targetH !== this.internalHeight) {
      this.internalWidth = targetW;
      this.internalHeight = targetH;
      if (this.renderTarget) {
        this.renderTarget.setSize(targetW, targetH);
      }
      if (this.uniforms) {
        this.uniforms.uResolution.value.set(targetW, targetH);
      }
    }
  }

  public render(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera
  ): void {
    renderer.setRenderTarget(this.renderTarget);
    renderer.clear();
    renderer.render(scene, camera);

    renderer.setRenderTarget(null);
    renderer.render(this.postScene, this.postCamera);
  }

  public dispose(): void {
    this.renderTarget.dispose();
    this.postMaterial.dispose();
  }
}

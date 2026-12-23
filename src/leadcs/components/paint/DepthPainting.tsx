import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { isFinePointer, prefersReducedMotion } from '../../lib/motion';

/** Which part of the painting is on screen, in fractions of the painting (0,0 = its top left). */
export type View = { cx: number; cy: number; h: number };

/** Live controls a section can drive from its own scroll, without re-rendering React. */
export type PaintState = { night: number; push: number };

type Props = {
  src: string;
  /** A smaller copy for phones. */
  srcSmall?: string;
  /** Greyscale: black is far, white is near. */
  depth: string;
  /** Framing for a given screen shape (width / height). */
  view: (aspect: number) => View;
  /** The sun (or any lamp) in the painting: centre and radius, as fractions. It breathes and lights the air round it. */
  sun?: [number, number, number];
  /** How far the nearest things travel with the cursor, as a fraction of the painting's width. */
  travel?: number;
  /** 0..1: blowing sand low over the ground. */
  sand?: number;
  state?: RefObject<PaintState>;
  className?: string;
};

const vertex = /* glsl */ `
in vec3 position; in vec2 uv; out vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/**
 * A painting with real depth. For every pixel the shader walks a ray from the nearest plane to the farthest until it
 * meets the painted surface, so near things slide over far ones and hide them, with no cut-outs and no gaps.
 */
const fragment = /* glsl */ `
precision highp float;
in vec2 vUv; out vec4 color;
uniform sampler2D uImg, uDepth;
uniform vec4 uView;      // centre x, centre y, width, height (fractions of the painting)
uniform vec2 uMouse, uTravel;
uniform vec3 uSun;
uniform float uTime, uNight, uSand, uImgAspect, uPush;
const float PIVOT = 0.42;
const int STEPS = 26;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<4;i++){ s += a*noise(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }
float depthAt(vec2 p){ return texture(uDepth, vec2(p.x, 1.0 - p.y)).r; }

void main(){
  vec2 q = vec2(uView.x + (vUv.x - 0.5) * uView.z, uView.y + (0.5 - vUv.y) * uView.w);
  // scrolling leans in: near things grow faster than far ones
  vec2 lean = (q - vec2(uSun.x, uSun.y)) * -uPush * 0.16;
  vec2 off = uMouse * uTravel + lean;
  float d = 1.0, prev = 1.0; vec2 p = q; float s = 0.0;
  for(int i=0;i<=STEPS;i++){
    d = 1.0 - float(i)/float(STEPS);
    p = q + off * (d - PIVOT);
    s = depthAt(p);
    if(s >= d) break;
    prev = d;
  }
  // settle between the last two steps
  float lo = d, hi = prev;
  for(int i=0;i<4;i++){ float m = 0.5*(lo+hi); vec2 pm = q + off*(m-PIVOT); if(depthAt(pm) >= m) lo = m; else hi = m; }
  p = q + off * (lo - PIVOT); s = depthAt(p);
  vec3 c = texture(uImg, vec2(p.x, 1.0 - p.y)).rgb;

  // the sun breathes, and warms the air and the edges facing it
  if(uSun.z > 0.0){
    vec2 r = (p - uSun.xy) * vec2(1.0, 1.0/uImgAspect);
    float dist = length(r);
    float breath = 1.0 + 0.08*sin(uTime*0.7) + 0.04*sin(uTime*1.9);
    float glow = exp(-dist*7.5) * breath;
    float haze = fbm(r*9.0 + vec2(uTime*0.03, 0.0));
    c += vec3(1.0, 0.46, 0.16) * glow * (0.20 + 0.22*haze) * (1.0 - 0.75*uNight) * (1.0 - 0.75*s);
  }
  // the simoom: sand running low over the ground, faster nearer to us
  if(uSand > 0.0){
    float ground = smoothstep(0.30, 0.62, s) * smoothstep(0.55, 0.85, p.y);
    float speed = mix(0.05, 0.22, s);
    float g = fbm(vec2(p.x*7.0 - uTime*speed*3.2, p.y*34.0 + 1.6*fbm(vec2(p.x*5.0 - uTime*speed, p.y*6.0))));
    c = mix(c, vec3(0.93, 0.70, 0.45), smoothstep(0.50, 0.86, g) * ground * 0.34 * uSand * (1.0 - 0.6*uNight));
    float far = smoothstep(0.50, 0.66, p.y) * (1.0 - smoothstep(0.66, 0.80, p.y)) * (1.0 - smoothstep(0.1, 0.5, s));
    c = mix(c, vec3(0.86, 0.45, 0.32), fbm(vec2(p.x*4.0 - uTime*0.05, p.y*12.0)) * far * 0.35 * uSand * (1.0-uNight));
  }
  // nightfall: colour drains to blue-black, stars come out where the sky is far away
  if(uNight > 0.0){
    float l = dot(c, vec3(0.3, 0.59, 0.11));
    vec3 n = mix(vec3(l), c, 0.35) * vec3(0.20, 0.24, 0.42);
    c = mix(c, n, uNight);
    vec2 cell = floor(p * vec2(190.0, 190.0/uImgAspect)); vec2 f = fract(p * vec2(190.0, 190.0/uImgAspect)) - 0.5;
    float h = hash(cell); float tw = 0.6 + 0.4*sin(uTime*(1.0+h*2.0) + h*40.0);
    float star = step(0.972, h) * smoothstep(0.24, 0.0, length(f - (vec2(hash(cell+3.0), hash(cell+7.0))-0.5)*0.5)) * tw;
    c += vec3(1.0, 0.92, 0.76) * star * smoothstep(0.35, 0.9, uNight) * (1.0 - smoothstep(0.02, 0.10, s)) * (1.0 - smoothstep(0.42, 0.62, p.y));
  }
  color = vec4(c, 1.0);
}`;

export default function DepthPainting({ src, srcSmall, depth, view, sun, travel = 0.022, sand = 0, state, className = '' }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const viewRef = useRef(view);
  viewRef.current = view;

  useEffect(() => {
    const el = host.current!;
    const canvas = el.querySelector('canvas')!;
    const still = prefersReducedMotion();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    } catch {
      return; // no WebGL: the plain painting underneath stays
    }
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the painting's own colours, untouched

    const u = {
      uImg: { value: null as THREE.Texture | null },
      uDepth: { value: null as THREE.Texture | null },
      uView: { value: new THREE.Vector4(0.5, 0.5, 1, 1) },
      uMouse: { value: new THREE.Vector2() },
      uTravel: { value: new THREE.Vector2(travel, travel * 0.6) },
      uSun: { value: new THREE.Vector3(...(sun ?? [0.5, 0.5, 0])) },
      uTime: { value: 0 },
      uNight: { value: 0 },
      uPush: { value: 0 },
      uSand: { value: still ? 0 : sand },
      uImgAspect: { value: 1.5 },
    };
    const material = new THREE.RawShaderMaterial({ uniforms: u, vertexShader: vertex, fragmentShader: fragment, glslVersion: THREE.GLSL3, depthTest: false });
    const quad = new THREE.PlaneGeometry(2, 2);
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(quad, material));
    const camera = new THREE.Camera();

    let ready = false;
    let onScreen = false;
    let dead = false;
    let raf = 0;
    let res = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(res);
      renderer.setSize(w, h, false);
      const aspect = w / h;
      const v = viewRef.current(aspect);
      const maxW = 1 - travel * 2.2; // leave a margin the parallax can move into
      let vh = v.h;
      let vw = (vh / u.uImgAspect.value) * aspect;
      if (vw > maxW) {
        vw = maxW;
        vh = (vw * u.uImgAspect.value) / aspect;
      }
      const cx = Math.min(1 - vw / 2 - travel, Math.max(vw / 2 + travel, v.cx));
      u.uView.value.set(cx, v.cy, vw, vh);
    };

    const loader = new THREE.TextureLoader();
    const load = (url: string) =>
      loader.loadAsync(url).then((t) => {
        t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
        t.generateMipmaps = false;
        t.minFilter = t.magFilter = THREE.LinearFilter;
        return t;
      });
    const small = srcSmall && Math.max(window.innerWidth, window.innerHeight) * res < 1300;
    Promise.all([load(small ? srcSmall : src), load(depth)]).then(([img, dep]) => {
      if (dead) return [img, dep].forEach((t) => t.dispose());
      u.uImg.value = img;
      u.uDepth.value = dep;
      u.uImgAspect.value = img.image.width / img.image.height;
      ready = true;
      resize();
      draw(performance.now());
      canvas.style.opacity = '1';
    }, () => {});

    const target = new THREE.Vector2();
    const fine = isFinePointer();
    const onMove = (e: PointerEvent) => target.set((e.clientX / window.innerWidth - 0.5) * 2, (e.clientY / window.innerHeight - 0.5) * 2);
    if (fine && !still) window.addEventListener('pointermove', onMove, { passive: true });

    let last = performance.now();
    let slow = 0;
    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      if (!fine) target.set(Math.sin(t * 0.32) * 0.7, Math.sin(t * 0.21) * 0.4); // no mouse: it drifts on its own
      if (!still) u.uMouse.value.lerp(target, 1 - Math.exp(-dt * 3.2));
      u.uTime.value = still ? 0 : t % 3600;
      if (state?.current) {
        u.uNight.value = state.current.night;
        u.uPush.value = still ? 0 : state.current.push;
      }
      renderer.render(scene, camera);
      // drop the render scale when frames run long
      slow = dt > 0.03 && dt < 0.1 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 40 && res > 0.7) {
        res = Math.max(0.7, res * 0.8);
        slow = 0;
        resize();
      }
    };
    const loop = (now: number) => {
      raf = 0;
      if (dead || !onScreen) return;
      if (ready && !document.hidden) draw(now);
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      if (onScreen && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    });
    io.observe(el);
    const ro = new ResizeObserver(() => {
      resize();
      if (ready) renderer.render(scene, camera);
    });
    ro.observe(el);

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      u.uImg.value?.dispose();
      u.uDepth.value?.dispose();
      quad.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [src, srcSmall, depth, sand, state, sun, travel]);

  return (
    <div ref={host} aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <img src={srcSmall ?? src} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
      <canvas className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700" />
    </div>
  );
}

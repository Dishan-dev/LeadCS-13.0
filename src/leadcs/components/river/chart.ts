import * as THREE from 'three';
import { smooth, type Kit, type Models } from '../world/kit';

/** `register` and `merch`: where the two buttons lie on the map: left, top, right, bottom, as shares of it. Their shadows are in the picture. `name`: the middle and the size of the name, burnt into the picture. */
const LYING = { src: '/assets/river/map.webp', w: 1.3, h: 1.3 * (1420 / 2048), register: [0.262, 0.742, 0.562, 0.872], merch: [0.588, 0.742, 0.778, 0.872], name: [0.5, 0.45, 0.6231, 0.307] } as const;
/** For a phone: a sheet that stands, with everything on it larger. */
const STANDING = { src: '/assets/river/map-tall.webp', w: 0.92, h: 0.92 * (1560 / 1180), register: [0.13, 0.565, 0.87, 0.672], merch: [0.24, 0.705, 0.76, 0.8], name: [0.5, 0.37, 0.7857, 0.2032] } as const;
/** How far down the visitor looks: the map is in their hands, and the boat and the water are still to be seen behind it. */
const DOWN = THREE.MathUtils.degToRad(-30);

/**
 * The map the visitor holds when the voyage begins, with the name of the conference in its middle: "Aegyptus Antiqua" by Abraham
 * Ortelius, 1584 (public domain). It is read by the light of their torch. As they look up, they let it sink.
 */
export function buildChart(kit: Kit, tall: boolean, hands: Models) {
  const { src, w: W, h: H, register, merch, name } = tall ? STANDING : LYING;
  const geo = new THREE.PlaneGeometry(W, H, 48, 30);
  const p = geo.attributes.position as THREE.BufferAttribute;
  // it has been rolled up for a long time: the ends come up, and it never lies quite flat (x and y from -1 to 1)
  const lift = (x: number, y: number) => Math.abs(x) ** 7 * 0.13 + 0.03 * x * x + 0.007 * Math.sin(x * 5 + y * 2) + 0.006 * Math.sin(y * 7 - x * 3) + 0.012 * y * y;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (W / 2);
    p.setXYZ(i, p.getX(i) * (1 - 0.035 * Math.abs(x) ** 7), p.getY(i), lift(x, p.getY(i) / (H / 2)));
  }
  geo.computeVertexNormals();
  const map = kit.tex(src);
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const logo = kit.tex('/assets/logos/leadcs-13-mask.webp', false);
  logo.wrapS = logo.wrapT = THREE.ClampToEdgeWrapping;
  const uniforms = { map: { value: map }, logo: { value: logo }, leaf: { value: kit.tex('/assets/gold-leaf.webp') }, name: { value: new THREE.Vector4(...name) }, time: { value: 0 }, fire: { value: new THREE.Vector2(0.5, 0.5) }, flick: { value: 1 }, dim: { value: 1 }, shape: { value: W / H } };
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    uniforms,
    vertexShader: `varying vec2 at; varying vec3 n; void main() { at = uv; n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D map, logo, leaf; uniform vec4 name; uniform vec2 fire; uniform float flick, dim, shape, time; varying vec2 at; varying vec3 n;
      float letters(vec2 q, float blur) { vec2 in01 = step(vec2(0.0), q) * step(q, vec2(1.0)); return texture2D(logo, q, blur).a * in01.x * in01.y; }
      void main() {
        vec4 c = texture2D(map, at);
        if (c.a < 0.4) discard;
        vec2 d = (at - fire) * vec2(shape, 1.0);
        float near = exp(-dot(d, d) * 3.0) * flick;
        float turned = 0.45 + 0.55 * pow(abs(normalize(n).z), 1.6);
        // all of it can be read; where the torch is, it is only a little warmer
        vec3 light = vec3(0.47, 0.38, 0.30) + vec3(0.28, 0.18, 0.09) * near;
        vec3 sheet = c.rgb * light * turned;
        // the name glows in gold leaf out of the scorched paper: it breathes, and a gleam runs over it now and then
        vec2 q = vec2(at.x - name.x, at.y - 1.0 + name.y) / name.zw + 0.5;
        float gold = letters(q, 0.0), breath = 0.92 + 0.08 * sin(time * 1.7);
        float gleam = exp(-pow((q.x + q.y * 0.25 - fract(time * 0.13) * 2.6 + 0.5) * 9.0, 2.0));
        vec3 metal = mix(vec3(0.80, 0.27, 0.015), vec3(1.0, 0.54, 0.085), clamp(q.y * 1.1, 0.0, 1.0)) * (0.62 + 0.6 * texture2D(leaf, at * vec2(shape, 1.0) * 2.2).g);
        sheet = mix(sheet, metal * (0.92 * breath + 0.75 * gleam + 0.06 * near), gold);
        // and its light falls on the paper round it
        float halo = letters(q, 4.0) * 0.6 + letters(q, 5.5) * 0.5;
        sheet += vec3(1.0, 0.36, 0.05) * halo * (1.0 - gold) * 0.2 * breath;
        gl_FragColor = vec4(sheet * dim, 1.0);
      }`,
  });
  const sheet = new THREE.Mesh(geo, mat);
  sheet.frustumCulled = false;
  sheet.userData.keep = true;
  const group = new THREE.Group();
  group.add(sheet);

  // the hands that hold it, closed round the edge of the sheet and lit by the same torch
  const flesh = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { fire: uniforms.fire, flick: uniforms.flick, dim: uniforms.dim, map: { value: kit.tex('/assets/river/hand.webp') }, size: { value: new THREE.Vector2(W, H) } },
    vertexShader: `varying vec3 p; varying vec3 n; varying vec3 v; varying vec2 at;
      void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); v = -q.xyz; n = normalMatrix * normal; p = position; at = uv; gl_Position = projectionMatrix * q; }`,
    fragmentShader: `uniform sampler2D map; uniform vec2 fire, size; uniform float flick, dim; varying vec3 p; varying vec3 n; varying vec3 v; varying vec2 at;
      void main() {
        vec3 N = normalize(n), V = normalize(v), skin = texture2D(map, at).rgb;
        // its creases and pores, felt from how the picture darkens
        float h = dot(skin, vec3(0.333)); vec3 px = dFdx(v), py = dFdy(v);
        vec3 r1 = cross(py, N), r2 = cross(N, px); float det = dot(px, r1);
        N = normalize(abs(det) * N + sign(det) * (dFdx(h) * r1 + dFdy(h) * r2) * 0.022);
        // the torch stands over the sheet, the first light comes from ahead
        vec3 L = normalize(vec3(-p.x * 0.9, 0.55, 0.75));
        float near = exp(-pow(length((p.xy / size + 0.5 - fire) * vec2(1.1, 0.8)), 2.0) * 1.8) * flick;
        float d = clamp(dot(N, L) * 0.72 + 0.28, 0.0, 1.0), edge = pow(1.0 - abs(dot(N, V)), 3.0);
        float spec = pow(max(dot(N, normalize(L + V)), 0.0), 18.0) * h;
        // light goes a little way into skin, so its shadows are red
        vec3 soft = mix(vec3(0.55, 0.14, 0.06), vec3(1.0), smoothstep(0.0, 0.55, d));
        vec3 c = skin * soft * (d * (0.62 + 0.55 * near)) * vec3(1.05, 0.78, 0.56) + skin * vec3(0.12, 0.09, 0.12) + spec * vec3(0.2, 0.14, 0.08) * (0.3 + near) + edge * skin * vec3(0.2, 0.09, 0.05);
        gl_FragColor = vec4(c * dim${tall ? ' * smoothstep(-0.76, -0.60, p.y)' : ''}, 1.0); // on a phone the wrists end in the dark
      }`,
  });
  for (const s of [1, -1]) {
    const g = hands.skin.clone();
    if (s < 0) {
      // the left one is the mirror of the right, inside out until its normals are mirrored too
      g.scale(-1, 1, 1);
    }
    if (tall) {
      // they were posed on the lying sheet: the fingers stay behind this one and the thumb before it
      const q = g.attributes.position as THREE.BufferAttribute;
      const [dx, dy] = [s * ((W - LYING.w) * 0.5 - 0.035), -(H - LYING.h) * 0.3];
      const on = (at: number, size: number) => THREE.MathUtils.clamp(at / (size / 2), -1, 1);
      for (let i = 0; i < q.count; i++) {
        const [x, y] = [q.getX(i), q.getY(i)];
        const bend = lift(on(x + dx, W), on(y + dy, H)) - lift(on(x, LYING.w), on(y, LYING.h));
        q.setXYZ(i, x + dx, y + dy, q.getZ(i) + bend);
      }
    }
    const m = new THREE.Mesh(g, flesh);
    m.frustumCulled = false;
    m.userData.keep = true;
    group.add(m);
  }

  const flat = new THREE.Euler(0, 0, 0, 'YXZ');
  const down = new THREE.Quaternion();
  const up = new THREE.Quaternion();
  const ahead = new THREE.Vector3();
  const fire = new THREE.Vector2(0.5, 0.55);
  const corner = new THREE.Vector3();
  return {
    group,
    /** Where a button lies on the screen, as shares of it: x and y of its corners, from the top left, clockwise. */
    place(which: 0 | 1, camera: THREE.Camera): number[] {
      const [l, t, r, b] = which ? merch : register;
      return [[l, t], [r, t], [r, b], [l, b]].flatMap(([x, y]) => {
        const c = group.localToWorld(corner.set((x - 0.5) * W, (0.5 - y) * H, 0.012)).project(camera);
        return [(c.x + 1) / 2, (1 - c.y) / 2];
      });
    },
    /**
     * Bends the look of the camera, which already looks ahead, down to the map. `gaze`: 0 = reading it, 1 = looking up.
     */
    read(camera: THREE.PerspectiveCamera, gaze: number, mouse: THREE.Vector2, dt: number, t: number) {
      group.visible = gaze < 0.9;
      if (gaze >= 1) return;
      up.copy(camera.quaternion);
      flat.setFromQuaternion(up);
      flat.x = DOWN + mouse.y * 0.035;
      flat.y -= mouse.x * 0.03;
      flat.z = Math.sin(t * 0.9) * 0.006;
      down.setFromEuler(flat);
      camera.quaternion.slerpQuaternions(down, up, smooth(gaze));
      camera.updateMatrixWorld();
      if (!group.visible) return;
      // as large as it can be: all of it on a wide screen, nearly all of its width on a phone
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const far = Math.max(H / ((tall ? 0.74 : 0.84) * 2 * half), W / ((tall ? 0.87 : 1.1) * 2 * half * camera.aspect));
      const sink = smooth(Math.min(1, gaze / 0.8));
      ahead.set(0, 0, -1).applyQuaternion(down);
      group.position.copy(camera.position).addScaledVector(ahead, far);
      group.position.y += 0.035 * far + Math.sin(t * 1.1) * 0.006 - sink * 0.9;
      group.quaternion.copy(down);
      // held like a book, its far edge leaning away
      group.rotateX(-0.34 - sink * 0.5 + mouse.y * 0.05);
      group.rotateY(mouse.x * 0.07);
      fire.set(0.5 + mouse.x * 0.5, 0.52 + mouse.y * 0.42);
      uniforms.fire.value.lerp(fire, 1 - Math.exp(-dt * 6));
      uniforms.flick.value = 1 + 0.05 * Math.sin(t * 9.1) + 0.035 * Math.sin(t * 17.7 + 1) + 0.02 * Math.sin(t * 31);
      uniforms.dim.value = 1 - sink * 0.5;
      uniforms.time.value = t;
    },
  };
}

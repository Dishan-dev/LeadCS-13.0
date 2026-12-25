import * as THREE from 'three';
import { smooth, type Kit, type Models } from '../world/kit';

/** How far down the visitor looks before the voyage. */
const DOWN = THREE.MathUtils.degToRad(-3.6);
const DOWN_TALL = THREE.MathUtils.degToRad(-5);
/** The size of the sheet. */
const W = 1.04;
const H = W * (1300 / 1500);
/** The sheet the hands were posed on. */
const POSED = { w: 1.3, h: 1.3 * (1420 / 2048) };

/**
 * The map the visitor holds low in their hands as the voyage begins, with the river they will sail down. The torch they carry warms it.
 * As the boat sets off, they let it sink.
 */
export function buildChart(kit: Kit, tall: boolean, hands: Models) {
  const geo = new THREE.PlaneGeometry(W, H, 48, 30);
  const p = geo.attributes.position as THREE.BufferAttribute;
  // it has been rolled up for a long time: the ends come up, and it never lies quite flat (x and y from -1 to 1)
  const lift = (x: number, y: number) => Math.abs(x) ** 7 * 0.13 + 0.03 * x * x + 0.007 * Math.sin(x * 5 + y * 2) + 0.006 * Math.sin(y * 7 - x * 3) + 0.012 * y * y;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (W / 2);
    p.setXYZ(i, p.getX(i) * (1 - 0.035 * Math.abs(x) ** 7), p.getY(i), lift(x, p.getY(i) / (H / 2)));
  }
  geo.computeVertexNormals();
  const map = kit.tex('/assets/river/map.webp');
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const uniforms = { map: { value: map }, fire: { value: new THREE.Vector2(0.5, 0.5) }, flick: { value: 1 }, dim: { value: 1 }, shape: { value: W / H } };
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    uniforms,
    vertexShader: `varying vec2 at; varying vec3 n; void main() { at = uv; n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec2 fire; uniform float flick, dim, shape; varying vec2 at; varying vec3 n;
      void main() {
        vec4 c = texture2D(map, at);
        if (c.a < 0.4) discard;
        vec2 d = (at - fire) * vec2(shape, 1.0);
        float near = exp(-dot(d, d) * 3.0) * flick;
        // the curled ends turn away from the light
        float turned = 0.55 + 0.45 * clamp(1.0 - abs(at.x - 0.5) * 2.0, 0.0, 0.25) * 4.0;
        vec3 sheet = c.rgb * (vec3(0.50, 0.40, 0.31) + vec3(0.30, 0.19, 0.09) * near) * turned;
        gl_FragColor = vec4(sheet * dim, 1.0);
      }`,
  });
  const sheet = new THREE.Mesh(geo, mat);
  sheet.frustumCulled = false;
  sheet.userData.keep = true;
  const group = new THREE.Group();
  group.add(sheet);

  // the hands that hold it, closed round the edge of the sheet and lit by the same torch
  /** How far up the edge of the sheet they have taken hold: where they are to be seen. */
  const UP = tall ? 0.36 : 0.5;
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
        // the palm lies behind the sheet, in its shadow
        float out_ = abs(p.x) - size.x * 0.5;
        c *= 1.0 - 0.86 * smoothstep(-0.035, -0.015, out_) * (1.0 - smoothstep(0.02, 0.17, out_)) * (1.0 - smoothstep(0.13, 0.175, p.z));
        gl_FragColor = vec4(c * dim, 1.0);
      }`,
  });
  for (const s of [1, -1]) {
    const g = hands.skin.clone();
    if (s < 0) {
      // the left one is the mirror of the right, inside out until its normals are mirrored too
      g.scale(-1, 1, 1);
    }
    // higher up its edge than they were posed: the fingers stay behind the sheet there and the thumb before it
    const q = g.attributes.position as THREE.BufferAttribute;
    const on = (v: number, size: number) => THREE.MathUtils.clamp(v / (size / 2), -1, 1);
    const dx = (s * (W - POSED.w)) / 2;
    for (let i = 0; i < q.count; i++) {
      const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)];
      const was = lift(on(x, POSED.w), on(y, POSED.h));
      const behind = z < was && Math.abs(x) < POSED.w / 2 ? 0.012 : 0;
      // the sheet goes on below the hands, so the arms swing out beside it, and on past the edge of the screen
      const arm = Math.max(0, -0.42 - y);
      const [nx, ny] = [x + dx + s * arm * 0.62, y + UP - arm * 1.1];
      q.setXYZ(i, nx, ny, z + (lift(on(nx, W), on(ny, H)) - was - behind) * (1 - smooth(Math.min(1, arm / 0.05))));
    }
    const m = new THREE.Mesh(g, flesh);
    m.frustumCulled = false;
    m.userData.keep = true;
    group.add(m);
  }

  const flat = new THREE.Euler(0, 0, 0, 'YXZ');
  const down = new THREE.Quaternion();
  const up = new THREE.Quaternion();
  const at = new THREE.Vector3();
  const fire = new THREE.Vector2(0.5, 0.55);
  return {
    group,
    /**
     * Lowers the look of the camera a little, so that boat, river and map are all to be seen, and holds the map in front of it.
     * `gaze`: 0 = before the voyage, 1 = under way, with the map put away.
     */
    read(camera: THREE.PerspectiveCamera, gaze: number, mouse: THREE.Vector2, dt: number, t: number) {
      group.visible = gaze < 0.9;
      if (gaze >= 1) return;
      up.copy(camera.quaternion);
      flat.setFromQuaternion(up);
      flat.x = (tall ? DOWN_TALL : DOWN) + mouse.y * 0.02;
      down.setFromEuler(flat);
      camera.quaternion.slerpQuaternions(down, up, smooth(gaze));
      camera.updateMatrixWorld();
      if (!group.visible) return;
      const sink = smooth(Math.min(1, gaze / 0.8));
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      // it lies in the boat: on the right of a wide screen, below the words on a narrow one
      const far = tall ? W / (0.86 * 2 * half * camera.aspect) : W / (0.4 * 2 * half * camera.aspect);
      // its middle lies on the lower edge of the screen
      at.set((tall ? 0 : 0.34 * half * camera.aspect * far) + mouse.x * 0.012, -(tall ? 0.72 : 0.96) * half * far + Math.sin(t * 1.1) * 0.005 - sink * far * 0.75, -far);
      group.position.copy(at.applyQuaternion(down).add(camera.position));
      group.quaternion.copy(down);
      group.rotateX((tall ? -0.5 : -0.72) - sink * 0.4 + mouse.y * 0.03);
      group.rotateY(mouse.x * 0.05);
      group.rotateZ((tall ? 0 : 0.02) + Math.sin(t * 0.9) * 0.006);
      fire.set(0.5 + mouse.x * 0.6, 0.75 + mouse.y * 0.5);
      uniforms.fire.value.lerp(fire, 1 - Math.exp(-dt * 6));
      uniforms.flick.value = 1 + 0.05 * Math.sin(t * 9.1) + 0.035 * Math.sin(t * 17.7 + 1) + 0.02 * Math.sin(t * 31);
      uniforms.dim.value = 1 - sink * 0.5;
    },
  };
}

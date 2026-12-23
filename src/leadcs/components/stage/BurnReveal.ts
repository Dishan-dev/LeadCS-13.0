import { isFinePointer, prefersReducedMotion } from '../../lib/motion';

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D img;
uniform float aspect, burn, time, torch;
uniform vec2 mouse;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}
void main(){
  vec2 q=(v-.5)*vec2(aspect,1.);
  // the picture sits inside the canvas with room around it for the fire
  vec2 uv=(v-.5)*1.16+.5;
  // heat haze near the edge of the fire
  float n=fbm(q*3.1+vec2(0.,-time*.05));
  float fine=fbm(q*11.+vec2(time*.06,-time*.2));
  float d=length(q*vec2(.72,1.))+(n-.5)*.85+(fine-.5)*.13;
  float e=burn*1.95-.4-d;                        // >0 burnt through
  // it never quite reaches the paper's edge: that stays charred and uneven
  vec2 b=min(uv,1.-uv)*vec2(aspect,1.);
  float rim=min(b.x,b.y)-.012-(n-.32)*.12-(fine-.5)*.05;
  e=min(e,rim*1.6);
  uv+=(vec2(fine,n)-.5)*.02*smoothstep(.12,0.,abs(e));
  vec3 c=texture2D(img,clamp(uv,.002,.998)).rgb;
  float l=dot(c,vec3(.3,.59,.11));
  // everything in firelight: dark bronze to gold
  vec3 warm=mix(vec3(.035,.012,.004),vec3(.62,.27,.06),smoothstep(.02,.55,l));
  warm=mix(warm,vec3(1.,.8,.42),smoothstep(.5,1.,l)*.72);
  warm=mix(warm,c*vec3(1.12,.86,.6),.24);
  // the torch gives back the true colours where it falls
  vec2 m=(v-mouse)*vec2(aspect,1.);
  float t=torch*exp(-dot(m,m)*11.);
  vec3 col=mix(mix(warm,c*vec3(1.,.84,.62),.3)*.9,c*vec3(1.04,.98,.9),max(t,torch*.55));
  col+=vec3(1.,.55,.18)*t*.07;
  float a=smoothstep(0.,.012,e);
  // just behind the fire the picture is still scorched
  col*=smoothstep(0.,.075,e)*.86+.14;
  // the fire itself: white hot, gold, then red into the dark
  float hot=exp(-pow(e*(e>0.?80.:52.),2.));
  float glow=exp(-abs(e)*(e>0.?34.:15.))*(.55+.7*fine);
  // the front blazes while it moves; afterwards the edge only glows, breathing
  float live=smoothstep(0.,.05,burn)*mix(1.,.2+.1*sin(time*1.7+n*9.),smoothstep(.8,1.,burn));
  vec3 fire=(vec3(1.,.86,.5)*hot*1.25+vec3(1.,.36,.05)*glow*.8)*live;
  // the glow has died away before the canvas ends, so no box shows round it
  vec2 o=smoothstep(0.,.055,min(v,1.-v)); fire*=o.x*o.y;
  float fa=clamp(max(fire.r,fire.g),0.,1.);
  gl_FragColor=vec4(col*a+fire,max(a,fa));
}`;

/** Last year's film, burning in from the dark. Transparent where nothing has burnt through yet, so it has no frame. */
export class BurnReveal {
  /** 0..1 how far the fire has eaten through. */
  burn = 0;
  private gl: WebGLRenderingContext;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private raf = 0;
  private on = false;
  private ready = false;
  private at = { x: 0.5, y: 0.6, t: 0 };
  private to = { x: 0.5, y: 0.6, t: 0 };
  private shown = 0;
  private last = 0;
  private still = prefersReducedMotion();
  private fine = isFinePointer();
  private io: IntersectionObserver;

  constructor(
    private canvas: HTMLCanvasElement,
    src: string,
  ) {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) throw new Error('no webgl');
    this.gl = gl;
    const prog = gl.createProgram()!;
    for (const [type, code] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(prog, 0, 'p');
    gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
    for (const n of ['aspect', 'burn', 'time', 'torch', 'mouse']) this.u[n] = gl.getUniformLocation(prog, n);

    const img = new Image();
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      for (const [k, v] of [
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      ])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.ready = true;
    };
    img.src = src;
    this.resize();
    window.addEventListener('resize', this.resize);
    if (this.fine) window.addEventListener('pointermove', this.move, { passive: true });
    this.io = new IntersectionObserver(([e]) => {
      this.on = e.isIntersecting;
      if (this.on && !this.raf) this.raf = requestAnimationFrame(this.draw);
    });
    this.io.observe(canvas);
  }

  private resize = () => {
    const r = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.round(this.canvas.clientWidth * r);
    this.canvas.height = Math.round(this.canvas.clientHeight * r);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  };

  private move = (e: PointerEvent) => {
    const r = this.canvas.getBoundingClientRect();
    const over = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
    this.to = { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height, t: over ? 1 : 0 };
  };

  private draw = (now: number) => {
    this.raf = this.on ? requestAnimationFrame(this.draw) : 0;
    if (!this.ready || document.hidden) return;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const time = this.still ? 0 : now / 1000;
    // on a phone the light wanders over the faces by itself
    if (!this.fine) this.to = { x: 0.5 + Math.sin(time * 0.5) * 0.32, y: 0.5 + Math.sin(time * 0.37) * 0.14, t: 1 };
    const k = 1 - Math.exp(-dt * 5);
    this.at.x += (this.to.x - this.at.x) * k;
    this.at.y += (this.to.y - this.at.y) * k;
    this.at.t += (this.to.t - this.at.t) * k;
    this.shown += (this.burn - this.shown) * (this.still ? 1 : 1 - Math.exp(-dt * 7));
    const { gl, u } = this;
    gl.uniform1f(u.aspect, this.canvas.width / this.canvas.height);
    gl.uniform1f(u.burn, this.shown);
    gl.uniform1f(u.time, time);
    gl.uniform1f(u.torch, this.at.t * (0.92 + 0.08 * Math.sin(time * 9)));
    gl.uniform2f(u.mouse, this.at.x, this.at.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  dispose() {
    this.on = false;
    cancelAnimationFrame(this.raf);
    this.io.disconnect();
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('pointermove', this.move);
  }
}

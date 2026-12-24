/* meomaybe live wallpaper kit. Classic script: ES modules do not load from file://.
   MM.run({ pack, sim, init(k), size(k), step(k), draw(k) })
   init: programs and buffers. size: render targets and baked layers (again after a resize).
   step: advance the simulation by k.dt. draw: paint one frame. */
(function () {
'use strict';
var MM = window.MM = {}, Q = new URLSearchParams(location.search);
var SHOT = Q.has('t') ? +Q.get('t') : -1;
var NBINS = 48;

/* ---------- shared GLSL ---------- */
var HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n' +
'uniform vec2 uRes;uniform float uT,uAsp;uniform vec4 uM;uniform vec4 uA;uniform vec3 uPal[5];uniform sampler2D uNoise;\n';
/* uM = pointer x,y (y up), pressed, activity. uA = level, bass, mid, treble. uPal is linear light.
   uNoise tiles: r perlin fbm, g ridged fbm, b worley fbm, a white noise. */
var LIB = `
#define PI 3.14159265
#define TAU 6.2831853
#define sat(x) clamp(x,0.,1.)
#define ss smoothstep
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec3 h32(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p,int n){float a=.5,s=0.,w=0.;for(int i=0;i<n;i++){s+=a*vn(p);w+=a;p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s/w;}
float fbm3(vec3 p,int n){float a=.5,s=0.,w=0.;for(int i=0;i<n;i++){s+=a*vn3(p);w+=a;p=p*2.03+7.1;a*=.5;}return s/w;}
vec4 N(vec2 p){return texture(uNoise,p);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 toS(vec3 c){c=max(c,0.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
vec3 toL(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
/* filmic curve that keeps hue in the highlights better than a per-channel clip */
vec3 film(vec3 x){x*=.8;return sat((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14));}
float grain(vec2 fc,float t){return h21(fc+fract(t*7.13)*61.)+h21(fc.yx+fract(t*3.77)*37.)-1.;}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*sat(dot(q,d)/dot(d,d)));}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
`;
/* fragment only */
var FLIB = 'vec3 dith(vec3 s){return s+(h21(gl_FragCoord.xy)+h21(gl_FragCoord.yx+17.)-1.)/255.;}\n';
var VS = '#version 300 es\nout vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}';
MM.LIB = LIB;

/* painted billows for clouds and foliage: overlapping lit puffs, back to front. The page defines
   vec3 pc(int i, float n) = centre and radius. Returns tone 0..1, cover, depth order. */
MM.PUFF = `
vec3 puffs(vec2 p,int n,vec3 L,float rag){float T=0.,A=0.,O=0.;vec2 w=p+rag*(vec2(fbm(p*9.,4),fbm(p*9.+31.,4))-.5)+rag*.35*(vec2(fbm(p*38.,3),fbm(p*38.+31.,3))-.5);
 for(int i=0;i<n;i++){vec3 c=pc(i,float(n));vec2 q=(w-c.xy)/c.z;float d=dot(q,q);if(d<1.&&c.z>0.){float z=sqrt(1.-d);float a=ss(1.,.93,d)*ss(-1.,-.15,q.y+z*.35);float l=dot(vec3(q,z),L)*.5+.5;float k=ss(1.,.93,d);T=mix(T,l,A>.01?a:1.);A=max(A,k);O=mix(O,float(i)/float(n),a);}}
 return vec3(T,A,O);}
`;
var hexToLin = function (h, out, o) {
  var n = parseInt(String(h).replace('#', '').slice(0, 6), 16);
  if (!isFinite(n)) return false;
  for (var i = 0; i < 3; i++) { var c = ((n >> (16 - 8 * i)) & 255) / 255; out[o + i] = c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }
  return true;
};

MM.run = function (def) {
  var pack = MM.pack = def.pack;
  pack.params = pack.params.concat([
    { id: 'fps', label: 'Khung hình mỗi giây', min: 15, max: 60, step: 5, value: def.fps || 30 },
    { id: 'res', label: 'Độ nét', min: .5, max: 1, step: .05, value: 1 }]);
  var k = {}, cv = document.createElement('canvas'), gl;
  document.documentElement.style.cssText = 'height:100%;background:' + pack.palette[0];
  document.body.style.cssText = 'margin:0;height:100%;overflow:hidden;background:' + pack.palette[0];
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block' + (SHOT < 0 ? ';opacity:0;transition:opacity .5s' : '');
  document.body.appendChild(cv);

  /* ---------- state the wallpaper reads ---------- */
  k.t = 0; k.dt = 1 / 30; k.w = 1; k.h = 1; k.asp = 1; k.shot = SHOT >= 0;
  k.p = {}; pack.params.forEach(function (p) { k.p[p.id] = Q.has(p.id) ? +Q.get(p.id) : p.value; });
  k.m = { x: .5, y: .5, vx: 0, vy: 0, down: 0, on: 0, tx: .5, ty: .5, td: 0, clicked: false };
  k.a = { bins: new Float32Array(NBINS), level: 0, bass: 0, mid: 0, treble: 0 };
  var aim = new Float32Array(NBINS + 2), lastAudio = -1e9, lastMove = -1e9;
  var pal = k.pal = new Float32Array(15), palTo = new Float32Array(15), base = new Float32Array(15), palLeft = 0;
  pack.palette.forEach(function (h, i) { hexToLin(h, base, i * 3); });
  pal.set(base); palTo.set(base);
  var seed = 1;
  k.seed = function (s) { seed = s >>> 0; };
  k.rnd = function () { seed = (seed + 0x6D2B79F5) >>> 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  /* ---------- GL helpers ---------- */
  var cur = null, unitProg = 0, sized = null, bakes = null, tgtW = 1, tgtH = 1;
  var sh = function (type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      var log = gl.getShaderInfoLog(s), L = src.split('\n'), seen = {};
      throw new Error(log.split('\n').slice(0, 5).map(function (e) { var m = /0:(\d+)/.exec(e), n = m && m[1]; if (!n || seen[n]) return e; seen[n] = 1; return e + '\n   > ' + L[n - 1]; }).join('\n'));
    }
    return s;
  };
  /* fs: body with `in vec2 uv; out vec4 o;` already declared. vs: optional body after the same head. */
  k.prog = function (fs, vs, decl) {
    var p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs ? HEAD + LIB + vs : VS));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, HEAD + LIB + FLIB + (decl || 'in vec2 uv;out vec4 o;') + '\n' + fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    var P = { id: p, u: {}, s: {} }, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0, unit = 0;
    gl.useProgram(p);
    for (var i = 0; i < n; i++) {
      var a = gl.getActiveUniform(p, i), nm = a.name.replace('[0]', ''), l = gl.getUniformLocation(p, a.name);
      P.u[nm] = l;
      if (a.type === gl.SAMPLER_2D) { P.s[nm] = unit; gl.uniform1i(l, unit++); }
    }
    return P;
  };
  k.use = function (P) {
    cur = P; gl.useProgram(P.id);
    var u = P.u, m = k.m, a = k.a;
    if (u.uT) gl.uniform1f(u.uT, k.t);
    if (u.uAsp) gl.uniform1f(u.uAsp, k.asp);
    if (u.uM) gl.uniform4f(u.uM, m.x, m.y, m.down, m.on);
    if (u.uA) gl.uniform4f(u.uA, a.level, a.bass, a.mid, a.treble);
    if (u.uPal) gl.uniform3fv(u.uPal, pal);
    if (u.uNoise && k.noise) k.tex('uNoise', k.noise);
    return k;
  };
  k.f1 = function (n, x) { var l = cur.u[n]; if (l) gl.uniform1f(l, x); return k; };
  k.f2 = function (n, x, y) { var l = cur.u[n]; if (l) gl.uniform2f(l, x, y); return k; };
  k.f3 = function (n, x, y, z) { var l = cur.u[n]; if (l) gl.uniform3f(l, x, y, z); return k; };
  k.f4 = function (n, x, y, z, w) { var l = cur.u[n]; if (l) gl.uniform4f(l, x, y, z, w); return k; };
  k.fv = function (n, size, arr) { var l = cur.u[n]; if (l) gl['uniform' + size + 'fv'](l, arr); return k; };
  k.tex = function (n, t) { var s = cur.s[n]; if (s !== undefined) { gl.activeTexture(gl.TEXTURE0 + s); gl.bindTexture(gl.TEXTURE_2D, t.tex || t); } return k; };
  k.into = function (rt) {
    if (rt) { gl.bindFramebuffer(gl.FRAMEBUFFER, rt.fb); tgtW = rt.w; tgtH = rt.h; }
    else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); tgtW = k.w; tgtH = k.h; }
    gl.viewport(0, 0, tgtW, tgtH);
    return k;
  };
  k.clear = function (r, g, b, a) { gl.clearColor(r, g, b, a); gl.clear(gl.COLOR_BUFFER_BIT); return k; };
  k.blend = function (m) {
    if (!m) gl.disable(gl.BLEND);
    else { gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD);
      if (m === 'add') gl.blendFunc(gl.ONE, gl.ONE); else if (m === 'mul') gl.blendFunc(gl.DST_COLOR, gl.ZERO); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    return k;
  };
  k.full = function (rt) { k.into(rt); gl.bindVertexArray(null); if (cur.u.uRes) gl.uniform2f(cur.u.uRes, tgtW, tgtH); gl.drawArrays(gl.TRIANGLES, 0, 3); return k; };
  k.resU = function () { if (cur.u.uRes) gl.uniform2f(cur.u.uRes, tgtW, tgtH); return k; };

  var FMT = { rgba16f: ['RGBA16F', 'RGBA', 'HALF_FLOAT'], r11: ['R11F_G11F_B10F', 'RGB', 'HALF_FLOAT'], rgba8: ['RGBA8', 'RGBA', 'UNSIGNED_BYTE'], rg16f: ['RG16F', 'RG', 'HALF_FLOAT'], r16f: ['R16F', 'RED', 'HALF_FLOAT'], r8: ['R8', 'RED', 'UNSIGNED_BYTE'], rgba32f: ['RGBA32F', 'RGBA', 'FLOAT'] };
  k.rt = function (w, h, fmt, opt) {
    opt = opt || {}; w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    var f = FMT[k.half ? (fmt || 'rgba8') : 'rgba8'], t = gl.createTexture(), fb = gl.createFramebuffer(), lv = opt.mip ? 1 + Math.floor(Math.log2(Math.max(w, h))) : 1;
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, lv, gl[f[0]], w, h);
    var lin = opt.near ? gl.NEAREST : gl.LINEAR, wr = opt.wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, opt.mip ? gl.LINEAR_MIPMAP_LINEAR : lin); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lin);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    var r = { tex: t, fb: fb, w: w, h: h, mips: function () { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); return r; } };
    if (sized) sized.push(r);
    return r;
  };
  /* several colour attachments drawn at once, for baked geometry buffers */
  k.mrt = function (w, h, fmts) {
    var list = fmts.map(function (f) { return k.rt(w, h, f, { near: true }); }), fb = gl.createFramebuffer(), at = [];
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    list.forEach(function (r, i) { at.push(gl.COLOR_ATTACHMENT0 + i); gl.framebufferTexture2D(gl.FRAMEBUFFER, at[i], gl.TEXTURE_2D, r.tex, 0); });
    gl.drawBuffers(at);
    var m = { fb: fb, w: list[0].w, h: list[0].h, t: list }; if (sized) sized.push({ fb: fb });
    return m;
  };
  k.pair = function (w, h, fmt, opt) { var p = { a: k.rt(w, h, fmt, opt), b: k.rt(w, h, fmt, opt), swap: function () { var t = p.a; p.a = p.b; p.b = t; } }; p.w = p.a.w; p.h = p.a.h; return p; };
  /* draw with Canvas 2D once, use as a texture; premultiplied, mipmapped */
  k.paint = function (w, h, fn, opt) {
    opt = opt || {}; w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    var wr = opt.wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, opt.wrap === 'x' ? gl.CLAMP_TO_EDGE : wr);
    c.width = c.height = 1;
    var r = { tex: t, w: w, h: h }; if (sized) sized.push(r); return r;
  };
  /* attrs: [[size, divisor], …] interleaved per buffer; one static mesh buffer plus one dynamic instance buffer */
  k.mesh = function (mesh, meshSizes, inst, instSizes, dynMesh) {
    var vao = gl.createVertexArray(), loc = 0, B = { vao: vao };
    gl.bindVertexArray(vao);
    var add = function (data, sizes, div, dyn) {
      var b = gl.createBuffer(), st = sizes.reduce(function (x, y) { return x + y; }, 0) * 4, off = 0;
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      sizes.forEach(function (s) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, s, gl.FLOAT, false, st, off); gl.vertexAttribDivisor(loc, div); off += s * 4; loc++; });
      return b;
    };
    B.vb = add(mesh, meshSizes, 0, dynMesh); B.n = mesh.length / meshSizes.reduce(function (x, y) { return x + y; }, 0);
    if (inst) B.ib = add(inst, instSizes, 1, true);
    gl.bindVertexArray(null);
    B.upload = function (arr) { gl.bindBuffer(gl.ARRAY_BUFFER, B.ib || B.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr); };
    B.draw = function (mode, count, verts) {
      k.resU(); gl.bindVertexArray(vao);
      if (inst) gl.drawArraysInstanced(gl[mode || 'TRIANGLE_STRIP'], 0, verts || B.n, count); else gl.drawArrays(gl[mode || 'TRIANGLES'], 0, verts || B.n);
      gl.bindVertexArray(null);
    };
    return B;
  };
  k.QUAD = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);

  /* ---------- bloom: dual-filter pyramid, 5 taps down, 8 up ---------- */
  var bloomP;
  k.bloom = function (w, h, levels) {
    bloomP = bloomP || {
      d: k.prog('uniform sampler2D uS;uniform vec2 uPx;uniform float uTh;void main(){vec3 c=texture(uS,uv).rgb*4.;c+=texture(uS,uv+uPx).rgb+texture(uS,uv-uPx).rgb+texture(uS,uv+vec2(uPx.x,-uPx.y)).rgb+texture(uS,uv+vec2(-uPx.x,uPx.y)).rgb;c/=8.;if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=max(l-uTh,0.)/max(l,1e-4);}o=vec4(min(c,vec3(60.)),1);}'),
      u: k.prog('uniform sampler2D uS;uniform vec2 uPx;uniform float uG;void main(){vec3 c=texture(uS,uv+vec2(-uPx.x*2.,0)).rgb+texture(uS,uv+vec2(uPx.x*2.,0)).rgb+texture(uS,uv+vec2(0,uPx.y*2.)).rgb+texture(uS,uv-vec2(0,uPx.y*2.)).rgb+2.*(texture(uS,uv+uPx).rgb+texture(uS,uv-uPx).rgb+texture(uS,uv+vec2(uPx.x,-uPx.y)).rgb+texture(uS,uv+vec2(-uPx.x,uPx.y)).rgb);o=vec4(c/12.*uG,1);}')
    };
    var L = []; for (var i = 0; i < levels; i++) { L.push(k.rt(w >> i, h >> i, 'r11')); }
    var B = { tex: L[0].tex, w: L[0].w, h: L[0].h, L: L };
    /* spread < 1 keeps the glow tight, > 1 fills the frame with it */
    B.run = function (src, th, spread) {
      var i; k.blend(null); k.use(bloomP.d);
      for (i = 0; i < levels; i++) { var s = i ? L[i - 1] : src; k.tex('uS', s).f2('uPx', .5 / L[i].w, .5 / L[i].h).f1('uTh', i ? 0 : th || 0).full(L[i]); }
      k.use(bloomP.u).blend('add').f1('uG', spread || 1);
      for (i = levels - 1; i > 0; i--) k.tex('uS', L[i]).f2('uPx', .5 / L[i].w, .5 / L[i].h).full(L[i - 1]);
      k.blend(null); return B;
    };
    return B;
  };

  /* ---------- fluid: stable Navier–Stokes on a grid ---------- */
  k.fluid = function (o) {
    var S = o.sim || 144, D = o.dye || 512, asp = k.asp;
    var sw = Math.round(asp >= 1 ? S * asp : S), shh = Math.round(asp >= 1 ? S : S / asp), dw = Math.round(asp >= 1 ? D * asp : D), dh = Math.round(asp >= 1 ? D : D / asp);
    var F = k._fl = k._fl || {
      adv: k.prog('uniform sampler2D uV,uS;uniform vec2 uPx;uniform float uDt;uniform vec4 uFade;void main(){vec2 v=texture(uV,uv).xy;o=texture(uS,uv-uDt*v*uPx)*uFade;}'),
      /* MacCormack step keeps ink edges sharp: forward, back, correct, clamp */
      mac: k.prog('uniform sampler2D uV,uS;uniform vec2 uPx,uTx;uniform float uDt;uniform vec4 uFade;void main(){vec2 v=texture(uV,uv).xy*uPx*uDt;vec2 b=uv-v;vec4 f=texture(uS,b);vec4 r=texture(uS,b+texture(uV,b).xy*uPx*uDt);vec4 c=f+.5*(texture(uS,uv)-r);vec2 q=(floor(b/uTx-.5)+.5)*uTx;vec4 A=texture(uS,q),B=texture(uS,q+vec2(uTx.x,0)),C=texture(uS,q+vec2(0,uTx.y)),E=texture(uS,q+uTx);o=clamp(c,min(min(A,B),min(C,E)),max(max(A,B),max(C,E)))*uFade;}'),
      curl: k.prog('uniform sampler2D uV;uniform vec2 uPx;void main(){float L=texture(uV,uv-vec2(uPx.x,0)).y,R=texture(uV,uv+vec2(uPx.x,0)).y,B=texture(uV,uv-vec2(0,uPx.y)).x,T=texture(uV,uv+vec2(0,uPx.y)).x;o=vec4(.5*((R-L)-(T-B)),0,0,1);}'),
      vort: k.prog('uniform sampler2D uV,uC;uniform vec2 uPx;uniform float uK,uDt,uDrag;void main(){float L=abs(texture(uC,uv-vec2(uPx.x,0)).x),R=abs(texture(uC,uv+vec2(uPx.x,0)).x),B=abs(texture(uC,uv-vec2(0,uPx.y)).x),T=abs(texture(uC,uv+vec2(0,uPx.y)).x),C=texture(uC,uv).x;vec2 f=vec2(T-B,L-R);f=f/(length(f)+1e-3)*uK*C;vec2 v=(texture(uV,uv).xy+f*uDt)*uDrag;o=vec4(clamp(v,-900.,900.),0,1);}'),
      div: k.prog('uniform sampler2D uV;uniform vec2 uPx;void main(){float L=texture(uV,uv-vec2(uPx.x,0)).x,R=texture(uV,uv+vec2(uPx.x,0)).x,B=texture(uV,uv-vec2(0,uPx.y)).y,T=texture(uV,uv+vec2(0,uPx.y)).y;vec2 c=texture(uV,uv).xy;if(uv.x<uPx.x)L=-c.x;if(uv.x>1.-uPx.x)R=-c.x;if(uv.y<uPx.y)B=-c.y;if(uv.y>1.-uPx.y)T=-c.y;o=vec4(.5*(R-L+T-B),0,0,1);}'),
      jac: k.prog('uniform sampler2D uP,uD;uniform vec2 uPx;void main(){float L=texture(uP,uv-vec2(uPx.x,0)).x,R=texture(uP,uv+vec2(uPx.x,0)).x,B=texture(uP,uv-vec2(0,uPx.y)).x,T=texture(uP,uv+vec2(0,uPx.y)).x;o=vec4((L+R+B+T-texture(uD,uv).x)*.25,0,0,1);}'),
      grad: k.prog('uniform sampler2D uP,uV;uniform vec2 uPx;void main(){float L=texture(uP,uv-vec2(uPx.x,0)).x,R=texture(uP,uv+vec2(uPx.x,0)).x,B=texture(uP,uv-vec2(0,uPx.y)).x,T=texture(uP,uv+vec2(0,uPx.y)).x;o=vec4(texture(uV,uv).xy-.5*vec2(R-L,T-B),0,1);}'),
      spl: k.prog('uniform vec2 uAt;uniform vec4 uCol;uniform float uR,uAs;void main(){vec2 d=(uv-uAt)*vec2(uAs,1);float g=exp(-dot(d,d)/(uR*uR));o=uCol*g;}')
    };
    var opt = { near: false }, me = { vel: k.pair(sw, shh, 'rg16f', opt), dye: k.pair(dw, dh, o.fmt || 'rgba16f', opt), prs: k.pair(sw, shh, 'r16f', opt), div: k.rt(sw, shh, 'r16f', opt), cur: k.rt(sw, shh, 'r16f', opt), w: sw, h: shh };
    var px = 1 / sw, py = 1 / shh;
    /* only touch the pixels under a splat */
    var clip = function (rt, x, y, r) { var rx = r * 2.6 / k.asp, ry = r * 2.6, x0 = Math.max(0, Math.floor((x - rx) * rt.w)), y0 = Math.max(0, Math.floor((y - ry) * rt.h)); gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, Math.max(0, Math.ceil((x + rx) * rt.w) - x0), Math.max(0, Math.ceil((y + ry) * rt.h) - y0)); };
    var open = function () { gl.disable(gl.SCISSOR_TEST); };
    me.clip = clip; me.open = open;
    /* velocity unit: grid cells per second. push(): add a gaussian of velocity; pour(): add dye */
    me.push = function (x, y, vx, vy, r) { clip(me.vel.a, x, y, r); k.use(F.spl).blend('add').f2('uAt', x, y).f4('uCol', vx, vy, 0, 0).f1('uR', r).f1('uAs', k.asp).full(me.vel.a).blend(null); open(); };
    me.pour = function (x, y, r_, g_, b_, a_, r) { clip(me.dye.a, x, y, r); k.use(F.spl).blend('add').f2('uAt', x, y).f4('uCol', r_, g_, b_, a_).f1('uR', r).f1('uAs', k.asp).full(me.dye.a).blend(null); open(); };
    /* force: optional callback that draws additively into the velocity field */
    me.step = function (dt, s) {
      var v = me.vel, p = me.prs, i;
      k.blend(null);
      k.use(F.curl).tex('uV', v.a).f2('uPx', px, py).full(me.cur);
      k.use(F.vort).tex('uV', v.a).tex('uC', me.cur).f2('uPx', px, py).f1('uK', s.curl).f1('uDt', dt).f1('uDrag', Math.exp(-dt * (s.drag || 0))).full(v.b); v.swap();
      k.use(F.div).tex('uV', v.a).f2('uPx', px, py).full(me.div);
      k.use(F.jac).tex('uD', me.div).f2('uPx', px, py);
      for (i = 0; i < (s.iter || 18); i++) { k.tex('uP', p.a).full(p.b); p.swap(); }
      k.use(F.grad).tex('uP', p.a).tex('uV', v.a).f2('uPx', px, py).full(v.b); v.swap();
      k.use(F.adv).tex('uV', v.a).tex('uS', v.a).f2('uPx', px, py).f1('uDt', dt).f4('uFade', 1, 1, 1, 1).full(v.b); v.swap();
      var d = me.dye, A = s.soft ? F.adv : F.mac, e = Math.exp(-dt * (s.fade || 0)), e2 = s.fade2 === undefined ? e : Math.exp(-dt * s.fade2);
      k.use(A).tex('uV', v.a).tex('uS', d.a).f2('uPx', px, py).f2('uTx', 1 / d.w, 1 / d.h).f1('uDt', dt).f4('uFade', e, e2, e, e).full(d.b); d.swap();
    };
    /* the pointer stirs with its own speed */
    me.stir = function (gain, r) { var m = k.m; if (Math.abs(m.vx) + Math.abs(m.vy) > .01) me.push(m.x, m.y, m.vx * sw * gain, m.vy * shh * gain, r); };
    return me;
  };

  /* ---------- boot, resize, loop ---------- */
  function boot() {
    bloomP = null; k._fl = null; k.noise = null; sized = null;
    gl = k.gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: SHOT >= 0 });
    if (!gl) { document.body.style.background = 'url(thumb.jpg) center/cover'; cv.remove(); return false; }
    k.half = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear');
    timer.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); timer.q = null; timer.busy = false;
    var nz = k.prog(`
float pn(vec2 p,float per,float s){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
#define G(o) dot(normalize(h22(mod(i+o,per)+s)-.5),f-o)
return mix(mix(G(vec2(0)),G(vec2(1,0)),u.x),mix(G(vec2(0,1)),G(vec2(1)),u.x),u.y);}
float wo(vec2 p,float per,float s){vec2 i=floor(p),f=p-i;float d=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+h22(mod(i+g,per)+s)-f;d=min(d,dot(r,r));}return sqrt(d);}
void main(){float a=.5,s=0.,r=0.,w=0.,b=0.,f=4.;
for(int i=0;i<6;i++){s+=a*pn(uv*f,f,float(i)*17.);r+=a*(1.-2.*abs(pn(uv*f,f,91.+float(i)*13.)));b+=a*(1.-wo(uv*f*1.5,f*1.5,float(i)*7.+3.));w+=a;a*=.5;f*=2.;}
o=vec4(.5+s/w*.95,r/w,b/w,h21(gl_FragCoord.xy));}`);
    k.noise = null; var n = k.rt(512, 512, 'rgba16f', { wrap: true, mip: true });
    k.use(nz).full(n); n.mips(); k.noise = n;
    k.seed(7);
    if (def.init) def.init(k);
    layout(true);
    return true;
  }
  var scale = 1;
  function layout(force) {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5), W = innerWidth, H = innerHeight;
    if (!W || !H) return;
    var s = dpr * Math.min(1, Math.sqrt(3.7e6 / (W * H * dpr * dpr))) * Math.max(.3, k.p.res) * scale;
    var w = Math.max(16, Math.round(W * s)), h = Math.max(16, Math.round(H * s));
    if (!force && w === k.w && h === k.h) return;
    cv.width = k.w = w; cv.height = k.h = h; k.asp = w / h;
    if (sized) sized.forEach(function (r) { if (r.tex) gl.deleteTexture(r.tex); if (r.fb) gl.deleteFramebuffer(r.fb); });
    sized = []; k.seed(11);
    if (def.size) def.size(k);
    var keep = sized; sized = null; sized = keep;
  }
  var timer = { ext: null, q: null, busy: false, sum: 0, n: 0, next: 0, drops: 0 };
  function measureBegin() { if (!timer.ext || timer.busy || k.shot) return false; timer.q = timer.q || gl.createQuery(); gl.beginQuery(timer.ext.TIME_ELAPSED_EXT, timer.q); return true; }
  function measureEnd() { gl.endQuery(timer.ext.TIME_ELAPSED_EXT); timer.busy = true; }
  /* When a frame eats over a fifth of its slot, drop the resolution one step. Never climbs back by itself, so it cannot oscillate. */
  function measureRead(now) {
    if (!timer.busy || !gl.getQueryParameter(timer.q, gl.QUERY_RESULT_AVAILABLE)) return;
    timer.busy = false;
    if (!gl.getParameter(timer.ext.GPU_DISJOINT_EXT)) { timer.sum += gl.getQueryParameter(timer.q, gl.QUERY_RESULT) / 1e6; timer.n++; }
    if (timer.n >= 90 && now > timer.next) {
      var ms = MM.gpuMs = timer.sum / timer.n; timer.sum = timer.n = 0; timer.next = now + 8000;
      if (ms > 220 / k.p.fps && timer.drops < 3) { timer.drops++; scale *= .82; layout(false); }
    }
  }
  function senses(dt) {
    var m = k.m, a = k.a, e = 1 - Math.exp(-dt * 14), now = performance.now(), ox = m.x, oy = m.y, i, x;
    m.x += (m.tx - m.x) * e; m.y += (m.ty - m.y) * e;
    m.vx = (m.x - ox) / dt; m.vy = (m.y - oy) / dt; m.down += (m.td - m.down) * e;
    m.on += ((now - lastMove < 2500 || m.td ? 1 : 0) - m.on) * (1 - Math.exp(-dt * 2));
    var alive = now - lastAudio < 600, lo = 0, mi = 0, hi = 0;
    for (i = 0; i < NBINS; i++) { x = alive ? aim[i] : 0; a.bins[i] += (x - a.bins[i]) * (x > a.bins[i] ? .6 : .18); if (i < 8) lo += a.bins[i]; else if (i < 26) mi += a.bins[i]; else hi += a.bins[i]; }
    a.level += ((alive ? aim[NBINS] : 0) - a.level) * .3; a.bass += ((alive ? aim[NBINS + 1] : 0) - a.bass) * .4; a.mid = mi / 18; a.treble = hi / 22;
    if (palLeft > 0) { palLeft -= dt; var q = palLeft <= 0 ? 1 : 1 - Math.exp(-dt * 6); for (i = 0; i < 15; i++) pal[i] += (palTo[i] - pal[i]) * q; }
  }
  function frame(dt) { k.dt = dt; k.t += dt; senses(dt); if (def.step) def.step(k); def.draw(k); k.m.clicked = false; }

  var raf = 0, last = 0, acc = 0, paused = false, ready = false, snap = false;
  /* float32 time gets coarse after hours: every 2 h dissolve from the old frame into a restarted clock */
  function rewind() {
    var c = document.createElement('canvas'); c.width = k.w; c.height = k.h; c.getContext('2d').drawImage(cv, 0, 0);
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;transition:opacity 3s'; document.body.appendChild(c);
    k.t = def.from || 0; requestAnimationFrame(function () { c.style.opacity = 0; }); setTimeout(function () { c.remove(); }, 3200);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    var step = 1000 / Math.max(5, k.p.fps), d = now - last;
    if (d < step - 3) return;
    last = now - Math.min(d - step, step) * (d > step ? 1 : 0); if (last > now) last = now;
    if (timer.ext) measureRead(now);
    var q = measureBegin();
    frame(Math.min(acc ? (now - acc) / 1000 : 1 / 30, .08)); acc = now;
    if (q) measureEnd();
    if (!def.sim && k.t > 7200) rewind();
    if (snap) { snap = false; createImageBitmap(cv).then(function (b) { parent.postMessage({ type: 'mm-snap', picture: b }, '*', [b]); }); }
    if (!ready) { ready = true; cv.style.opacity = 1; }
  }
  function start() { if (!raf && !paused && !k.shot && gl && !gl.isContextLost()) { acc = 0; last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  /* repaint without moving time: after a resize or a change that arrives while frozen */
  function still() { if (!gl || gl.isContextLost()) return; pal.set(palTo); palLeft = 0; k.dt = 0; def.draw(k); }
  MM.state = function () { return { t: k.t, running: !!raf, w: k.w, h: k.h, params: k.p, pal: Array.from(palTo), pointer: [k.m.tx, k.m.ty, k.m.td], audio: k.a.level, gpuMs: MM.gpuMs }; };

  function point(x, y, down) {
    if (!isFinite(x) || !isFinite(y)) return;
    if (x > 1.5 || y > 1.5) { x /= innerWidth; y /= innerHeight; } /* some hosts send pixels */
    var m = k.m; y = 1 - y;
    if (Math.abs(x - m.tx) + Math.abs(y - m.ty) > .0005) { if (performance.now() - lastMove > 4000) { m.x = x; m.y = y; } lastMove = performance.now(); }
    m.tx = x; m.ty = y; if (down && !m.td) m.clicked = true; m.td = down ? 1 : 0;
  }
  function setPalette(p) {
    var list = null, i;
    if (Array.isArray(p)) list = p;
    /* the app's own palette object: colours taken from this very picture must not repaint it, fixed ones may */
    else if (p && p.mode === 'fixed' && p.ground) list = [p.ground, p.muted, p.accent2, p.accent, p.ink];
    if (!list || list.length < 5) { palTo.set(base); palLeft = 1.5; return; }
    var c = new Float32Array(15); for (i = 0; i < 5; i++) if (!hexToLin(list[i], c, i * 3)) return;
    /* same light-to-dark order as the original, so any order of incoming colours keeps the picture readable */
    var L = function (a) { return function (x, y) { return (a[x * 3] * .21 + a[x * 3 + 1] * .72 + a[x * 3 + 2] * .07) - (a[y * 3] * .21 + a[y * 3 + 1] * .72 + a[y * 3 + 2] * .07); }; };
    var ro = [0, 1, 2, 3, 4].sort(L(base)), rn = [0, 1, 2, 3, 4].sort(L(c));
    for (i = 0; i < 5; i++) for (var j = 0; j < 3; j++) palTo[ro[i] * 3 + j] = c[rn[i] * 3 + j];
    palLeft = 1.5;
  }
  addEventListener('message', function (e) {
    var d = e.data; if (!d || d.type !== 'mm') return;
    var redo = false, n, i;
    if (d.snap) snap = true; /* the taskbar mirrors this picture; taken right after a frame, while it is still there */
    if ('palette' in d) { setPalette(d.palette); redo = true; }
    if (d.params) { var r0 = k.p.res; for (n in d.params) if (n in k.p && isFinite(d.params[n])) k.p[n] = +d.params[n]; if (def.params) def.params(k); if (k.p.res !== r0) layout(false); redo = true; }
    if (d.pointer) point(d.pointer.x, d.pointer.y, d.pointer.down);
    if (d.audio && d.audio.bins) { lastAudio = performance.now(); for (i = 0; i < NBINS; i++) aim[i] = +d.audio.bins[i] || 0; aim[NBINS] = +d.audio.level || 0; aim[NBINS + 1] = +d.audio.bass || 0; }
    if ('paused' in d) { if (d.paused && !paused) { paused = true; stop(); } else if (!d.paused && paused) { paused = false; start(); } }
    if (redo && (paused || k.shot)) still();
  });
  addEventListener('pointermove', function (e) { point(e.clientX / innerWidth, e.clientY / innerHeight, e.buttons & 1); }, { passive: true });
  addEventListener('pointerdown', function (e) { point(e.clientX / innerWidth, e.clientY / innerHeight, true); }, { passive: true });
  addEventListener('pointerup', function (e) { point(e.clientX / innerWidth, e.clientY / innerHeight, false); }, { passive: true });
  var rz = 0; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (!gl || gl.isContextLost()) return; timer.drops = 0; scale = 1; layout(false); if (paused || k.shot) still(); }, 120); });
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); stop(); });
  cv.addEventListener('webglcontextrestored', function () { if (boot()) { if (paused) still(); else start(); } });

  if (!boot()) return;
  if (k.shot) {
    /* a still at ?t=seconds: simulations are stepped there, pictures jump */
    if (Q.has('mx')) { point(+Q.get('mx'), +Q.get('my'), Q.get('down') === '1'); k.m.x = k.m.tx; k.m.y = k.m.ty; k.m.on = 1; lastMove = 1e12; }
    if (Q.has('au')) { var v = +Q.get('au'); for (var i = 0; i < NBINS; i++) aim[i] = v * (.5 + .5 * Math.sin(i * .7)) ; aim[NBINS] = v; aim[NBINS + 1] = v; lastAudio = 1e12; }
    if (def.sim) { var n = Math.round(SHOT * 30); k.dt = 1 / 30; for (var j = 0; j < n; j++) { k.t += k.dt; if (def.auto) def.auto(k); senses(k.dt); def.step(k); if (j % 10 === 9) gl.finish(); } if (def.warm) def.warm(k); }
    else { k.t = SHOT; senses(1 / 30); if (def.step) def.step(k); }
    var t0 = performance.now(); def.draw(k); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); MM.shotMs = performance.now() - t0;
    MM.done = true;
  } else { k.t = def.from || 0; start(); }
};
})();

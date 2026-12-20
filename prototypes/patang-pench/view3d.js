// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does spin-and-pull feel good on a phone, and is out-sliding a bot's string fun?
// Date: 2026-12-19
// The 3D view: you stand on your terrace with the string in your own hands, and the sky is a huge bowl in front of you.
// The rules stay flat (x along the wind, y up); bowl() bends that flat sky into 3D, the same way for
// both strings, so two strings that cross in the rules also cross here. Looks only.
// Models: assets/meshes.js, baked from Blender. Surfaces and skies: assets/real.js, from CC0 photographs. The panels and words are still drawn on the 2D canvas on top.
'use strict';
window.V3 = (() => {
  const off = { on: false, can: false, draw() {}, over() {}, fit() {}, burst() {}, hide() {}, event() {}, still() {}, wear() {} };
  if (!window.THREE || !window.MESH || !window.REAL || params.get('view') === '2d') return off;
  const T = THREE, canvas3 = document.createElement('canvas');
  let gl;
  try { gl = new T.WebGLRenderer({ canvas: canvas3, antialias: true, powerPreference: 'high-performance' }); } catch { return off; }
  canvas3.id = 'sky'; canvas.before(canvas3);
  gl.toneMapping = T.ACESFilmicToneMapping; gl.shadowMap.enabled = !CHEAP; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false;
  const scene3 = new T.Scene(), eye = new T.PerspectiveCamera(62, 16 / 9, 0.08, 900);
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), C = c => new T.Color(c);
  const FLOOR = -1.32, WS = 19.25 / tune.anchor_gap, time = { value: 0 }, air = { value: 1 }, lamps = { value: 0 };
  let frames = 0, busy = true;
  // Quality steps: 0 full, 1 no glow and fewer pixels, 2 no shadows, 3 fewer pixels still; ?quality= picks one. index.html steps down when frames run late.
  const chip = (() => { const g = gl.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; })();
  if (!CHEAP && params.get('view') !== '3d' && /SwiftShader|llvmpipe|Basic Render/.test(chip)) { canvas3.remove(); gl.dispose(); return off; } // no graphics chip: the flat picture
  let level = CHEAP ? 3 : params.get('quality') ? SIM.clamp(Number(params.get('quality')) || 0, 0, 3) : /HD Graphics|Mali|Adreno|PowerVR/.test(chip) || matchMedia('(pointer: coarse)').matches ? 1 : 0;

  // ---- From the flat rules to the bowl of sky -----------------------------------------------------------
  const soft = v => Math.sqrt(v * v + 16) - 4;
  let menu = false; // the title, choosing and end screens keep their own, flatter sky: their kites are placed for it
  function bowl(x, y, o) { // out over the city first, then up and up: the belly of a real line
    // Shaped so that strings that cross in the rules also cross as you see them: 96 times in 100, against 53 before.
    const X = (x - SIM.HOME) * WS, u = Math.max(0, y) * WS / 0.55, e = 1 - Math.exp(-u / 9);
    if (menu) return o.set(X, y * WS * 0.95, -23 * (1 - Math.exp(-u / 20)) - u * 0.16 - (X > 0 ? 0.55 : 0.12) * soft(X));
    return o.set(X * (1 + 0.5 * e), y * WS * 0.95, -18 * e - u * 0.1 - (X > 0 ? 0.55 : 0.12) * soft(X) * (1 - e));
  }

  // ---- Baked meshes ---------------------------------------------------------------------------------------
  const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  function smoothed(g, m, pose) { // the normals of another pose, shared by corners that meet
    const P = g.attributes[pose], Q = g.attributes.position, ix = new (m.wide ? Uint32Array : Uint16Array)(bytes(m.i).buffer), key = i => `${Q.getX(i).toFixed(4)},${Q.getY(i).toFixed(4)},${Q.getZ(i).toFixed(4)}`, sum = new Map(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), o = new Float32Array(P.count * 3);
    for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(P, ix[i]); b.fromBufferAttribute(P, ix[i + 1]).sub(a); c.fromBufferAttribute(P, ix[i + 2]).sub(a); b.cross(c); for (let j = 0; j < 3; j++) { const k = key(ix[i + j]), v = sum.get(k) || sum.set(k, new T.Vector3()).get(k); v.add(b); } }
    for (let i = 0; i < P.count; i++) { const v = sum.get(key(i)); if (v) a.copy(v).normalize().toArray(o, i * 3); } return new T.BufferAttribute(o, 3);
  }
  function geometry(m, two) {
    const g = new T.BufferGeometry();
    const f = (s, D, k) => { const q = new D(bytes(s).buffer), o = new Float32Array(q.length); for (let i = 0; i < q.length; i++) o[i] = q[i] * k; return new T.BufferAttribute(o, 3); };
    m.p.forEach((p, i) => g.setAttribute(i ? 'pose' + i : 'position', f(p, Int16Array, m.s / 32767)));
    g.setAttribute('normal', f(m.nor, Int8Array, 1 / 127));
    const c = new T.InterleavedBuffer(bytes(m.col), 4);
    g.setAttribute('color', new T.InterleavedBufferAttribute(c, 3, 0, true)); g.setAttribute('flag', new T.InterleavedBufferAttribute(c, 1, 3, true));
    if (two) g.setAttribute('nor1', smoothed(g, m, 'pose1'));
    g.setIndex(new T.BufferAttribute(new (m.wide ? Uint32Array : Uint16Array)(bytes(m.i).buffer), 1)); return g;
  }
  const DECODE = 'diffuseColor.rgb*=pow(max(vColor.rgb,0.),vec3(2.2));'; // the baked colours are stored the way a screen shows them
  // Photographed surfaces, laid over the models from three sides (no seams to unwrap), tinted by the baked colours.
  const photo = (uri, color) => { const t = new T.TextureLoader().load(uri, () => { gl.shadowMap.needsUpdate = true; }); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = CHEAP ? 1 : 8; if (color) t.colorSpace = T.SRGBColorSpace; return t; };
  const SURF = {}; for (const n of ['concrete', 'stain', 'paint', 'brick']) { SURF['u_' + n] = { value: photo(REAL[n], true) }; if (n !== 'stain') SURF['u_' + n + 'N'] = { value: photo(REAL[n + 'N'], false) }; }
  const SURF_HEAD = 'uniform sampler2D u_concrete,u_stain,u_paint,u_brick,u_concreteN,u_paintN,u_brickN; varying vec3 vNw; varying vec2 vSeat;\n';
  const SURF_COLOR = house => `
    
    vec3 an=abs(vNw), q=vHome; bool top=an.y>.62; vec2 uv=top?q.xz:(an.x>an.z?q.zy:q.xy); float id=fract(sin(dot(floor(vSeat*3.),vec2(12.99,78.23)))*43758.5), bare=${house ? 'step(.58,id)*step(an.z,an.x)' : '0.'};
    vec3 sc=diffuseColor.rgb; float lum=dot(sc,vec3(.3,.6,.1)); sc=mix(vec3(lum)*vec3(1.04,1.,.93),sc,top?.4:${house ? '.5' : '.62'});
    if(top) sc*=texture2D(u_concrete,uv*.31).rgb/.36;
    else { vec3 pl=sc*mix(texture2D(u_stain,uv*.2+id).rgb/.47,texture2D(u_paint,uv*.34+id).rgb/.53,step(.35,fract(id*7.))); sc=mix(pl,texture2D(u_brick,uv*.4).rgb*clamp(.25+lum*1.6,.2,1.15),bare); }
    float dirt=texture2D(u_stain,uv*vec2(.061,.043)+id).g; sc*=mix(.6,1.08,smoothstep(.22,.6,dirt)); diffuseColor.rgb=sc*(1.-vFlag)+diffuseColor.rgb*vFlag*.35;`;
  const SURF_NORMAL = `
    { vec2 nt=(top?texture2D(u_concreteN,uv*.31).xy:mix(texture2D(u_paintN,uv*.34+id).xy,texture2D(u_brickN,uv*.4).xy,bare))*2.-1.; nt*=top?1.1:.9;
      vec3 wn=normalize(vNw)+(top?vec3(nt.x,0.,-nt.y):an.x>an.z?vec3(0.,nt.y,nt.x):vec3(nt.x,nt.y,0.)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`;
  function bend(s, poses, lit, arm, kind) {
    s.uniforms.uT = time; s.uniforms.uLamps = lamps; if (arm) s.uniforms.uArm = arm;
    if (['house', 'far', 'own'].includes(kind)) Object.assign(s.uniforms, SURF); const real = ['house', 'far', 'own'].includes(kind), hand = kind === 'hand';
    const move = hand ? 'transformed=mix(position,pose1,uArm.x);' : poses === 4 ? 'transformed=position*uArm.x+pose1*uArm.y+pose2*uArm.z+pose3*uArm.w;' : poses === 3 ? 'float q=.5+.5*sin(uT*(7.+who.x)+who.x*9.); vec3 up=mix(pose1,pose2,q); transformed=mix(position,up,who.y); transformed.y+=abs(sin(uT*(5.+who.x)+who.x*7.))*.16*who.y; transformed.x+=sin(uT*1.6+who.x*9.)*.03*position.y;'
      : poses === 2 ? 'transformed=mix(position,pose1,.5-.5*sin(uT*5.+who.x));' : '';
    s.vertexShader = 'uniform float uT; attribute float flag; varying float vFlag; varying vec3 vHome;\n' + (real ? 'varying vec3 vNw; varying vec2 vSeat;\n' : '') + (hand ? 'attribute vec3 pose1, nor1; uniform vec4 uArm;\n' : '') + (poses > 1 ? 'attribute vec3 pose1; attribute vec2 who;\n' : '') + (poses > 2 ? 'attribute vec3 pose2;\n' : '') + (poses > 3 ? 'attribute vec3 pose3; uniform vec4 uArm;\n' : '')
      + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vFlag=flag; ${move}
        vec4 home=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          home=instanceMatrix*home;
        #endif
        vHome=home.xyz;${real ? `
        vNw=objectNormal; vSeat=vec2(.7);
        #ifdef USE_INSTANCING
          vNw=mat3(instanceMatrix)*objectNormal; vSeat=instanceMatrix[3].xz;
        #endif` : ''}`);
    if (hand) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mix(normal,nor1,uArm.x)+vec3(0.,1e-5,0.));');
    if (!lit) return;
    s.fragmentShader = 'uniform float uLamps; varying float vFlag; varying vec3 vHome;\n' + (real ? SURF_HEAD : '') + s.fragmentShader.replace('#include <color_fragment>', DECODE + (real ? SURF_COLOR(kind !== 'own') : ''))
      .replace('#include <normal_fragment_maps>', real && kind !== 'far' ? SURF_NORMAL : '')
      .replace('#include <emissivemap_fragment>', 'float lit=fract(sin(dot(floor(vHome/vec3(1.7,3.2,4.)),vec3(12.99,78.23,37.7)))*43758.5); totalEmissiveRadiance+=vFlag*uLamps*step(.32,lit)*vec3(1.,.52,.18)*(1.1+lit*1.6);');
  }
  // One material for everything baked: its colours are in the mesh. Windows glow at night; people blend between poses.
  function solid(poses = 0, rough = 0.88, arm = null, kind = '') {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0 });
    m.onBeforeCompile = s => bend(s, poses, true, arm, kind); m.customProgramCacheKey = () => 'solid' + poses + kind; return m;
  }
  const depthOf = (poses, arm) => { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.onBeforeCompile = s => bend(s, poses, false, arm); m.customProgramCacheKey = () => 'depth' + poses; return m; };
  const G = {}; for (const [n, m] of Object.entries(MESH)) G[n] = geometry(m.sticks || m, n === 'hand');
  const at = new T.Object3D();
  function many(name, list, poses = 0, shadow = true, kind = '') { // list: [x, y, z, turn, scale, height scale]
    const g = poses ? G[name].clone() : G[name], m = new T.InstancedMesh(g, solid(poses, 0.88, null, kind), list.length);
    list.forEach(([x, y, z, r = 0, s = 1, h = s], i) => { at.position.set(x, y, z); at.rotation.set(0, r, 0); at.scale.set(s, h, s); at.updateMatrix(); m.setMatrixAt(i, at.matrix); });
    if (poses) {
      g.setAttribute('who', new T.InstancedBufferAttribute(new Float32Array(list.flatMap((_, i) => [hash(i * 3.3 + name.length) * 1.7, 0])), 2));
      m.customDepthMaterial = depthOf(poses); m.frustumCulled = false;
    }
    m.castShadow = m.receiveShadow = shadow; scene3.add(m); return m;
  }

  // ---- The city -------------------------------------------------------------------------------------------
  const crowd = [], lampAt = [], roofs = [], rivalHand = bowl(SIM.HOME + tune.anchor_gap, 0, V()), RT = 0.35;
  // What really stands on an Indian roof: black water tanks, stair rooms, aerials.
  function clutter() {
    const plain = (g, col) => { const n = g.attributes.position.count, k = C(col), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = k.r ** (1 / 2.2); c[i * 3 + 1] = k.g ** (1 / 2.2); c[i * 3 + 2] = k.b ** (1 / 2.2); } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('flag', new T.BufferAttribute(new Float32Array(n), 1)); return g; };
    const prof = [[0.62, 0], [0.62, 0.36], [0.57, 0.4], [0.62, 0.44], [0.62, 0.84], [0.5, 1.02], [0.24, 1.1], [0.24, 1.18], [0, 1.2]].map(([x, y]) => new T.Vector2(x, y));
    const tank = plain(new T.LatheGeometry(prof, 10), '#17181b'), room = plain(new T.BoxGeometry(2.6, 2.3, 2.4).translate(0, 1.15, 0), '#c9bda8'), slab = plain(new T.BoxGeometry(3, 0.14, 2.8).translate(0, 2.37, 0), '#a89f92'), tanks = [], rooms = [], wires = [];
    roofs.forEach(([x, y, z, i], n) => {
      const r = k => hash(i * 2.7 + k + n * 0.31), back = z - 2.1, side = r(1) > 0.5 ? 1 : -1; if (r(2) > 0.42 && n) rooms.push([x + side * 2.9, y, back, 0, 1, 0.85 + r(3) * 0.35]);
      if (r(4) > 0.35) tanks.push([x - side * (2 + r(5) * 1.6), y + 0.05, back + r(6), 0, 0.8 + r(7) * 0.35]); if (r(8) > 0.75) tanks.push([x - side * 0.4, y + 0.05, back - 0.1, 0, 0.75]);
      if (r(9) > 0.55) { const X = x + side * 1.2, Y = y + 2.6 + r(10) * 2, Z = back + 0.4; wires.push(X, y, Z, X, Y, Z, X - 0.7, Y, Z, X + 0.7, Y, Z); for (const q of [-0.6, -0.3, 0, 0.3, 0.6]) wires.push(X + q, Y, Z - 0.3, X + q, Y, Z + 0.3); }
    });
    const put = (g, all, rough, kind) => { for (let k = 0; k < 4; k++) { const l = byNear(all.filter(p => part(p[0], p[2]) === k)); if (!l.length) continue; const m = new T.InstancedMesh(g, solid(0, rough, null, kind), l.length); l.forEach(([x, y, z, t, s, h = s], i) => { at.position.set(x, y, z); at.rotation.set(0, t, 0); at.scale.set(s, h, s); at.updateMatrix(); m.setMatrixAt(i, at.matrix); }); m.castShadow = m.receiveShadow = !k; scene3.add(m); } };
    put(tank, tanks, 0.45, ''); put(room, rooms, 0.9, 'house'); put(slab, rooms, 0.9, 'house');
    const w = new T.BufferGeometry(); w.setAttribute('position', new T.Float32BufferAttribute(wires, 3)); scene3.add(new T.LineSegments(w, new T.LineBasicMaterial({ color: '#3b3a3c' })));
  }
  // The city is drawn in four parts (ahead, right, left, behind), so what you do not face costs nothing, and nearest first, so what is hidden costs little.
  const part = (x, z) => z < 3 && Math.abs(x) < 60 - z ? 0 : Math.abs(x) > z ? (x > 0 ? 1 : 2) : 3, byNear = l => l.sort((a, b) => a[0] * a[0] + a[2] * a[2] - b[0] * b[0] - b[2] * b[2]);
  (() => {
    const near = [[], [], [], [], [], []], far = Array.from({ length: 24 }, () => []), people = [[], [], [], [], [], []];
    const person = (x, y, z, turn, s = 1) => people[Math.floor(hash(x * 3.1 + z * 7.7) * 6)].push([x, y, z, turn, s]);
    const house = (x, roof, z, i, close, turn = 0) => {
      const s = close ? 1 : 1 + hash(i + 9) * 0.5; roofs.push([x, roof, z, i]); (close ? near : far)[(close ? 0 : part(x, z) * 6) + mod(i * 5 + 1, 6)].push([x, roof - 7.2 * s, z, turn, 1, s]);
      if (close) for (let j = 0; j < 10; j++) lampAt.push([x - 4.7 + j * 1.044, roof + 0.62 + 0.1 * Math.abs(Math.sin(j * 1.05)), z + 2.75, i + j]);
    };
    const R = rivalHand, rf = R.y + FLOOR; house(R.x, rf, R.z - 0.7, 3, true);
    for (const [dx, dz, t] of [[-3.1, -0.4, -0.3], [2.9, 0.3, -0.9], [3.8, -0.6, -0.6]]) person(R.x + dx, rf, R.z + dz, t);
    house(-14.2, -2.5, 1.2, 5, true); house(14.6, -2.9, 2.4, 2, true);
    for (const p of [[-12.1, -2.5, 1.4, 2.6], [-14.6, -2.5, 2.0, 2.2], [-10.6, -2.5, 0.2, 2.9], [12.4, -2.9, 1.6, -2.6], [15.3, -2.9, 2.6, -2.4]]) person(...p);
    for (let r = 0; r < (CHEAP ? 4 : 10); r++) {
      const z = R.z - 0.7 - r * (8.6 + r * 0.35), span = 3 + Math.ceil(r * 1.1);
      for (let k = -span; k <= span; k++) {
        if (!r && k === 0) continue;
        const i = r * 37 + k + 400, x = R.x * (r ? hash(r) : 1) + k * 10.15 + (r % 3) * 1.3, front = !r && k < 0 && k > -4;
        if (r > 1 && hash(i + 71) < 0.1) continue;
        const roof = (front ? -4.6 : -2.2) - hash(i) * 2.2 + (r > 3 ? hash(i + 3) * 3 : 0), Z = z - hash(i + 5) * 1.2; house(x, roof, Z, i, !r && Math.abs(k) < 3); if (r > 0 && r < 9) for (let j = 0; j < 3; j++) if (hash(i * 7 + j) > 0.35) lampAt.push([x - 3.2 + j * 3.2, roof - 1.4 - hash(i + j * 3) * 1.6, Z + 3.6, -1]);
        if (r < 4) for (let j = 0; j < (r < 2 ? 3 : 1); j++) if (hash(i * 3 + j) > 0.3) person(x - 3 + j * 2.9 + hash(i + j) * 1.3, roof, Z - 0.6 + hash(i + j + 2) * 1.1, -x * 0.03 + (hash(i * 2 + j) - 0.5) * 1.6);
      }
    }
    for (let a = -9; a <= 9; a++) for (let b = 0; b < 8; b++) { // the city goes on beside and behind you, for when you look round
      const i = 2000 + a * 41 + b, x = a * 10.4 + (b % 2) * 2, z = 5 + b * 10.4; if ((Math.abs(x) < 22 && z < 24) || hash(i + 71) < 0.08) continue;
      house(x, -2.4 - hash(i) * 2.2 + (b > 3 ? hash(i + 3) * 2 : 0), z, i, false, Math.abs(x) > z ? -Math.sign(x) * Math.PI / 2 : Math.PI); if (b < 4 && Math.abs(a) < 5 && hash(i * 3) > 0.4) person(x, roofs[roofs.length - 1][1], z, hash(i) * 6);
    }
    near.forEach((l, i) => l.length && (many('house' + i, byNear(l), 0, true, 'house').renderOrder = -1)); far.forEach((l, i) => l.length && many('far' + i % 6, byNear(l), 0, false, 'far'));
    clutter();
    for (const p of [[-5.7, -2.3, 2.75], [-4.2, 0.2, 2.5], [4.0, -1.9, -2.75], [5.3, -0.7, -2.3]]) person(p[0], FLOOR, p[1], p[2], 1.02); // your family
    const close3 = p => Math.hypot(p[0], p[2]) < 17; people.forEach((all, i) => { for (const [n, l] of [['man', all.filter(close3)], ['mini', all.filter(p => !close3(p))]]) if (l.length) crowd.push(many(n + i, l, 3, n === 'man')); });
    const land = { temple: [[-46, -13, -104, 0.25, 2.9], [62, -13, -150, -0.2, 3]], dome: [[34, -13, -118, -0.2, 2.7]], clock: [[-12, -13, -92, 0.1, 2.2]], palm: [] };
    for (let i = 0; i < 26; i++) land.palm.push([(hash(i + 800) - 0.5) * 190, -13, -34 - hash(i + 820) * 110, (hash(i) - 0.5) * 0.6, 1.15 + hash(i + 840) * 0.7]);
    for (const [n, l] of Object.entries(land)) many(n, l, 0, false).material.side = T.DoubleSide;
    const t = new T.Mesh(G.terrace, solid(0, 0.8, null, 'own')); t.position.y = FLOOR; t.castShadow = t.receiveShadow = true; t.renderOrder = -2; scene3.add(t);
    const ground = new T.Mesh(new T.PlaneGeometry(1400, 1400), new T.MeshStandardMaterial({ color: '#6d655c', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -13; scene3.add(ground);
  })();
  // The flyers work the string for real: hand over hand on a pull, open hands when the line runs, and a child holds the charkhi.
  const FACE = [Math.PI, RT];
  const GRIPS = [[[0.12, 1.42, 0.36], [-0.08, 1.12, 0.30]], [[0.10, 1.66, 0.36], [-0.20, 0.95, 0.12]], [[0.22, 0.95, 0.10], [-0.08, 1.64, 0.36]], [[0.14, 1.55, 0.42], [-0.14, 1.48, 0.42]]].map(p => p.map(q => V(...q))); // the same numbers as people3d.py, REEL
  const flyers = [0, 1].map(i => { // 0 is you, seen as two hands; 1 is the rival
    const h = i ? rivalHand : V(), r = FACE[i], f = [h.x - 0.02 * Math.cos(r) - 0.33 * Math.sin(r), h.y + FLOOR, h.z + 0.02 * Math.sin(r) - 0.33 * Math.cos(r)], arm = { value: new T.Vector4(1, 0, 0, 0) }; let m = new T.Object3D();
    if (i) { m = new T.Mesh(G.man_fly, solid(4, 0.88, arm)); m.customDepthMaterial = depthOf(4, arm); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene3.add(m); } m.position.set(...f); m.rotation.order = 'YXZ';
    const hx = i ? f[0] + 1.1 : 1.75, hz = i ? f[2] - 0.2 : -1.35, turn = Math.atan2(h.x - hx, h.z - hz); many('kid_reel', [[hx, f[1], hz, turn, 1]], 2); // the child with the charkhi
    const reel = new T.Mesh(G[i ? 'reel_rival' : 'reel_you'], solid(0, 0.5)); reel.castShadow = true; reel.scale.setScalar(0.34); reel.rotation.order = 'YXZ'; reel.position.set(hx + Math.sin(turn) * 0.37, f[1] + 0.8, hz + Math.cos(turn) * 0.37); reel.rotation.y = turn; scene3.add(reel);
    return { m, arm, reel, ph: i * 2, run: 0, haul: 0, jerk: 0, hi: V(), lo: V(), was: 0, v: 0, turn: FACE[i] };
  });
  const r2 = V(), l2 = V();
  // Your own hands: they live in front of the camera and work the string that runs up out of them.
  const HANDS = new T.Group(); HANDS.matrixAutoUpdate = false; scene3.add(HANDS);
  const palms = [1, -1].map(side => { const arm = { value: new T.Vector4(1, 0, 0, 0) }, m = new T.Mesh(G.hand, solid(0, 0.62, arm, 'hand')); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = -3; HANDS.add(m); return { m, arm, side, u: 0 }; });
  const hs = V(), hb = V(), hp = V(), hf = V(), ht = V(), hy = V();
  function follow(p, v, to, w, dt) { // a hand has weight: it leaves softly, arrives softly and never jumps or overshoots
    const e = Math.exp(-w * dt); for (const c of ['x', 'y', 'z']) { const d = p[c] - to[c], q = (v[c] + w * d) * dt; v[c] = (v[c] - w * q) * e; p[c] = to[c] + (d + q) * e; }
  }
  let upWas = null, upT = 1;
  const GRASP = [0.45, 0.35, 0.8]; // which way the back of the hand faces
  const grabAt = palms.map((q, i) => { q.at = V(i ? -0.02 : 0.05, i ? -0.3 : -0.2, -0.7); q.v = V(); return V(); }), hiAt = V(0.04, -0.2, -0.7), loAt = V(0, -0.3, -0.7);
  /** Your hands go where your fingers go (MINE, index.html): reach up, take the string, pull it down past you, or hold it up and let it run. */
  function stepHands(dt, speed, pull, kite, roll) {
    const F = flyers[0], soft = r => 1 - Math.exp(-dt * r), s = (a, b, r) => a + (b - a) * soft(r), t = time.value, ar = W / H, k = Math.tan(eye.fov * SIM.RAD / 2) / 0.6, calm = CALM ? 0.3 : 1, live = scene === 'play' && !state.R.outcome;
    F.run = s(F.run, SIM.clamp(speed / 2, 0, 1), 10); F.jerk = Math.max(0, F.jerk - dt * 4.5); F.reel.rotation.x = roll; const j = F.jerk * F.jerk;
    HANDS.matrix.copy(eye.matrixWorld).scale(hp.set(k, k, 1)); HANDS.matrixWorldNeedsUpdate = true; // drawn as if the view never zoomed
    hb.set(0.03 - look.vy * 0.03, -0.29 + Math.sin(t * 1.1) * 0.003 * calm - look.vp * 0.012, -0.8);
    hs.copy(kite).applyMatrix4(eye.matrixWorldInverse).divide(hf.set(k, k, 1)).sub(hb).normalize(); if (hs.z > -0.35) hs.z = -0.35; hs.normalize();
    const last = MINE.palms[0].t <= MINE.palms[1].t ? 0 : 1; // the hand that pulled last rests low, the other waits above it
    const busy = live ? MINE.palms.findIndex(m => m.on) : -1, down = busy < 0 ? 0 : SIM.clamp((-0.22 - palms[busy].at.y) / 0.16, 0, 1);
    palms.forEach((q, i) => {
      const m = MINE.palms[i], on = live && m.on, to = grabAt[i];
      if (on) { const up = 1 - m.y / H * 2; to.set(hb.x + SIM.clamp(m.x / W * 2 - 1, -1, 1) * 0.1, hb.y + 0.075 + (up < 0 ? Math.max(-0.9, up) * 0.15 : Math.min(0.7, up) * 0.07), hb.z + 0.02 * up); } else to.copy(hs).multiplyScalar(busy < 0 ? (i === last ? -0.05 : 0.06) : 0.045 + 0.05 * down).add(hb); // as one hand comes down, the other goes up the string to take it next
      q.held = on ? (q.held || 0) + dt : 0; if (dt > 0) follow(q.at, q.v, to, on ? lerp(10, 26, Math.min(1, q.held / 0.25)) : 8, dt);
      q.arm.value.x = s(q.arm.value.x, on ? 1 - 0.22 * m.open : 1 - 0.1 * F.run, 9); // open to reach, shut to pull, loose while the line runs through
      hp.copy(q.at); hp.y -= j * 0.035 * calm; hp.z += j * 0.02; hp.x += Math.sin(t * 19 + i) * 0.0009 * (F.run + pull * 0.6) * calm;
      hf.copy(hp).sub(hy.set(q.side * 0.25 + q.at.x * 0.45, -0.44 + q.at.y * 0.2, -0.2)).normalize().addScaledVector(q.v, -0.03).normalize(); hy.set(q.side * GRASP[0] + q.v.x * 0.04, GRASP[1] + q.v.y * 0.04, GRASP[2]); // the wrist trails the arm a little
      hy.addScaledVector(hf, -hy.dot(hf)).normalize(); ht.crossVectors(hy, hf).multiplyScalar(-q.side); // a fist with the thumb up, its back to the side
      hp.addScaledVector(ht, 0.024).addScaledVector(hy, 0.026).addScaledVector(hf, -0.1); q.m.matrix.makeBasis(ht, hy, hf).setPosition(hp); q.m.matrixWorldNeedsUpdate = true;
    });
    const [A, B] = palms, up = live && MINE.palms[0].on !== MINE.palms[1].on ? (MINE.palms[0].on ? A : B) : A.at.y > B.at.y ? A : B, low = up === A ? B : A; // the string comes down to the working hand, then to the other
    if (up !== upWas) { upWas = up; upT = 0; } upT += dt; const catchUp = lerp(9, 60, Math.min(1, upT / 0.22)); // the string is passed from hand to hand, it does not jump
    hiAt.lerp(up.at, soft(catchUp)); hp.copy(up.at); if (low.at.y < up.at.y - 0.03) hp.copy(low.at); else hp.y -= 0.05; loAt.lerp(hp, soft(20)); F.hi.copy(hiAt).applyMatrix4(HANDS.matrix); F.lo.copy(loAt).applyMatrix4(HANDS.matrix);
    if (dt > 0) F.v = SIM.clamp((hiAt.y - F.was) / dt * 2, -6, 6); F.was = hiAt.y; HANDS.updateMatrixWorld(true);
  }
  function stepFlyer(i, dt, speed, pull, kite, roll) { // speed: line in (-) or out (+), m/s
    if (!i) return stepHands(dt, speed, pull, kite, roll);
    const F = flyers[i], s = (a, b, r) => a + (b - a) * (1 - Math.exp(-dt * r)), haul = SIM.clamp(-speed / 2.5, 0, 1), run = SIM.clamp(speed / 2, 0, 1), t = time.value;
    F.haul = s(F.haul, haul, 14); F.run = s(F.run, run, 10); F.jerk = Math.max(0, F.jerk - dt * 5); F.ph += dt * (1.5 + Math.max(0, -speed) * 1.75);
    const x = Math.sin(F.ph), j = F.jerk * F.jerk, sh = 0.06 * Math.sin(t * 9 + i) * (pull + 0.3), w1 = Math.max(0, x) * F.haul * (1 - j), w2 = Math.max(0, -x) * F.haul * (1 - j) + j, w3 = F.run * (1 - j) * (0.88 + 0.12 * Math.sin(t * 17)) + Math.max(0, sh);
    const all = Math.max(1, w1 + w2 + w3); F.arm.value.set(Math.max(0, 1 - (w1 + w2 + w3) / all), w1 / all, w2 / all, w3 / all);
    const want = Math.atan2(kite.x - F.m.position.x, kite.z - F.m.position.z), off = Math.atan2(Math.sin(want - FACE[i]), Math.cos(want - FACE[i])); F.turn = s(F.turn, FACE[i] + SIM.clamp(off, -0.8, 0.8), 3);
    F.m.rotation.set(-0.1 * pull - 0.1 * j + 0.05 * F.run, F.turn, 0.02 * Math.sin(t * 1.3 + i)); F.m.updateMatrixWorld(); F.reel.rotation.x = roll;
    r2.set(0, 0, 0); l2.set(0, 0, 0); const w = F.arm.value; [w.x, w.y, w.z, w.w].forEach((q, n) => { r2.addScaledVector(GRIPS[n][0], q); l2.addScaledVector(GRIPS[n][1], q); });
    const u = SIM.clamp((r2.y - l2.y) / 0.3 + 0.5, 0, 1); F.hi.lerpVectors(l2, r2, u); F.lo.lerpVectors(r2, l2, u); F.hi.applyMatrix4(F.m.matrixWorld); F.lo.applyMatrix4(F.m.matrixWorld);
    if (dt > 0) F.v = SIM.clamp((F.hi.y - F.was) / dt, -6, 6); F.was = F.hi.y;
  }
  const reelTop = (i, o) => o.copy(flyers[i].reel.position).setY(flyers[i].reel.position.y + 0.18);

  // ---- Light and sky ----------------------------------------------------------------------------------------
  const DAY = {
    noon: { sun: [-0.49, 0.742, 0.457], light: ['#fff3df', 3.6], sky: '#3fa4ec', far: [45, 430], env: 0.85, tint: '#ffffff', glow: '#fff2c8', exp: 0.95, paper: 0.22, bloom: [0.08, 1], lamps: 0, gain: 2.1, vivid: 1 },
    dusk: { sun: [-0.3, 0.045, -0.95], light: ['#ff9a5a', 2.8], sky: '#c9648c', far: [25, 300], env: 1.1, tint: '#ffd2a8', glow: '#ffb066', exp: 1, paper: 0.3, bloom: [0.2, 0.95], lamps: 0.6, gain: 1.55, vivid: 1.9 },
    night: { sun: [0.28, 0.742, -0.61], light: ['#a9bcff', 1.1], sky: '#141f58', far: [26, 260], env: 2.2, tint: '#7f9cff', glow: '#e6ecff', exp: 1.1, paper: 0.5, bloom: [0.42, 0.85], lamps: 1, gain: 0.2, vivid: 0.75 },
  };
  const sun = new T.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -26, right: 30, top: 26, bottom: -20, near: 1, far: 130 }); scene3.add(sun, sun.target); sun.target.position.set(3, -2, -5);
  const hemi = new T.HemisphereLight('#fff', '#a0705a', 0.5); scene3.add(hemi);
  // Skies are photographs (assets/real.js), stored as 1-exp(-light). Night is the noon sky by moonlight, with stars in its gaps.
  const shot = {}; for (const n of ['noon', 'dusk']) { const o = shot[n] = { at: REAL[n + 'At'], ready: false }; o.t = new T.TextureLoader().load(REAL[n], () => { o.ready = true; }); o.t.colorSpace = T.SRGBColorSpace; o.t.wrapS = T.RepeatWrapping; o.t.generateMipmaps = false; o.t.minFilter = T.LinearFilter; }
  shot.night = shot.noon;
  const domeU = { uSky: { value: null }, uTurn: { value: 0 }, uGain: { value: 1 }, uVivid: { value: 1 }, uTint: { value: C('#fff') }, uShow: { value: 0 }, uT: time, uSun: { value: V() }, uHaze: { value: C('#000') }, uGlow: { value: C('#fff') }, uStars: { value: 0 } };
  const domeMat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: domeU, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform sampler2D uSky; uniform vec3 uSun,uHaze,uGlow,uTint; uniform float uShow,uT,uStars,uTurn,uGain,uVivid;
    float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    void main(){
      vec3 d=normalize(vD); float el=asin(clamp(d.y,-1.,1.))*57.29578, s=max(dot(d,uSun),0.); vec2 q=vec2(fract(atan(d.x,-d.z)/6.28318+uTurn+1.),1.-(90.-max(el,.3))/95.);
      vec3 c=-log(1.-min(texture2D(uSky,q).rgb,vec3(.985))); float l=dot(c,vec3(.3,.6,.1)); c=max(mix(vec3(l),c,uVivid),0.)*uGain*uTint;
      if(uStars>0.){ c=min(c,vec3(.16,.2,.34)); vec3 g=d*190., i=floor(g); float h=h1(i); c+=step(.992,h)*smoothstep(.4,.0,length(fract(g)-.5))*(.6+.4*sin(uT*2.+h*900.))*vec3(.9,.95,1.2)*smoothstep(.62,.3,l)*smoothstep(4.,18.,el);
        c+=uGlow*(smoothstep(.99955,.99968,s)*1.6+pow(s,260.)*.12); }
      else c+=uGlow*pow(s,900.)*6.*uShow;
      c=mix(uHaze,c,smoothstep(-.5,7.,el)*.85+.15*step(0.,el)); c=mix(uHaze*vec3(.62,.56,.48),c,smoothstep(-3.,.2,el)); // haze at the rim, warm ground light below
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const dome = new T.Mesh(new T.SphereGeometry(600, 48, 32), domeMat); dome.frustumCulled = false; dome.renderOrder = 5; // last of the solid things: only where nothing covers it
  scene3.add(dome);
  const pmrem = new T.PMREMGenerator(gl), roomy = new T.Scene(), dome2 = new T.Mesh(dome.geometry, domeMat); dome2.frustumCulled = false; roomy.add(dome2); let envRT = null, dayNow = '', envFor = '';
  scene3.fog = new T.Fog('#fff', 40, 300);
  function daylight() {
    const name = DAY[mood] ? mood : 'noon', D = DAY[name];
    if (dayNow !== name) {
      dayNow = name; const n = V(...D.sun).normalize(), S = shot[name]; domeU.uSun.value.copy(n); if (n.y < 0.3) { n.y = 0.3; n.normalize(); } sun.position.copy(n).multiplyScalar(60).add(sun.target.position);
      sun.color.set(D.light[0]); sun.intensity = D.light[1]; domeU.uGlow.value.set(D.glow); domeU.uTint.value.set(D.tint); domeU.uGain.value = D.gain; domeU.uVivid.value = D.vivid; domeU.uStars.value = name === 'night' ? 1 : 0;
      domeU.uSky.value = S.t; domeU.uTurn.value = S.at.sun[0] - Math.atan2(D.sun[0], -D.sun[2]) / 6.28318; const rim = S.at.rim, l = rim[0] * 0.3 + rim[1] * 0.6 + rim[2] * 0.1; domeU.uHaze.value.setRGB(...rim.map(v => (l + (v - l) * D.vivid) * D.gain)).multiply(domeU.uTint.value);
      scene3.fog.color.copy(domeU.uHaze.value); scene3.fog.near = D.far[0]; scene3.fog.far = D.far[1]; lamps.value = D.lamps; gl.toneMappingExposure = D.exp;
      hemi.color.set(D.sky); hemi.groundColor.set('#463d33'); hemi.intensity = 0.35; for (const k of kites) k.sail.material.emissiveIntensity = D.paper; if (bloom) { bloom.strength = D.bloom[0]; bloom.threshold = D.bloom[1]; }
      lampPts.visible = D.lamps > 0; trains.visible = name === 'night'; flagMat.color.set(name === 'night' ? '#8f8fc0' : '#ffffff'); envFor = ''; gl.shadowMap.needsUpdate = true;
    }
    const ready = shot[name].ready; domeU.uShow.value = ready ? 1 : 0; busy = !ready;
    if (envFor !== name + ready) { // the sky also lights the city
      envFor = name + ready; const tm = gl.toneMapping; gl.toneMapping = T.NoToneMapping; const rt = pmrem.fromScene(roomy, 0.02, 1, 1000);
      gl.toneMapping = tm; if (envRT) envRT.dispose(); envRT = rt; scene3.environment = rt.texture; scene3.environmentIntensity = D.env; gl.shadowMap.needsUpdate = true;
    }
  }

  // ---- Kites: paper on bamboo, bent by the wind -----------------------------------------------------------------
  function sailGeometry(m, rings) {
    const pos = [0, 0.1, 0], uv = [0.5, 1.2 / 2.2], idx = [], n = m.edge.length;
    for (let r = 1; r <= rings; r++) for (const [x, z] of m.edge) { const f = r / rings, X = x * f, Y = 0.1 + (z - 0.1) * f; pos.push(X, Y, -0.2 * X * X); uv.push((X + 1.1) / 2.2, (Y + 1.1) / 2.2); }
    for (let i = 0; i < n; i++) idx.push(0, 1 + (i + 1) % n, 1 + i);
    for (let r = 0; r < rings - 1; r++) for (let i = 0; i < n; i++) { const p = 1 + r * n, q = p + n, j = (i + 1) % n; idx.push(p + i, q + j, q + i, p + i, p + j, q + j); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const paper = m => { const t = new T.TextureLoader().load('data:image/jpeg;base64,' + m.tex); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const FLEX = 'float flex(vec2 p){ float a=abs(p.x); return -uBow*.55*a*a+sin(uPh-a*4.5+p.y*2.)*uRip*.17*pow(a+.02,1.2)+sin(uPh*.6+p.y*5.)*uRip*.035*(1.-a); }';
  function flexing(m, u, cloth3) { // cloth3: the sail works out its own normals as it bends; the bamboo keeps the baked ones
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = `uniform float uBow,uRip,uPh; ${FLEX}\n` + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z+=flex(position.xy);')
        .replace('#include <beginnormal_vertex>', cloth3 ? 'vec2 e=vec2(.03,0.); float f0=flex(position.xy); vec3 objectNormal=normalize(vec3(-(flex(position.xy+e.xy)-f0)/.03+.4*position.x,-(flex(position.xy+e.yx)-f0)/.03,1.));' : '#include <beginnormal_vertex>');
      if (!cloth3) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', DECODE);
    };
    m.customProgramCacheKey = () => 'flex' + cloth3; return m;
  }
  // A paper tail: a chain of points hung from the kite that the wind and the kite's own flight drag about.
  const TN = 13, tw = V(), td = V(), tn = V(), tc = V();
  class Tail {
    constructor(color, x, y, len, w0, w1) {
      Object.assign(this, { x, y, len, w0, w1, p: [], o: [], live: false, ph: x * 7 + len }); for (let i = 0; i < TN; i++) { this.p.push(V()); this.o.push(V()); }
      const g = this.g = new T.BufferGeometry(), ix = []; for (let i = 0; i < TN - 1; i++) { const q = i * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
      for (const n of ['position', 'normal']) g.setAttribute(n, new T.BufferAttribute(new Float32Array(TN * 6), 3).setUsage(T.DynamicDrawUsage)); g.setIndex(ix);
      this.m = new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: 0.6, side: T.DoubleSide, emissive: color, emissiveIntensity: 0.28 })); this.m.frustumCulled = false; scene3.add(this.m);
    }
    step(kite, dt, wind, t) {
      const P = this.p, O = this.o, s = kite.scale.x, seg = this.len * s / (TN - 1); tw.set(this.x, this.y, 0).applyMatrix4(kite.matrixWorld);
      if (!this.live || tw.distanceToSquared(P[0]) > 40) { this.live = true; for (let i = 0; i < TN; i++) { P[i].copy(tw); P[i].y -= seg * i; P[i].x += seg * i * 0.3; O[i].copy(P[i]); } }
      const n = Math.min(6, Math.max(1, Math.ceil(dt * 90))), h = dt / n; td.copy(P[0]);
      if (h > 0) for (let k = 1; k <= n; k++) {
        O[0].copy(P[0]); P[0].lerpVectors(td, tw, k / n);
        for (let i = 1; i < TN; i++) {
          const p = P[i], o = O[i], f = i / TN, b = Math.sin(t * 7.5 - i * 0.8 + this.ph) * (1 + wind * 0.25), q = 1 - Math.exp(-h * 3.2);
          const vx = (p.x - o.x) / h, vy = (p.y - o.y) / h, vz = (p.z - o.z) / h; o.copy(p);
          p.x += (vx + (wind * 0.5 - vx) * q) * h; p.y += (vy + (b * 1.9 * f + 0.4 - vy) * q - 6.5 * h) * h; p.z += (vz + (b * 1.5 - 0.6 - vz) * q) * h;
        }
        for (let c = 0; c < 4; c++) for (let i = 1; i < TN; i++) { const a = P[i - 1], p = P[i], dx = p.x - a.x, dy = p.y - a.y, dz = p.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6, e = (d - seg) / d, wa = i === 1 ? 0 : 0.35; a.x += dx * e * wa; a.y += dy * e * wa; a.z += dz * e * wa; p.x -= dx * e * (1 - wa); p.y -= dy * e * (1 - wa); p.z -= dz * e * (1 - wa); }
      }
      const A = this.g.attributes.position, B = this.g.attributes.normal;
      for (let i = 0; i < TN; i++) {
        td.subVectors(P[Math.min(TN - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(); tc.subVectors(eye.position, P[i]).normalize(); tn.crossVectors(td, tc).normalize(); tc.crossVectors(tn, td);
        const a = Math.sin(t * 3 - i * 0.55 + this.ph) * 0.95, c = Math.cos(a), q = Math.sin(a), f = i / (TN - 1), w = (this.w0 + (this.w1 - this.w0) * f) * s, x = tn.x * c + tc.x * q, y = tn.y * c + tc.y * q, z = tn.z * c + tc.z * q, p = P[i];
        A.setXYZ(i * 2, p.x - x * w, p.y - y * w, p.z - z * w); A.setXYZ(i * 2 + 1, p.x + x * w, p.y + y * w, p.z + z * w); for (const k of [0, 1]) B.setXYZ(i * 2 + k, tc.x * c - tn.x * q, tc.y * c - tn.y * q, tc.z * c - tn.z * q);
      }
      A.needsUpdate = B.needsUpdate = true;
    }
  }
  function dot() {
    if (dot.t) return dot.t; const c = surface(64, 64), x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,255,255,.6)'); r.addColorStop(0.5, 'rgba(255,255,255,.15)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return dot.t = new T.CanvasTexture(c);
  }
  const shineOf = (color, size) => { const s = new T.Sprite(new T.SpriteMaterial({ map: dot(), color, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; };
  // The six kites of KITS, each made when somebody first flies it: side 0 in your colours, 1 in the rival's.
  const wardrobe = {}, outfit = (id, i) => { const m = MESH['k_' + id], w = wardrobe[id] ||= { sail: sailGeometry(m, 10), sticks: G['k_' + id], maps: [] }; w.maps[i] ||= paper(i ? { tex: m.tex2 } : m); return w; };
  function tailsOf(id, i) {
    const K = KITS.kites[id], [c, d] = i ? ['#0a8f8a', '#d81e78'] : K.paper, y = MESH['k_' + id].foot + 0.06;
    return K.tail === 'ribbons' ? [new Tail(d, -0.14, y, 1.9, 0.035, 0.1), new Tail(c, 0.14, y, 1.9, 0.035, 0.1)] : K.tail === 'feathers' ? [-0.34, 0, 0.34].map((x, j) => new Tail(j === 1 ? d : c, x, y - (j === 1 ? 0.04 : 0.08), j === 1 ? 1.5 : 1.1, 0.05, 0.02)) : [new Tail(d, 0, y, 1.5, 0.05, 0.2), new Tail(c, 0.03, y, 2.3, 0.03, 0.055)];
  }
  /** Puts kite i in another paper, and its string in another dye. */
  function wear(i, id, dye) {
    const K = kites[i]; if (K.id !== id) {
      const w = outfit(id, i), q = K.sail.material; K.id = id; K.size = KITS.kites[id].size; K.sail.geometry = w.sail; K.sticks.geometry = w.sticks; q.map = q.emissiveMap = w.maps[i];
      for (const t of K.tails) { scene3.remove(t.m); t.g.dispose(); t.m.material.dispose(); } K.tails = tailsOf(id, i);
    }
    MANJHA[i] = dye; lines[i].u.uCol.value.set(dye); bridles[i].u.uCol.value.set(dye);
  }
  const kites = ['chand', 'tukkal'].map((id, i) => {
    const { sail: shape, sticks: bones, maps } = outfit(id, i), map = maps[i], u = { uBow: { value: 0.2 }, uRip: { value: 0.3 }, uPh: { value: 0 } }, g = new T.Group();
    const sail = new T.Mesh(shape, flexing(new T.MeshStandardMaterial({ map, roughness: 0.55, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.3 }), u, true));
    const sticks = new T.Mesh(bones, flexing(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), u, false)); sail.frustumCulled = sticks.frustumCulled = false; g.add(sail, sticks);
    const tails = tailsOf(id, i);
    const halo = shineOf(i ? '#4fe0d8' : '#ffc050', 6); g.add(halo); scene3.add(g);
    return { id, size: KITS.kites[id].size, g, sail, sticks, u, halo, tails, pos: V(), knot: V(), gone: false };
  });
  const a = V(), b = V(), n1 = V(), f1 = V(), r1 = V(), cam1 = V(), M4 = new T.Matrix4();
  // The sail faces one way, between you and its flyer's hand, and the nose turns round that line like a wheel on an axle,
  // so a steady spin looks steady. Roll, pitch and lean then tip it a little.
  function pose(o, x, y, hd, size, roll, pitch = 0, hand = null, lx = 0, ly = 0) {
    bowl(x, y, o.position); cam1.subVectors(eye.position, o.position).normalize();
    f1.copy(cam1).multiplyScalar(0.8); if (hand) f1.addScaledVector(a.subVectors(hand, o.position).normalize(), 0.25); f1.y -= 0.12; f1.normalize();
    bowl(x + 0.6, y, a); bowl(x - 0.6, y, b); r1.subVectors(a, b); bowl(x, y + 0.6, a); bowl(x, y - 0.6, b); n1.subVectors(a, b); // right and up in this part of the sky
    r1.addScaledVector(f1, -r1.dot(f1)).normalize(); n1.addScaledVector(f1, -n1.dot(f1)).normalize(); r1.add(a.crossVectors(n1, f1)).normalize();
    f1.addScaledVector(r1, lx); n1.crossVectors(f1, r1).normalize(); f1.addScaledVector(n1, ly).normalize(); r1.addScaledVector(f1, -r1.dot(f1)).normalize(); n1.crossVectors(f1, r1);
    const c = Math.cos(hd * SIM.RAD), s = Math.sin(hd * SIM.RAD); a.copy(r1).multiplyScalar(c).addScaledVector(n1, s); b.crossVectors(a, f1);
    o.quaternion.setFromRotationMatrix(M4.makeBasis(b, a, f1)); if (roll) o.rotateY(roll); if (pitch) o.rotateX(pitch); o.scale.setScalar(size); o.updateMatrixWorld();
  }
  const sized = p => SIM.clamp(p.distanceTo(eye.position) * 0.1 * Math.tan(eye.fov * SIM.RAD / 2), 0.9, 5.4); // never too small to read

  const farOff = k => SIM.clamp(Math.pow(70 / Math.max(25, Math.hypot(k.x - k.ax, k.y, k.z)), 0.95), 0.36, 1.45); // let it go and it gets small, pull it in and it fills the sky

  // ---- Strings: a glassy thread that keeps its width on screen ----------------------------------------------------
  const res = { value: new T.Vector2(1280, 720) };
  class Thread {
    constructor(n) {
      this.n = n; const g = this.g = new T.BufferGeometry(), side = [], ix = []; for (let i = 0; i < n; i++) { side.push(-1, 1); if (i < n - 1) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
      this.p = new T.Float32BufferAttribute(new Float32Array(n * 6), 3); this.d = new T.Float32BufferAttribute(new Float32Array(n * 6), 3); this.l = new T.Float32BufferAttribute(new Float32Array(n * 4), 2);
      for (const q of [this.p, this.d, this.l]) q.setUsage(T.DynamicDrawUsage);
      g.setAttribute('position', this.p); g.setAttribute('dir', this.d); g.setAttribute('len', this.l); g.setAttribute('side', new T.Float32BufferAttribute(side, 1)); g.setIndex(ix);
      this.u = { uRes: res, uPx: { value: 3 }, uCol: { value: C('#fff') }, uEdge: { value: C('#fff') }, uOwn: { value: C('#f7a400') }, uHot: { value: 0 }, uRed: { value: 0 }, uFresh: { value: 0 }, uRun: { value: 0 }, uA: { value: 1 }, uFade: { value: 0 }, uT: time };
      this.m = new T.Mesh(g, new T.ShaderMaterial({
        uniforms: this.u, transparent: true, depthWrite: false, side: T.DoubleSide,
        vertexShader: `attribute vec3 dir; attribute vec2 len; attribute float side; uniform vec2 uRes; uniform float uPx,uHot,uRed; varying float vS,vL,vU;
          void main(){ vS=side; vL=len.x; vU=len.y; vec4 p=projectionMatrix*viewMatrix*vec4(position,1.), q=projectionMatrix*viewMatrix*vec4(position+dir*.2,1.);
            vec2 d=(q.xy/q.w-p.xy/p.w)*uRes; d=normalize(d+vec2(1e-5,0.)); float w=max(uPx*(uRes.y/720.)*(1.+uHot*1.3+uRed*.4),.0011*projectionMatrix[1][1]*uRes.y*.5/max(p.w,.5));
            p.xy+=vec2(-d.y,d.x)/uRes*w*side*p.w; gl_Position=p; }`,
        fragmentShader: `uniform vec3 uCol,uEdge,uOwn; uniform float uHot,uRed,uFresh,uRun,uA,uFade,uT; varying float vS,vL,vU;
          void main(){ float s=abs(vS); vec3 c=mix(uCol,vec3(.85,.04,.08),uRed); c=mix(c,vec3(2.2,1.25,.3),uHot*.9); c=mix(c,mix(uEdge,uOwn*1.15,min(uHot*1.3,1.)),smoothstep(mix(.5,.28,uHot),mix(.8,.5,uHot),s));
            float g=smoothstep(.36,.5,abs(fract(vL*.42-uRun)-.5)); c+=g*(1.-s)*vec3(.07); if(uFresh>0.) c+=vec3(2.2,1.5,.2)*smoothstep(.3,.5,abs(fract(vL*.7-uRun*1.6-uT*2.)-.5))*(1.-s);
            float al=uA*smoothstep(1.,.82,s); if(uFade>0.) al*=vU*vU; gl_FragColor=vec4(c,al);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }` }));
      this.m.frustumCulled = false; this.m.renderOrder = 3; this.m.visible = false; scene3.add(this.m);
    }
    set(pts) { // a list of Vector3
      const n = Math.min(this.n, pts.length); let L = 0; this.m.visible = n > 1; if (n < 2) return;
      for (let i = 0; i < n; i++) {
        const p = pts[i], q = pts[Math.min(n - 1, i + 1)], o = pts[Math.max(0, i - 1)], dx = q.x - o.x, dy = q.y - o.y, dz = q.z - o.z, e = Math.hypot(dx, dy, dz) || 1; if (i) L += p.distanceTo(o);
        for (let k = 0; k < 2; k++) { const j = i * 2 + k; this.p.setXYZ(j, p.x, p.y, p.z); this.d.setXYZ(j, dx / e, dy / e, dz / e); this.l.setXY(j, L, i / (n - 1)); }
      }
      this.g.setDrawRange(0, (n - 1) * 6); this.p.needsUpdate = this.d.needsUpdate = this.l.needsUpdate = true;
    }
  }
  const MANJHA = ['#ff6a1f', '#0a6f6a']; // dyed string
  const lines = [0, 1].map(i => { const t = new Thread(150); t.u.uCol.value.set(MANJHA[i]); t.u.uOwn.value.set(SKIN[i].main); return t; }), torn = [0, 1, 2, 3].map(() => new Thread(130));
  const trails = [0, 1].map(i => { const t = new Thread(40); t.u.uCol.value.set(SKIN[i].main); t.u.uFade.value = 1; t.u.uPx.value = 5; t.u.uA.value = 0.16; return t; });
  const bridles = [0, 1].map(i => { const t = new Thread(3); t.u.uCol.value.set(MANJHA[i]); t.u.uPx.value = 0.8; return t; });
  // A real wave on each string: what the hand, the kite, the wind or the other string does to it runs along the thread,
  // fast when it is taut and slow when it is loose, bounces at the ends and dies away. a: across the sky, b: in depth.
  const WN = 72;
  class Wave {
    constructor() { for (const k of ['a', 'b', 'va', 'vb']) this[k] = new Float32Array(WN); }
    still() { for (const k of ['a', 'b', 'va', 'vb']) this[k].fill(0); }
    pluck(u, power, wide = 3) { const c = u * (WN - 1); for (let i = 1; i < WN - 1; i++) { const d = (i - c) / wide, g = power * Math.exp(-d * d); this.va[i] += g; this.vb[i] += g * 0.45; } }
    at(q, u) { const x = SIM.clamp(u, 0, 1) * (WN - 1), i = Math.min(WN - 2, Math.floor(x)); return q[i] + (q[i + 1] - q[i]) * (x - i); }
    step(dt, taut, hand, rough, buzz, hit, saw, push) { // hit: where along the string the other one lies, or -1
      const n = Math.min(14, Math.max(1, Math.ceil(dt * 130))), h = dt / n, c = 20 + 82 * taut, k = c * c, d = Math.exp(-h * (7 + 16 * (1 - taut))), { a, b, va, vb } = this, H = hit < 0 ? -1 : SIM.clamp(Math.round(hit * (WN - 1)), 3, WN - 4), t = time.value;
      for (let s = 0; s < n; s++) {
        a[0] += (hand - a[0]) * Math.min(1, h * 30);
        if (H > 0) { va[H] += (fx() - 0.5) * saw * 150 * h; vb[H] += ((push - b[H]) * 900 - vb[H] * 30) * h; a[H] *= 1 - 5 * h; }
        if (buzz > 0) { const j = 3 + Math.floor(fx() * (WN - 6)); va[j] += (fx() - 0.5) * buzz * 8; }
        for (let i = 1; i < WN - 1; i++) { const f = i / WN, w = rough * Math.sin(t * 2.3 + f * 7) * Math.sin(t * 1.1 - f * 11); va[i] = (va[i] + ((a[i - 1] + a[i + 1] - 2 * a[i]) * k + w) * h) * d; vb[i] = (vb[i] + ((b[i - 1] + b[i + 1] - 2 * b[i]) * k + w * 0.6) * h) * d; }
        for (let i = 1; i < WN - 1; i++) { a[i] = SIM.clamp(a[i] + va[i] * h, -2.2, 2.2); b[i] = SIM.clamp(b[i] + vb[i] * h, -2.2, 2.2); }
      }
    }
  }
  const waves = [new Wave(), new Wave()], LIVELY = 0.15; // a string answers your hands and the saw; the wind hardly moves it
  function along(pts, hit) { // how far up the string a point of the sky lies, 0 to 1
    let best = 1e9, u = 0; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], dx = q.x - p.x, dy = q.y - p.y, f = SIM.clamp(((hit.x - p.x) * dx + (hit.y - p.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(p.x + dx * f - hit.x, p.y + dy * f - hit.y); if (d < best) { best = d; u = (i + f) / (pts.length - 1); } } return u;
  }
  /** What just happened in the rules, as a shock in the string. */
  function event(e) {
    const w = waves[e.id], f = flyers[e.id], calm = CALM ? 0.25 : 1; if (e.type === 'pench') { for (const i of [0, 1]) { const k = state.R.kites[i], c = state.R.pench.crossings[0]; if (c) waves[i].pluck(along(k.pts, c), 16 * calm * (i ? -1 : 1), 2.5); } return; } if (!w) return;
    if (e.type === 'thumka') { w.pluck(0.05, 22 * calm, 6); f.jerk = 1; } if (e.type === 'pull') { w.pluck(0.05, 5 * calm, 8); f.jerk = Math.max(f.jerk, 0.5); }
    if (e.type === 'tug') w.pluck(0.93, -9 * e.power * calm, 8);
  }
  const still = () => { for (const w of waves) w.still(); for (const k of kites) for (const t of k.tails) t.live = false; };
  const pool = Array.from({ length: 200 }, () => V());
  // A held string runs straight from the hand to the kite, hung with the bow of the rules; where two strings saw, both
  // press on one point and bend there.
  const sawAt = V(), sd = V(), sn = V(), sp = V(), press = [0, 0]; let uSaw = [0.5, 0.5];
  const slack = [0, 1].map(() => ({ a: 0, v: 0 })); // how loose each string hangs, with a little spring: it sinks when line runs and snaps straight when pulled
  const droop = V();
  function stepSlack(i, dt) { const s = slack[i], k = state.R.kites[i], to = k.attached ? 1 - k.tension : 0, w = to > s.a ? 60 : 320; for (let n = 0; n < 3; n++) { const h = dt / 3; s.v += ((to - s.a) * w - s.v * 1.35 * Math.sqrt(w)) * h; s.a += s.v * h; } s.a = SIM.clamp(s.a, -0.15, 1.1); }
  // The belly is bent as your eye sees it, not in metres: one even curve from hand to kite, however far off the kite is. Held it
  // is almost straight, loose it hangs down and a little downwind. It never waves.
  const e0 = V(), e2 = V();
  function chord(i, u, o) {
    const k = state.R.kites[i], R = state.R, lee = R.fair && i ? -1 : 1, q = slack[i].a, g = Math.hypot(k.x - k.ax, k.y) || 1, b = k.bow / g, hand = flyers[i].hi, knot = kites[i].knot;
    e0.subVectors(hand, eye.position); e2.subVectors(knot, eye.position); const w0 = Math.max(0.3, e0.length()), w2 = Math.max(0.3, e2.length()), wide = Math.min(0.9, e0.divideScalar(w0).distanceTo(e2.divideScalar(w2)));
    o.lerpVectors(hand, knot, u); return o.addScaledVector(droop.set(k.y / g * b + lee * 0.08 * q, -Math.abs(k.x - k.ax) / g * b - 0.004 - 0.1 * q, 0), wide * 4 * u * (1 - u) * w0 * w2 / (w0 + (w2 - w0) * u));
  }
  function meet(c, dt) { // where the two strings touch, between the two lines as you see them
    for (const i of [0, 1]) press[i] += ((c ? 1 : 0) - press[i]) * (c ? 1 - Math.exp(-dt * 16) : 1);
    if (!c) return; uSaw = [0, 1].map(i => SIM.clamp(along(state.R.kites[i].pts, c), 0.04, 0.97)); chord(0, uSaw[0], sawAt); sawAt.add(chord(1, uSaw[1], sp)).multiplyScalar(0.5);
  }
  function strung(i, c) {
    const out = [reelTop(i, pool[0]), pool[1].copy(flyers[i].lo), pool[2].copy(flyers[i].hi)], wave = waves[i], n = 64, D = c ? V().copy(sawAt).sub(chord(i, uSaw[i], sp)).multiplyScalar(press[i]) : null;
    sn.subVectors(kites[i].knot, flyers[i].hi).cross(sp.subVectors(eye.position, flyers[i].hi)).normalize();
    for (let j = 1; j <= n; j++) { const u = (j / n) ** 1.8, p = chord(i, u, pool[j + 2]); if (D) p.addScaledVector(D, u < uSaw[i] ? u / uSaw[i] : (1 - u) / (1 - uSaw[i])); p.addScaledVector(sn, wave.at(wave.a, u) * LIVELY * Math.min(1, u * 5)); out.push(p); }
    return out;
  }
  function ropeTo(pts) { // what is left of a cut string: a smooth curve through the rule's points, in the bowl
    const n = pts.length, q = 6, X = p => lerp(p.px, p.x, blend), Y = p => lerp(p.py, p.y, blend), out = []; let m = 0;
    for (let i = 0; i < n - 1; i++) {
      const A = pts[Math.max(0, i - 1)], B = pts[i], D = pts[i + 1], E = pts[Math.min(n - 1, i + 2)];
      for (let j = i ? 1 : 0; j <= q; j++) {
        const s = j / q, s2 = s * s, s3 = s2 * s, f = (o, p, r, e) => 0.5 * (2 * p + (r - o) * s + (2 * o - 5 * p + 4 * r - e) * s2 + (3 * p - o - 3 * r + e) * s3);
        const x = f(X(A), X(B), X(D), X(E)), y = f(Y(A), Y(B), Y(D), Y(E));
        out.push(bowl(x, y, pool[m++]));
      }
    }
    return out;
  }

  // ---- Everybody else's kites, lanterns, lamps, birds ------------------------------------------------------------------
  const flagMat = new T.MeshBasicMaterial({ color: '#fff', vertexColors: true, side: T.DoubleSide }), others = [];
  const sky3 = ['kite_a', 'kite_b', 'kite_c'].map(n => { const t = paper(MESH[n]), m = new T.InstancedMesh(sailGeometry(MESH[n], 2), new T.MeshStandardMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.32, roughness: 0.7, side: T.DoubleSide }), 16); m.frustumCulled = false; scene3.add(m); return m; });
  for (let i = 0; i < 48; i++) { const d = 82 + hash(i + 60) * 130, az = (hash(i + 10) - 0.5) * 2.5; others.push({ x: Math.sin(az) * d, z: -Math.cos(az) * d, y: 9 + hash(i + 30) * d * 0.5, ph: hash(i + 90) * 6, v: 0.4 + hash(i + 40) * 0.6, s: 1 + hash(i) * 0.8, cut: 0 }); }
  const seg3 = (n, color, opacity) => { const l = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color, transparent: true, opacity })); l.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); l.frustumCulled = false; return l; };
  const SEG = 7, wire = seg3(48 * SEG, '#fff', 0.2); scene3.add(wire);
  let cutIn = 5;
  function stepOthers(dt, t) {
    const w = wire.geometry.attributes.position.array, count = LOW ? 24 : 48; let q = 0;
    if ((cutIn -= dt) < 0) { cutIn = 6 + fx() * 6; const o = others[Math.floor(fx() * count)]; if (!o.cut) o.cut = 0.01; }
    others.forEach((o, i) => {
      const u0 = t * o.v + o.ph, u = u0 + 0.55 * Math.sin(u0 * 1.3), live = i < count; if (o.cut && (o.cut += dt) > 7) o.cut = 0;
      const c = o.cut, x = o.x + Math.sin(u) * 5 + Math.sin(u * 2.3) * 2.2 + c * c * 1.1 + (c ? Math.sin(c * 2.6) * 2 : 0), y = o.y + Math.sin(u * 1.7 + 1) * 3.6 + Math.sin(u * 3.1) * 1.3 - c * c * 0.25, nose = Math.atan2(Math.cos(u * 1.7 + 1) * 6.1 + Math.cos(u * 3.1) * 4, Math.cos(u) * 5 + Math.cos(u * 2.3) * 5) - Math.PI / 2, z = o.z + Math.cos(u * 0.8) * 2;
      at.position.set(x, y, z); at.rotation.set(0.35, Math.sin(u * 1.3) * 0.5, c ? Math.sin(c * 2.6) * 1.1 + c * 0.5 : nose); at.scale.setScalar(live ? o.s : 0.0001); at.updateMatrix(); sky3[i % 3].setMatrixAt(Math.floor(i / 3), at.matrix);
      let lx = x, ly = y, lz = z;
      for (let j = 1; j <= SEG; j++) {
        const f = j / SEG; let nx = x, ny = y, nz = z;
        if (live && c) { nx = x - f * 3; ny = y - f * 2.5 + Math.sin(t * 5 + f * 5) * 0.3; } else if (live) { nx = x + (o.x * 0.82 - 5 - x) * f; ny = y + (-4 - y) * (f * 1.35 - 0.35 * f * f); nz = z + (o.z * 0.82 - z) * f; }
        w[q++] = lx; w[q++] = ly; w[q++] = lz; w[q++] = nx; w[q++] = ny; w[q++] = nz; lx = nx; ly = ny; lz = nz;
      }
    });
    for (const s of sky3) s.instanceMatrix.needsUpdate = true; wire.geometry.attributes.position.needsUpdate = true;
  }
  class Dots { // many small lights in one draw
    constructor(n) {
      this.n = n; this.i = 0; const g = this.g = new T.BufferGeometry(); for (const [k, c] of [['position', 3], ['tint', 3], ['size', 1]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * c), c));
      this.p = g.attributes.position.array; this.c = g.attributes.tint.array; this.s = g.attributes.size.array;
      this.m = new T.Points(g, new T.ShaderMaterial({
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uMap: { value: dot() }, uRes: res },
        vertexShader: 'attribute vec3 tint; attribute float size; uniform vec2 uRes; varying vec3 vC; void main(){ vC=tint; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=size*projectionMatrix[1][1]*uRes.y*.5/max(-p.z,.5); }',
        fragmentShader: 'uniform sampler2D uMap; varying vec3 vC; void main(){ float q=texture2D(uMap,gl_PointCoord).a; gl_FragColor=vec4(vC*q,q);\n#include <colorspace_fragment>\n}' }));
      this.m.frustumCulled = false; scene3.add(this.m);
    }
    begin() { this.i = 0; }
    add(x, y, z, size, r, g, bl) { const i = this.i; if (i >= this.n) return; this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; this.c[i * 3] = r; this.c[i * 3 + 1] = g; this.c[i * 3 + 2] = bl; this.s[i] = size; this.i++; }
    end() { this.g.setDrawRange(0, this.i); for (const k of ['position', 'tint', 'size']) this.g.attributes[k].needsUpdate = true; }
  }
  const BULB = [[1, 0.62, 0.22], [1, 0.3, 0.32], [0.3, 0.9, 0.6], [0.45, 0.55, 1]], lampDots = new Dots(lampAt.length + 160), lampPts = lampDots.m, fire = new Dots(2600), trains = new T.Group(); scene3.add(trains);
  const garland = []; for (const d of [-1, 1]) for (let i = 0; i <= 26; i++) { const f = i / 26; garland.push([d * 7.5, FLOOR + 2.45 - Math.abs(Math.sin(f * Math.PI * 3)) * 0.5, -2.6 + f * 15, i]); }
  (() => { // paper flags along both sides of your terrace
    const p = [], c = [], k = C('#fff'), cols = ['#f7a400', '#d81e78', '#0a8f8a', '#fff0d0', '#3a2a86', '#e4553a'];
    garland.forEach(([x, y, z, i]) => { if (i === 26) return; k.set(cols[i % 6]); p.push(x, y, z, x, y - 0.04, z + 0.36, x, y - 0.46, z + 0.18); for (let j = 0; j < 3; j++) c.push(k.r, k.g, k.b); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('tip', new T.Float32BufferAttribute(p.filter((_, i) => i % 9 < 3).flatMap(() => [0, 0, 1]).slice(0, p.length / 3), 1));
    flagMat.onBeforeCompile = s => { s.uniforms.uT = time; s.uniforms.uAir = air; s.vertexShader = 'uniform float uT,uAir; attribute float tip;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.x+=tip*uAir*(.16+.16*sin(uT*(5.+uAir*3.)-position.z*2.2)); transformed.y+=tip*uAir*(.07+.09*sin(uT*9.+position.z*3.7)); transformed.x+=sin(uT*2.1+position.z*.9)*.03*uAir;'); };
    scene3.add(new T.Mesh(g, flagMat));
  })();
  function lanternShape() { // a paper drum, brightest at its middle where the candle is
    const g = new T.CylinderGeometry(0.24, 0.24, 0.95, 8, 6), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const f = Math.abs(p.getY(i)) / 0.475, r = 1 + 0.5 * (1 - f * f); p.setX(i, p.getX(i) * r); p.setZ(i, p.getZ(i) * r); c.push(2.3 - f * 1.5, 1.15 - f * 1.0, 0.32 - f * 0.29); }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
  }
  const lantern = new T.InstancedMesh(lanternShape(), new T.MeshBasicMaterial({ vertexColors: true }), 40), lanternWire = seg3(40, '#ffb070', 0.45); lantern.frustumCulled = false; trains.add(lantern, lanternWire);
  function stepLamps(t) {
    if (!lampPts.visible) return; const L = lampDots, p = lamps.value; L.begin();
    for (const [x, y, z, i] of lampAt) { const c = i < 0 ? BULB[0] : BULB[mod(i, 4)], s = p * (i < 0 ? 0.85 : 0.75 + 0.25 * Math.sin(t * 3 + i * 1.7)); L.add(x, y, z, i < 0 ? 2.1 : 0.95, c[0] * s, c[1] * s, c[2] * s); }
    for (const [x, y, z, i] of garland) { const c = BULB[mod(i, 4)], s = p * (0.8 + 0.2 * Math.sin(t * 4 + i)); L.add(x, y, z, 0.8, c[0] * s, c[1] * s, c[2] * s); }
    if (trains.visible) {
      const w = lanternWire.geometry.attributes.position.array; let q = 0, n = 0;
      for (let j = 0; j < 5; j++) {
        let lx = 0, ly = 0, lz = 0;
        for (let i = 0; i <= 8; i++) {
          const f = i / 8, d = 46 + j * 14, az = -0.85 + j * 0.42, x = Math.sin(az) * d + f * f * 9 + Math.sin(t * 0.8 + i * 0.6 + j) * 1.1 * (1 - f), y = 34 + j * 3 - f * 27 + Math.sin(t * 0.6 + j) * 1.5 * (1 - f), z = -Math.cos(az) * d;
          if (i) { w[q++] = lx; w[q++] = ly; w[q++] = lz; w[q++] = x; w[q++] = y; w[q++] = z; at.position.set(x, y, z); at.rotation.set(0, t * 0.5 + i, 0); at.scale.setScalar(1.5); at.updateMatrix(); lantern.setMatrixAt(n++, at.matrix); L.add(x, y, z, 6, 0.5, 0.2, 0.05); }
          lx = x; ly = y; lz = z;
        }
      }
      lantern.instanceMatrix.needsUpdate = true; lanternWire.geometry.attributes.position.needsUpdate = true;
    }
    L.end();
  }
  const wing = new T.BufferGeometry(); wing.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.35, 0, 0, 0.25, 1.1, 1, 0.1, 0, 0, -0.35, 0, 0, 0.25, -1.1, 1, 0.1], 3));
  const flock = new T.InstancedMesh(wing, new T.MeshBasicMaterial({ color: '#3c3550', side: T.DoubleSide }), 16); flock.frustumCulled = false; scene3.add(flock);
  function stepFlock() {
    for (let i = 0; i < 16; i++) { const q = birds[i]; if (q) { bowl(q.x, q.y, at.position); at.position.z += 4 + (i % 4); at.rotation.set(0, 1.2, 0); at.scale.set(0.62, Math.sin(q.ph) * 0.42, 0.62); } else at.scale.setScalar(0.0001); at.updateMatrix(); flock.setMatrixAt(i, at.matrix); }
    flock.instanceMatrix.needsUpdate = true;
  }
  const bitMesh = new T.InstancedMesh(new T.PlaneGeometry(0.42, 0.42), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.6 }), 90), tint = C('#fff'); bitMesh.frustumCulled = false; bitMesh.setColorAt(0, tint); scene3.add(bitMesh);
  function stepScraps() {
    for (let i = 0; i < 90; i++) { const p = scraps[i * 3]; if (p) { bowl(p.x, p.y, at.position); at.position.z += Math.sin(i * 2.4) * 3; at.rotation.set(p.r, p.r * 1.7, i); at.scale.setScalar(Math.min(1, p.life * 2) * p.z * 0.05); bitMesh.setColorAt(i, tint.set(p.c)); } else at.scale.setScalar(0.0001); at.updateMatrix(); bitMesh.setMatrixAt(i, at.matrix); }
    bitMesh.instanceMatrix.needsUpdate = bitMesh.instanceColor.needsUpdate = true;
  }
  const loot = new T.Group(), lootGlow = shineOf('#ffc830', 5.5), lootTail = new Thread(16); loot.add(new T.Mesh(sailGeometry(MESH.kite_a, 4), sky3[0].material), lootGlow); scene3.add(loot); lootTail.u.uCol.value.set('#e0a400');
  const bite = shineOf('#ffe3a0', 2); bite.renderOrder = 4; scene3.add(bite);
  const gust = seg3(70 * 6, '#fff', 0.2); scene3.add(gust);
  function stepGust(R) {
    const w = gust.geometry.attributes.position.array; let q = 0;
    for (const p of streaks) { const f = SIM.eventFactor(R.wind, p.x, R.tick * SIM.DT), len = 3 * f * f + 1.2; bowl(p.x, p.y, a); for (let j = 1; j <= 6; j++) { bowl(p.x - len * j / 6, p.y + Math.sin(j * 0.9 + p.y) * 0.22, b); w[q++] = a.x; w[q++] = a.y; w[q++] = a.z; w[q++] = b.x; w[q++] = b.y; w[q++] = b.z; a.copy(b); } }
    gust.geometry.setDrawRange(0, q / 3); gust.geometry.attributes.position.needsUpdate = true; gust.material.opacity = mood === 'night' ? 0.03 : 0.05;
  }
  let stars = []; // fireworks
  function burst(size, color) {
    const az = (fx() - 0.5) * 1.5 + look.yaw, d = 62 + fx() * 40, x = Math.sin(az) * d, z = -Math.cos(az) * d, y = 24 + fx() * 24, c = color.split(',').map(v => (v / 255) ** 2.2), n = LOW ? 60 : 150;
    for (let i = 0; i < n; i++) { const u = fx() * 2 - 1, q = fx() * 6.283, r = Math.sqrt(1 - u * u), v = (12 + (i % 3) * 4 + fx() * 2) * size; stars.push({ x, y, z, vx: Math.cos(q) * r * v, vy: u * v, vz: Math.sin(q) * r * v, life: 1.1 + fx() * 0.7, c }); }
    if (stars.length > 800) stars.splice(0, stars.length - 800);
  }
  function stepStars(dt) {
    fire.begin(); const dim = scene === 'play' && state.R.pench.crossings.length ? 0.3 : scene === 'play' && !state.R.outcome ? 0.6 : 1; // a fight keeps the sky to itself
    for (const s of stars) {
      const q = Math.exp(-dt * 1.5); s.vx *= q; s.vy = s.vy * q - 4 * dt; s.vz *= q; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.life -= dt * 0.8; const k = SIM.clamp(s.life * 1.4, 0, 1) * dim;
      for (let j = 0; j < 3; j++) { const e = 3.2 * k / (j + 1); fire.add(s.x - s.vx * j * 0.05, s.y - s.vy * j * 0.05, s.z - s.vz * j * 0.05, 1.5 - j * 0.35, s.c[0] * e + 0.25 * k, s.c[1] * e + 0.2 * k, s.c[2] * e + 0.15 * k); }
    }
    stars = stars.filter(s => s.life > 0);
    if (scene === 'play' || scene === 'pause') for (const p of sparks) { const k = Math.min(1, p.life * 4); tint.set(p.c); for (let j = 0; j < 7; j++) { bowl(p.x - p.vx * 0.007 * j, p.y - p.vy * 0.007 * j, a); a.z += Math.sin(p.vx * 7) * p.life * 1.5; const e = k * (1 - j * 0.12); fire.add(a.x, a.y, a.z, 0.17 - j * 0.015, tint.r * 1.2 * e, tint.g * 0.9 * e, tint.b * 0.45 * e); } }
    fire.end();
  }

  // ---- The camera: your own eyes, over your own hands ------------------------------------------------------------------------
  const turn = { x: 0, y: 0, held: false }, look = { yaw: 0.2, pitch: 0.3, fov: 62, lean: 0, vy: 0, vp: 0, bank: 0, set: false }, aim = V(), lead = V();
  const angles = (p, o) => { const x = p.x - o.x, y = p.y - o.y, z = p.z - o.z; return [Math.atan2(x, -z), Math.atan2(y, Math.hypot(x, z))]; };
  function watch(dt, pts, lean, home) { // pts: what must stay in view; lean: how far you step towards the fight; home: keep the flyer in view
    const wide = W > H, ar = W / H, f = look.set ? 1 - Math.exp(-dt * 2.6) : 1, tt = time.value; look.lean += (lean - look.lean) * (look.set ? 1 - Math.exp(-dt * 1.7) : 1); const L = look.lean;
    eye.position.set((CALM ? 0 : Math.sin(tt * 0.7) * 0.02) + look.yaw * 0.12, 0.34 + (CALM ? 0 : Math.sin(tt * 1.1) * 0.012) + L * 0.06, 0.55 - L * 0.25);
    let y0 = 9, y1 = -9, p0 = 9, p1 = -9; for (const q of pts) { const [y, p] = angles(q, eye.position); y0 = Math.min(y0, y); y1 = Math.max(y1, y); p0 = Math.min(p0, p); p1 = Math.max(p1, p); }
    const [my, mp] = angles(pts[0], eye.position); p0 = Math.min(p0 - 0.12, home ? (wide ? -0.13 : -0.1) : p0 - 0.16); p1 += 0.17; look.top = look.set && home ? Math.max(p1, look.top + (p1 - look.top) * (1 - Math.exp(-dt * 0.35))) : p1; p1 = look.top; /* a kite that drops is seen to drop: the view follows it down late */ y0 -= wide ? 0.15 : 0.1; y1 += wide ? 0.2 : 0.14;
    const need = Math.max(Math.tan((p1 - p0) / 2), Math.tan(Math.min(1.2, (y1 - y0) / 2)) / ar), fov = SIM.clamp(2 * Math.atan(need) / SIM.RAD, wide ? lerp(52, 40, L) : 50, wide ? 72 : 80), vh = fov * SIM.RAD / 2, hh = Math.atan(Math.tan(vh) * ar);
    const yaw = SIM.clamp((y0 + y1) / 2, my - hh * 0.68, my + hh * 0.68), pitch = SIM.clamp((p0 + p1) / 2, mp - vh * 0.54, home ? mp + vh * 0.05 : mp + vh * 0.1); // your kite flies above your hands, never behind them
    if (look.set) for (let n = 0; n < 3; n++) { const h = dt / 3; look.vy += ((yaw - look.yaw) * 13 - look.vy * 6.4) * h; look.vp += ((pitch - look.pitch) * 13 - look.vp * 6.4) * h; look.yaw += look.vy * h; look.pitch += look.vp * h; } else { look.yaw = yaw; look.pitch = pitch; look.vy = look.vp = 0; } // a head with weight
    if (!turn.held) { const q = Math.exp(-dt * 2.2); turn.x *= q; turn.y *= q; }
    look.bank += (SIM.clamp(look.vy * -0.09, -0.06, 0.06) * (CALM ? 0 : 1) - look.bank) * Math.min(1, dt * 4); look.fov += (fov - look.fov) * f * 0.8; look.set = true;
    const sh = CALM ? 0 : shake * 0.018, kx = CALM ? 0 : kick.x, ky = CALM ? 0 : kick.y; if (sh > 0) { eye.position.x += (fx() - 0.5) * sh; eye.position.y += (fx() - 0.5) * sh; }
    eye.rotation.order = 'YXZ'; eye.rotation.set(SIM.clamp(look.pitch + turn.y, -1.2, 1.45) - ky * 0.0012, -look.yaw - turn.x - kx * 0.0012, look.bank - kx * 0.0006); eye.fov = look.fov; eye.aspect = ar; aside += ((CHOOSE.shown ? 0.29 : 0) - aside) * (CHOOSE.shown && !CALM ? f : 1); if (aside > 0.001) eye.setViewOffset(W, H, W * aside, 0, W, H); else eye.clearViewOffset(); eye.updateProjectionMatrix(); eye.updateMatrixWorld();
  }
  let aside = 0; // while you choose, the view slides over so the kite is beside the panel
  const P3 = V();
  function toScreen(p) { // also right for what is behind you: it lands off the nearest edge
    P3.copy(p).applyMatrix4(eye.matrixWorldInverse); const back = P3.z > -0.1; P3.applyMatrix4(eye.projectionMatrix); let x = P3.x, y = P3.y;
    if (back) { const m = Math.max(Math.abs(x), Math.abs(y), 1e-3); x = -x / m * 3; y = -y / m * 3; } return { x: (x + 1) * W / 2, y: (1 - y) * H / 2 };
  }
  /** Where a point of the rules' flat sky is on the screen. */
  const spot = (x, y) => toScreen(bowl(x, y, aim));

  // ---- One picture ---------------------------------------------------------------------------------------------------------
  let composer = null, bloom = null, last3 = 0, lowWas = -1;
  if (!CHEAP && params.get('bloom') !== '0') {
    composer = new T.EffectComposer(gl, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 })); composer.addPass(new T.RenderPass(scene3, eye));
    bloom = new T.UnrealBloomPass(new T.Vector2(4, 4), 0.2, 0.55, 0.9); composer.addPass(bloom); composer.addPass(new T.OutputPass());
  }
  function fit3() {
    const most = (CHEAP ? 0.25e6 : [2.1e6, 1.1e6, 0.8e6, 0.5e6][level]), q = Math.min(1, Math.sqrt(most / (canvas.width * canvas.height))), w = Math.round(canvas.width * q), h = Math.round(canvas.height * q);
    gl.setPixelRatio(1); gl.setSize(w, h, false); if (composer && !level) { composer.setPixelRatio(1); composer.setSize(w, h); bloom.setSize(w / 2, h / 2); } res.value.set(w, h);
    canvas3.style.cssText = `position:absolute;left:${canvas.offsetLeft}px;top:${canvas.style.marginTop || 0};width:${canvas.style.width};height:${canvas.style.height}`;
  }
  const fake = [{ x: 0, y: 0, hd: 90 }, { x: 0, y: 0, hd: 90 }], pts = [];
  function draw3() {
    const R = state.R, t = state.clock, pick = !!CHOOSE.shown, play = !pick && (scene === 'play' || scene === 'pause'), dt = SIM.clamp(t - last3, 0, 0.1); menu = !play; if (Math.abs(t - last3) > 1) look.set = false; last3 = t; time.value = t; frames++; air.value = play ? SIM.wind(R, SIM.HOME, 12) / 5.5 : 0.9 + 0.2 * Math.sin(t * 0.6);
    if (level !== lowWas) { lowWas = level; sun.castShadow = level < 2; fit3(); }
    daylight(); canvas3.style.display = 'block'; ctx.clearRect(-9, -9, W + 18, H + 18); blend = scene === 'play' ? Math.min(1, (state.half + ALPHA * state.rate) / 2) : 1;
    const won = !pick && scene === 'results', over = !pick && scene === 'over', c = play ? R.pench.crossings[0] : null, wide = W > H; pts.length = 0;
    for (const i of [0, 1]) { // where each kite is
      const k = R.kites[i], K = kites[i], s = cloth[i], F = fake[i]; K.gone = false;
      if (play) { F.x = lerp(k.px, k.x, blend); F.y = lerp(k.py, k.y, blend); F.hd = lerp(k.phd, k.hd, blend); K.gone = !k.attached && k.free > 5; }
      else if (won || over) { const w = (i === 0) === won; F.x = SIM.HOME + ((w ? (wide ? 36 : 62) : (wide ? 112 : 96)) - 70 + Math.sin(t * 0.9) * (w ? 9 : 4)) * 0.55 / WS; F.y = (w ? (wide ? 38 : 66) + Math.sin(t * 1.8) * 6 : (wide ? 22 : 30)) * 0.55 / WS; F.hd = w ? 90 + Math.cos(t * 0.9) * -55 : -60 + Math.sin(t * 1.3) * 25; }
      else if (pick) { K.gone = i === 1; F.x = SIM.HOME + (14 + Math.sin(t * 0.8) * 3) * 0.55 / WS; F.y = (34 + Math.sin(t * 1.3) * 2) * 0.55 / WS; F.hd = 90 + Math.sin(t * 0.8 + 1.4) * -20; }
      else { F.x = SIM.HOME + ((i ? (wide ? 126 : 104) : (wide ? 33 : 62)) - 70 + Math.sin(t * 0.8 + i * 2) * 5) * 0.55 / WS; F.y = ((wide ? 31 - i * 3 : 62) + Math.sin(t * 1.3 + i) * 4) * 0.55 / WS; F.hd = 90 + Math.sin(t * 0.8 + i * 2 + 1.4) * -24; }
      bowl(F.x, F.y, K.pos); K.g.visible = !K.gone; pts.push(K.pos);
      K.u.uBow.value = s.bow * 0.6; K.u.uRip.value = s.rip; K.u.uPh.value = s.ph; K.halo.material.opacity = mood === 'night' ? 0.16 : 0;
    }
    if (play && R.outcome) { if (R.kites[1].free > 1.5) pts.splice(1, 1); else if (R.kites[0].free > 2.2) pts.splice(0, 1); }
    if (c) pts.push(bite.position); else if (play && R.outcome && state.cutT < 1.6) pts.push(bowl(R.outcome.x, R.outcome.y, bite.position));
    if (play && !R.outcome) { const k = R.kites[0]; pts.push(bowl(fake[0].x + k.vx * 0.3 * (1 - k.twirl), Math.max(4, fake[0].y + k.vy * 0.3 * (1 - k.twirl)), lead)); } // look where your kite is going
    watch(dt, pts, c || (play && R.outcome) ? 0.62 : 0, !(c || (play && R.outcome)));
    const slow = dt * (play ? Math.max(0.1, state.rate) : 1), live = scene === 'pause' ? 0 : slow;
    for (const i of [0, 1]) {
      const k = R.kites[i], K = kites[i], C = cloth[i], out = play ? (k.attached ? k.lineSpeed : 0) : Math.sin(t * 0.8 + i * 2) * 4;
      pose(K.g, fake[i].x, fake[i].y, fake[i].hd, sized(K.pos) * K.size * (pick ? 2.5 : won || over ? 1.5 : play ? farOff(k) : 1), SIM.clamp(C.roll * 0.6, -0.4, 0.4), SIM.clamp(C.pitch * 0.7, -0.28, 0.45), flyers[i].hi, C.lx, C.ly); K.knot.set(0, 0.14, 0.5).applyMatrix4(K.g.matrixWorld);
      stepFlyer(i, live, out, play && k.attached ? k.pull * k.tension : 0.3, K.pos, play ? state.slide[i] * 1.6 : t * 2 * (i ? -1 : 1));
      const held = !play || k.attached, B = bridles[i]; B.m.visible = !K.gone && held && !(won && i) && !(over && !i); if (B.m.visible) B.set([a.set(0, 0.62, 0.02).applyMatrix4(K.g.matrixWorld), K.knot, b.set(0, -0.5, 0.02).applyMatrix4(K.g.matrixWorld)]);
      const wind = play ? SIM.wind(R, fake[i].x, fake[i].y) : 6; for (const q of K.tails) { q.m.visible = !K.gone; if (!K.gone) q.step(K.g, live, wind, t); }
      if (live > 0) waves[i].step(live, play ? k.tension : 0.75, flyers[i].v * 0.055 * (CALM ? 0.3 : 1), (CALM ? 0 : 1) * (1.5 - (play ? k.tension : 0.6)), play && !CALM ? SIM.clamp((k.strain - 45) / 55, 0, 1) : 0, c ? along(k.pts, c) : -1, CALM ? 0 : 1 + Math.min(4, k.slide * 0.3), c ? (i ? -0.5 : 0.5) : 0);
    }
    if (play) { for (const i of [0, 1]) stepSlack(i, live); meet(c, dt); } if (c) bite.position.copy(sawAt);
    for (const i of [0, 1]) { // strings
      const k = R.kites[i], L = lines[i], u = L.u; trails[i].m.visible = false; if ((play && !k.attached) || ((won || pick) && i) || (over && !i)) { L.m.visible = false; continue; }
      if (play) {
        L.set(strung(i, c)); u.uRed.value = SIM.clamp((k.strain - 40) / 40, 0, 1); u.uHot.value = c ? k.heat : 0; u.uFresh.value = k.fresh; u.uRun.value = state.slide[i] * 0.4; u.uPx.value = wide ? 1.9 : 1.8;
        const q = cloth[i].trail; if (q.length > 2 && !LOW) trails[i].set(q.map((p, j) => bowl(p.x, p.y, pool[j])));
      } else {
        const F = fake[i], q = [reelTop(i, pool[0]), pool[1].copy(flyers[i].lo), pool[2].copy(flyers[i].hi)], K = kites[i].knot; for (let j = 1; j <= 48; j++) { const f = j / 48, p = bowl(lerp(k.ax, F.x, f * (0.65 + 0.35 * f)) + waves[i].at(waves[i].a, f), F.y * f, pool[j + 2]); if (f < 0.12) p.lerp(pool[2], 1 - f / 0.12); if (f > 0.8) p.lerp(K, ((f - 0.8) / 0.2) ** 2); q.push(p); }
        L.set(q); u.uRed.value = u.uHot.value = u.uFresh.value = 0; u.uRun.value = t * 0.5; u.uPx.value = 1.9;
      }
      u.uEdge.value.set(mood === 'night' ? '#ffe9b8' : MANJHA[i]);
    }
    torn.forEach((L, i) => { const d = play ? R.debris[i] : null; if (!d || d.pts.length < 2) { L.m.visible = false; return; } L.u.uCol.value.set(MANJHA[d.id]); L.u.uA.value = SIM.clamp(1.6 - state.cutT * 0.6, 0, 1); L.u.uPx.value = 1.8; L.set(ropeTo(d.pts)); });
    const O = play && !R.outcome ? R.loot.kite : null; loot.visible = !!O; lootTail.m.visible = !!O;
    if (O) {
      const x = lerp(O.px, O.x, blend), y = lerp(O.py, O.y, blend), q = []; pose(loot, x, y, 90 + Math.sin(t * 2.2 + O.ph) * 35, 1, Math.sin(t * 1.7) * 0.5); loot.scale.setScalar(sized(loot.position) * 0.75); lootGlow.material.opacity = 0.55 + 0.25 * Math.sin(t * 5);
      for (let j = 0; j < 12; j++) q.push(bowl(x - j * 0.42, y - j * 0.55 + Math.sin(t * 5 - j * 0.5) * 0.09 * j, pool[j])); lootTail.set(q);
    }
    bite.visible = !!c || (play && !!R.outcome && state.cutT < 0.5); if (bite.visible) { const e = R.outcome ? 3 * (1 - state.cutT * 2) : 0.6 + Math.min(1.5, (R.pench.edge || 0) * 0.14) + fx() * 0.35; bite.scale.setScalar(Math.max(0.01, e * bite.position.distanceTo(eye.position) / 24)); bite.material.color.setRGB(2.6, 2, 1); }
    const cheer = won ? 1 : play ? state.cheer : 0.12;
    crowd.forEach((m, j) => { const w = m.geometry.attributes.who; for (let i = 0; i < w.count; i++) { const want = hash(i * 7 + j * 31 + Math.floor(t / 1.7) * 17) < 0.14 + cheer * 0.9 ? 1 : 0, v = w.getY(i); w.setY(i, v + (want - v) * Math.min(1, dt * 7)); } w.needsUpdate = true; });
    stepOthers(dt, t); stepLamps(t); stepFlock(); stepScraps(); stepStars(dt); gust.visible = play && !LOW; if (gust.visible) stepGust(R);
    if (level < 2 && frames % (level ? 8 : 3) === 0) gl.shadowMap.needsUpdate = true;
    if (composer && !level) composer.render(); else gl.render(scene3, eye);
  }
  // ---- What the flat canvas adds on top: aim, strain, health and words ------------------------------------------------------
  function arrow(x, y, a, size, fill) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(size, size); ctx.fillStyle = fill; ctx.strokeStyle = 'rgba(10,15,26,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-12, 16); ctx.lineTo(-5, 0); ctx.lineTo(-12, -16); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  function over() {
    const R = state.R, t = state.clock, k = R.kites[0], c = R.pench.crossings[0], K = kites[0];
    if (k.attached && !R.outcome) { // where the nose points: what a pull will do
      const x0 = lerp(k.px, k.x, blend), y0 = lerp(k.py, k.y, blend), hd = lerp(k.phd, k.hd, blend) * SIM.RAD, p = spot(x0, y0), q = spot(x0 + Math.cos(hd) * 3, y0 + Math.sin(hd) * 3), l = Math.hypot(q.x - p.x, q.y - p.y) || 1, dx = (q.x - p.x) / l, dy = (q.y - p.y) / l;
      const px = K.g.scale.x / K.pos.distanceTo(eye.position) / Math.tan(eye.fov * SIM.RAD / 2) * H / 2, r = px * (k.strain < 15 ? 1.3 : 1.75), len = 46;
      ctx.lineCap = 'round'; ctx.globalAlpha = 0.7 + 0.3 * (1 - k.tension);
      for (const [col, w] of [['rgba(10,15,26,.45)', 5.5], ['#ffffff', 2.5]]) {
        ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = w; ctx.setLineDash([9, 8]); ctx.beginPath(); ctx.moveTo(p.x + dx * r, p.y + dy * r); ctx.lineTo(p.x + dx * (r + len), p.y + dy * (r + len)); ctx.stroke(); ctx.setLineDash([]);
        ctx.save(); ctx.translate(p.x + dx * (r + len + 8), p.y + dy * (r + len + 8)); ctx.rotate(Math.atan2(dy, dx)); ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-7, 9); ctx.lineTo(-7, -9); ctx.closePath(); ctx.fill(); if (w > 4) { ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke(); } ctx.restore();
      }
      ctx.globalAlpha = 1; drawStrain(k, p.x, p.y, Math.min(px * 1.35, 118));
    }
    const O = R.outcome ? null : R.loot.kite;
    if (O) { // a kite somebody else lost
      const p = spot(O.x, O.y); if (p.x < -10 || p.x > W + 10 || p.y < 60 || p.y > H) { const X = SIM.clamp(p.x, 44, W - 130), Y = SIM.clamp(p.y, 150, H - 130); arrow(X, Y, Math.atan2(p.y - Y, p.x - X), 1.08 + 0.08 * Math.sin(t * 5), '#ffd23c'); }
      else if (O.t < 3.5 || state.save.caught < 2) label('Loose kite!', SIM.clamp(p.x, 84, W - 160), p.y - 58, 26, INK);
    }
    if (R.outcome && state.cutT < 0.6) { const u = state.cutT / 0.6, p = spot(R.outcome.x, R.outcome.y); ctx.globalAlpha = (1 - u) * 0.4; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5 * (1 - u) + 1; ctx.beginPath(); ctx.arc(p.x, p.y, 20 + 240 * Math.sqrt(u), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    if (c) { // both strings' health, right at the crossing
      const p = toScreen(aim.copy(sawAt)), near = R.kites.some(v => { const q = spot(v.x, v.y); return Math.hypot(q.x - p.x, q.y - p.y) < 90; }), y = near ? Math.min(H - 150, p.y + 46) : Math.max(120, p.y - 66);
      R.kites.forEach((v, i) => { const on = R.pench.loser === i; bar(p.x - 48, y + i * 21 + (on && !CALM ? (fx() - 0.5) * 3 : 0), 96, 12, v.health / 100, on ? RED : SKIN[i].main); });
    }
    for (const o of popups) { const p = spot(o.x, o.y); ctx.globalAlpha = Math.min(1, o.life); label(o.s, p.x, Math.max(84, p.y - 70 - (1.6 - o.life) * 24), 30, INK); } ctx.globalAlpha = 1;
    drawShouts(); if (R.outcome && state.cutT < 0.14 && !CALM) { ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - state.cutT / 0.14)})`; ctx.fillRect(0, 0, W, H); }
  }
  fit3();
  return { on: true, can: true, chip, get level() { return level; }, set level(v) { level = Math.min(3, v); }, get busy() { return busy; }, draw: draw3, over, wear, fit: fit3, burst, event, still, waves, flyers, spot, toScreen, eye, gl, kites, look, turn, sun, hemi, domeU, palms, HANDS, GRASP, hands: palms, DAY, scene3, get composer() { return composer; }, hide() { canvas3.style.display = 'none'; } };
})();

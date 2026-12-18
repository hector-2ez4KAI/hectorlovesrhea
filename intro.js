/* Scroll-driven 3D intro. Needs three.js r128 (loaded in index.html). */
(function () {
  'use strict';

  /* ================== EDIT THESE PATHS ================== */
  var CONFIG = {
    // the photo for frame 6. Add more paths to flash several photos fast.
    PHOTO_SRCS: [
      '0f224431-f9a5-41b5-abb0-27132edc1f11.jpg','6c1daf34-321d-4bf0-a410-dde4263d94c5.jpg','3f84a05b-de62-4062-a367-8fa246b4ad11.jpg','3ff11f7c-0c5c-47a9-8310-5efb6bdd7a19.jpg','36bd5987-c54d-43d1-8105-ca2b3085b028.jpg','36bfad42-bf64-48f6-8dc8-583f99fc77a5.jpg',
      '274d8c3a-7d25-4240-aeac-4e1a84e19bdc.jpg','b7ad3eb5-482a-4e15-b355-7270559eee3d.jpg','cb41f7ce-8643-4f63-9dac-08803d1bfc1c.jpg','d4cb331a-daac-4278-bfff-05e30f152e37.jpg','ea9f146b-a7f0-40bf-a0a1-ad2ddd862529.jpg','IMG_20260205_212539_111.jpg'
    ],
    // the 3 videos, in order (each "hector send a video" bubble opens one). Put the .mp4 files in the folder named here.
    VIDEO_SRCS: [
      'videos/b03d9ad9-543f-41e8-b211-9ea709123bae.mp4',
      'videos/69071078-c7b8-4b7d-acda-e8e75d9d7e45.mp4',
      'videos/b1ea483e-716d-45ed-8cf3-bb95dc3b78ae.mp4'
    ],
    // small round profile pic used in the chat (frames 4-6). Falls back to an "H" if missing.
    AVATAR_SRC: '3a40c3d8-6593-4a2e-a206-5a2df45fdadf.jpg',
    AVATAR_LETTER: 'H'
  };
  /* ====================================================== */

  var intro = document.getElementById('intro');
  var canvas = document.getElementById('scene3d');
  if (!intro || !canvas || !window.THREE) return;

  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (t) { return t * t * (3 - 2 * t); };
  function track(keys, p) {
    if (p <= keys[0][0]) return keys[0][1];
    for (var i = 1; i < keys.length; i++) {
      if (p <= keys[i][0]) {
        var a = keys[i - 1], b = keys[i];
        return lerp(a[1], b[1], smooth((p - a[0]) / (b[0] - a[0])));
      }
    }
    return keys[keys.length - 1][1];
  }
  // values at the shared breakpoints B
  var B = [0, 0.10, 0.30, 0.36, 0.46, 0.52, 0.66];
  function T(vals) { return vals.map(function (v, i) { return [B[i], v]; }); }
  var K = {
    camX: T([0.3, 0.3, 0, 0, 0, 0, 0]),
    camY: T([9, 9, 11.3, 11.3, 11.3, 11.3, 1.6]),
    camZ: T([19, 19, 0.55, 0.55, 0.55, 0.55, 0.02]),
    lookX: T([0.3, 0.3, 0, 0, 0, 0, 0]),
    lookY: T([1.5, 1.5, 0, 0, 0, 0, 0.2]),
    lookZ: T([-2, -2, 0.5, 0.5, 0.5, 0.5, 0]),
    upY: T([1, 1, 0, 0, 0, 0, 0]),
    upZ: T([0, 0, -1, -1, -1, -1, -1]),
    conRot: T([0, 0, -0.96, -0.96, -Math.PI / 2, -Math.PI / 2, -Math.PI / 2]),
    conY: [[0, 0], [0.10, 0], [0.20, 0.9], [0.30, 0], [0.36, 0], [0.41, 0.5], [0.46, 0], [1, 0]],
    screen: T([0, 0, 0, 0, 1, 1, 1]),
    vaseX: T([-2.4, -2.4, -2.6, -2.6, -2.7, -2.7, -2.7]),
    vaseZ: T([3, 3, 0.9, 0.9, 0.5, 0.5, 0.5]),
    vaseYaw: T([0, 0, 0.5, 0.5, 0.5, 0.5, 0.5]),
    flat: T([1, 1, 0.6, 0.6, 0.6, 0.6, 0.6]),
    clockX: T([4.2, 4.2, 2.6, 2.6, 2.5, 2.5, 2.5]),
    clockZ: T([-0.8, -0.8, -1.5, -1.5, -1.6, -1.6, -1.6]),
    clockYaw: T([0, 0, -0.6, -0.6, -0.65, -0.65, -0.65]),
    strip: T([0, 0, 1, 1, 1, 1, 0])
  };

  /* ---------- renderer / scene ---------- */
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  var scene = new THREE.Scene();
  scene.background = new THREE.Color('#f2efea');
  var camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 200);

  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6b4a40, 0.25));
  var sun = new THREE.DirectionalLight(0xffffff, 0.6);
  sun.position.set(-6, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  var sc = sun.shadow.camera; sc.left = -11; sc.right = 11; sc.top = 11; sc.bottom = -11; sc.near = 1; sc.far = 40;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4;
  scene.add(sun);

  // table + wall
  var table = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ color: 0x3a2422, roughness: 0.85 }));
  table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);
  var wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), new THREE.MeshBasicMaterial({ color: 0xf2efea }));
  wall.position.set(0, 25, -5); scene.add(wall);

  function shadowAll(o) { o.traverse(function (m) { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); }
  function rr(w, h, r) {
    var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
    s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  }
  function flatShape(shape, depth, bevel) {
    var g = new THREE.ExtrudeGeometry(shape, bevel
      ? { depth: depth, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4, curveSegments: 28 }
      : { depth: depth, bevelEnabled: false, curveSegments: 28 });
    g.rotateX(-Math.PI / 2);
    return g;
  }

  /* ---------- phone (iPhone style) ---------- */
  var consoleG = new THREE.Group();   // (name kept so the animation table still works)
  var frameMat = new THREE.MeshStandardMaterial({ color: 0xd8d8dc, roughness: 0.32, metalness: 0.35 });
  var bodyGeo = flatShape(rr(4, 1.85, 0.46), 0.1, true); bodyGeo.translate(0, 0.03, 0);
  consoleG.add(new THREE.Mesh(bodyGeo, frameMat));                       // titanium-style rim
  var glass = new THREE.Mesh(flatShape(rr(3.86, 1.71, 0.4), 0.012, false),
    new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.12, metalness: 0.2 }));
  glass.position.y = 0.2; consoleG.add(glass);                            // black bezel glass
  var screenMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  var screen = new THREE.Mesh(flatShape(rr(3.62, 1.5, 0.3), 0.004, false), screenMat);
  screen.position.y = 0.214; consoleG.add(screen);                        // the display
  var island = new THREE.Mesh(flatShape(rr(0.26, 0.78, 0.13), 0.004, false), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  island.position.set(-1.58, 0.219, 0); consoleG.add(island);             // dynamic island
  var btnMat = new THREE.MeshStandardMaterial({ color: 0xc4c4c9, roughness: 0.35, metalness: 0.4 });
  [[0.9, 0.55, -1], [-0.1, 0.32, 1], [-0.75, 0.32, 1], [-1.2, 0.18, 1]].forEach(function (s) { // power + volume + action buttons
    var bt = new THREE.Mesh(new THREE.BoxGeometry(s[1], 0.07, 0.07), btnMat);
    bt.position.set(s[0], 0.1, s[2] * 0.935); consoleG.add(bt);
  });
  shadowAll(consoleG); scene.add(consoleG);

  /* ---------- vase + berries ---------- */
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var vase = new THREE.Group();
  var white = new THREE.MeshStandardMaterial({ color: 0xf3f3f0, roughness: 0.32, side: THREE.DoubleSide });
  var prof = [[0.5, 0], [0.57, 0.05], [0.72, 0.5], [0.78, 1.0], [0.62, 1.55], [0.46, 1.95], [0.5, 2.15], [0.58, 2.25],
              [0.52, 2.27], [0.4, 2.12], [0.36, 1.95], [0.5, 1.55], [0.66, 1.0], [0.6, 0.5], [0.42, 0.12]]
    .map(function (p) { return new THREE.Vector2(p[0], p[1]); });
  var shell = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), white);
  vase.add(shell);
  var floorIn = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), white);   // inside bottom
  floorIn.rotation.x = -Math.PI / 2; floorIn.position.y = 0.12; vase.add(floorIn);
  var floorOut = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40), white);   // underside
  floorOut.rotation.x = Math.PI / 2; vase.add(floorOut);
  var handle = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.055, 10, 28, Math.PI), white);
  handle.rotation.z = Math.PI / 2; handle.scale.set(1.25, 0.8, 1); handle.position.set(-0.62, 1.45, 0);
  vase.add(handle);

  var bouquet = new THREE.Group(); bouquet.position.y = 2.1;  // pivot at the vase mouth so squashing never pushes stems through the vase
  var rnd = mulberry32(7);
  var stemMat = new THREE.MeshStandardMaterial({ color: 0x7b4a26, roughness: 0.8 });
  var berries = [];
  function branch(start, dir, len, radius, twigs) {
    var side = new THREE.Vector3(rnd() - 0.5, 0, rnd() - 0.5).multiplyScalar(len * 0.12);
    var pts = [start.clone(),
      start.clone().addScaledVector(dir, len * 0.35).add(side.clone().multiplyScalar(0.4)),
      start.clone().addScaledVector(dir, len * 0.7).add(side.clone().multiplyScalar(0.8)),
      start.clone().addScaledVector(dir, len).add(side)];
    var curve = new THREE.CatmullRomCurve3(pts);
    bouquet.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, radius, 5, false), stemMat));
    for (var t = twigs ? 0.28 : 0.2; t <= 1.001; t += 0.09 + rnd() * 0.035) {
      var q = curve.getPoint(Math.min(t, 1));
      q.add(new THREE.Vector3((rnd() - 0.5) * 0.1, (rnd() - 0.5) * 0.1, (rnd() - 0.5) * 0.1));
      berries.push(q);
    }
    if (twigs) {
      for (var k = 0; k < 4; k++) {
        var base = curve.getPoint(0.4 + k * 0.14);
        var td = dir.clone().add(new THREE.Vector3(rnd() - 0.5, rnd() * 0.3, rnd() - 0.5).multiplyScalar(1.6)).normalize();
        branch(base, td, 0.5 + rnd() * 0.45, 0.012, false);
      }
    }
  }
  for (var i = 0; i < 12; i++) {
    var az = i * 2.39996 + rnd() * 0.3, tilt = 0.08 + (i % 4) * 0.07 + rnd() * 0.05, len = 2.0 + rnd() * 1.1;
    if (i < 3) { tilt *= 0.35; len = 2.9 + rnd() * 0.4; }
    var dir = new THREE.Vector3(Math.sin(tilt) * Math.cos(az), Math.cos(tilt), Math.sin(tilt) * Math.sin(az));
    branch(new THREE.Vector3(Math.cos(az) * 0.12, 0, Math.sin(az) * 0.12), dir, len, 0.022, true);
  }
  var berryMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9),
    new THREE.MeshStandardMaterial({ color: 0xd4141c, roughness: 0.25, metalness: 0.1 }), berries.length);
  var m4 = new THREE.Matrix4(), qd = new THREE.Quaternion(), sv = new THREE.Vector3();
  berries.forEach(function (p, idx) { var r = 0.04 + rnd() * 0.016; sv.set(r, r, r); m4.compose(p, qd, sv); berryMesh.setMatrixAt(idx, m4); });
  berryMesh.instanceMatrix.needsUpdate = true;
  bouquet.add(berryMesh);
  vase.add(bouquet);
  shadowAll(vase);
  vase.children.forEach(function (m) { if (m.isMesh) m.receiveShadow = false; }); // stops striped self-shadow glitch on the vase
  scene.add(vase);

  /* ---------- alarm clock ---------- */
  function faceTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 512;
    var x = c.getContext('2d');
    x.fillStyle = '#ecdc93'; x.fillRect(0, 0, 512, 512);
    x.fillStyle = '#2b2520'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 70px "Arial Black", Impact, sans-serif';
    for (var h = 1; h <= 12; h++) {
      var a = h / 12 * Math.PI * 2;
      x.save(); x.translate(256 + Math.sin(a) * 190, 256 - Math.cos(a) * 190); x.rotate(a); x.fillText(String(h), 0, 0); x.restore();
    }
    x.lineCap = 'round'; x.strokeStyle = '#2b2520';
    x.lineWidth = 22; x.beginPath(); x.moveTo(256, 256); x.lineTo(256 + Math.sin(-1.05) * 105, 256 - Math.cos(-1.05) * 105); x.stroke();
    x.lineWidth = 16; x.beginPath(); x.moveTo(256, 256); x.lineTo(256 + Math.sin(1.2) * 150, 256 - Math.cos(1.2) * 150); x.stroke();
    x.fillStyle = '#2b2520'; x.beginPath(); x.arc(256, 256, 26, 0, 7); x.fill();
    var tex = new THREE.CanvasTexture(c); tex.anisotropy = 8; return tex;
  }
  var clock = new THREE.Group();
  var brown = new THREE.MeshStandardMaterial({ color: 0x736758, roughness: 0.6 });
  var body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.8, 48).rotateX(Math.PI / 2), brown);
  body.position.y = 1.3; clock.add(body);
  var bezel = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.09, 14, 48), new THREE.MeshStandardMaterial({ color: 0x5b5043, roughness: 0.55 }));
  bezel.position.set(0, 1.3, 0.4); clock.add(bezel);
  var face = new THREE.Mesh(new THREE.CircleGeometry(0.72, 48), new THREE.MeshStandardMaterial({ map: faceTexture(), roughness: 0.7 }));
  face.position.set(0, 1.3, 0.405); clock.add(face);
  var base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.4, 0.85), new THREE.MeshStandardMaterial({ color: 0x5d5347, roughness: 0.65 }));
  base.position.y = 0.2; clock.add(base);
  var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.2, 20), brown); neck.position.y = 2.28; clock.add(neck);
  var bell = new THREE.Mesh(new THREE.SphereGeometry(0.3, 28, 18), brown); bell.scale.y = 0.62; bell.position.y = 2.45; clock.add(bell);
  shadowAll(clock); scene.add(clock);

  /* ---------- sizing ---------- */
  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the same horizontal view on tall/narrow screens
    var a0 = 16 / 9, fov0 = 30;
    camera.fov = camera.aspect >= a0 ? fov0
      : 2 * Math.atan(Math.tan(fov0 * Math.PI / 360) * a0 / camera.aspect) * 180 / Math.PI;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize); resize();

  /* ---------- chat + photo DOM ---------- */
  document.querySelectorAll('.avatar').forEach(function (el) {
    var img = new Image();
    img.alt = '';
    img.onload = function () { el.textContent = ''; el.appendChild(img); };
    img.onerror = function () { el.textContent = CONFIG.AVATAR_LETTER; };
    el.textContent = CONFIG.AVATAR_LETTER;
    img.src = CONFIG.AVATAR_SRC;
  });
  var chat = document.getElementById('chat');
  var rows = document.querySelectorAll('#chatList .chat-row');
  var rowStarts = [0.62, 0.65, 0.68, 0.74, 0.77, 0.80, 0.84, 0.88, 0.92];
  var photoPage = document.getElementById('photoPage');
  var strip = document.getElementById('edgeStrip');
  var hint = document.getElementById('scrollHint');
  var slot = document.getElementById('photoSlot');
  var imgs = [];
  // main photo + 4 ghost trails (they create the "moving fast" streaks)
  for (var g = 4; g >= 0; g--) {
    var im = document.createElement('img');
    im.src = CONFIG.PHOTO_SRCS[0]; im.alt = g === 0 ? 'our photo' : ''; im.draggable = false;
    slot.appendChild(im); imgs[g] = im;
  }
  var tapBtns = [document.getElementById('tapView')].concat([].slice.call(document.querySelectorAll('.tap-video')));
  tapBtns.forEach(function (bt, k) { bt._at = rowStarts[5 + k] + 0.025; });
  var photoOpen = false, photoQ = 0, photoOpenedAt = 0;
  var videoPage = document.getElementById('videoPage'), videoEl = document.getElementById('videoEl'), videoErr = document.getElementById('videoErr');
  CONFIG.PHOTO_SRCS.forEach(function (s) { new Image().src = s; });   // preload so the fast flip never stutters
  document.getElementById('tapView').addEventListener('click', function () { photoOpen = true; photoOpenedAt = performance.now(); });   // photos only open on tap
  photoPage.addEventListener('click', function () { photoOpen = false; });                                                             // tap anywhere to close
  function openVideo(i) {
    videoErr.textContent = '';
    videoEl.onerror = function () { videoErr.textContent = 'video not found: ' + CONFIG.VIDEO_SRCS[i]; };
    videoEl.src = CONFIG.VIDEO_SRCS[i];
    videoPage.classList.add('open');
    var pr = videoEl.play(); if (pr && pr.catch) pr.catch(function () {});
  }
  function closeVideo() { videoPage.classList.remove('open'); videoEl.pause(); }
  document.querySelectorAll('.tap-video').forEach(function (b) { b.addEventListener('click', function () { openVideo(+b.getAttribute('data-i')); }); });
  document.getElementById('videoClose').addEventListener('click', closeVideo);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeVideo(); photoOpen = false; } });

  function revealRows(p) {
    for (var i = 0; i < rows.length; i++) {
      var t = smooth(clamp((p - rowStarts[i]) / 0.025, 0, 1));
      if (rows[i].classList.contains('typing-row')) t *= 1 - smooth(clamp((p - 0.735) / 0.02, 0, 1)); // dots are replaced by the next message
      rows[i].style.opacity = t;
      rows[i].style.maxHeight = (t * (rows[i].scrollHeight + 2)) + 'px';
      rows[i].style.transform = 'translateY(' + ((1 - t) * 3) + 'vh) scale(' + (0.96 + 0.04 * t) + ')';
    }
  }
  function window01(p, a, b, c, d) { return clamp((p - a) / (b - a), 0, 1) * (1 - clamp((p - c) / (d - c), 0, 1)); }
  function backOut(t) { var s = 1.4; t -= 1; return t * t * ((s + 1) * t + s) + 1; }

  function photoPose(q) { // q 0..1 = the fast fly-in
    var e = 1 - Math.pow(1 - clamp(q, 0, 1), 4), b = backOut(clamp(q, 0, 1));
    return { x: (1 - e) * -28, y: (1 - e) * 26, s: lerp(0.12, 1, b), r: (1 - e) * -16, blur: (1 - e) * 20 };
  }

  /* ---------- main loop ---------- */
  var target = 0, cur = 0, lastNow = performance.now();
  function readScroll() {
    var r = intro.getBoundingClientRect();
    var span = intro.offsetHeight - window.innerHeight;
    target = clamp(-r.top / span, 0, 1);
  }
  window.addEventListener('scroll', readScroll, { passive: true }); readScroll(); cur = target;

  var camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min((now - lastNow) / 1000, 0.1); lastNow = now;
    cur += (target - cur) * (1 - Math.pow(0.0015, dt));
    if (Math.abs(target - cur) < 0.00005) cur = target;
    var p = cur;

    var chatOp = clamp((p - 0.60) / 0.06, 0, 1);
    chat.style.opacity = chatOp;
    hint.style.opacity = p < 0.04 ? 0.7 : 0;
    strip.style.opacity = track(K.strip, p);

    if (chatOp < 1) { // 3D only needed until the chat covers it
      consoleG.position.y = track(K.conY, p);
      consoleG.rotation.y = track(K.conRot, p);
      screenMat.color.setRGB(lerp(0, 0.949, track(K.screen, p)), lerp(0, 0.937, track(K.screen, p)), lerp(0, 0.918, track(K.screen, p)));
      vase.position.set(track(K.vaseX, p), 0, track(K.vaseZ, p));
      vase.rotation.y = track(K.vaseYaw, p);
      bouquet.scale.y = track(K.flat, p);
      bouquet.rotation.z = Math.sin(now / 1300) * 0.012; bouquet.rotation.x = Math.cos(now / 1700) * 0.01; // gentle sway
      clock.position.set(track(K.clockX, p), 0, track(K.clockZ, p));
      clock.rotation.y = track(K.clockYaw, p);
      camera.position.set(track(K.camX, p), track(K.camY, p), track(K.camZ, p));
      camera.up.set(0, track(K.upY, p), track(K.upZ, p)).normalize();
      camera.lookAt(track(K.lookX, p), track(K.lookY, p), track(K.lookZ, p));
      renderer.render(scene, camera);
    }

    // frames 4-5: one continuous chat
    revealRows(p);
    var anyOpen = photoOpen || videoPage.classList.contains('open');
    tapBtns.forEach(function (bt) { bt.style.pointerEvents = (p > bt._at && !anyOpen) ? 'auto' : 'none'; });

    // frame 6: photo opens ONLY when "tap to view" is tapped (not by scrolling)
    if (p < 0.78) { photoOpen = false; closeVideo(); }
    photoQ = clamp(photoQ + (photoOpen ? 1 : -1.6) * dt / 0.55, 0, 1);
    var q = photoQ;
    photoPage.style.opacity = clamp(q * 6, 0, 1);
    photoPage.style.pointerEvents = q > 0.05 && photoOpen ? 'auto' : 'none';
    var settle = smooth(clamp((q - 0.7) / 0.3, 0, 1));
    var idx = 0;
    var nP = CONFIG.PHOTO_SRCS.length;
    if (nP > 1 && q > 0) {
      idx = q < 0.7 ? Math.floor(now / 70) % nP                                   // fast flip while flying in
                    : Math.floor((now - photoOpenedAt) / 1500) % nP;               // then a photo every 1.5s
    }
    for (var g = 0; g < imgs.length; g++) {
      var pose = photoPose(q - g * 0.045);
      var jx = 0, jy = 0;
      if (g === 0) { jx = (Math.sin(now / 31) + Math.sin(now / 17) * 0.6) * 0.18 * settle; jy = (Math.cos(now / 27) + Math.sin(now / 13) * 0.6) * 0.18 * settle; }
      var op = g === 0 ? 1 : (0.34 / g) * (1 - settle);
      var src = CONFIG.PHOTO_SRCS[idx];
      if (imgs[g].getAttribute('src') !== src) imgs[g].src = src;
      imgs[g].style.opacity = q <= 0 ? 0 : op;
      imgs[g].style.filter = 'blur(' + (pose.blur + (g ? 3 : 0)) + 'px)';
      imgs[g].style.transform = 'translate(' + (pose.x + jx) + 'vw,' + (pose.y + jy) + 'vh) rotate(' + pose.r + 'deg) scale(' + (pose.s * (1 + 0.02 * q)) + ')';
    }
  }
  requestAnimationFrame(frame);
})();

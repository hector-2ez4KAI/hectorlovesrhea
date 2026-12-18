/* Scroll-driven 3D intro. Needs three.js r128 (loaded in index.html). */
(function () {
  'use strict';

  /* ================== EDIT THESE PATHS ================== */
  var CONFIG = {
    // Photos shown in frame 6.
    PHOTO_SRCS: [
      '0f224431-f9a5-41b5-abb0-27132edc1f11.jpg','6c1daf34-321d-4bf0-a410-dde4263d94c5.jpg','3f84a05b-de62-4062-a367-8fa246b4ad11.jpg','3ff11f7c-0c5c-47a9-8310-5efb6bdd7a19.jpg','36bd5987-c54d-43d1-8105-ca2b3085b028.jpg','36bfad42-bf64-48f6-8dc8-583f99fc77a5.jpg',
      '274d8c3a-7d25-4240-aeac-4e1a84e19bdc.jpg','b7ad3eb5-482a-4e15-b355-7270559eee3d.jpg','cb41f7ce-8643-4f63-9dac-08803d1bfc1c.jpg','d4cb331a-daac-4278-bfff-05e30f152e37.jpg','ea9f146b-a7f0-40bf-a0a1-ad2ddd862529.jpg','IMG_20260205_212539_111.jpg'
    ],
    // The .mp4 files are in the project root, in chat-button order.
    VIDEO_SRCS: [
      'video1.mp4',
      'video2.mp4',
      'video3.mp4'
    ],
    // The source MP4s are silent; these tracks are synchronized during playback.
    VIDEO_AUDIO_SRCS: [
      'video1.mp3',
      'video2.mp3',
      'video3.mp3'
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
    camY: T([12, 12, 9, 9, 9, 9, 9]),
    camZ: T([18.5, 18.5, 12, 12, 12, 12, 12]),
    lookX: T([0.3, 0.3, 0, 0, 0, 0, 0]),
    lookY: T([1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5]),
    lookZ: T([-2, -2, -2, -2, -2, -2, -2]),
    upY: T([1, 1, 1, 1, 1, 1, 1]),
    upZ: T([0, 0, 0, 0, 0, 0, 0])
  };

  /* ---------- renderer / scene ---------- */
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  var scene = new THREE.Scene();
  scene.background = new THREE.Color('#f2efea');
  var camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 200);

  // Keep the plain backdrop behind the chat.
  var wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), new THREE.MeshBasicMaterial({ color: 0xf2efea }));
  wall.position.set(0, 25, -5); scene.add(wall);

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
  var rowStarts = [0.62, 0.65, 0.74, 0.77, 0.80, 0.84, 0.88, 0.92];
  var rowStartedAt = [];
  for (var r = 0; r < rows.length; r++) rowStartedAt[r] = null;
  document.querySelectorAll('#chatList .bubble').forEach(function (bubble) {
    var message = document.createElement('span');
    message.className = 'chat-message';
    message.textContent = bubble.textContent;

    var loading = document.createElement('span');
    loading.className = 'chat-loading';
    loading.setAttribute('aria-hidden', 'true');
    for (var d = 0; d < 3; d++) {
      var dot = document.createElement('i');
      dot.className = 'chat-loading-dot';
      loading.appendChild(dot);
    }

    bubble.textContent = '';
    bubble.appendChild(loading);
    bubble.appendChild(message);
  });
  var photoPage = document.getElementById('photoPage');
  var hint = document.getElementById('scrollHint');
  var scrollProgress = document.getElementById('scrollProgress');
  var scrollProgressFill = document.getElementById('scrollProgressFill');
  var slot = document.getElementById('photoSlot');
  var prefersReducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var photoImage = document.createElement('img');
  photoImage.alt = 'our photo'; photoImage.draggable = false;
  slot.appendChild(photoImage);
  var tapBtns = [document.getElementById('tapView')].concat([].slice.call(document.querySelectorAll('.tap-video')));
  tapBtns.forEach(function (bt, k) { bt._at = rowStarts[4 + k] + 0.025; });
  var photoOpen = false, photoIndex = 0, photoNextAt = 0, photoTrigger = null, videoTrigger = null;
  var videoPage = document.getElementById('videoPage'), videoEl = document.getElementById('videoEl'), videoErr = document.getElementById('videoErr');
  var videoSound = document.getElementById('videoSound');
  var videoSoundPlayPending = false;
  var videoSoundSyncTolerance = 0.08;
  var backgroundMusic = document.getElementById('backgroundMusic');
  var musicStartPending = false;
  var musicStarted = false;
  var musicStartSeconds = 6;
  var musicVolumeFrame = null;
  backgroundMusic.volume = 1;
  function fadeBackgroundMusicTo(targetVolume) {
    if (musicVolumeFrame !== null) cancelAnimationFrame(musicVolumeFrame);
    var startVolume = backgroundMusic.volume;
    var startTime = performance.now();
    var duration = 700;
    function updateVolume(now) {
      var progress = clamp((now - startTime) / duration, 0, 1);
      var eased = smooth(progress);
      backgroundMusic.volume = startVolume + (targetVolume - startVolume) * eased;
      if (progress < 1) {
        musicVolumeFrame = requestAnimationFrame(updateVolume);
      } else {
        musicVolumeFrame = null;
      }
    }
    musicVolumeFrame = requestAnimationFrame(updateVolume);
  }
  backgroundMusic.addEventListener('ended', function () {
    backgroundMusic.currentTime = musicStartSeconds;
    var playRequest = backgroundMusic.play();
    if (playRequest && playRequest.catch) {
      playRequest.catch(function (error) {
        console.error('Background music could not resume after looping', error);
      });
    }
  });
  function startBackgroundMusic() {
    if (musicStarted || musicStartPending) return;
    if (!backgroundMusic.paused) {
      musicStarted = true;
      return;
    }
    if (backgroundMusic.readyState < 1) {
      musicStartPending = true;
      backgroundMusic.addEventListener('loadedmetadata', function () {
        musicStartPending = false;
        startBackgroundMusic();
      }, { once: true });
      return;
    }
    if (backgroundMusic.currentTime < musicStartSeconds) backgroundMusic.currentTime = musicStartSeconds;
    backgroundMusic.volume = videoPage.classList.contains('open') ? 0 : 1;
    musicStartPending = true;
    var playRequest = backgroundMusic.play();
    if (playRequest && playRequest.then) {
      playRequest.then(function () {
        musicStarted = true;
        musicStartPending = false;
      }, function (error) {
        musicStartPending = false;
        if (error.name !== 'NotAllowedError') console.error('Background music could not play', error);
      });
    } else {
      musicStarted = true;
      musicStartPending = false;
    }
  }
  window.addEventListener('scroll', startBackgroundMusic, { passive: true });
  window.addEventListener('pointerdown', function (event) {
    if (event.target.closest && event.target.closest('.tap-video')) return;
    startBackgroundMusic();
  }, { passive: true });
  window.addEventListener('keydown', startBackgroundMusic);
  function showPhoto(index) {
    var count = CONFIG.PHOTO_SRCS.length;
    if (!count) return;
    photoIndex = (index + count) % count;
    var photoSrc = CONFIG.PHOTO_SRCS[photoIndex];
    if (photoImage.getAttribute('src') !== photoSrc) photoImage.src = photoSrc;
    photoNextAt = performance.now() + 1500;
  }
  function openPhoto() {
    photoTrigger = document.activeElement;
    photoOpen = true;
    photoPage.removeAttribute('inert');
    photoPage.setAttribute('aria-hidden', 'false');
    showPhoto(0);
    photoPage.classList.add('open');
    document.getElementById('photoClose').focus();
  }
  function closePhoto() {
    if (!photoOpen) return;
    photoOpen = false;
    photoPage.classList.remove('open');
    photoPage.setAttribute('inert', '');
    photoPage.setAttribute('aria-hidden', 'true');
    var trigger = photoTrigger;
    photoTrigger = null;
    if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
  }
  document.getElementById('tapView').addEventListener('click', openPhoto);
  document.getElementById('photoClose').addEventListener('click', closePhoto);
  document.getElementById('previousPhoto').addEventListener('click', function () { showPhoto(photoIndex - 1); });
  document.getElementById('nextPhoto').addEventListener('click', function () { showPhoto(photoIndex + 1); });
  function startVideoSound() {
    if (!videoPage.classList.contains('open') || videoEl.paused || videoEl.seeking || videoEl.readyState < 3) return;
    videoSound.volume = videoEl.volume;
    videoSound.muted = videoEl.muted;
    videoSound.playbackRate = videoEl.playbackRate;
    if (videoSound.readyState >= 1 && Math.abs(videoSound.currentTime - videoEl.currentTime) > videoSoundSyncTolerance) {
      videoSound.currentTime = videoEl.currentTime;
    }
    if (!videoSound.paused || videoSoundPlayPending) return;
    var playRequest = videoSound.play();
    if (playRequest && playRequest.then) {
      videoSoundPlayPending = true;
      playRequest.then(function () {
        videoSoundPlayPending = false;
      }, function (error) {
        videoSoundPlayPending = false;
        if (error.name !== 'AbortError' && videoPage.classList.contains('open')) {
          videoErr.textContent = 'video audio playback failed: ' + error.message;
          console.error('Video audio could not play', error);
        }
      });
    } else {
      videoSoundPlayPending = false;
    }
  }
  function syncVideoSound() {
    if (!videoPage.classList.contains('open')) return;
    videoSound.volume = videoEl.volume;
    videoSound.muted = videoEl.muted;
    videoSound.playbackRate = videoEl.playbackRate;
    if (videoEl.paused || videoEl.seeking) {
      videoSound.pause();
      return;
    }
    if (videoSound.readyState >= 1 && Math.abs(videoSound.currentTime - videoEl.currentTime) > videoSoundSyncTolerance) {
      videoSound.currentTime = videoEl.currentTime;
    }
    startVideoSound();
  }
  videoEl.addEventListener('playing', startVideoSound);
  videoEl.addEventListener('canplay', startVideoSound);
  videoEl.addEventListener('seeked', startVideoSound);
  videoEl.addEventListener('timeupdate', syncVideoSound);
  videoEl.addEventListener('waiting', function () { videoSound.pause(); });
  videoEl.addEventListener('seeking', function () { videoSound.pause(); });
  videoEl.addEventListener('pause', function () { videoSound.pause(); });
  videoEl.addEventListener('ended', function () { videoSound.pause(); });
  videoEl.addEventListener('volumechange', syncVideoSound);
  videoEl.addEventListener('ratechange', syncVideoSound);
  videoSound.addEventListener('loadedmetadata', startVideoSound);
  function openVideo(i) {
    videoTrigger = document.activeElement;
    videoErr.textContent = '';
    videoEl.onerror = function () { videoErr.textContent = 'video not found: ' + CONFIG.VIDEO_SRCS[i]; };
    videoSound.onerror = function () { videoErr.textContent = 'video audio not found: ' + CONFIG.VIDEO_AUDIO_SRCS[i]; };
    videoEl.removeAttribute('muted');
    videoEl.defaultMuted = false;
    videoEl.muted = false;
    videoEl.volume = 1;
    videoSound.pause();
    videoSound.src = CONFIG.VIDEO_AUDIO_SRCS[i];
    videoSound.currentTime = 0;
    videoSound.volume = videoEl.volume;
    videoSound.muted = videoEl.muted;
    videoSound.playbackRate = videoEl.playbackRate;
    videoSoundPlayPending = false;
    fadeBackgroundMusicTo(0);
    videoEl.src = CONFIG.VIDEO_SRCS[i];
    var requestedVideoSrc = videoEl.src;
    videoPage.removeAttribute('inert');
    videoPage.setAttribute('aria-hidden', 'false');
    videoPage.classList.add('open');
    document.getElementById('videoClose').focus();
    var pr = videoEl.play();
    if (pr && pr.catch) {
      pr.catch(function (error) {
        if (videoPage.classList.contains('open') && videoEl.src === requestedVideoSrc) {
          videoErr.textContent = 'video playback failed: ' + error.message;
        }
      });
    }
    startBackgroundMusic();
  }
  function closeVideo() {
    var wasOpen = videoPage.classList.contains('open');
    if (!wasOpen) return;
    videoPage.classList.remove('open');
    videoPage.setAttribute('inert', '');
    videoPage.setAttribute('aria-hidden', 'true');
    if (!videoEl.paused) videoEl.pause();
    videoSound.pause();
    videoSound.currentTime = 0;
    fadeBackgroundMusicTo(1);
    var trigger = videoTrigger;
    videoTrigger = null;
    if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
  }
  document.querySelectorAll('.tap-video').forEach(function (b) { b.addEventListener('click', function () { openVideo(+b.getAttribute('data-i')); }); });
  document.getElementById('videoClose').addEventListener('click', closeVideo);
  function trapViewerFocus(viewer, event) {
    var focusable = viewer.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])');
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !viewer.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !viewer.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeVideo();
      closePhoto();
      return;
    }
    if (e.key !== 'Tab') return;
    if (photoOpen) trapViewerFocus(photoPage, e);
    else if (videoPage.classList.contains('open')) trapViewerFocus(videoPage, e);
  });

  function revealRows(p, now) {
    for (var i = 0; i < rows.length; i++) {
      var t = smooth(clamp((p - rowStarts[i]) / 0.025, 0, 1));
      if (p <= rowStarts[i]) {
        rowStartedAt[i] = null;
        rows[i].classList.remove('message-ready');
      } else {
        if (rowStartedAt[i] === null) rowStartedAt[i] = now;
        rows[i].classList.toggle('message-ready', now - rowStartedAt[i] >= 450);
      }
      rows[i].style.opacity = t;
      rows[i].style.maxHeight = (t * (rows[i].scrollHeight + 2)) + 'px';
      rows[i].style.transform = 'translateY(' + ((1 - t) * 3) + 'vh) scale(' + (0.96 + 0.04 * t) + ')';
    }
  }
  /* ---------- main loop ---------- */
  var target = 0, cur = 0, lastNow = performance.now();
  function readScroll() {
    var r = intro.getBoundingClientRect();
    var span = intro.offsetHeight - window.innerHeight;
    target = clamp(-r.top / span, 0, 1);
  }
  window.addEventListener('scroll', readScroll, { passive: true }); readScroll(); cur = target;

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min((now - lastNow) / 1000, 0.1); lastNow = now;
    if (prefersReducedMotion) cur = target;
    else {
      cur += (target - cur) * (1 - Math.pow(0.0015, dt));
      if (Math.abs(target - cur) < 0.00005) cur = target;
    }
    var p = cur;
    scrollProgressFill.style.transform = 'scaleX(' + p + ')';

    var chatOp = clamp((p - 0.60) / 0.06, 0, 1);
    chat.style.opacity = chatOp;
    hint.style.opacity = p < 0.04 ? 0.7 : 0;
    if (chatOp < 1) { // 3D only needed until the chat covers it
      camera.position.set(track(K.camX, p), track(K.camY, p), track(K.camZ, p));
      camera.up.set(0, track(K.upY, p), track(K.upZ, p)).normalize();
      camera.lookAt(track(K.lookX, p), track(K.lookY, p), track(K.lookZ, p));
      renderer.render(scene, camera);
    }

    // frames 4-5: one continuous chat
    revealRows(p, now);
    // Photos open directly; the close button dismisses the viewer without scrolling.
    if (p < 0.78) { closePhoto(); closeVideo(); }
    var anyOpen = photoOpen || videoPage.classList.contains('open');
    scrollProgress.classList.toggle('viewer-open', anyOpen);
    tapBtns.forEach(function (bt, k) {
      bt.style.pointerEvents = (p > bt._at && rows[4 + k].classList.contains('message-ready') && !anyOpen) ? 'auto' : 'none';
    });

    var nP = CONFIG.PHOTO_SRCS.length;
    if (photoOpen && nP > 0 && !prefersReducedMotion && now >= photoNextAt) showPhoto(photoIndex + 1);
  }
  requestAnimationFrame(frame);
})();

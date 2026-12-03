// ChessQueen – echte 3D-Ansicht mit three.js: gedrechselte Figuren, Holzbrett, animierte Züge
window.Board3D = (function () {
  'use strict';
  const FILES = 'abcdefgh';
  const ANIM_MS = 420;   // Dauer einer Zug-Animation
  const FRAME = 0.6;     // Rahmenbreite in Feldern
  const SIZE = 8 + 2 * FRAME;

  let renderer, scene, camera, container, onTap;
  let boardMesh, boardTexKey = '';
  let pieceMeshes = {};          // Feld -> {mesh, code}
  let markGroup;                 // Markierungen (Auswahl, Hinweis, Gegenzug …)
  let pulsing = [];              // pulsierende Markierungen
  let anims = [];                // laufende Animationen
  let looping = false, flippedNow = null;
  const templates = {};          // Figurenvorlagen je Code (z. B. "wq")

  /* ---------- Koordinaten-Umrechnung ---------- */
  // Feld "e4" -> Position auf dem Brett (x,z); Reihe 8 liegt hinten (negatives z)
  function sqPos(sq) {
    const f = FILES.indexOf(sq[0]), r = +sq[1];
    return new THREE.Vector3(f - 3.5, 0, 4.5 - r);
  }

  /* ---------- Initialisierung ---------- */
  function init(el, tapHandler) {
    container = el;
    onTap = tapHandler;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100); // kleiner Öffnungswinkel = wenig Verzerrung

    // Licht: weiches Umgebungslicht + Hauptlicht mit Schatten
    scene.add(new THREE.HemisphereLight(0xfff4e0, 0x2a1a10, 0.5));
    const sun = new THREE.DirectionalLight(0xfff2dd, 1.05);
    sun.position.set(-4, 12, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
    sun.shadow.bias = -0.0015;
    scene.add(sun);

    // Brett (Kasten); Oberseite bekommt eine gezeichnete Textur
    const side = new THREE.MeshStandardMaterial({ color: 0x4a2410, roughness: 0.6 });
    boardMesh = new THREE.Mesh(new THREE.BoxGeometry(SIZE, 0.4, SIZE), [side, side, side, side, side, side]);
    boardMesh.position.y = -0.2;
    boardMesh.receiveShadow = true;
    scene.add(boardMesh);

    markGroup = new THREE.Group();
    scene.add(markGroup);

    buildTemplates();

    // Tippen: Strahl von der Kamera auf die Brettebene (y = 0)
    renderer.domElement.addEventListener('click', e => {
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, camera);
      // 1) Figur direkt getroffen? Dann zählt ihr Feld (auch wenn die Figur ins Nachbarfeld ragt)
      const meshes = Object.keys(pieceMeshes).map(sq => pieceMeshes[sq].mesh);
      const hits = ray.intersectObjects(meshes, true);
      if (hits.length) {
        let o = hits[0].object;
        while (o.parent && meshes.indexOf(o) < 0) o = o.parent;
        const sq = Object.keys(pieceMeshes).find(k => pieceMeshes[k].mesh === o);
        if (sq) return onTap(sq);
      }
      // 2) sonst: Schnittpunkt mit der Brettebene (y = 0)
      const hit = new THREE.Vector3();
      if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) return;
      const f = Math.floor(hit.x + 4), r = 8 - Math.floor(hit.z + 4);
      if (f >= 0 && f < 8 && r >= 1 && r <= 8) onTap(FILES[f] + r);
    });
  }

  /* ---------- Figuren modellieren (Drechselprofile) ---------- */
  function lathe(points, mat) {
    const g = new THREE.LatheGeometry(points.map(p => new THREE.Vector2(p[0], p[1])), 28);
    return new THREE.Mesh(g, mat);
  }
  function sphere(r, y, mat, sy) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);
    m.position.y = y;
    if (sy) m.scale.y = sy;
    return m;
  }
  // gemeinsamer Fuß aller Figuren
  const BASE = [[0, 0], [0.36, 0], [0.37, 0.04], [0.36, 0.08], [0.31, 0.1], [0.32, 0.13], [0.27, 0.16]];

  function makePiece(type, mat) {
    const g = new THREE.Group();
    switch (type) {
      case 'p':
        g.add(lathe(BASE.concat([[0.2, 0.22], [0.14, 0.4], [0.12, 0.48], [0.2, 0.5], [0.2, 0.53], [0.1, 0.56], [0, 0.56]]), mat));
        g.add(sphere(0.155, 0.68, mat));
        break;
      case 'r':
        g.add(lathe(BASE.concat([[0.25, 0.22], [0.21, 0.3], [0.2, 0.66], [0.25, 0.68], [0.27, 0.72], [0.27, 0.86], [0.19, 0.86], [0.19, 0.8], [0, 0.8]]), mat));
        // Zinnen
        for (let i = 0; i < 6; i++) {
          const z = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.08), mat);
          const a = (i / 6) * Math.PI * 2;
          z.position.set(Math.cos(a) * 0.23, 0.9, Math.sin(a) * 0.23);
          z.rotation.y = -a;
          g.add(z);
        }
        break;
      case 'b':
        g.add(lathe(BASE.concat([[0.2, 0.22], [0.13, 0.45], [0.11, 0.62], [0.2, 0.64], [0.2, 0.67], [0.09, 0.7], [0, 0.7]]), mat));
        g.add(sphere(0.15, 0.84, mat, 1.45));
        g.add(sphere(0.05, 1.08, mat));
        break;
      case 'q':
        g.add(lathe(BASE.concat([[0.22, 0.22], [0.14, 0.5], [0.12, 0.72], [0.22, 0.75], [0.22, 0.79], [0.13, 0.82], [0.16, 0.9], [0.24, 1.04], [0.18, 1.06], [0.12, 1.02], [0, 1.02]]), mat));
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const s = sphere(0.04, 1.07, mat);
          s.position.x = Math.cos(a) * 0.21; s.position.z = Math.sin(a) * 0.21;
          g.add(s);
        }
        g.add(sphere(0.07, 1.12, mat));
        break;
      case 'k':
        g.add(lathe(BASE.concat([[0.22, 0.22], [0.15, 0.5], [0.13, 0.78], [0.23, 0.8], [0.23, 0.84], [0.14, 0.87], [0.2, 1.06], [0.14, 1.12], [0, 1.13]]), mat));
        const v = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.07), mat); v.position.y = 1.24; g.add(v);
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.07), mat); h.position.y = 1.27; g.add(h);
        break;
      case 'n':
        makeKnight(g, mat);
        break;
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.scale.setScalar(1.12);
    return g;
  }

  // Springer: geformter Pferdekopf mit Verjüngung, Mähne, Ohren, Augen und Nüstern
  const DETAIL = new THREE.MeshStandardMaterial({ color: 0x0b0806, roughness: 0.3 });
  function makeKnight(g, mat) {
    g.add(lathe(BASE.concat([[0.25, 0.2], [0.24, 0.26], [0.2, 0.29], [0, 0.29]]), mat));
    const s = new THREE.Shape();
    s.moveTo(0.24, 0.28);
    s.bezierCurveTo(0.3, 0.45, 0.28, 0.62, 0.2, 0.76);       // Nacken hinten
    s.bezierCurveTo(0.15, 0.86, 0.12, 0.93, 0.06, 0.99);     // Genick
    s.lineTo(-0.02, 1.0);
    s.bezierCurveTo(-0.1, 0.98, -0.17, 0.9, -0.22, 0.82);    // Stirn
    s.bezierCurveTo(-0.27, 0.75, -0.32, 0.7, -0.33, 0.65);   // Nasenrücken
    s.bezierCurveTo(-0.34, 0.6, -0.3, 0.57, -0.25, 0.57);    // Maul
    s.lineTo(-0.2, 0.59);                                    // Maulspalte
    s.bezierCurveTo(-0.15, 0.58, -0.1, 0.56, -0.06, 0.6);    // Unterkiefer
    s.bezierCurveTo(-0.02, 0.54, -0.06, 0.46, -0.14, 0.4);   // Kehle
    s.bezierCurveTo(-0.2, 0.36, -0.24, 0.32, -0.24, 0.28);   // Brust
    s.lineTo(0.24, 0.28);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 5, curveSegments: 18 });
    geo.translate(0, 0, -0.08);
    // Verjüngung: Maul schmaler als Nacken, Stirn etwas schmaler
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const fx = 0.55 + 0.45 * Math.min(1, Math.max(0, (x + 0.32) / 0.5));
      const fy = y > 0.85 ? 1 - (y - 0.85) * 1.3 : 1;
      pos.setZ(i, pos.getZ(i) * fx * fy);
    }
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mat));
    // Mähne als Kamm entlang des Nackens
    [[0.29, 0.48], [0.29, 0.58], [0.27, 0.67], [0.23, 0.76], [0.18, 0.84], [0.13, 0.91], [0.08, 0.97]].forEach(([x, y]) => {
      const m = sphere(0.05, y, mat);
      m.position.x = x; m.scale.set(1, 1.2, 0.7);
      g.add(m);
    });
    // Ohren
    [-1, 1].forEach(side => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.13, 10), mat);
      ear.position.set(0.03, 1.05, side * 0.045);
      ear.rotation.z = -0.25;
      g.add(ear);
      // Augen und Nüstern auf beiden Seiten
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), DETAIL);
      eye.position.set(-0.1, 0.86, side * 0.105);
      g.add(eye);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), DETAIL);
      nose.position.set(-0.3, 0.64, side * 0.075);
      g.add(nose);
    });
  }

  // Figurenfarben (Standard: helles und dunkles Holz); eigene Farben aus den Einstellungen
  const DEF_W = '#ecd8b6', DEF_B = '#4a3a30';
  let matW, matB, pieceColorKey = '';
  function setPieceColors(w, b) {
    const key = w + b;
    if (key === pieceColorKey) return;
    pieceColorKey = key;
    matW.color.set(w).convertSRGBToLinear();
    matB.color.set(b).convertSRGBToLinear();
  }

  function buildTemplates() {
    // helles Holz (Buchsbaum) und dunkles Holz (Ebenholz)
    const white = matW = new THREE.MeshStandardMaterial({ roughness: 0.5 });
    const black = matB = new THREE.MeshStandardMaterial({ roughness: 0.45 });
    setPieceColors(DEF_W, DEF_B);
    'pnbrqk'.split('').forEach(t => {
      templates['w' + t] = makePiece(t, white);
      templates['b' + t] = makePiece(t, black);
    });
  }

  /* ---------- Brett-Textur (Felder, Holzrahmen, Koordinaten) ---------- */
  function boardTexture(colors, flipped) {
    const px = 1024, u = px / SIZE, c = document.createElement('canvas');
    c.width = c.height = px;
    const ctx = c.getContext('2d');
    // Rahmen in Holzoptik
    ctx.fillStyle = colors.frame; ctx.fillRect(0, 0, px, px);
    grain(ctx, 0, 0, px, px, 0.08);
    const o = FRAME * u;
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      ctx.fillStyle = (r + f) % 2 === 0 ? colors.light : colors.dark;
      ctx.fillRect(o + f * u, o + r * u, u + 0.5, u + 0.5);
      grain(ctx, o + f * u, o + r * u, u, u, 0.05);
    }
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 3; ctx.strokeRect(o, o, 8 * u, 8 * u);
    // Koordinaten (bei Schwarz um 180° gedreht, damit sie lesbar sind)
    ctx.fillStyle = '#F2DFC0'; ctx.font = Math.round(u * 0.36) + 'px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const label = (txt, x, y) => {
      ctx.save(); ctx.translate(x, y); if (flipped) ctx.rotate(Math.PI); ctx.fillText(txt, 0, 0); ctx.restore();
    };
    for (let i = 0; i < 8; i++) {
      label(FILES[i], o + (i + 0.5) * u, o / 2); label(FILES[i], o + (i + 0.5) * u, px - o / 2);
      label(String(8 - i), o / 2, o + (i + 0.5) * u); label(String(8 - i), px - o / 2, o + (i + 0.5) * u);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }
  // feine Maserung als Linien
  function grain(ctx, x, y, w, h, alpha) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    for (let i = 0; i < w; i += 3 + Math.random() * 5) {
      ctx.strokeStyle = 'rgba(0,0,0,' + (Math.random() * alpha) + ')';
      ctx.lineWidth = 1 + Math.random() * 1.5;
      ctx.beginPath(); ctx.moveTo(x + i, y); ctx.bezierCurveTo(x + i + 4, y + h / 3, x + i - 4, y + h * 2 / 3, x + i + 2, y + h); ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- Markierungen ---------- */
  const MARK = {
    sel: { color: 0x15803d, op: 0.7 }, last: { color: 0xca8a04, op: 0.3 },
    'ai-from': { color: 0xf59e0b, op: 0.6, pulse: true }, 'ai-to': { color: 0xf59e0b, op: 0.9, pulse: true },
    hint: { color: 0x84cc16, op: 0.95, pulse: true }, book: { color: 0x0ea5e9, op: 0.75 }, check: { color: 0xef4444, op: 0.75 }
  };
  function addMarks(marks, legal, game) {
    markGroup.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
    markGroup.clear();
    pulsing = [];
    const add = (geo, color, op, pos, pulse) => {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false });
      const m = new THREE.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(pos.x, 0.004 + markGroup.children.length * 0.0005, pos.z);
      markGroup.add(m);
      if (pulse) pulsing.push({ mat, op });
    };
    Object.keys(marks).forEach(sq => marks[sq].forEach(cls => {
      const d = MARK[cls];
      if (d) add(new THREE.PlaneGeometry(1, 1), d.color, d.op, sqPos(sq), d.pulse);
    }));
    legal.forEach(sq => {
      const occupied = !!game.get(sq);
      add(occupied ? new THREE.RingGeometry(0.4, 0.48, 32) : new THREE.CircleGeometry(0.15, 24), 0x14532d, 0.6, sqPos(sq));
    });
  }

  /* ---------- Figuren abgleichen + Züge animieren ---------- */
  function syncPieces(game) {
    const want = {};
    const b = game.board();
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (p) want[FILES[c] + (8 - r)] = p.color + p.type;
    }
    const keep = {}, newList = [], oldList = [];
    Object.keys(want).forEach(sq => {
      const old = pieceMeshes[sq];
      if (old && old.code === want[sq]) keep[sq] = old; else newList.push(sq);
    });
    Object.keys(pieceMeshes).forEach(sq => { if (!keep[sq]) oldList.push(sq); });
    // Viele Änderungen (neue Partie) -> ohne Animation neu aufbauen
    const animate = newList.length <= 4 && Object.keys(pieceMeshes).length > 0;
    const next = Object.assign({}, keep);
    const now = performance.now();

    newList.forEach(sq => {
      const code = want[sq];
      // passende Figur, die ihr Feld verlassen hat (nächstgelegene)
      let bestI = -1, bestD = 99;
      oldList.forEach((o, i) => {
        if (pieceMeshes[o].code !== code) return;
        const d = sqPos(o).distanceTo(sqPos(sq));
        if (d < bestD) { bestD = d; bestI = i; }
      });
      if (bestI >= 0 && animate) {
        const from = oldList.splice(bestI, 1)[0];
        const item = pieceMeshes[from];
        const a = { mesh: item.mesh, from: sqPos(from), to: sqPos(sq), t0: now, type: 'move', dur: ANIM_MS };
        if (code[1] === 'n') {
          // Springer: echter Sprung mit Neigung in Sprungrichtung
          const d = a.to.clone().sub(a.from).normalize();
          Object.assign(a, { knight: true, dur: 650, axis: new THREE.Vector3(d.z, 0, -d.x), baseQ: item.mesh.quaternion.clone() });
        }
        anims.push(a);
        next[sq] = item;
      } else {
        const mesh = templates[code].clone();
        mesh.position.copy(sqPos(sq));
        // Springer schauen zur Seite, damit die Silhouette sichtbar ist
        if (code[1] === 'n') mesh.rotation.y = code[0] === 'w' ? 0.45 : Math.PI + 0.45;
        if (animate) { mesh.scale.setScalar(0.01); anims.push({ mesh, t0: now + ANIM_MS * 0.6, type: 'grow' }); }
        scene.add(mesh);
        next[sq] = { mesh, code };
      }
    });
    // geschlagene Figuren ausblenden
    oldList.forEach(sq => {
      const m = pieceMeshes[sq].mesh;
      if (animate) anims.push({ mesh: m, t0: now + ANIM_MS * 0.5, type: 'shrink' });
      else scene.remove(m);
    });
    pieceMeshes = next;
  }

  /* ---------- Kamera & Größe ---------- */
  // Kamera fast senkrecht von oben (leicht geneigt, damit die Figuren plastisch bleiben):
  // so ist die Partie leicht zu überblicken und jedes Feld gut antippbar.
  const TILT = 0.30;   // Neigung in Radiant (≈ 17°)
  function layout(flipped) {
    const w = container.clientWidth || 360, h = w;   // quadratisch wie das 2D-Brett
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) { renderer.setSize(w, h); camera.aspect = 1; camera.updateProjectionMatrix(); }
    if (flippedNow !== flipped) {
      flippedNow = flipped;
      const s = flipped ? -1 : 1;
      // Abstand so wählen, dass das ganze Brett samt Rahmen ins Bild passt
      const dist = (SIZE / 2 + 0.35) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      camera.position.set(0, Math.cos(TILT) * dist, Math.sin(TILT) * dist * s);
      camera.lookAt(0, 0, 0.12 * s);
    }
  }

  /* ---------- Zeichnen ---------- */
  function render(opts) {
    const { game, flipped, marks = {}, legal = [] } = opts;
    layout(flipped);
    // Themenfarben aus CSS übernehmen
    const st = getComputedStyle(container.parentElement);
    const colors = {
      light: st.getPropertyValue('--light').trim() || '#E9C48F',
      dark: st.getPropertyValue('--dark').trim() || '#7A3E1D',
      frame: (st.getPropertyValue('--frame3d') || st.getPropertyValue('--frame')).trim() || '#5C2E14'
    };
    const key = JSON.stringify(colors) + flipped;
    if (key !== boardTexKey) {
      boardTexKey = key;
      const top = boardMesh.material[2];
      if (top.map) top.map.dispose();
      boardMesh.material[2] = new THREE.MeshStandardMaterial({ map: boardTexture(colors, flipped), roughness: 0.55 });
      boardMesh.material[0].color.set(colors.frame).multiplyScalar(0.7);
    }
    setPieceColors(st.getPropertyValue('--pw').trim() || DEF_W, st.getPropertyValue('--pb').trim() || DEF_B);
    syncPieces(game);
    addMarks(marks, legal, game);
    startLoop();
  }

  // Render-Schleife läuft nur, solange animiert wird oder Markierungen pulsieren
  function startLoop() {
    if (looping) return;
    looping = true;
    requestAnimationFrame(tick);
  }
  function tick(now) {
    const later = [];
    anims = anims.filter(a => {
      const t = Math.min(1, Math.max(0, (now - a.t0) / (a.dur || ANIM_MS)));
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // weiche Bewegung
      if (a.type === 'move') {
        a.mesh.position.lerpVectors(a.from, a.to, e);
        if (a.knight) {
          const tj = t; // linearer Verlauf = natürliche Sprungparabel
          a.mesh.position.lerpVectors(a.from, a.to, tj);
          a.mesh.position.y = 4 * 1.4 * tj * (1 - tj);        // hoher Bogen
          const tilt = Math.sin(Math.PI * 2 * tj) * 0.4;      // Absprung vorneigen, Landung zurück
          a.mesh.quaternion.copy(a.baseQ).premultiply(new THREE.Quaternion().setFromAxisAngle(a.axis, tilt));
          if (t >= 1) later.push({ mesh: a.mesh, t0: now, type: 'land', dur: 220 });
        } else {
          a.mesh.position.y = Math.sin(Math.PI * e) * 0.25;  // andere Figuren gleiten mit leichtem Anheben
        }
      } else if (a.type === 'land') {
        // kleines Abfedern nach der Landung
        const k = Math.sin(Math.PI * t) * 0.12;
        a.mesh.scale.set(1.12 * (1 + k * 0.5), 1.12 * (1 - k), 1.12 * (1 + k * 0.5));
      } else if (a.type === 'grow') {
        a.mesh.scale.setScalar(Math.max(0.01, e * 1.12));
      } else if (a.type === 'shrink') {
        a.mesh.scale.setScalar(Math.max(0.01, (1 - e) * 1.12));
        if (t >= 1) scene.remove(a.mesh);
      }
      return t < 1;
    }).concat(later);
    pulsing.forEach(p => { p.mat.opacity = p.op * (0.75 + 0.25 * Math.sin(now / 160)); });
    renderer.render(scene, camera);
    const visible = container.offsetParent !== null;
    if (visible && (anims.length || pulsing.length)) requestAnimationFrame(tick);
    else looping = false;
  }

  // Bildschirmposition eines Feldes (0..1) – hilfreich für automatische Tests
  function _sqScreen(sq) { const v = sqPos(sq).project(camera); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 }; }

  return { init, render, _sqScreen };
})();

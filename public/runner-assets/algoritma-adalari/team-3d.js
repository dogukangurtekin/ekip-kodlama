/* Algoritma Adaları - Ekip Görevi 3B sahnesi (three.js).
   team-ui.js bu modülü isteğe bağlı kullanır: WebGL yoksa ya da yüklenemezse eski 2B çizim çalışmaya devam eder.
   Kullanım: AATeam3D.create(kapKutusu) -> Promise<R>
     R.setMap(parseTeamMap sonucu)         harita değişince sahneyi kurar
     R.setFrame(frame, süreMs)             robot/canavar/kapı durumunu hedefler; süreMs > 0 ise yumuşak geçiş
     R.playEvents(olaylar)                 çarpışma, toplama, ışınlanma, varış... efektleri
     R.setMy(slot), R.resize(), R.dispose() */
(function (root) {
    'use strict';
    var SCRIPT_BASE = (function () {
        var s = document.currentScript;
        return s && s.src ? s.src.split('?')[0].replace(/[^\/]*$/, '') : '/runner-assets/algoritma-adalari/';
    })();
    var THREE_URL = SCRIPT_BASE + 'vendor/three.module.min.js';
    var threePromise = null;

    var COLORS = [0x3b82f6, 0xec4899, 0x22c55e, 0xf59e0b];     // robot renkleri (2B ile aynı)
    var PCOL = [0x8b5cf6, 0x06b6d4, 0xf97316, 0xec4899, 0x84cc16, 0xeab308];   // ışınlanma çiftleri
    var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];

    function loadThree() {
        if (!threePromise) threePromise = import(THREE_URL);
        return threePromise;
    }
    function webglOk() {
        try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
    }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
    function angleDiff(a, b) { var d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
    function yawOf(dir) { return (2 - dir) * Math.PI / 2; }

    function create(container, opts) {
        opts = opts || {};
        if (!webglOk()) return Promise.reject(new Error('WebGL yok'));
        return loadThree().then(function (THREE) { return build(THREE, container, opts); });
    }

    function build(THREE, container) {
        var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.35;
        renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;border-radius:14px;touch-action:none;cursor:grab';
        container.appendChild(renderer.domElement);

        var scene = new THREE.Scene();
        scene.background = new THREE.Color(0x16254a);
        scene.fog = new THREE.Fog(0x16254a, 34, 90);
        var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);

        // ---- ışıklar
        scene.add(new THREE.HemisphereLight(0xdbe7ff, 0x3a4a78, 1.7));
        var sun = new THREE.DirectionalLight(0xfff4e0, 2.3);
        sun.position.set(-8, 14, 9);
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        sun.shadow.bias = -0.0006;
        scene.add(sun); scene.add(sun.target);
        var rim = new THREE.DirectionalLight(0x8fbaff, 0.9);
        rim.position.set(9, 6, -10);
        scene.add(rim);

        // ---- derin boşluk: ışıltılı ızgara + yıldız tozu
        var voidGrid = new THREE.GridHelper(80, 80, 0x2a4a8a, 0x16264a);
        voidGrid.position.y = -1.6;
        voidGrid.material.transparent = true; voidGrid.material.opacity = 0.55;
        scene.add(voidGrid);
        var starGeo = new THREE.BufferGeometry(), sp = [];
        for (var si = 0; si < 220; si++) sp.push((Math.random() - 0.5) * 90, 6 + Math.random() * 22, (Math.random() - 0.5) * 90);
        starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
        var stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xbcd7ff, size: 0.12, transparent: true, opacity: 0.8 }));
        scene.add(stars);

        var world = new THREE.Group();
        scene.add(world);

        // ---- parçacıklar (ortak havuz)
        var PMAX = 700, pPos = new Float32Array(PMAX * 3), pCol = new Float32Array(PMAX * 3), pVel = new Float32Array(PMAX * 3), pLife = new Float32Array(PMAX), pMax = new Float32Array(PMAX), pHead = 0;
        var pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
        pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
        var pMat = new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
        var particles = new THREE.Points(pGeo, pMat);
        particles.frustumCulled = false;
        scene.add(particles);
        for (var pi = 0; pi < PMAX; pi++) pPos[pi * 3 + 1] = -50;
        var tmpC = new THREE.Color();
        function burst(x, y, z, color, count, speed, up) {
            tmpC.set(color);
            for (var i = 0; i < count; i++) {
                var k = pHead = (pHead + 1) % PMAX, a = Math.random() * Math.PI * 2, s = speed * (0.35 + Math.random() * 0.85);
                pPos[k * 3] = x; pPos[k * 3 + 1] = y; pPos[k * 3 + 2] = z;
                pVel[k * 3] = Math.cos(a) * s; pVel[k * 3 + 1] = (up == null ? 1.6 : up) * (0.5 + Math.random()); pVel[k * 3 + 2] = Math.sin(a) * s;
                pCol[k * 3] = tmpC.r; pCol[k * 3 + 1] = tmpC.g; pCol[k * 3 + 2] = tmpC.b;
                pLife[k] = pMax[k] = 0.55 + Math.random() * 0.6;
            }
        }
        function stepParticles(dt) {
            for (var k = 0; k < PMAX; k++) {
                if (pLife[k] <= 0) { pPos[k * 3 + 1] = -50; continue; }
                pLife[k] -= dt;
                pVel[k * 3 + 1] -= 4.2 * dt;
                pPos[k * 3] += pVel[k * 3] * dt; pPos[k * 3 + 1] += pVel[k * 3 + 1] * dt; pPos[k * 3 + 2] += pVel[k * 3 + 2] * dt;
                var f = Math.max(0, pLife[k] / pMax[k]);
                pCol[k * 3] *= 0.985 + f * 0.01; pCol[k * 3 + 1] *= 0.985 + f * 0.01; pCol[k * 3 + 2] *= 0.985 + f * 0.01;
            }
            pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
        }

        // ---- yardımcılar: malzeme, etiket
        function mat(color, o) { o = o || {}; return new THREE.MeshStandardMaterial({ color: color, roughness: o.r == null ? 0.55 : o.r, metalness: o.m == null ? 0.15 : o.m, emissive: o.e || 0x000000, emissiveIntensity: o.ei == null ? 1 : o.ei, transparent: !!o.t, opacity: o.o == null ? 1 : o.o, flatShading: !!o.flat }); }
        function labelSprite(text, bg) {
            var c = document.createElement('canvas'); c.width = c.height = 128;
            var g = c.getContext('2d');
            g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.fill();
            g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke();
            g.fillStyle = '#fff'; g.font = '900 72px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 70);
            var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
            var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
            sp.scale.set(0.55, 0.55, 1); sp.renderOrder = 10;
            return sp;
        }

        var S = {
            map: null, mapRef: null, w: 0, h: 0, ox: 0, oz: 0, my: -1,
            robots: [], monsters: [], items: {}, doors: {}, gates: { p: [], q: [] }, plates: [], goals: [], tps: [], lava: [], beacon: null,
            frame: null, animStart: 0, animDur: 0, shake: 0, time: 0, signal: false
        };
        function wx(x) { return x - S.w / 2 + 0.5; }
        function wz(y) { return y - S.h / 2 + 0.5; }

        function clearWorld() {
            while (world.children.length) {
                var o = world.children.pop();
                o.traverse(function (n) { if (n.geometry) n.geometry.dispose(); if (n.material) { (Array.isArray(n.material) ? n.material : [n.material]).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); }); } });
            }
            S.robots = []; S.monsters = []; S.items = {}; S.doors = {}; S.gates = { p: [], q: [] }; S.plates = []; S.goals = []; S.tps = []; S.lava = []; S.beacon = null;
        }

        // ---- sahne kurulumu
        function setMap(m) {
            if (S.mapRef === m) return;
            S.mapRef = m; S.map = m; S.w = m.w; S.h = m.h;
            clearWorld();
            var i, x, y;

            // zemin ve duvarlar: örnekli (instanced) kutular
            var floorGeo = new THREE.BoxGeometry(0.97, 0.34, 0.97), wallGeo = new THREE.BoxGeometry(0.97, 0.95, 0.97);
            var floors = [], walls = [];
            for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) {
                var t = m.tiles[y][x];
                if (t === '#') walls.push([x, y]);
                else if (t !== ' ' && t !== 'L') floors.push([x, y]);
            }
            var fm = new THREE.InstancedMesh(floorGeo, mat(0xffffff, { r: 0.7, m: 0.05 }), Math.max(1, floors.length));
            var dummy = new THREE.Object3D(), col = new THREE.Color();
            floors.forEach(function (p, k) {
                dummy.position.set(wx(p[0]), -0.17, wz(p[1])); dummy.updateMatrix(); fm.setMatrixAt(k, dummy.matrix);
                fm.setColorAt(k, col.set((p[0] + p[1]) % 2 ? 0xf1f6ff : 0xd9e5f8));
            });
            fm.count = floors.length; fm.receiveShadow = true; fm.instanceMatrix.needsUpdate = true; if (fm.instanceColor) fm.instanceColor.needsUpdate = true;
            world.add(fm);
            function nearFloor(px, py) {
                for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) {
                    var tt = m.tiles[py + oy] && m.tiles[py + oy][px + ox];
                    if (tt && tt !== '#' && tt !== ' ') return true;
                }
                return false;
            }
            var wm = new THREE.InstancedMesh(wallGeo, mat(0xffffff, { r: 0.8, m: 0.1 }), Math.max(1, walls.length));
            walls.forEach(function (p, k) {
                var near = nearFloor(p[0], p[1]);
                dummy.position.set(wx(p[0]), near ? 0.12 : -0.05, wz(p[1])); dummy.scale.set(1, near ? 0.78 : 0.3, 1); dummy.updateMatrix(); wm.setMatrixAt(k, dummy.matrix); dummy.scale.set(1, 1, 1);
                wm.setColorAt(k, col.set(near ? (((p[0] * 7 + p[1] * 13) % 3) === 0 ? 0x6a7fae : 0x7a8dba) : 0x2c3b63));
            });
            wm.count = walls.length; wm.castShadow = true; wm.receiveShadow = true; wm.instanceMatrix.needsUpdate = true; if (wm.instanceColor) wm.instanceColor.needsUpdate = true;
            world.add(wm);

            // lav: parlayan, dalgalanan
            for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) if (m.tiles[y][x] === 'L') {
                var lv = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.3, 0.97), mat(0xff4d1c, { e: 0xff3b00, ei: 1.4, r: 0.4 }));
                lv.position.set(wx(x), -0.2, wz(y)); lv.userData.ph = (x * 1.7 + y * 2.3);
                world.add(lv); S.lava.push(lv);
            }

            // basınç plakaları
            ['P', 'Q'].forEach(function (g) {
                (m.plates[g] || []).forEach(function (p) {
                    var c = g === 'P' ? 0xa855f7 : 0x0ea5e9;
                    var pad = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.1, 28), mat(c, { e: c, ei: 0.55, r: 0.35, m: 0.3 }));
                    pad.position.set(wx(p.x), 0.04, wz(p.y)); pad.castShadow = true; pad.receiveShadow = true;
                    world.add(pad); S.plates.push({ mesh: pad, x: p.x, y: p.y, base: 0.04 });
                });
            });
            // plaka kapıları: parıltılı çubuklar
            ['p', 'q'].forEach(function (g) {
                (m.gates[g] || []).forEach(function (p) {
                    var c = g === 'p' ? 0xa855f7 : 0x0ea5e9, grp = new THREE.Group(), bars = [];
                    for (var b = 0; b < 3; b++) {
                        var bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.95, 0.11), mat(c, { e: c, ei: 0.9, t: true, o: 0.95, r: 0.3 }));
                        bar.position.set((b - 1) * 0.3, 0.3, 0); bar.castShadow = true; grp.add(bar); bars.push(bar);
                    }
                    var rail = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 0.11), mat(c, { e: c, ei: 0.6 })); rail.position.y = 0.74; grp.add(rail);
                    grp.position.set(wx(p.x), 0, wz(p.y));
                    // kapı yönü: komşu yol hangi eksendeyse çubuklar ona dik durur
                    var horiz = (m.tiles[p.y] && m.tiles[p.y][p.x - 1] !== '#' && m.tiles[p.y][p.x - 1] !== ' ') || (m.tiles[p.y] && m.tiles[p.y][p.x + 1] !== '#' && m.tiles[p.y][p.x + 1] !== ' ');
                    grp.rotation.y = horiz ? Math.PI / 2 : 0;
                    world.add(grp); S.gates[g].push({ group: grp, bars: bars, open: 0 });
                });
            });
            // kilitli kapı
            Object.keys(m.items); // (eşya listesi aşağıda)
            for (y = 0; y < m.h; y++) for (x = 0; x < m.w; x++) if (m.tiles[y][x] === 'D') {
                var door = new THREE.Group();
                var dbody = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.7), mat(0x92400e, { r: 0.7 })); dbody.position.y = 0.26; dbody.castShadow = true; door.add(dbody);
                var lock = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), mat(0xfacc15, { m: 0.7, r: 0.25, e: 0xfacc15, ei: 0.35 })); lock.position.set(0, 0.3, 0.37); door.add(lock);
                door.position.set(wx(x), 0, wz(y)); world.add(door); S.doors[x + ',' + y] = { group: door, open: 0 };
            }

            // hedef portalları (robot rengi) ve ortak portal
            function goalPortal(gx, gy, color, text) {
                var g = new THREE.Group();
                var disc = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 40), mat(color, { e: color, ei: 0.8, r: 0.3 })); disc.position.y = 0.03; g.add(disc);
                var ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 12, 44), mat(color, { e: color, ei: 1.6, r: 0.2 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.08; g.add(ring);
                var ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.035, 10, 36), mat(0xffffff, { e: color, ei: 1.2 })); ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.1; g.add(ring2);
                var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 1.7, 28, 1, true), new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
                beam.position.y = 0.9; g.add(beam);
                var lab = labelSprite(text, '#' + new THREE.Color(color).getHexString()); lab.position.y = 1.9; g.add(lab);
                g.position.set(wx(gx), 0, wz(gy)); world.add(g);
                S.goals.push({ group: g, ring: ring, ring2: ring2, beam: beam, color: color, x: gx, y: gy });
            }
            m.goals.forEach(function (g, s) { if (g) goalPortal(g.x, g.y, COLORS[s], String(s + 1)); });
            m.shared.forEach(function (g) { goalPortal(g.x, g.y, 0x14b8a6, '★'); });

            // ışınlanma kapıları
            (m.tpList || []).forEach(function (p) {
                var c = PCOL[p.pair % PCOL.length], g = new THREE.Group();
                var r1 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 14, 40), mat(c, { e: c, ei: 1.8, r: 0.2 })); r1.position.y = 0.45; g.add(r1);
                var r2 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 12, 32), mat(0xffffff, { e: c, ei: 1.4 })); r2.position.y = 0.45; g.add(r2);
                var disc = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); disc.position.y = 0.45; g.add(disc);
                g.position.set(wx(p.x), 0, wz(p.y)); world.add(g);
                S.tps.push({ group: g, r1: r1, r2: r2, disc: disc, color: c, x: p.x, y: p.y });
            });

            // sinyal feneri (haritanın sağ üst köşesi)
            var bg = new THREE.Group();
            var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.8, 10), mat(0x94a3b8, { m: 0.6 })); pole.position.y = 0.4; bg.add(pole);
            var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), mat(0x334155, { e: 0xfacc15, ei: 0 })); bulb.position.y = 0.9; bg.add(bulb);
            bg.position.set(wx(m.w - 0.2), 0, wz(-0.4)); world.add(bg);
            S.beacon = { group: bg, bulb: bulb, on: 0 };

            // robotlar
            for (i = 0; i < m.starts.length; i++) {
                if (!m.starts[i]) continue;
                S.robots[i] = makeRobot(i);
                S.robots[i].cur = { x: m.starts[i].x, y: m.starts[i].y, yaw: yawOf(1), scale: 1, sink: 0, hop: 0, flash: 0 };
                S.robots[i].from = Object.assign({}, S.robots[i].cur); S.robots[i].to = Object.assign({}, S.robots[i].cur);
            }
            // canavarlar: yalnızca ilk karede bilinir (setFrame kurar)

            // kamera çerçevesi
            fitCamera();
            var half = Math.max(S.w, S.h) * 0.62 + 2;
            sun.shadow.camera.left = -half; sun.shadow.camera.right = half; sun.shadow.camera.top = half; sun.shadow.camera.bottom = -half;
            sun.shadow.camera.near = 1; sun.shadow.camera.far = 60; sun.shadow.camera.updateProjectionMatrix();
            sun.target.position.set(0, 0, 0);
            S.frame = null;
        }

        function makeRobot(slot) {
            var c = COLORS[slot], g = new THREE.Group();
            var base = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.31, 0.12, 24), mat(0x1e293b, { m: 0.5, r: 0.4 })); base.position.y = 0.08; base.castShadow = true; g.add(base);
            var body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.4), mat(c, { m: 0.35, r: 0.35, e: c, ei: 0.12 })); body.position.y = 0.33; body.castShadow = true; g.add(body);
            var chest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.04), mat(0xffffff, { e: 0xffffff, ei: 0.5 })); chest.position.set(0, 0.34, 0.21); g.add(chest);
            var head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 18), mat(0xf1f5f9, { m: 0.2, r: 0.3 })); head.position.y = 0.67; head.scale.set(1.08, 0.95, 1); head.castShadow = true; g.add(head);
            var visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.1), mat(0x0f172a, { r: 0.2, m: 0.4 })); visor.position.set(0, 0.68, 0.17); g.add(visor);
            var eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat(0x67e8f9, { e: 0x22d3ee, ei: 2 })); eyeL.position.set(-0.07, 0.69, 0.225); g.add(eyeL);
            var eyeR = eyeL.clone(); eyeR.position.x = 0.07; g.add(eyeR);
            var ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 6), mat(0x94a3b8)); ant.position.y = 0.95; g.add(ant);
            var tip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), mat(c, { e: c, ei: 2 })); tip.position.y = 1.07; g.add(tip);
            var armL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.09), mat(c, { m: 0.3 })); armL.position.set(-0.28, 0.33, 0); armL.castShadow = true; g.add(armL);
            var armR = armL.clone(); armR.position.x = 0.28; g.add(armR);
            var ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.42, 36), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }));
            ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; g.add(ring);
            var lab = labelSprite(String(slot + 1), '#' + new THREE.Color(c).getHexString()); lab.position.y = 1.5; g.add(lab);
            world.add(g);
            return { group: g, body: body, head: head, tip: tip, armL: armL, armR: armR, ring: ring, label: lab, slot: slot, color: c, cur: null, from: null, to: null, arrived: false, dead: false };
        }

        function makeMonster() {
            var g = new THREE.Group();
            var body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 22, 16), mat(0xdc2626, { e: 0x7f1d1d, ei: 0.8, r: 0.35, flat: false })); body.position.y = 0.38; body.castShadow = true; g.add(body);
            for (var i = 0; i < 6; i++) {
                var a = i / 6 * Math.PI * 2, sp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 8), mat(0x7f1d1d, { r: 0.5 }));
                sp.position.set(Math.cos(a) * 0.27, 0.45 + (i % 2) * 0.12, Math.sin(a) * 0.27);
                sp.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); g.add(sp);
            }
            var hornL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 8), mat(0xfde68a, { r: 0.4 })); hornL.position.set(-0.14, 0.72, 0); hornL.rotation.z = 0.35; g.add(hornL);
            var hornR = hornL.clone(); hornR.position.x = 0.14; hornR.rotation.z = -0.35; g.add(hornR);
            [-0.1, 0.1].forEach(function (ex) {
                var eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), mat(0xffffff, { e: 0xffffff, ei: 0.6 })); eye.position.set(ex, 0.45, 0.23); g.add(eye);
                var pup = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat(0x000000)); pup.position.set(ex, 0.45, 0.295); g.add(pup);
            });
            var glow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }));
            glow.rotation.x = -Math.PI / 2; glow.position.y = 0.03; g.add(glow);
            world.add(g);
            return { group: g, body: body, cur: null, from: null, to: null };
        }
        function makeItem(type, x, y) {
            var g = new THREE.Group(), m;
            if (type === 'c') { m = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mat(0x22d3ee, { e: 0x06b6d4, ei: 1.1, r: 0.15, m: 0.3 })); m.scale.y = 1.35; }
            else if (type === 'e') { m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), mat(0xe879f9, { e: 0xc026d3, ei: 1.4, r: 0.1, m: 0.4 })); }
            else {
                m = new THREE.Group();
                var ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 10, 20), mat(0xfacc15, { m: 0.8, r: 0.25, e: 0xfacc15, ei: 0.5 })); ring.position.y = 0.17; m.add(ring);
                var stem = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.04), mat(0xfacc15, { m: 0.8, r: 0.25 })); stem.position.y = -0.04; m.add(stem);
                var tooth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.04), mat(0xfacc15, { m: 0.8, r: 0.25 })); tooth.position.set(0.06, -0.12, 0); m.add(tooth);
            }
            if (m.traverse) m.traverse(function (n) { n.castShadow = true; });
            g.add(m);
            var halo = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), new THREE.MeshBasicMaterial({ color: type === 'c' ? 0x22d3ee : (type === 'e' ? 0xe879f9 : 0xfacc15), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
            halo.rotation.x = -Math.PI / 2; halo.position.y = 0.03; g.add(halo);
            g.position.set(wx(x), 0, wz(y)); world.add(g);
            return { group: g, mesh: m, type: type, x: x, y: y, ph: Math.random() * 6 };
        }

        // ---- kamera
        var cam = { az: 0, el: 1.0, dist: 14, curDist: 14, scale: 1, tx: 0, tz: 0, follow: false, targetAz: 0, targetEl: 1.0, dragging: false, lx: 0, ly: 0, idle: 0 };
        function fitCamera() {
            var aspect = Math.max(0.5, camera.aspect || 1.6), w = S.w + 1.2, h = S.h + 1.2;
            var vf = camera.fov * Math.PI / 180;
            var needW = (w / 2) / (Math.tan(vf / 2) * aspect), needH = (h / 2 + 1) / Math.tan(vf / 2);
            cam.dist = Math.max(5.6, Math.max(needW, needH) * 1.12);
            if (!cam.curDist || cam.curDist < 1) cam.curDist = cam.dist;
        }
        function placeCamera() {
            var d = cam.curDist * cam.scale;
            var cx = Math.sin(cam.az) * Math.cos(cam.el) * d, cz = Math.cos(cam.az) * Math.cos(cam.el) * d, cy = Math.sin(cam.el) * d;
            camera.position.set(cam.tx + cx + (S.shake ? (Math.random() - 0.5) * S.shake : 0), cy + (S.shake ? (Math.random() - 0.5) * S.shake : 0), cam.tz + cz);
            camera.lookAt(cam.tx, 0, cam.tz);
        }
        var el = renderer.domElement;
        el.addEventListener('pointerdown', function (e) { cam.dragging = true; cam.lx = e.clientX; cam.ly = e.clientY; el.style.cursor = 'grabbing'; try { el.setPointerCapture(e.pointerId); } catch (x) { /* yok say */ } });
        el.addEventListener('pointermove', function (e) {
            if (!cam.dragging) return;
            cam.targetAz += (e.clientX - cam.lx) * 0.008; cam.targetEl = Math.max(0.35, Math.min(1.3, cam.targetEl + (e.clientY - cam.ly) * 0.006));
            cam.lx = e.clientX; cam.ly = e.clientY; cam.idle = 0;
        });
        function endDrag() { cam.dragging = false; el.style.cursor = 'grab'; }
        el.addEventListener('pointerup', endDrag); el.addEventListener('pointercancel', endDrag);
        el.addEventListener('dblclick', function () { cam.targetAz = 0; cam.targetEl = 1.0; cam.scale = 1; });
        el.addEventListener('wheel', function (e) { e.preventDefault(); cam.scale = Math.max(0.45, Math.min(2.2, cam.scale * (1 + Math.sign(e.deltaY) * 0.08))); }, { passive: false });

        // ---- kareyi hedefle
        function setFrame(f, dur) {
            if (!S.map || !f) return;
            var first = !S.frame;
            S.frame = f; S.animStart = S.time; S.animDur = (dur || 0) / 1000;
            var instant = first || !S.animDur;
            (f.robots || []).forEach(function (r) {
                var R = S.robots[r.slot]; if (!R) return;
                R.from = Object.assign({}, R.cur);
                var nx = r.x, ny = r.y, ny2 = { x: nx, y: ny, yaw: yawOf(r.dir) };
                var jump = Math.abs(nx - R.cur.x) + Math.abs(ny - R.cur.y);
                R.to = { x: nx, y: ny, yaw: ny2.yaw, scale: r.arrived ? 0 : 1, sink: r.dead ? 1 : 0, teleport: jump > 1.6 && !instant, moved: jump > 0.01 };
                R.arrived = !!r.arrived; R.dead = !!r.dead;
                if (instant) { R.cur = { x: nx, y: ny, yaw: ny2.yaw, scale: R.to.scale, sink: R.to.sink, hop: 0, flash: 0 }; R.from = Object.assign({}, R.cur); }
            });
            // canavarlar
            var ms = f.monsters || [];
            while (S.monsters.length < ms.length) { var mo = makeMonster(); mo.cur = { x: ms[S.monsters.length].x, y: ms[S.monsters.length].y }; S.monsters.push(mo); }
            ms.forEach(function (q, i) {
                var M = S.monsters[i]; M.from = Object.assign({}, M.cur); M.to = { x: q.x, y: q.y };
                if (instant) { M.cur = { x: q.x, y: q.y }; M.from = Object.assign({}, M.cur); }
            });
            // eşyalar: kareden kaybolanı topla efektiyle kaldır
            var present = {};
            (f.items || []).forEach(function (s) { var p = s.split(','); present[p[0] + ',' + p[1]] = p[2]; });
            Object.keys(present).forEach(function (k) { if (!S.items[k]) { var q = k.split(','); S.items[k] = makeItem(present[k], +q[0], +q[1]); } });
            Object.keys(S.items).forEach(function (k) { if (!present[k]) { var it = S.items[k]; if (!instant) burst(wx(it.x), 0.5, wz(it.y), it.type === 'c' ? 0x22d3ee : (it.type === 'e' ? 0xe879f9 : 0xfacc15), 26, 1.6, 2.4); world.remove(it.group); delete S.items[k]; } });
            // kilitli kapılar
            var opened = {}; (f.opened || []).forEach(function (k) { opened[k] = true; });
            Object.keys(S.doors).forEach(function (k) { S.doors[k].target = opened[k] ? 1 : 0; if (instant) S.doors[k].open = S.doors[k].target; });
            // kapılar / plakalar / sinyal
            ['p', 'q'].forEach(function (g) { S.gates[g].forEach(function (gt) { gt.target = f.gates && f.gates[g] ? 1 : 0; if (instant) gt.open = gt.target; }); });
            var occupied = {}; (f.robots || []).forEach(function (r) { if (!r.arrived) occupied[r.x + ',' + r.y] = true; });
            S.plates.forEach(function (p) { p.pressed = !!occupied[p.x + ',' + p.y]; });
            if (S.beacon) { S.beacon.target = f.signal ? 1 : 0; if (instant) S.beacon.on = S.beacon.target; }
            if (!S.signal && f.signal) burst(wx(S.w - 0.2), 1, wz(-0.4), 0xfacc15, 24, 1.4, 2.2);
            S.signal = !!f.signal;
        }

        function robotPos(slot) { var R = S.robots[slot]; return R ? { x: wx(R.to ? R.to.x : R.cur.x), z: wz(R.to ? R.to.y : R.cur.y) } : { x: 0, z: 0 }; }
        function playEvents(evs) {
            (evs || []).forEach(function (e) {
                var p = robotPos(e.robot), col = COLORS[e.robot] || 0xffffff;
                if (e.outcome === 'collision') { burst(p.x, 0.5, p.z, 0xff5a5a, 34, 2.4, 2.8); S.shake = 0.35; var R = S.robots[e.robot]; if (R) R.cur.flash = 1; }
                else if (e.outcome === 'arrive') { burst(p.x, 0.4, p.z, col, 46, 2.6, 3.4); burst(p.x, 0.4, p.z, 0xffffff, 18, 1.8, 3.8); }
                else if (e.outcome === 'teleport' && e.tpFrom && e.tpTo) { burst(wx(e.tpFrom.x), 0.5, wz(e.tpFrom.y), 0xc084fc, 30, 1.6, 2.6); burst(wx(e.tpTo.x), 0.5, wz(e.tpTo.y), 0x67e8f9, 30, 1.6, 2.6); }
                else if (e.outcome === 'caught') { burst(p.x, 0.5, p.z, 0xff2a2a, 50, 2.8, 3.2); S.shake = 0.6; var Rc = S.robots[e.robot]; if (Rc) Rc.cur.flash = 1.4; }
                else if (e.outcome === 'lava') { burst(p.x, 0.2, p.z, 0xff7a1a, 44, 2.2, 4); S.shake = 0.3; }
                else if (e.outcome === 'bump' || e.outcome === 'fall') { burst(p.x, 0.4, p.z, 0xffd166, 14, 1.4, 1.6); S.shake = Math.max(S.shake, 0.12); }
                else if (e.outcome === 'blocked') { burst(p.x, 0.4, p.z, 0x94a3b8, 8, 0.9, 1.2); }
            });
        }

        // ---- animasyon döngüsü
        var clock = new THREE.Clock(), running = true, raf = 0, lastW = 0, lastH = 0;
        function resize() {
            var w = container.clientWidth || 640, h = container.clientHeight || 400;
            if (w === lastW && h === lastH) return;
            lastW = w; lastH = h;
            renderer.setSize(w, h, false);
            camera.aspect = w / h; camera.updateProjectionMatrix();
            fitCamera();
        }
        function frameLoop() {
            raf = requestAnimationFrame(frameLoop);
            if (document.hidden || !running) return;
            var dt = Math.min(0.05, clock.getDelta());
            S.time += dt;
            resize();
            var t = S.animDur > 0 ? Math.min(1, (S.time - S.animStart) / S.animDur) : 1, e = ease(t);

            // robotlar
            S.robots.forEach(function (R) {
                if (!R) return;
                var f = R.from, to = R.to, c = R.cur;
                if (to) {
                    if (to.teleport) {
                        c.x = t < 0.5 ? f.x : to.x; c.y = t < 0.5 ? f.y : to.y;
                        c.scale = t < 0.5 ? 1 - t * 2 : (t - 0.5) * 2; c.hop = 0;
                    } else {
                        c.x = lerp(f.x, to.x, e); c.y = lerp(f.y, to.y, e);
                        c.scale = lerp(f.scale == null ? 1 : f.scale, to.scale, e);
                        c.hop = to.moved && t < 1 ? Math.sin(Math.PI * t) * 0.28 : 0;
                    }
                    c.yaw = f.yaw + angleDiff(f.yaw, to.yaw) * e;
                    c.sink = lerp(f.sink || 0, to.sink, e);
                }
                c.flash = Math.max(0, (c.flash || 0) - dt * 2.2);
                var g = R.group, s = Math.max(0.001, c.scale);
                g.position.set(wx(c.x), c.hop + (R.dead ? -0.5 * c.sink : 0) + Math.sin(S.time * 3 + R.slot) * 0.015, wz(c.y));
                g.rotation.y = c.yaw; g.scale.set(s * 1.22, s * 1.22 * (1 - 0.18 * Math.sin(Math.PI * t) * (to && to.moved ? 1 : 0)), s * 1.22);
                g.rotation.z = R.dead ? 0.9 * c.sink : 0;
                R.armL.rotation.x = Math.sin(S.time * 8 + R.slot) * (to && to.moved && t < 1 ? 0.8 : 0.08);
                R.armR.rotation.x = -R.armL.rotation.x;
                R.tip.scale.setScalar(1 + Math.sin(S.time * 6 + R.slot) * 0.25);
                R.body.material.emissiveIntensity = 0.12 + (c.flash > 0 ? c.flash * 1.6 : 0);
                R.body.material.emissive.setHex(c.flash > 0 ? 0xff2a2a : R.color);
                R.ring.material.opacity = R.slot === S.my ? 0.55 + Math.sin(S.time * 5) * 0.25 : 0;
                R.label.visible = !R.arrived || s > 0.2;
                R.label.position.y = 1.5 + Math.sin(S.time * 2.4 + R.slot) * 0.05;
                // varış / ölüm sonrası görünmez
                g.visible = !(R.arrived && s < 0.01);
            });
            // canavarlar
            S.monsters.forEach(function (M, i) {
                var c = M.cur, f = M.from, to = M.to; if (!to) return;
                c.x = lerp(f.x, to.x, e); c.y = lerp(f.y, to.y, e);
                var g = M.group, bob = Math.abs(Math.sin(S.time * 6 + i)) * 0.12;
                g.position.set(wx(c.x), bob, wz(c.y));
                g.rotation.y = Math.sin(S.time * 2 + i) * 0.5; g.scale.setScalar(1.15);
                M.body.scale.set(1 + Math.sin(S.time * 9 + i) * 0.05, 1 - Math.sin(S.time * 9 + i) * 0.07, 1);
            });
            // eşyalar
            Object.keys(S.items).forEach(function (k) {
                var it = S.items[k]; it.mesh.rotation.y = S.time * 1.8 + it.ph; it.mesh.position.y = 0.55 + Math.sin(S.time * 2.6 + it.ph) * 0.09;
            });
            // lav
            S.lava.forEach(function (l) { l.position.y = -0.2 + Math.sin(S.time * 2.2 + l.userData.ph) * 0.035; l.material.emissiveIntensity = 1.1 + Math.sin(S.time * 3 + l.userData.ph) * 0.45; });
            // kapılar
            ['p', 'q'].forEach(function (g) { S.gates[g].forEach(function (gt) {
                if (gt.target == null) gt.target = 0;
                gt.open = lerp(gt.open, gt.target, Math.min(1, dt * 8));
                gt.bars.forEach(function (b, bi) { b.position.y = 0.3 + gt.open * 1.1 + bi * 0.02; b.material.opacity = 0.95 - gt.open * 0.8; b.material.emissiveIntensity = 0.9 - gt.open * 0.55; });
                gt.group.children[3].position.y = 0.74 + gt.open * 1.1; gt.group.children[3].material.opacity = 1;
            }); });
            Object.keys(S.doors).forEach(function (k) { var d = S.doors[k]; d.open = lerp(d.open, d.target || 0, Math.min(1, dt * 7)); d.group.scale.y = Math.max(0.001, 1 - d.open); d.group.position.y = -d.open * 0.2; d.group.visible = d.open < 0.97; });
            // plakalar
            S.plates.forEach(function (p) { var want = p.pressed ? p.base - 0.06 : p.base; p.mesh.position.y = lerp(p.mesh.position.y, want, Math.min(1, dt * 12)); p.mesh.material.emissiveIntensity = p.pressed ? 1.4 : 0.55; });
            // portallar
            S.goals.forEach(function (g, i) { g.ring.rotation.z = S.time * 0.9 + i; g.ring2.rotation.z = -S.time * 1.6; g.beam.material.opacity = 0.18 + Math.sin(S.time * 2.4 + i) * 0.06; g.ring.position.y = 0.08 + Math.sin(S.time * 2 + i) * 0.02; });
            S.tps.forEach(function (t2, i) { t2.r1.rotation.z = S.time * 2.2 + i; t2.r2.rotation.z = -S.time * 3.1; t2.disc.material.opacity = 0.28 + Math.sin(S.time * 4 + i) * 0.1; t2.group.position.y = Math.sin(S.time * 2 + i) * 0.03; if (Math.random() < 0.05) burst(wx(t2.x) + (Math.random() - 0.5) * 0.3, 0.3, wz(t2.y) + (Math.random() - 0.5) * 0.3, t2.color, 1, 0.3, 1.4); });
            if (S.beacon) { S.beacon.on = lerp(S.beacon.on, S.beacon.target || 0, Math.min(1, dt * 6)); S.beacon.bulb.material.emissiveIntensity = S.beacon.on * (1.6 + Math.sin(S.time * 8) * 0.5); S.beacon.bulb.material.color.setHex(S.beacon.on > 0.5 ? 0xfde68a : 0x334155); }

            stars.rotation.y += dt * 0.01;
            S.shake = Math.max(0, S.shake - dt * 1.2);
            stepParticles(dt);

            // kamera takibi: harita büyükse robotu yakından izler, küçükse tamamını gösterir
            var wantX = 0, wantZ = 0, wantD = cam.dist;
            if (cam.follow && cam.dist > 11.5) {
                var tr = S.robots[S.my];
                if (!tr || tr.arrived) { tr = null; S.robots.forEach(function (q) { if (q && !q.arrived && !tr) tr = q; }); }
                if (tr) { wantX = wx(tr.cur.x); wantZ = wz(tr.cur.y); wantD = Math.min(cam.dist, 10.5); }
            }
            cam.tx = lerp(cam.tx, wantX, Math.min(1, dt * 3.2)); cam.tz = lerp(cam.tz, wantZ, Math.min(1, dt * 3.2));
            cam.curDist = lerp(cam.curDist, wantD, Math.min(1, dt * 2.6));
            // kamera: sürüklenmiyorsa hafifçe sallanır
            if (!cam.dragging) { cam.idle += dt; cam.targetAz = lerp(cam.targetAz, Math.sin(S.time * 0.25) * 0.12, Math.min(1, dt * (cam.idle > 3 ? 0.6 : 0))); }
            cam.az = lerp(cam.az, cam.targetAz, Math.min(1, dt * 6)); cam.el = lerp(cam.el, cam.targetEl, Math.min(1, dt * 6));
            placeCamera();
            renderer.render(scene, camera);
        }
        frameLoop();

        var ro = null;
        if (window.ResizeObserver) { ro = new ResizeObserver(function () { lastW = 0; }); ro.observe(container); }

        return {
            setMap: setMap, setFrame: setFrame, playEvents: playEvents,
            setMy: function (s) { S.my = s; },
            setFollow: function (v) { cam.follow = !!v; },
            resize: function () { lastW = 0; },
            pause: function (v) { running = !v; },
            dispose: function () { cancelAnimationFrame(raf); if (ro) ro.disconnect(); clearWorld(); renderer.dispose(); if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement); },
            _state: S
        };
    }

    root.AATeam3D = { create: create, supported: webglOk };
})(typeof window !== 'undefined' ? window : globalThis);

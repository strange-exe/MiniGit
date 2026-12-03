/* MiniGit site motion: the hero replay and the data-structure stack.
   Kept apart from script.js (sandbox, architecture, viewer) so motion can never break a feature.
   Every effect has a still state for prefers-reduced-motion and pauses when off screen. */
(function () {
    "use strict";

    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    /* ---------- Hero: replay sample_repo/walkthrough.ps1 as particles ---------- */
    function heroField() {
        var canvas = document.getElementById("heroField");
        var typedEl = document.getElementById("heroTyped");
        var outEl = document.getElementById("heroOut");
        if (!canvas || !canvas.getContext) return;
        var ctx = canvas.getContext("2d");
        var C = {};
        function readColors() {
            var s = getComputedStyle(document.documentElement);
            C.file = s.getPropertyValue("--muted").trim();
            C.staged = s.getPropertyValue("--accent").trim();
            C.node = s.getPropertyValue("--text").trim();
            C.edge = s.getPropertyValue("--line-strong").trim();
            C.feat = s.getPropertyValue("--ds-dag").trim();
            C.label = s.getPropertyValue("--muted").trim();
        }

        var W = 0, H = 0;
        function size() {
            var r = canvas.getBoundingClientRect();
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            W = r.width; H = r.height;
            canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        // Seeded random: the field looks the same on every visit
        var seed = 20261203;
        function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

        // Real commands and output from sample_repo/walkthrough.ps1
        var script = [
            { cmd: "minigit add .", out: "staged 6 file(s), 0 already staged, skipped 2 ignored", act: "stage", share: 1 },
            { cmd: 'minigit commit "Initial notes app"', out: "[main ffd660e] Initial notes app", act: "commit", node: { u: 0.2, v: 0.6, label: "ffd660e", branch: "main" } },
            { cmd: "minigit add src/notes.cpp", out: "Staged 'src/notes.cpp'", act: "stage", share: 0.35 },
            { cmd: 'minigit commit "Plan note search"', out: "[main 5dab772] Plan note search", act: "commit", node: { u: 0.48, v: 0.6, label: "5dab772", branch: "main" } },
            { cmd: "minigit branch feature", out: "Created branch 'feature' at 5dab772", act: "branch" },
            { cmd: "minigit add docs/usage.md", out: "Staged 'docs/usage.md'", act: "stage", share: 0.3 },
            { cmd: 'minigit commit "Document adding a note"', out: "[feature e46a80c] Document adding a note", act: "commit", node: { u: 0.76, v: 0.36, label: "e46a80c", branch: "feature" } },
            { cmd: "minigit log --all --graph", out: "* commit e46a80c (feature)", act: "hold" }
        ];

        var nodes = [], edges = [], fork = 0;
        var ps = [];
        for (var i = 0; i < 380; i++) {
            ps.push({ x: rand(), y: 0.16 + rand() * 0.56, vx: (rand() - 0.5) * 0.0006, vy: (rand() - 0.5) * 0.0006,
                tx: null, ty: null, state: "file", a: 0.3 + rand() * 0.5, r: 1 + rand() * 0.9 });
        }

        function stage(share) {
            var k = 0;
            ps.forEach(function (p) {
                if (p.state !== "file" || rand() > share) return;
                k++;
                var ang = k * 2.399963, rad = 0.0075 * Math.sqrt(k);   // golden-angle spiral: an ordered cluster
                p.tx = 0.62 + Math.cos(ang) * rad * (H / W); p.ty = 0.4 + Math.sin(ang) * rad;
                p.state = "staged";
            });
        }
        function commit(node) {
            node.t = node.t || 0;
            var idx = nodes.push(node) - 1;
            if (idx > 0) edges.push([node.branch === "feature" ? 1 : idx - 1, idx]);
            ps.forEach(function (p) {
                if (p.state !== "staged") return;
                p.tx = node.u + (rand() - 0.5) * 0.004; p.ty = node.v + (rand() - 0.5) * 0.004;
                p.state = "landing";
            });
        }
        function reset() {
            nodes.length = 0; edges.length = 0; fork = 0;
            ps.forEach(function (p) { p.state = "file"; p.tx = null; p.x = rand(); p.y = 0.16 + rand() * 0.56; });
            typedEl.textContent = ""; outEl.textContent = "";
        }
        function run(s) {
            if (s.act === "stage") stage(s.share);
            if (s.act === "commit") commit(Object.assign({}, s.node));
            if (s.act === "branch") fork = 0.0001;
            outEl.textContent = s.out;
        }

        function px(u) { return u * W; }
        function py(v) { return v * H; }
        function draw() {
            ctx.clearRect(0, 0, W, H);
            ctx.lineWidth = 2;
            edges.forEach(function (e) {
                var A = nodes[e[0]], B = nodes[e[1]], t = Math.min(1, B.t);
                ctx.strokeStyle = B.branch === "feature" ? C.feat : C.edge;
                ctx.beginPath(); ctx.moveTo(px(A.u), py(A.v));
                var mx = px(A.u + (B.u - A.u) * t), my = py(A.v + (B.v - A.v) * t);
                if (B.branch === "feature") ctx.bezierCurveTo(px(A.u + 0.12), py(A.v), px(A.u + 0.1), my, mx, my);
                else ctx.lineTo(mx, my);
                ctx.stroke();
            });
            if (fork > 0 && nodes.length > 1 && !nodes.some(function (n) { return n.branch === "feature"; })) {
                var F = nodes[1];
                fork = Math.min(1, fork + 0.025);
                ctx.strokeStyle = C.feat; ctx.setLineDash([4, 5]);
                ctx.beginPath(); ctx.moveTo(px(F.u), py(F.v)); ctx.lineTo(px(F.u + 0.12 * fork), py(F.v - 0.2 * fork)); ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle = C.feat; ctx.font = "500 12px 'JetBrains Mono', monospace";
                ctx.fillText("feature", px(F.u + 0.13 * fork), py(F.v - 0.21 * fork));
            }
            ps.forEach(function (p) {
                if (p.state === "gone") return;
                if (p.tx == null) {
                    p.x += p.vx; p.y += p.vy;
                    if (p.x < 0.02 || p.x > 0.98) p.vx *= -1;
                    if (p.y < 0.14 || p.y > 0.74) p.vy *= -1;
                } else {
                    var k = p.state === "landing" ? 0.09 : 0.06;
                    p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k;
                    if (p.state === "landing" && Math.abs(p.tx - p.x) < 0.002 && Math.abs(p.ty - p.y) < 0.002) p.state = "gone";
                }
                ctx.globalAlpha = p.state === "file" ? p.a : 0.95;
                ctx.fillStyle = p.state === "file" ? C.file : C.staged;
                ctx.beginPath(); ctx.arc(px(p.x), py(p.y), p.state === "file" ? p.r : 1.6, 0, 6.2832); ctx.fill();
            });
            ctx.globalAlpha = 1;
            nodes.forEach(function (n) {
                n.t = Math.min(1.2, n.t + 0.03);
                var s = Math.min(1, n.t);
                var over = n.t < 1 ? 1 + Math.sin(n.t * Math.PI) * 0.25 : 1;   // the node lands with a slight overshoot
                ctx.fillStyle = n.branch === "feature" ? C.feat : C.node;
                ctx.beginPath(); ctx.arc(px(n.u), py(n.v), 9 * s * over, 0, 6.2832); ctx.fill();
                ctx.globalAlpha = s; ctx.fillStyle = C.label; ctx.font = "400 12px 'JetBrains Mono', monospace";
                ctx.fillText(n.label, px(n.u) - 24, py(n.v) + (n.branch === "feature" ? -18 : 28));
                ctx.globalAlpha = 1;
            });
            var main = null;
            nodes.forEach(function (n) { if (n.branch === "main") main = n; });
            if (main) { ctx.fillStyle = C.staged; ctx.font = "500 12px 'JetBrains Mono', monospace"; ctx.fillText("main", px(main.u) - 14, py(main.v) + 46); }
        }

        var step = -1, typing = "", t0 = 0, phase = "idle", raf = 0, visible = false;
        function next(now) {
            step++;
            if (step === script.length) { reset(); step = -1; t0 = now + 900; phase = "wait"; return; }
            typing = script[step].cmd; t0 = now; phase = "type"; outEl.textContent = "";
        }
        function tick(now) {
            if (phase === "idle") next(now);
            if (phase === "type") {
                var n = Math.min(typing.length, Math.floor((now - t0) / 38));
                typedEl.textContent = typing.slice(0, n);
                if (n === typing.length) { phase = "ran"; t0 = now; run(script[step]); }
            } else if (phase === "ran" && now - t0 > (script[step].act === "hold" ? 3200 : 1500)) {
                next(now);
            } else if (phase === "wait" && now > t0) {
                next(now);
            }
            draw();
            if (running()) raf = requestAnimationFrame(tick);
        }
        function running() { return visible && !reduce.matches && !document.hidden; }

        // Still state: the finished graph with its last command, drawn once
        function still() {
            reset();
            script.forEach(function (s) { if (s.act === "commit") commit(Object.assign({}, s.node, { t: 1.2 })); });
            ps.forEach(function (p) { if (p.state !== "file") p.state = "gone"; });
            typedEl.textContent = "minigit log --all --graph"; outEl.textContent = "* commit e46a80c (feature)";
            step = -1; phase = "idle";
            draw();
        }
        function start() {
            cancelAnimationFrame(raf);
            size(); readColors();
            if (reduce.matches) { still(); return; }
            if (running()) raf = requestAnimationFrame(tick); else draw();
        }

        if ("IntersectionObserver" in window) {
            new IntersectionObserver(function (entries) {
                visible = entries[0].isIntersecting; start();
            }).observe(canvas);
        } else { visible = true; }
        window.addEventListener("resize", start);
        reduce.addEventListener ? reduce.addEventListener("change", start) : reduce.addListener(start);
        document.addEventListener("visibilitychange", start);
        // Re-read colours when the theme toggle flips data-theme
        new MutationObserver(function () { readColors(); if (!running()) draw(); })
            .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
        start();
    }

    /* ---------- Data structures: open the stack, light the layer being read ---------- */
    function dsStack() {
        var scene = document.getElementById("dsScene");
        if (!scene) return;
        var panels = [].slice.call(scene.querySelectorAll(".ds-panel"));
        if (!("IntersectionObserver" in window)) { scene.classList.add("open"); return; }

        new IntersectionObserver(function (entries) {
            if (entries[0].isIntersecting) scene.classList.add("open");
        }, { rootMargin: "0px 0px -35% 0px" }).observe(scene);

        // The panel crossing the middle band of the viewport is the active layer
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                panels.forEach(function (p) { p.classList.toggle("is-active", p === e.target); });
                scene.setAttribute("data-active", e.target.getAttribute("data-ds"));
            });
        }, { rootMargin: "-45% 0px -45% 0px" });
        panels.forEach(function (p) { spy.observe(p); });
    }

    heroField();
    dsStack();
})();

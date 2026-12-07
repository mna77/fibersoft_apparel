/* Fibersoft Apparel Studio — core: geometry helpers, body model, figure, fills, fabrics */
(function () {
	const FSA = (window.FSA = window.FSA || {});
	const W = 600, H = 800, CX = 300;
	FSA.W = W; FSA.H = H; FSA.CX = CX;

	// ---------- small helpers ----------
	const r1 = (n) => Math.round(n * 10) / 10;
	const P = (x, y) => ({ x, y });
	const lerp = (a, b, t) => a + (b - a) * t;
	const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
	const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
	FSA.u = { r1, P, lerp, clamp, esc };

	// path segments: ['M',p] ['L',p] ['Q',c,p] ['C',c1,c2,p] ['A',rx,ry,rot,large,sweep,p] ['Z']
	function d(segs) {
		let s = "";
		for (const g of segs) {
			const t = g[0];
			if (t === "Z") s += "Z";
			else if (t === "A") s += `A${r1(g[1])} ${r1(g[2])} ${g[3]} ${g[4]} ${g[5]} ${r1(g[6].x)} ${r1(g[6].y)}`;
			else s += t + g.slice(1).map((p) => r1(p.x) + " " + r1(p.y)).join(" ");
		}
		return s;
	}
	const mx = (p) => P(2 * CX - p.x, p.y);
	function mirror(segs) {
		return segs.map((g) => {
			if (g[0] === "Z") return g;
			if (g[0] === "A") return ["A", g[1], g[2], g[3], g[4], g[5] ? 0 : 1, mx(g[6])];
			return [g[0], ...g.slice(1).map(mx)];
		});
	}
	// smooth curve through points (Catmull-Rom → cubic); returns segments starting with M (or continuing)
	function smooth(pts, closed, t = 0.5, cont) {
		const out = cont ? [] : [["M", pts[0]]];
		const n = pts.length;
		const get = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
		const last = closed ? n : n - 1;
		for (let i = 0; i < last; i++) {
			const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
			const c1 = P(p1.x + ((p2.x - p0.x) * t) / 3, p1.y + ((p2.y - p0.y) * t) / 3);
			const c2 = P(p2.x - ((p3.x - p1.x) * t) / 3, p2.y - ((p3.y - p1.y) * t) / 3);
			out.push(["C", c1, c2, p2]);
		}
		if (closed) out.push(["Z"]);
		return out;
	}
	function poly(pts, close = true) {
		const s = [["M", pts[0]]];
		for (let i = 1; i < pts.length; i++) s.push(["L", pts[i]]);
		if (close) s.push(["Z"]);
		return s;
	}
	const sub = (a, b) => P(a.x - b.x, a.y - b.y);
	const add = (a, b) => P(a.x + b.x, a.y + b.y);
	const mul = (a, k) => P(a.x * k, a.y * k);
	const len = (a) => Math.hypot(a.x, a.y);
	const unit = (a) => { const l = len(a) || 1; return P(a.x / l, a.y / l); };
	// point + outward normal at distance s along polyline (right side: outward = +x)
	function along(pl, s) {
		let acc = 0;
		for (let i = 0; i < pl.length - 1; i++) {
			const seg = sub(pl[i + 1], pl[i]), L = len(seg);
			if (s <= acc + L || i === pl.length - 2) {
				const t = clamp((s - acc) / L, 0, 1.6);
				const dir = unit(seg);
				let n = P(dir.y, -dir.x);
				if (n.x < 0) n = mul(n, -1);
				return { p: add(pl[i], mul(dir, t * L)), dir, n };
			}
			acc += L;
		}
	}
	const plen = (pl) => pl.slice(1).reduce((a, p, i) => a + len(sub(p, pl[i])), 0);
	FSA.g = { d, mirror, smooth, poly, sub, add, mul, len, unit, along, plen, mx };

	// ---------- body model ----------
	// numbers are for the right half; everything is mirrored around CX
	const BASE = {
		men: { label: "Men", cm: 178, top: 30, hRx: 36, hRy: 48, hCy: 78, chinY: 124, neckW: 18, neckY: 140, shY: 158, shW: 92, chW: 74, apY: 218, waW: 62, waY: 350, hiW: 72, hiY: 405, crY: 445, thW: 36, knY: 600, knW: 24, caW: 26, anY: 745, anW: 13, flY: 780, foot: 30,
			legC: 36, legK: 40, legA: 45, S: [86, 170], E: [112, 318], Wr: [128, 445], Hd: [134, 515], uaW: 20, elW: 16, wrW: 12, bust: 0 },
		women: { label: "Women", cm: 165, top: 50, hRx: 33, hRy: 45, hCy: 95, chinY: 138, neckW: 15, neckY: 152, shY: 168, shW: 78, chW: 67, apY: 225, waW: 50, waY: 335, hiW: 76, hiY: 400, crY: 438, thW: 37, knY: 590, knW: 21, caW: 23, anY: 740, anW: 11, flY: 780, foot: 25,
			legC: 37, legK: 36, legA: 38, S: [74, 178], E: [98, 318], Wr: [112, 438], Hd: [117, 500], uaW: 16, elW: 13, wrW: 10, bust: 8 },
		boys: { label: "Boys", cm: 140, top: 220, hRx: 32, hRy: 42, hCy: 262, chinY: 302, neckW: 13, neckY: 314, shY: 328, shW: 64, chW: 54, apY: 370, waW: 48, waY: 455, hiW: 54, hiY: 500, crY: 530, thW: 27, knY: 645, knW: 18, caW: 19, anY: 748, anW: 10, flY: 780, foot: 23,
			legC: 27, legK: 30, legA: 33, S: [60, 338], E: [78, 442], Wr: [88, 530], Hd: [92, 580], uaW: 13, elW: 11, wrW: 9, bust: 0 },
		girls: { label: "Girls", cm: 138, top: 224, hRx: 31, hRy: 41, hCy: 265, chinY: 304, neckW: 12, neckY: 316, shY: 330, shW: 60, chW: 52, apY: 372, waW: 44, waY: 452, hiW: 56, hiY: 498, crY: 530, thW: 28, knY: 645, knW: 17, caW: 18, anY: 748, anW: 9.5, flY: 780, foot: 22,
			legC: 28, legK: 29, legA: 31, S: [57, 340], E: [75, 442], Wr: [85, 530], Hd: [89, 578], uaW: 12, elW: 10, wrW: 8.5, bust: 0 },
		baby: { label: "Baby", cm: 80, top: 378, hRx: 44, hRy: 50, hCy: 428, chinY: 476, neckW: 14, neckY: 484, shY: 494, shW: 58, chW: 56, apY: 525, waW: 57, waY: 600, hiW: 58, hiY: 630, crY: 655, thW: 29, knY: 712, knW: 21, caW: 21, anY: 758, anW: 13, flY: 782, foot: 22,
			legC: 29, legK: 31, legA: 32, S: [54, 502], E: [72, 565], Wr: [82, 618], Hd: [85, 650], uaW: 15, elW: 14, wrW: 12, bust: 0 },
	};
	FSA.FIGURES = Object.keys(BASE).map((k) => ({ id: k, label: BASE[k].label, cm: BASE[k].cm }));

	FSA.body = function (type, build) {
		const b0 = BASE[type] || BASE.men, b = clamp(build || 1, 0.8, 1.45);
		const B = Object.assign({}, b0, { type, build: b, cx: CX });
		const wide = ["neckW", "shW", "chW", "hiW", "thW", "knW", "caW", "anW", "uaW", "elW", "wrW", "legC", "legK", "legA"];
		wide.forEach((k) => (B[k] = b0[k] * (k === "neckW" ? 1 + (b - 1) * 0.5 : b)));
		B.waW = b0.waW * Math.pow(b, 1.45);
		if (b > 1.15) B.bellyW = (b - 1.15) * 40; else B.bellyW = 0;
		const dS = b0.shW * (b - 1), dC = b0.chW * (b - 1) + B.bellyW * 0.4;
		const pt = (a, dx) => P(CX + a[0] + dx, a[1]);
		B.S = pt(b0.S, dS); B.E = pt(b0.E, dC); B.Wr = pt(b0.Wr, dC); B.Hd = pt(b0.Hd, dC);
		B.k = (B.flY - B.top) / 750; // body scale
		if (type === "baby") B.k = 0.62;
		B.pxPerCm = (B.flY - B.top) / B.cm;
		B.arm = [B.S, B.E, B.Wr];
		// leg centre and half width of the bare leg at height y (right leg)
		B.legAt = function (y) {
			const pts = [[B.crY, B.legC, B.thW], [lerp(B.crY, B.knY, 0.5), lerp(B.legC, B.legK, 0.5), lerp(B.thW, B.knW, 0.55)], [B.knY, B.legK, B.knW], [B.knY + (B.anY - B.knY) * 0.33, lerp(B.legK, B.legA, 0.33), B.caW], [B.anY, B.legA, B.anW], [B.flY, B.legA + 2, B.anW]];
			if (y <= pts[0][0]) return { c: CX + pts[0][1], w: pts[0][2] };
			for (let i = 0; i < pts.length - 1; i++) {
				if (y <= pts[i + 1][0]) {
					const t = (y - pts[i][0]) / (pts[i + 1][0] - pts[i][0]);
					return { c: CX + lerp(pts[i][1], pts[i + 1][1], t), w: lerp(pts[i][2], pts[i + 1][2], t) };
				}
			}
			const l = pts[pts.length - 1];
			return { c: CX + l[1], w: l[2] };
		};
		// torso half width at height y
		B.torsoAt = function (y) {
			const pts = [[B.apY, B.chW], [B.apY + (B.waY - B.apY) * 0.35, B.chW - 2 + B.bust], [B.waY, B.waW + B.bellyW * 0.5], [B.hiY, B.hiW]];
			if (y <= pts[0][0]) return pts[0][1];
			for (let i = 0; i < pts.length - 1; i++) if (y <= pts[i + 1][0]) return lerp(pts[i][1], pts[i + 1][1], (y - pts[i][0]) / (pts[i + 1][0] - pts[i][0]));
			return B.hiW;
		};
		B.armW = (s) => {
			const L1 = len(sub(B.E, B.S)), L2 = len(sub(B.Wr, B.E));
			if (s <= L1) return lerp(B.uaW, B.elW, s / L1);
			return lerp(B.elW, B.wrW, clamp((s - L1) / L2, 0, 1));
		};
		B.armLens = [len(sub(B.E, B.S)), len(sub(B.Wr, B.E))];
		return B;
	};

	// ---------- figure (statue / mannequin) ----------
	FSA.TONES = {
		white: ["#f4f2ee", "#d9d4cc"], stone: ["#e3ded5", "#b9b1a4"], grey: ["#cfd3d8", "#9aa1aa"], black: ["#4a4e55", "#2a2d31"],
		skin1: ["#f7dcc9", "#e0b79c"], skin2: ["#ecc19f", "#cf9a74"], skin3: ["#d19a6e", "#ad744b"], skin4: ["#a46a45", "#7c4c2e"], skin5: ["#6b4129", "#4a2b19"], wood: ["#d8b48a", "#b48a5d"],
	};

	function armPath(B) {
		const k = B.k, pl = [B.S, B.E, B.Wr];
		const L = plen(pl);
		const o = [], i = [];
		const st = [0, B.armLens[0] * 0.45, B.armLens[0], B.armLens[0] + B.armLens[1] * 0.55, L];
		st.forEach((s) => {
			const a = along(pl, s), w = B.armW(s);
			o.push(add(a.p, mul(a.n, w)));
			i.push(add(a.p, mul(a.n, -w)));
		});
		const hd = along(pl, L);
		const handLen = len(sub(B.Hd, B.Wr));
		const hc = add(B.Wr, mul(hd.dir, handLen * 0.55));
		const hw = B.wrW * 1.25;
		const top = P(B.cx + B.shW - 4 * k, B.shY + 8 * k);
		const pit = P(B.cx + B.chW - 3 * k, B.apY + 4 * k);
		const pts = [top, ...o.slice(1), add(hc, mul(hd.n, hw)), add(B.Wr, mul(hd.dir, handLen)), add(hc, mul(hd.n, -hw * 0.9)), ...i.slice(1).reverse(), pit];
		return smooth(pts, true, 0.55);
	}
	function torsoPath(B) {
		const c = B.cx, k = B.k;
		const R = [];
		R.push(P(c + B.neckW, B.chinY + 4 * k));
		R.push(P(c + B.neckW + 1, B.neckY));
		R.push(P(c + B.shW * 0.62, B.shY - 2 * k));
		R.push(P(c + B.shW, B.shY + 14 * k));
		R.push(P(c + B.chW + 2, B.apY));
		R.push(P(c + B.chW - 1 + B.bust, B.apY + (B.waY - B.apY) * 0.35));
		R.push(P(c + B.waW + B.bellyW * 0.5, B.waY));
		R.push(P(c + B.hiW, B.hiY));
		const knee = B.legAt(B.knY), calf = B.legAt(B.knY + (B.anY - B.knY) * 0.33), ank = B.legAt(B.anY);
		R.push(P(B.legAt(B.crY + 40 * k).c + B.legAt(B.crY + 40 * k).w, B.crY + 40 * k));
		R.push(P(knee.c + knee.w, B.knY));
		R.push(P(calf.c + calf.w, B.knY + (B.anY - B.knY) * 0.33));
		R.push(P(ank.c + ank.w, B.anY));
		const right = R;
		const foot = [P(ank.c + ank.w + 3 * k, B.flY - 6 * k), P(ank.c + B.foot * 0.35, B.flY), P(ank.c - ank.w - 2 * k, B.flY - 1)];
		const inner = [P(ank.c - ank.w, B.anY), P(calf.c - calf.w * 0.85, B.knY + (B.anY - B.knY) * 0.33), P(knee.c - knee.w, B.knY), P(B.legAt(B.crY + 40 * k).c - B.legAt(B.crY + 40 * k).w * 0.95, B.crY + 40 * k), P(c + 2, B.crY)];
		const half = [...right, ...foot, ...inner];
		const all = [...half, ...half.slice().reverse().map(mx).slice(1, -1)];
		return smooth(all, true, 0.45);
	}
	FSA.figureSVG = function (B, opt, view) {
		opt = opt || {};
		const tone = FSA.TONES[opt.tone] || FSA.TONES.white, k = B.k, c = B.cx;
		const id = "fg" + (opt.uid || "");
		const defs = `<linearGradient id="${id}L" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${tone[1]}"/><stop offset=".32" stop-color="${tone[0]}"/><stop offset=".62" stop-color="${tone[0]}"/><stop offset="1" stop-color="${tone[1]}"/></linearGradient>
<radialGradient id="${id}H" cx=".42" cy=".35" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
		const fill = `url(#${id}L)`, stroke = tone[1];
		const arm = armPath(B);
		const head = `<ellipse cx="${c}" cy="${r1(B.hCy)}" rx="${r1(B.hRx)}" ry="${r1(B.hRy)}" fill="${fill}" stroke="${stroke}" stroke-width="1"/>
<ellipse cx="${r1(c - B.hRx * 0.2)}" cy="${r1(B.hCy - B.hRy * 0.3)}" rx="${r1(B.hRx * 0.55)}" ry="${r1(B.hRy * 0.5)}" fill="url(#${id}H)"/>`;
		const ears = view === "back" ? "" : `<ellipse cx="${r1(c - B.hRx + 1)}" cy="${r1(B.hCy + 4 * k)}" rx="${r1(5 * k)}" ry="${r1(10 * k)}" fill="${tone[1]}" opacity=".6"/><ellipse cx="${r1(c + B.hRx - 1)}" cy="${r1(B.hCy + 4 * k)}" rx="${r1(5 * k)}" ry="${r1(10 * k)}" fill="${tone[1]}" opacity=".6"/>`;
		const neckShade = `<path d="M${r1(c - B.neckW)} ${r1(B.chinY)} Q${c} ${r1(B.chinY + 16 * k)} ${r1(c + B.neckW)} ${r1(B.chinY)}" fill="none" stroke="${stroke}" stroke-width="${r1(6 * k)}" opacity=".35"/>`;
		const showHead = opt.head !== false;
		const body = `<g class="fsa-figure">
<path d="${d(mirror(arm))}" fill="${fill}" stroke="${stroke}" stroke-width="1"/><path d="${d(arm)}" fill="${fill}" stroke="${stroke}" stroke-width="1"/>
<path d="${d(torsoPath(B))}" fill="${fill}" stroke="${stroke}" stroke-width="1"/>
<ellipse cx="${r1(c - B.chW * 0.15)}" cy="${r1((B.apY + B.waY) / 2)}" rx="${r1(B.chW * 0.7)}" ry="${r1((B.waY - B.apY) * 0.6)}" fill="url(#${id}H)"/>
${showHead ? ears + head + neckShade : `<ellipse cx="${c}" cy="${r1(B.chinY + 2)}" rx="${r1(B.neckW + 1)}" ry="${r1(4 * k)}" fill="${tone[1]}"/>`}
</g>`;
		// neck + head overlay used by hoods / collars (drawn above garment layers)
		const neckTop = `<g class="fsa-figure"><path d="M${r1(c - B.neckW)} ${r1(B.chinY - 4)} L${r1(c - B.neckW - 1)} ${r1(B.neckY + 6 * k)} Q${c} ${r1(B.neckY + 14 * k)} ${r1(c + B.neckW + 1)} ${r1(B.neckY + 6 * k)} L${r1(c + B.neckW)} ${r1(B.chinY - 4)} Z" fill="${fill}" stroke="${stroke}" stroke-width="1"/>${showHead ? ears + head + neckShade : ""}</g>`;
		const headOnly = showHead ? `<g class="fsa-figure">${ears}${head}</g>` : "";
		return { defs, body, neckTop, headOnly };
	};

	// ---------- colour utils ----------
	function hex2rgb(h) {
		h = String(h || "#000").replace("#", "");
		if (h.length === 3) h = h.split("").map((c) => c + c).join("");
		const n = parseInt(h.slice(0, 6), 16) || 0;
		return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
	}
	const rgb2hex = (r, g, b) => "#" + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
	function shade(h, amt) { // amt -1..1
		const [r, g, b] = hex2rgb(h);
		const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
		return rgb2hex(r + (t - r) * p, g + (t - g) * p, b + (t - b) * p);
	}
	const lum = (h) => { const [r, g, b] = hex2rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
	FSA.c = { hex2rgb, rgb2hex, shade, lum };
	FSA.SWATCHES = ["#ffffff", "#f5f1e8", "#e9e4d8", "#d8d2c4", "#c9ccd1", "#9aa1aa", "#5f6670", "#2f3338", "#111111", "#1b2a4a", "#24477d", "#2f6fbd", "#6fa8dc", "#9fd3f0", "#0f766e", "#1f8a5b", "#4caf50", "#a3c76d", "#556b2f", "#8a7a3d",
		"#f6e05e", "#f4b400", "#f28c28", "#e4572e", "#c62828", "#8e1b2e", "#e91e63", "#f6a5c0", "#b39ddb", "#6a3fa0", "#7b4a2a", "#a0522d", "#c8a27a", "#e8c39e", "#ffd1dc", "#c0e8d5"];

	// ---------- pattern fills ----------
	// fill spec: "#hex" or {p:type, c1, c2, c3, s(scale 0.3-4), a(angle), img(url)}
	FSA.PATTERNS = [
		["solid", "Solid"], ["stripes", "Stripes"], ["vstripes", "Vertical stripes"], ["pinstripe", "Pinstripe"], ["gingham", "Gingham"], ["plaid", "Plaid / tartan"], ["checker", "Checkerboard"],
		["dots", "Polka dots"], ["camo", "Camouflage"], ["tiedye", "Tie-dye"], ["gradient", "Gradient"], ["chevron", "Chevron"], ["houndstooth", "Houndstooth"], ["leopard", "Leopard"], ["floral", "Floral"], ["mesh", "Mesh"],
		["argyle", "Argyle"], ["zigzag", "Zigzag"], ["stars", "Stars"], ["hearts", "Hearts"], ["waves", "Waves"], ["herringbone", "Herringbone"], ["digicamo", "Digital camo"], ["paisley", "Paisley"], ["colorblock", "Colour block"], ["ombre", "Ombre (3 colours)"], ["image", "All-over print (image)"],
	];
	const fkey = (f) => (typeof f === "string" ? f : JSON.stringify(f));
	function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
	FSA.base = (f) => (typeof f === "string" ? f : f && f.c1) || "#ffffff";
	// returns {fill, def}
	FSA.paint = function (f, uid) {
		if (!f) f = "#ffffff";
		if (typeof f === "string") return { fill: f, def: "" };
		if (f.p === "solid" || !f.p) return { fill: f.c1 || "#fff", def: "" };
		const id = "pt" + (uid || "") + hash(fkey(f));
		const c1 = f.c1 || "#ffffff", c2 = f.c2 || "#1b2a4a", c3 = f.c3 || shade(c2, 0.45);
		const s = clamp(f.s || 1, 0.2, 6), a = f.a || 0;
		const rot = a ? ` patternTransform="rotate(${a})"` : "";
		const box = (w, h, body, extra = "") => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${r1(w)}" height="${r1(h)}"${rot}${extra}><rect width="${r1(w)}" height="${r1(h)}" fill="${c1}"/>${body}</pattern>`;
		let def = "";
		switch (f.p) {
			case "stripes": { const w = 16 * s; def = box(w, w, `<rect y="0" width="${r1(w)}" height="${r1(w / 2)}" fill="${c2}"/>`); break; }
			case "vstripes": { const w = 16 * s; def = box(w, w, `<rect x="0" width="${r1(w / 2)}" height="${r1(w)}" fill="${c2}"/>`); break; }
			case "pinstripe": { const w = 12 * s; def = box(w, w, `<rect x="0" width="${r1(Math.max(0.8, w / 14))}" height="${r1(w)}" fill="${c2}"/>`); break; }
			case "gingham": { const w = 14 * s; def = box(w, w, `<rect width="${r1(w / 2)}" height="${r1(w)}" fill="${c2}" opacity=".5"/><rect width="${r1(w)}" height="${r1(w / 2)}" fill="${c2}" opacity=".5"/>`); break; }
			case "plaid": { const w = 40 * s; def = box(w, w, `<rect x="${r1(w * .1)}" width="${r1(w * .3)}" height="${r1(w)}" fill="${c2}" opacity=".55"/><rect y="${r1(w * .1)}" width="${r1(w)}" height="${r1(w * .3)}" fill="${c2}" opacity=".55"/><rect x="${r1(w * .62)}" width="${r1(w * .05)}" height="${r1(w)}" fill="${c3}" opacity=".8"/><rect y="${r1(w * .62)}" width="${r1(w)}" height="${r1(w * .05)}" fill="${c3}" opacity=".8"/><rect x="${r1(w * .8)}" width="${r1(w * .02)}" height="${r1(w)}" fill="${c2}"/><rect y="${r1(w * .8)}" width="${r1(w)}" height="${r1(w * .02)}" fill="${c2}"/>`); break; }
			case "checker": { const w = 20 * s; def = box(w, w, `<rect width="${r1(w / 2)}" height="${r1(w / 2)}" fill="${c2}"/><rect x="${r1(w / 2)}" y="${r1(w / 2)}" width="${r1(w / 2)}" height="${r1(w / 2)}" fill="${c2}"/>`); break; }
			case "dots": { const w = 18 * s; def = box(w, w, `<circle cx="${r1(w / 4)}" cy="${r1(w / 4)}" r="${r1(w / 7)}" fill="${c2}"/><circle cx="${r1(w * .75)}" cy="${r1(w * .75)}" r="${r1(w / 7)}" fill="${c2}"/>`); break; }
			case "mesh": { const w = 5 * s; def = box(w, w, `<circle cx="${r1(w / 2)}" cy="${r1(w / 2)}" r="${r1(w / 4.2)}" fill="${c2}" opacity=".55"/>`); break; }
			case "chevron": { const w = 24 * s; def = box(w, w / 2, `<path d="M0 ${r1(w / 2)} L${r1(w / 2)} 0 L${r1(w)} ${r1(w / 2)}" fill="none" stroke="${c2}" stroke-width="${r1(w / 7)}"/>`); break; }
			case "houndstooth": { const w = 16 * s; def = box(w, w, `<path d="M0 0h${r1(w / 2)}l${r1(w / 2)} ${r1(w / 2)}v${r1(w / 4)}l-${r1(w / 4)} -${r1(w / 4)}h-${r1(w / 4)}l${r1(w / 4)} ${r1(w / 4)}h-${r1(w / 4)}L0 ${r1(w / 4)}z M0 ${r1(w / 2)}l${r1(w / 2)} ${r1(w / 2)}H0z" fill="${c2}"/>`); break; }
			case "camo": {
				const w = 90 * s, bl = (cx, cy, rx, ry, col, rt) => `<ellipse cx="${r1(cx * w)}" cy="${r1(cy * w)}" rx="${r1(rx * w)}" ry="${r1(ry * w)}" transform="rotate(${rt} ${r1(cx * w)} ${r1(cy * w)})" fill="${col}"/>`;
				const c4 = f.c4 || shade(c1, -0.45);
				def = box(w, w, [bl(.2, .25, .18, .09, c2, 20), bl(.7, .2, .2, .1, c3, -30), bl(.5, .6, .22, .1, c4, 10), bl(.15, .8, .16, .08, c3, 50), bl(.85, .7, .14, .09, c2, -10), bl(.45, .05, .12, .06, c4, 0), bl(.95, .4, .1, .07, c4, 60), bl(.3, .45, .1, .06, c3, -40)].join(""));
				break;
			}
			case "leopard": {
				const w = 60 * s, sp = (x, y, r) => `<ellipse cx="${r1(x * w)}" cy="${r1(y * w)}" rx="${r1(r * w)}" ry="${r1(r * w * .75)}" fill="${c3}"/><ellipse cx="${r1(x * w)}" cy="${r1(y * w)}" rx="${r1(r * w * 1.25)}" ry="${r1(r * w)}" fill="none" stroke="${c2}" stroke-width="${r1(w * .03)}" stroke-dasharray="${r1(w * .07)} ${r1(w * .03)}"/>`;
				def = box(w, w, [sp(.2, .2, .07), sp(.65, .3, .06), sp(.4, .7, .08), sp(.85, .8, .05), sp(.1, .65, .05), sp(.6, .95, .04)].join(""));
				break;
			}
			case "floral": {
				const w = 46 * s, fl = (x, y, r, col) => { let p = ""; for (let i = 0; i < 5; i++) { const an = (i * 72 * Math.PI) / 180; p += `<circle cx="${r1(x * w + Math.cos(an) * r * w)}" cy="${r1(y * w + Math.sin(an) * r * w)}" r="${r1(r * w * .8)}" fill="${col}"/>`; } return p + `<circle cx="${r1(x * w)}" cy="${r1(y * w)}" r="${r1(r * w * .6)}" fill="${f.c4 || "#f6e05e"}"/>`; };
				def = box(w, w, fl(.25, .25, .08, c2) + fl(.75, .7, .07, c3) + `<path d="M${r1(w * .55)} ${r1(w * .15)} q${r1(w * .08)} ${r1(w * .05)} 0 ${r1(w * .12)}" stroke="${shade(c2, -0.3)}" fill="none"/>`);
				break;
			}
			case "argyle": { const w = 40 * s; def = box(w, w * 1.4, `<path d="M${r1(w / 2)} 0L${r1(w)} ${r1(w * .7)}L${r1(w / 2)} ${r1(w * 1.4)}L0 ${r1(w * .7)}Z" fill="${c2}"/><path d="M0 0L${r1(w)} ${r1(w * 1.4)}M${r1(w)} 0L0 ${r1(w * 1.4)}" stroke="${c3}" stroke-width="${r1(w / 22)}" stroke-dasharray="${r1(w / 12)} ${r1(w / 16)}"/>`); break; }
			case "zigzag": { const w = 22 * s; def = box(w, w / 1.6, `<path d="M0 ${r1(w / 2.2)} L${r1(w / 2)} ${r1(w / 8)} L${r1(w)} ${r1(w / 2.2)}" fill="none" stroke="${c2}" stroke-width="${r1(w / 5)}" stroke-linejoin="miter"/>`); break; }
			case "stars": { const w = 34 * s, st = (x, y, r) => { let p = ""; for (let i = 0; i < 10; i++) { const an = (Math.PI * i) / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; p += (i ? "L" : "M") + r1(x + Math.cos(an) * rr) + " " + r1(y + Math.sin(an) * rr); } return `<path d="${p}Z" fill="${c2}"/>`; }; def = box(w, w, st(w * .25, w * .28, w * .16) + st(w * .75, w * .76, w * .12)); break; }
			case "hearts": { const w = 30 * s, hp = (x, y, r) => `<path d="M${r1(x)} ${r1(y + r * .9)}C${r1(x - r * 1.5)} ${r1(y - r * .1)} ${r1(x - r * .7)} ${r1(y - r * 1.3)} ${r1(x)} ${r1(y - r * .45)}C${r1(x + r * .7)} ${r1(y - r * 1.3)} ${r1(x + r * 1.5)} ${r1(y - r * .1)} ${r1(x)} ${r1(y + r * .9)}Z" fill="${c2}"/>`; def = box(w, w, hp(w * .25, w * .3, w * .12) + hp(w * .75, w * .78, w * .1)); break; }
			case "waves": { const w = 30 * s; def = box(w, w / 2, `<path d="M0 ${r1(w / 4)} Q${r1(w / 4)} 0 ${r1(w / 2)} ${r1(w / 4)} T${r1(w)} ${r1(w / 4)}" fill="none" stroke="${c2}" stroke-width="${r1(w / 10)}"/>`); break; }
			case "herringbone": { const w = 16 * s; def = box(w, w, `<path d="M0 0L${r1(w / 2)} ${r1(w / 2)}L0 ${r1(w)}M${r1(w / 2)} 0L${r1(w)} ${r1(w / 2)}L${r1(w / 2)} ${r1(w)}" fill="none" stroke="${c2}" stroke-width="${r1(w / 7)}"/>`); break; }
			case "digicamo": { const w = 48 * s, q = w / 8, cells = [[0, 0, c2], [1, 0, c2], [1, 1, c2], [4, 1, c3], [5, 1, c3], [5, 2, c3], [2, 3, c2], [3, 3, c2], [3, 4, c2], [6, 4, c3], [7, 4, c3], [6, 5, c3], [0, 5, c3], [0, 6, c3], [1, 6, c3], [4, 6, c2], [4, 7, c2], [5, 7, c2], [7, 0, f.c4 || shade(c1, -0.45)], [2, 6, f.c4 || shade(c1, -0.45)], [6, 2, f.c4 || shade(c1, -0.45)]]; def = box(w, w, cells.map(([x, y, col]) => `<rect x="${r1(x * q)}" y="${r1(y * q)}" width="${r1(q)}" height="${r1(q)}" fill="${col}"/>`).join("")); break; }
			case "paisley": { const w = 50 * s, pz = (x, y, r, rt, col) => `<g transform="translate(${r1(x * w)} ${r1(y * w)}) rotate(${rt})"><path d="M0 ${r1(r)}C${r1(-r * 1.1)} ${r1(r)} ${r1(-r)} ${r1(-r * .4)} 0 ${r1(-r * .5)}C${r1(r * .8)} ${r1(-r * .6)} ${r1(r * .9)} ${r1(-r * 1.4)} ${r1(r * .3)} ${r1(-r * 1.6)}C${r1(r * 1.6)} ${r1(-r * 1.2)} ${r1(r * 1.3)} ${r1(r)} 0 ${r1(r)}Z" fill="${col}"/><circle r="${r1(r * .3)}" fill="${c1}"/></g>`; def = box(w, w, pz(.28, .32, w * .12, -20, c2) + pz(.76, .78, w * .1, 160, c3)); break; }
			case "colorblock": { def = `<linearGradient id="${id}" gradientTransform="rotate(${90 + a} .5 .5)"><stop offset="0" stop-color="${c1}"/><stop offset=".333" stop-color="${c1}"/><stop offset=".333" stop-color="${c2}"/><stop offset=".666" stop-color="${c2}"/><stop offset=".666" stop-color="${c3}"/><stop offset="1" stop-color="${c3}"/></linearGradient>`; break; }
			case "ombre": { def = `<linearGradient id="${id}" gradientTransform="rotate(${90 + a} .5 .5)"><stop offset="0" stop-color="${c1}"/><stop offset=".5" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient>`; break; }
			case "tiedye": {
				const w = 170 * s, bl = (x, y, rx, ry, col) => `<ellipse cx="${r1(x * w)}" cy="${r1(y * w)}" rx="${r1(rx * w)}" ry="${r1(ry * w)}" fill="${col}"/>`;
				const blobs = [bl(.2, .25, .28, .2, c2), bl(.75, .3, .22, .26, c3), bl(.5, .75, .3, .2, c2), bl(.05, .8, .2, .18, c3), bl(.95, .85, .2, .2, c2), bl(.55, .05, .18, .12, c3), bl(1.05, .25, .18, .2, c2), bl(-.05, .3, .14, .18, c3)].join("");
				def = `<filter id="${id}f" filterUnits="userSpaceOnUse" x="${r1(-w)}" y="${r1(-w)}" width="${r1(3 * w)}" height="${r1(3 * w)}"><feGaussianBlur stdDeviation="${r1(w * 0.07)}"/></filter><pattern id="${id}" patternUnits="userSpaceOnUse" width="${r1(w)}" height="${r1(w)}"${rot}><rect width="${r1(w)}" height="${r1(w)}" fill="${c1}"/><g filter="url(#${id}f)">${[-1, 0, 1].map((ox) => [-1, 0, 1].map((oy) => `<g transform="translate(${r1(ox * w)} ${r1(oy * w)})">${blobs}${bl(.35, .5, .08, .08, c1)}${bl(.8, .6, .07, .07, c1)}</g>`).join("")).join("")}</g></pattern>`;
				break;
			}
			case "gradient": {
				def = `<linearGradient id="${id}" gradientTransform="rotate(${90 + a} .5 .5)"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
				break;
			}
			case "image": {
				const w = 120 * s;
				def = `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${r1(w)}" height="${r1(w)}"${rot}><rect width="${r1(w)}" height="${r1(w)}" fill="${c1}"/>${f.img ? `<image href="${esc(f.img)}" width="${r1(w)}" height="${r1(w)}" preserveAspectRatio="xMidYMid slice"/>` : ""}</pattern>`;
				break;
			}
			default: return { fill: c1, def: "" };
		}
		return { fill: `url(#${id})`, def };
	};

	// ---------- colour palettes ----------
	// each palette: [name, group, [main, accent, trim, bottom, ink]]
	FSA.PALETTES = [
		["Midnight gold", "Trending", ["#1b2a4a", "#f4b400", "#ffffff", "#2f3338", "#f4b400"]], ["Sage & sand", "Trending", ["#a3b18a", "#e9e4d8", "#588157", "#dad7cd", "#344e41"]], ["Terracotta", "Trending", ["#c8553d", "#f4e3c1", "#2f3338", "#8a7a3d", "#ffffff"]],
		["Digital lavender", "Trending", ["#b39ddb", "#f5f3ff", "#6a3fa0", "#2f3338", "#ffffff"]], ["Mocha", "Trending", ["#7b4a2a", "#e8c39e", "#3b2a1a", "#c8a27a", "#f5f1e8"]], ["Cobalt", "Trending", ["#2f6fbd", "#ffffff", "#111111", "#1b2a4a", "#ffffff"]],
		["Baby pastels", "Pastel", ["#ffd1dc", "#c0e8d5", "#9fd3f0", "#fff3b0", "#6a3fa0"]], ["Mint cream", "Pastel", ["#c0e8d5", "#ffffff", "#0f766e", "#e9e4d8", "#0f766e"]], ["Peach blush", "Pastel", ["#f8c8b0", "#fff1e6", "#e4572e", "#f5f1e8", "#8e1b2e"]], ["Sky lilac", "Pastel", ["#cfe3ff", "#e9d8fd", "#6a3fa0", "#ffffff", "#24477d"]],
		["Desert", "Earth", ["#c8a27a", "#8a7a3d", "#556b2f", "#e9e4d8", "#3b2a1a"]], ["Forest", "Earth", ["#556b2f", "#2f3338", "#c8a27a", "#3d3b2a", "#f5f1e8"]], ["Clay", "Earth", ["#a0522d", "#e8c39e", "#5f3b25", "#d8d2c4", "#ffffff"]], ["Stone", "Earth", ["#d8d2c4", "#5f6670", "#2f3338", "#9aa1aa", "#111111"]],
		["Volt", "Neon", ["#111111", "#d4ff00", "#ffffff", "#111111", "#d4ff00"]], ["Cyber pink", "Neon", ["#ff2d95", "#111111", "#22d3ee", "#1f2937", "#ffffff"]], ["Blaze", "Neon", ["#ff6b00", "#111111", "#ffffff", "#2f3338", "#111111"]], ["Ice", "Neon", ["#22d3ee", "#0f172a", "#ffffff", "#1e293b", "#0f172a"]],
		["Jet black", "Monochrome", ["#111111", "#2f3338", "#ffffff", "#111111", "#ffffff"]], ["Optic white", "Monochrome", ["#ffffff", "#e5e7eb", "#111111", "#d1d5db", "#111111"]], ["Heather grey", "Monochrome", ["#9aa1aa", "#5f6670", "#ffffff", "#2f3338", "#111111"]],
		["Corporate navy", "Corporate", ["#1b2a4a", "#ffffff", "#2f6fbd", "#2f3338", "#ffffff"]], ["Fibersoft gold", "Corporate", ["#1b2333", "#d4a94f", "#f5f1e8", "#1b2333", "#d4a94f"]], ["Clinic", "Corporate", ["#e0f2fe", "#0f766e", "#ffffff", "#1e3a5f", "#0f766e"]], ["Hi-vis", "Corporate", ["#f6e05e", "#1b2a4a", "#d9dde2", "#1b2a4a", "#111111"]],
		["Home kit red", "Sports", ["#c62828", "#ffffff", "#111111", "#ffffff", "#ffffff"]], ["Away kit", "Sports", ["#ffffff", "#1b2a4a", "#c62828", "#1b2a4a", "#1b2a4a"]], ["Green field", "Sports", ["#1f8a5b", "#ffffff", "#f4b400", "#ffffff", "#ffffff"]], ["Royal & white", "Sports", ["#24477d", "#ffffff", "#f4b400", "#24477d", "#ffffff"]],
		["Classic indigo", "Denim", ["#2f4f7f", "#d4892a", "#c8a27a", "#1f3557", "#f5f1e8"]], ["Light wash", "Denim", ["#6f8fb8", "#d4892a", "#e9e4d8", "#4a6fa5", "#1b2a4a"]], ["Black denim", "Denim", ["#2f3338", "#9aa1aa", "#c9ccd1", "#111111", "#ffffff"]],
		["Olive drab", "Military", ["#556b2f", "#3d3b2a", "#c8a27a", "#3d3b2a", "#e9e4d8"]], ["Navy ops", "Military", ["#1b2a4a", "#3d3b2a", "#9aa1aa", "#2f3338", "#e9e4d8"]], ["Khaki", "Military", ["#c3b091", "#556b2f", "#3b2a1a", "#8a7a3d", "#3b2a1a"]],
		["Wedding maroon", "Eastern", ["#7b1e2b", "#d4a94f", "#f5e6c8", "#f5e6c8", "#d4a94f"]], ["Mehndi green", "Eastern", ["#5b7f2c", "#f4b400", "#e4572e", "#f5f1e8", "#f4b400"]], ["Eid white", "Eastern", ["#f5f1e8", "#c8a27a", "#ffffff", "#f5f1e8", "#7b4a2a"]], ["Royal teal", "Eastern", ["#0f5e63", "#d4a94f", "#f5e6c8", "#0f5e63", "#d4a94f"]],
		["Candy", "Kids", ["#ff6fb5", "#6fd3ff", "#fff35c", "#7c5cff", "#ffffff"]], ["Dino", "Kids", ["#7ac943", "#f6e05e", "#1f8a5b", "#2f6fbd", "#ffffff"]], ["Sunshine", "Kids", ["#f6e05e", "#e4572e", "#2f6fbd", "#1b2a4a", "#e4572e"]], ["Ocean", "Kids", ["#2f6fbd", "#9fd3f0", "#f6e05e", "#1b2a4a", "#ffffff"]],
	];
	FSA.PALETTE_GROUPS = Array.from(new Set(FSA.PALETTES.map((p) => p[1])));

	// ---------- fabrics (texture overlay) ----------
	FSA.FABRICS = [
		["cotton", "Cotton jersey"], ["heather", "Heather"], ["fleece", "Fleece"], ["denim", "Denim"], ["rib", "Rib knit"], ["pique", "Piqué (polo)"], ["mesh", "Sport mesh"],
		["poly", "Polyester / dry-fit"], ["satin", "Satin / silk"], ["linen", "Linen"], ["corduroy", "Corduroy"], ["twill", "Twill / chino"], ["leather", "Leather"], ["nylon", "Nylon (shell)"], ["wool", "Wool knit"], ["none", "Flat (no texture)"],
	];
	FSA.fabricDefs = function (uid) {
		const u = uid || "";
		return `<filter id="fx${u}noise" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".9"/></feComponentTransfer></filter>
<filter id="fx${u}fleece" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".35" numOctaves="3" seed="9"/><feColorMatrix type="saturate" values="0"/></filter>
<filter id="fx${u}heather" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.6 .25" numOctaves="2" seed="2"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="discrete" tableValues="0 .5 1 1"/><feFuncG type="discrete" tableValues="0 .5 1 1"/><feFuncB type="discrete" tableValues="0 .5 1 1"/></feComponentTransfer></filter>
<pattern id="tx${u}denim" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="6" height="6" fill="#fff"/><path d="M0 6L6 0M-1.5 1.5L1.5 -1.5M4.5 7.5L7.5 4.5" stroke="#5b6b85" stroke-width="1.6" opacity=".55"/></pattern>
<pattern id="tx${u}twill" patternUnits="userSpaceOnUse" width="5" height="5"><rect width="5" height="5" fill="#fff"/><path d="M0 5L5 0" stroke="#999" stroke-width=".8" opacity=".55"/></pattern>
<pattern id="tx${u}rib" patternUnits="userSpaceOnUse" width="4" height="10"><rect width="4" height="10" fill="#fff"/><rect width="1.4" height="10" fill="#aaa"/></pattern>
<pattern id="tx${u}cord" patternUnits="userSpaceOnUse" width="7" height="10"><rect width="7" height="10" fill="#fff"/><rect width="3" height="10" fill="#bbb"/><rect x="3" width="1" height="10" fill="#888"/></pattern>
<pattern id="tx${u}pique" patternUnits="userSpaceOnUse" width="4" height="4"><rect width="4" height="4" fill="#fff"/><circle cx="1" cy="1" r=".9" fill="#aaa"/><circle cx="3" cy="3" r=".9" fill="#aaa"/></pattern>
<pattern id="tx${u}mesh" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="6" height="6" fill="#fff"/><circle cx="3" cy="3" r="1.6" fill="#8a8a8a"/></pattern>
<pattern id="tx${u}linen" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="6" height="6" fill="#fff"/><path d="M0 1.5H6M0 4.2H6" stroke="#bbb" stroke-width=".7"/><path d="M1.2 0V6M4 0V6" stroke="#ccc" stroke-width=".6"/></pattern>
<pattern id="tx${u}wool" patternUnits="userSpaceOnUse" width="8" height="8"><rect width="8" height="8" fill="#fff"/><path d="M0 0L4 4L8 0M0 4L4 8L8 4" stroke="#aaa" fill="none" stroke-width="1"/></pattern>
<pattern id="tx${u}nylon" patternUnits="userSpaceOnUse" width="8" height="8"><rect width="8" height="8" fill="#fff"/><path d="M0 4H8M4 0V8" stroke="#ccc" stroke-width=".5"/></pattern>
<linearGradient id="tx${u}sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#cfcfcf"/><stop offset=".5" stop-color="#fff"/><stop offset=".7" stop-color="#bdbdbd"/><stop offset="1" stop-color="#fff"/></linearGradient>`;
	};
	// overlay markup for a fabric over a clip region (bbox rect)
	FSA.fabricOverlay = function (fabric, uid, bb) {
		const u = uid || "", R = (fill, op, extra = "") => `<rect x="${r1(bb.x)}" y="${r1(bb.y)}" width="${r1(bb.w)}" height="${r1(bb.h)}" fill="${fill}" opacity="${op}" style="mix-blend-mode:multiply"${extra}/>`;
		switch (fabric) {
			case "none": return "";
			case "heather": return R("#fff", 0.28, ` filter="url(#fx${u}heather)"`);
			case "fleece": return R("#fff", 0.08, ` filter="url(#fx${u}fleece)"`) + R("#fff", 0.06, ` filter="url(#fx${u}noise)"`);
			case "denim": return R(`url(#tx${u}denim)`, 0.55) + R("#fff", 0.12, ` filter="url(#fx${u}noise)"`);
			case "twill": return R(`url(#tx${u}twill)`, 0.5);
			case "rib": return R(`url(#tx${u}rib)`, 0.45);
			case "corduroy": return R(`url(#tx${u}cord)`, 0.5);
			case "pique": return R(`url(#tx${u}pique)`, 0.4);
			case "mesh": return R(`url(#tx${u}mesh)`, 0.35);
			case "linen": return R(`url(#tx${u}linen)`, 0.5) + R("#fff", 0.1, ` filter="url(#fx${u}noise)"`);
			case "wool": return R(`url(#tx${u}wool)`, 0.4) + R("#fff", 0.12, ` filter="url(#fx${u}fleece)"`);
			case "nylon": return R(`url(#tx${u}nylon)`, 0.4) + R(`url(#tx${u}sheen)`, 0.25);
			case "satin": return R(`url(#tx${u}sheen)`, 0.35);
			case "leather": return R(`url(#tx${u}sheen)`, 0.3) + R("#fff", 0.22, ` filter="url(#fx${u}fleece)"`);
			case "poly": return R("#fff", 0.06, ` filter="url(#fx${u}noise)"`);
			default: return R("#fff", 0.1, ` filter="url(#fx${u}noise)"`); // cotton
		}
	};
})();

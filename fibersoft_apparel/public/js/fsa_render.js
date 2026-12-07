/* Fibersoft Apparel Studio — renderer: design → SVG, artwork elements, trims, effects, export */
(function () {
	const FSA = window.FSA;
	const { r1, P, clamp, esc } = FSA.u;
	const { shade, lum } = FSA.c;

	const SLOT_ORDER = ["socks", "feet", "bottom", "full", "top", "neck", "belt", "apron", "overall", "outer", "hands", "wrist", "bag", "face", "headband", "head"];
	FSA.SLOT_ORDER = SLOT_ORDER;
	let _uid = 0;
	FSA.uid = (p) => (p || "x") + Date.now().toString(36).slice(-4) + (++_uid).toString(36) + Math.random().toString(36).slice(2, 5);

	FSA.newDesign = function (figure) {
		return {
			v: 1, title: "Untitled design",
			figure: { type: figure || "men", build: 1, tone: "white", head: true, show: true },
			bg: "#f4f5f7", pieces: [], views: { front: [], back: [] }, colorways: [{ name: "Main" }], cw: 0, meta: {},
		};
	};
	FSA.newPiece = function (styleId) {
		const st = FSA.STYLE[styleId];
		return { uid: FSA.uid("p"), style: styleId, opts: st.gens.map(() => ({})), colors: JSON.parse(JSON.stringify(st.colors || {})), fabric: st.fabric || "cotton", thread: st.thread || "" };
	};
	FSA.addPiece = function (design, styleId) {
		const st = FSA.STYLE[styleId];
		const kill = st.slot === "full" ? ["top", "bottom", "full", "overall"] : st.slot === "overall" ? ["bottom", "full", "overall"] : st.slot === "bottom" ? ["bottom", "full", "overall"] : st.slot === "top" ? ["top", "full"] : [st.slot];
		const keep = design.pieces.filter((p) => !kill.includes(FSA.STYLE[p.style]?.slot));
		const old = design.pieces.find((p) => FSA.STYLE[p.style]?.slot === st.slot);
		const np = FSA.newPiece(styleId);
		if (old && old.colors && old.colors.body && st.slot !== "socks") np.colors.body = old.colors.body; // keep the colour the user chose
		keep.push(np);
		keep.sort((a, b) => SLOT_ORDER.indexOf(FSA.STYLE[a.style].slot) - SLOT_ORDER.indexOf(FSA.STYLE[b.style].slot));
		design.pieces = keep;
		return np;
	};
	FSA.genOpts = (piece, i) => Object.assign({}, FSA.STYLE[piece.style].gens[i][1], (piece.opts || [])[i] || {});

	const FALLBACK = { zip: "#c9ccd1", buttons: "#f1efe9", rivet: "#c8a27a", inner: "#ffffff", tie: "#8e1b2e", label: "#a0522d", lining: null, stripe: "#ffffff", pompom: "#ffffff", heel: null, toe: null, panel: "#ffffff", band: "#111111", sandwich: "#111111", belt: "#3b2a1a" };
	FSA.colorOf = function (piece, key) {
		const c = piece.colors || {};
		if (c[key] != null) return c[key];
		const st = FSA.STYLE[piece.style];
		if (st && st.colors[key] != null) return st.colors[key];
		if (key === "lining") return shade(FSA.base(c.hood || c.body || "#fff"), -0.18);
		if (key === "heel" || key === "toe") return c.body || "#fff";
		if (FALLBACK[key]) return FALLBACK[key];
		return c.body || (st && st.colors.body) || "#ffffff";
	};
	const strokeFor = (base) => (lum(base) < 0.22 ? shade(base, 0.28) : shade(base, -0.34));
	FSA.threadOf = function (piece) {
		if (piece.thread) return piece.thread;
		const st = FSA.STYLE[piece.style];
		if (st && st.thread) return st.thread;
		const b = FSA.base(FSA.colorOf(piece, "body"));
		return lum(b) > 0.55 ? shade(b, -0.3) : shade(b, 0.3);
	};

	// compute geometry for a piece in a view
	FSA.pieceGeo = function (B, piece, view) {
		const st = FSA.STYLE[piece.style];
		const out = { items: [], folds: [], anchors: {} };
		st.gens.forEach((g, i) => {
			const r = FSA.GENS[g[0]](B, FSA.genOpts(piece, i), view);
			const late = r.items.filter((x) => x.late), rest = r.items.filter((x) => !x.late);
			out.items.push(...rest);
			out._late = (out._late || []).concat(late);
			out.folds.push(...r.folds);
			Object.assign(out.anchors, r.anchors);
		});
		if (out._late) out.items.push(...out._late);
		return out;
	};

	// ---------- effects ----------
	FSA.MODES = [["mannequin", "Mannequin"], ["ghost", "Ghost"], ["flat", "Flat colour"], ["sketch", "Tech sketch"]];
	FSA.EFFECTS = [["", "None"], ["embroidery", "Embroidery"], ["puff", "Puff / raised"], ["distressed", "Distressed / vintage"], ["shadow", "Drop shadow"], ["glow", "Glow"], ["emboss", "Emboss / deboss"]];
	const fxDefs = (u) => `<filter id="ef${u}embroidery" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="1.2 .12" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="b"/><feSpecularLighting in="b" surfaceScale="2.2" specularConstant=".55" specularExponent="14" lighting-color="#fff" result="s"><feDistantLight azimuth="235" elevation="50"/></feSpecularLighting><feComposite in="s" in2="d" operator="in" result="s2"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .35 0" result="nn"/><feComposite in="nn" in2="d" operator="in" result="tex"/><feMerge><feMergeNode in="d"/><feMergeNode in="tex"/><feMergeNode in="s2"/></feMerge></filter>
<filter id="ef${u}puff" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="2" result="b"/><feSpecularLighting in="b" surfaceScale="4" specularConstant=".8" specularExponent="20" lighting-color="#fff" result="s"><feDistantLight azimuth="225" elevation="45"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feOffset in="b" dx="1.5" dy="2" result="o"/><feFlood flood-color="#000" flood-opacity=".25"/><feComposite in2="o" operator="in" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/><feMergeNode in="s2"/></feMerge></filter>
<filter id="ef${u}distressed" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="11" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.55" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
<filter id="ef${u}shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="2" dy="3" stdDeviation="2.2" flood-opacity=".35"/></filter>
<filter id="ef${u}glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="4" result="b"/><feFlood flood-color="#fff" flood-opacity=".9"/><feComposite in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="ef${u}emboss" x="0" y="0" width="100%" height="100%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="b"/><feSpecularLighting in="b" surfaceScale="3" specularConstant=".7" specularExponent="16" lighting-color="#fff" result="s"><feDistantLight azimuth="45" elevation="40"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".6" k4="0"/></filter>
<filter id="ef${u}white"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter>
<filter id="ef${u}soft"><feGaussianBlur stdDeviation="2.4"/></filter>
<filter id="ef${u}gray"><feColorMatrix type="saturate" values="0"/></filter>
<linearGradient id="sh${u}H" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".26"/><stop offset=".13" stop-color="#000" stop-opacity=".07"/><stop offset=".42" stop-color="#000" stop-opacity="0"/><stop offset=".58" stop-color="#000" stop-opacity="0"/><stop offset=".87" stop-color="#000" stop-opacity=".07"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient>
<linearGradient id="sh${u}V" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity=".02"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
<radialGradient id="sh${u}L" cx=".42" cy=".3" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="sh${u}Q" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset=".25" stop-color="#000" stop-opacity="0"/><stop offset=".55" stop-color="#fff" stop-opacity=".12"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>
<radialGradient id="mt${u}gold" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fff6d5"/><stop offset=".5" stop-color="#d4a94f"/><stop offset="1" stop-color="#8a6420"/></radialGradient>
<radialGradient id="mt${u}silver" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#b9bec6"/><stop offset="1" stop-color="#6c727b"/></radialGradient>`;

	// ---------- shapes / trims ----------
	FSA.SHAPES = [["rect", "Rectangle"], ["rounded", "Rounded box"], ["circle", "Circle"], ["triangle", "Triangle"], ["star", "Star"], ["heart", "Heart"], ["hexagon", "Hexagon"], ["diamond", "Diamond"], ["shield", "Shield badge"], ["banner", "Ribbon banner"], ["burst", "Starburst"], ["arrow", "Arrow"], ["line", "Line"], ["ring", "Ring"]];
	function shapeD(kind, w, h) {
		const x = -w / 2, y = -h / 2;
		const star = (n, inner) => { let s = ""; for (let i = 0; i < n * 2; i++) { const a = (Math.PI * i) / n - Math.PI / 2, r = i % 2 ? inner : 1; s += (i ? "L" : "M") + r1((Math.cos(a) * r * w) / 2) + " " + r1((Math.sin(a) * r * h) / 2); } return s + "Z"; };
		switch (kind) {
			case "rounded": { const r = Math.min(w, h) * 0.18; return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`; }
			case "circle": return `M${x} 0A${w / 2} ${h / 2} 0 1 0 ${-x} 0A${w / 2} ${h / 2} 0 1 0 ${x} 0Z`;
			case "ring": return `M${x} 0A${w / 2} ${h / 2} 0 1 0 ${-x} 0A${w / 2} ${h / 2} 0 1 0 ${x} 0ZM${x * 0.78} 0A${w * 0.39} ${h * 0.39} 0 1 1 ${-x * 0.78} 0A${w * 0.39} ${h * 0.39} 0 1 1 ${x * 0.78} 0Z`;
			case "triangle": return `M0 ${y}L${-x} ${-y}L${x} ${-y}Z`;
			case "star": return star(5, 0.45);
			case "burst": return star(14, 0.78);
			case "hexagon": return `M${x * 0.5} ${y}H${-x * 0.5}L${-x} 0L${-x * 0.5} ${-y}H${x * 0.5}L${x} 0Z`;
			case "diamond": return `M0 ${y}L${-x} 0L0 ${-y}L${x} 0Z`;
			case "heart": return `M0 ${r1(h * 0.42)}C${r1(-w * 0.62)} ${r1(-h * 0.05)} ${r1(-w * 0.32)} ${r1(-h * 0.62)} 0 ${r1(-h * 0.22)}C${r1(w * 0.32)} ${r1(-h * 0.62)} ${r1(w * 0.62)} ${r1(-h * 0.05)} 0 ${r1(h * 0.42)}Z`;
			case "shield": return `M${x} ${y}H${-x}V${r1(h * 0.05)}Q${-x} ${r1(h * 0.32)} 0 ${-y}Q${x} ${r1(h * 0.32)} ${x} ${r1(h * 0.05)}Z`;
			case "banner": return `M${x} ${y + h * 0.25}H${x + w * 0.15}V${y}H${-x - w * 0.15}V${y + h * 0.25}H${-x}L${-x - w * 0.07} ${y + h * 0.62}L${-x} ${-y}H${-x - w * 0.15}V${y + h * 0.75}H${x + w * 0.15}V${-y}H${x}L${x + w * 0.07} ${y + h * 0.62}Z`;
			case "arrow": return `M${x} ${y + h * 0.3}H${w * 0.15}V${y}L${-x} 0L${w * 0.15} ${-y}V${-y - h * 0.3}H${x}Z`;
			case "line": return `M${x} 0H${-x}`;
			default: return `M${x} ${y}H${-x}V${-y}H${x}Z`;
		}
	}
	FSA.shapeD = shapeD;
	FSA.fxDefs = fxDefs;
	// trim families → variants  [key, label, w, h]
	FSA.TRIM_FAMILIES = [
		["pocket", "Pockets", [["pocket_patch", "Square patch", 46, 50], ["pocket_round", "Rounded patch", 46, 50], ["pocket_pointed", "Pointed patch", 46, 54], ["pocket_banded", "Contrast band", 46, 50], ["pocket_flap", "Flap & button", 46, 52], ["pocket_flap_v", "V-flap & snap", 46, 56], ["pocket_cargo", "Cargo", 40, 56], ["pocket_bellows", "Bellows", 44, 58], ["pocket_welt", "Welt", 46, 10], ["pocket_jet", "Jet (double welt)", 46, 12], ["pocket_zip", "Zip pocket", 50, 8], ["pocket_phone", "Phone zip pocket", 10, 50], ["pocket_kangaroo", "Kangaroo", 120, 62], ["pocket_slant", "Slant hand pocket", 30, 46], ["pocket_coin", "Coin pocket", 22, 18], ["pocket_pen", "Pen / sleeve pocket", 24, 40], ["pocket_jeans_arc", "Jeans back (arc)", 40, 46], ["pocket_jeans_wave", "Jeans back (wave)", 40, 46], ["pocket_jeans_v", "Jeans back (V)", 40, 46]]],
		["zip", "Zips & pullers", [["zip_v", "Metal zip", 10, 140], ["zip_coil", "Coil zip", 8, 140], ["zip_vislon", "Chunky vislon zip", 12, 140], ["zip_invisible", "Invisible zip", 6, 140], ["zip_contrast", "Contrast tape zip", 12, 140], ["zip_twoway", "Two-way zip", 10, 140], ["zip_h", "Horizontal zip", 120, 10], ["zip_puller", "Tab puller", 8, 18], ["zip_ring", "Ring puller", 10, 20], ["zip_cord", "Cord loop puller", 8, 26], ["zip_logo", "Logo plate puller", 12, 22]]],
		["button", "Buttons & studs", [["button", "4-hole button", 10, 10], ["button_2hole", "2-hole button", 10, 10], ["button_shank", "Metal shank", 10, 10], ["button_pearl", "Pearl snap", 10, 10], ["button_wood", "Wooden button", 12, 12], ["button_covered", "Fabric covered", 10, 10], ["button_logo", "Logo metal button", 12, 12], ["button_jeans", "Jeans tack button", 12, 12], ["button_row", "Button row", 10, 150], ["snap", "Press stud", 10, 10], ["toggle", "Horn toggle", 10, 26], ["rivet", "Rivet", 6, 6], ["eyelet", "Eyelet", 8, 8]]],
		["label", "Labels & tags", [["label_woven", "Woven label", 46, 18], ["label_loop", "Folded loop label", 16, 26], ["label_leather", "Leather patch", 52, 30], ["label_rubber", "Rubber / PVC badge", 44, 22], ["label_size", "Size label", 20, 14], ["label_printed", "Printed neck label", 46, 24], ["label_flag", "Side-seam flag", 12, 22], ["label_hangtag", "Hang tag", 30, 52]]],
		["patch", "Patches & badges", [["patch_round", "Round patch", 50, 50], ["patch_shield", "Shield patch", 46, 54], ["patch_rect", "Name patch", 70, 26], ["patch_hex", "Hexagon patch", 50, 46], ["patch_star", "Star patch", 52, 50], ["patch_oval", "Vintage oval", 62, 40], ["patch_flag", "Flag patch", 60, 38], ["patch_rocker", "Arc rocker", 80, 28], ["patch_chenille", "Chenille letter", 46, 54], ["patch_ribbon", "Ribbon banner", 90, 26]]],
		["cord", "Cords & hardware", [["drawcord", "Round drawcords", 30, 80], ["drawcord_flat", "Flat drawcords", 30, 80], ["drawcord_knot", "Knotted drawcords", 30, 80], ["stopper", "Cord stopper", 12, 18], ["d_ring", "D-ring", 16, 16], ["buckle", "Side-release buckle", 36, 18], ["belt_buckle", "Belt buckle", 28, 22], ["hanger_loop", "Hanger loop", 14, 20], ["velcro", "Velcro panel", 60, 26], ["reflective", "Reflective tape", 140, 8], ["tape", "Twill tape / stripe", 140, 6], ["piping", "Piping", 140, 4], ["elastic", "Elastic band", 120, 14], ["lace", "Lace trim", 120, 12]]],
	];
	FSA.TRIMS = [];
	FSA.TRIM_FAMILY = {};
	FSA.TRIM_FAMILIES.forEach(([fid, , items]) => items.forEach((t) => { FSA.TRIMS.push(t); FSA.TRIM_FAMILY[t[0]] = fid; }));
	FSA.TRIM = {};
	FSA.TRIMS.forEach((t) => (FSA.TRIM[t[0]] = t));
	function trimSVG(el, u) {
		const w = el.w, h = el.h, x = -w / 2, y = -h / 2, c1 = el.fill || "#e9e4d8", c2 = el.accent || shade(FSA.base(c1), -0.35), th = el.thread || (lum(FSA.base(c1)) > 0.5 ? shade(FSA.base(c1), -0.35) : shade(FSA.base(c1), 0.35));
		const st = (dd) => `<path d="${dd}" fill="none" stroke="${th}" stroke-width="1" stroke-dasharray="3 2"/>`;
		const rect = (X, Y, W, H, f, s, rx = 0) => `<rect x="${r1(X)}" y="${r1(Y)}" width="${r1(W)}" height="${r1(H)}" rx="${rx}" fill="${f}" stroke="${s || c2}" stroke-width="1"/>`;
		const btn = (cx, cy, r) => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="${c1}" stroke="${c2}"/><circle cx="${r1(cx - r * .3)}" cy="${r1(cy - r * .3)}" r="${r1(r * .13)}" fill="${c2}"/><circle cx="${r1(cx + r * .3)}" cy="${r1(cy - r * .3)}" r="${r1(r * .13)}" fill="${c2}"/><circle cx="${r1(cx - r * .3)}" cy="${r1(cy + r * .3)}" r="${r1(r * .13)}" fill="${c2}"/><circle cx="${r1(cx + r * .3)}" cy="${r1(cy + r * .3)}" r="${r1(r * .13)}" fill="${c2}"/>`;
		const zipV = (X, Y, L) => `<rect x="${r1(X - 3.5)}" y="${r1(Y)}" width="7" height="${r1(L)}" fill="${c1}" stroke="${c2}" stroke-width=".8"/><path d="M${r1(X)} ${r1(Y + 2)}V${r1(Y + L - 2)}" stroke="${el.accent || "#c9ccd1"}" stroke-width="4" stroke-dasharray="1.4 1.1"/><rect x="${r1(X - 3)}" y="${r1(Y + 1)}" width="6" height="9" rx="1.5" fill="url(#mt${u}silver)"/><rect x="${r1(X - 2)}" y="${r1(Y + 9)}" width="4" height="11" rx="2" fill="url(#mt${u}silver)" stroke="#6c727b" stroke-width=".5"/>`;
		switch (el.trim) {

			case "pocket_round": return `<path d="M${x} ${y}H${-x}V${-y - w * .3}Q${-x} ${-y} ${-x - w * .3} ${-y}H${x + w * .3}Q${x} ${-y} ${x} ${-y - w * .3}Z" fill="${c1}" stroke="${c2}"/>` + st(`M${x + 3} ${y + 7}H${-x - 3}`);
			case "pocket_pointed": return `<path d="M${x} ${y}H${-x}V${-y - h * .18}L0 ${-y}L${x} ${-y - h * .18}Z" fill="${c1}" stroke="${c2}"/>` + st(`M${x + 3} ${y + 7}H${-x - 3}M${x + 3} ${y + 3}V${-y - h * .2}L0 ${-y - 3}L${-x - 3} ${-y - h * .2}V${y + 3}`);
			case "pocket_banded": return rect(x, y, w, h, c1) + rect(x, y, w, h * .22, el.accent || c2) + st(`M${x + 3} ${y + h * .22 + 3}V${-y - 3}H${-x - 3}V${y + h * .22 + 3}`);
			case "pocket_flap_v": return rect(x, y + h * .18, w, h * .82, c1) + `<path d="M${x - 1} ${y}H${-x + 1}V${y + h * .2}L0 ${y + h * .42}L${x - 1} ${y + h * .2}Z" fill="${c1}" stroke="${c2}"/>` + `<circle cy="${r1(y + h * .32)}" r="${r1(w * .07)}" fill="url(#mt${u}silver)" stroke="#6c727b" stroke-width=".5"/>` + st(`M${x + 3} ${y + h * .2}L0 ${y + h * .38}L${-x - 3} ${y + h * .2}`);
			case "pocket_bellows": return rect(x, y + h * .18, w, h * .82, c1) + `<path d="M${x + w * .12} ${y + h * .22}V${-y}M${-x - w * .12} ${y + h * .22}V${-y}" stroke="${c2}" opacity=".7"/>` + rect(x - 2, y, w + 4, h * .26, c1) + `<rect x="${-w * .14}" y="${r1(y + h * .08)}" width="${r1(w * .28)}" height="${r1(h * .1)}" rx="2" fill="${el.accent || c2}"/>`;
			case "pocket_jet": return rect(x, y, w, h, c1, c2, 1) + `<path d="M${x + 2} ${-h * .1}H${-x - 2}M${x + 2} ${h * .14}H${-x - 2}" stroke="${c2}"/>` + `<path d="M${x + 1} ${y}V${-y}M${-x - 1} ${y}V${-y}" stroke="${c2}" stroke-width="1.5"/>`;
			case "pocket_phone": return `<g transform="rotate(90)">${trimSVG(Object.assign({}, el, { trim: "pocket_zip", w: h, h: w }), u)}</g>`;
			case "pocket_slant": return `<path d="M${x} ${y}Q${-x * .4} ${y + h * .1} ${-x} ${-y}" fill="none" stroke="${c2}" stroke-width="1.4"/>` + st(`M${x + 3} ${y + 2}Q${-x * .4 + 2} ${y + h * .1 + 4} ${-x - 2} ${-y - 3}`);
			case "pocket_coin": return rect(x, y, w, h, c1) + st(`M${x + 2} ${y + 4}H${-x - 2}`) + `<circle cx="${x + 2}" cy="${y + 1.5}" r="1.6" fill="url(#mt${u}gold)"/><circle cx="${-x - 2}" cy="${y + 1.5}" r="1.6" fill="url(#mt${u}gold)"/>`;
			case "pocket_pen": return rect(x, y, w, h, c1) + `<path d="M${x + w * .38} ${y}V${-y}M${x + w * .66} ${y}V${-y}" stroke="${c2}"/>` + st(`M${x + 2} ${y + 4}H${-x - 2}`) + `<rect x="${x + w * .42}" y="${y - h * .22}" width="${w * .18}" height="${h * .3}" rx="1" fill="#2f3338"/>`;
			case "pocket_jeans_arc": case "pocket_jeans_wave": case "pocket_jeans_v": {
				const body = `<path d="M${x} ${y}H${-x}V${-y - h * .15}L0 ${-y}L${x} ${-y - h * .15}Z" fill="${c1}" stroke="${c2}"/>`;
				const deco = el.trim === "pocket_jeans_arc" ? `M${x + 4} ${y + h * .32}Q0 ${y + h * .62} ${-x - 4} ${y + h * .32}M${x + 4} ${y + h * .4}Q0 ${y + h * .7} ${-x - 4} ${y + h * .4}` : el.trim === "pocket_jeans_wave" ? `M${x + 4} ${y + h * .4}C${x + w * .3} ${y + h * .2} ${-x - w * .3} ${y + h * .6} ${-x - 4} ${y + h * .4}` : `M${x + 5} ${y + h * .25}L0 ${y + h * .55}L${-x - 5} ${y + h * .25}`;
				return body + `<path d="${deco}" fill="none" stroke="${el.thread || "#d4892a"}" stroke-width="1.3"/>` + st(`M${x + 3} ${y + 5}H${-x - 3}`) + `<circle cx="${x + 2.5}" cy="${y + 2.5}" r="1.6" fill="url(#mt${u}gold)"/><circle cx="${-x - 2.5}" cy="${y + 2.5}" r="1.6" fill="url(#mt${u}gold)"/>`;
			}
			case "zip_coil": case "zip_vislon": case "zip_invisible": case "zip_contrast": case "zip_twoway": {
				const tw = el.trim === "zip_vislon" ? w : el.trim === "zip_contrast" ? w : w * .8, tape = el.trim === "zip_contrast" ? (el.accent || "#e4572e") : c1;
				const teeth = el.trim === "zip_invisible" ? `<path d="M0 ${y + 2}V${-y - 2}" stroke="${c2}" stroke-width=".7"/>` : `<path d="M0 ${y + 2}V${-y - 2}" stroke="${el.trim === "zip_coil" ? c2 : el.trim === "zip_vislon" ? (el.accent || "#111111") : "#c9ccd1"}" stroke-width="${el.trim === "zip_vislon" ? 6 : el.trim === "zip_coil" ? 2.4 : 4}" stroke-dasharray="${el.trim === "zip_vislon" ? "2.4 1.4" : el.trim === "zip_coil" ? ".9 .7" : "1.4 1.1"}"/>`;
				const pull = (yy, flip) => `<g transform="translate(0 ${r1(yy)})${flip ? " scale(1 -1)" : ""}"><rect x="-3" y="-1" width="6" height="9" rx="1.5" fill="url(#mt${u}silver)"/><rect x="-2" y="7" width="4" height="11" rx="2" fill="url(#mt${u}silver)" stroke="#6c727b" stroke-width=".5"/></g>`;
				return `<rect x="${r1(-tw / 2)}" y="${y}" width="${r1(tw)}" height="${h}" fill="${tape}" stroke="${c2}" stroke-width=".6"/>` + teeth + (el.trim === "zip_invisible" ? `<path d="M-2 ${y}h4l-1 8h-2z" fill="${c1}" stroke="${c2}" stroke-width=".6"/>` : pull(y + 1)) + (el.trim === "zip_twoway" ? pull(-y - 1, true) : "");
			}
			case "zip_ring": return `<rect x="-2.5" y="${y}" width="5" height="${h * .35}" rx="1.5" fill="url(#mt${u}silver)"/><circle cy="${r1(y + h * .66)}" r="${r1(w * .42)}" fill="none" stroke="url(#mt${u}silver)" stroke-width="2.2"/>`;
			case "zip_cord": return `<rect x="-2.5" y="${y}" width="5" height="${h * .25}" rx="1.5" fill="url(#mt${u}silver)"/><path d="M0 ${y + h * .25}C${-w} ${y + h * .6} ${-w * .4} ${-y} 0 ${-y}C${w * .4} ${-y} ${w} ${y + h * .6} 0 ${y + h * .25}" fill="none" stroke="${el.accent || "#111111"}" stroke-width="1.8"/><rect x="-2.5" y="${-y - 6}" width="5" height="6" rx="1.5" fill="${el.accent || "#111111"}"/>`;
			case "zip_logo": return `<rect x="-2.5" y="${y}" width="5" height="${h * .3}" rx="1.5" fill="url(#mt${u}silver)"/><rect x="${x}" y="${y + h * .28}" width="${w}" height="${h * .72}" rx="2" fill="url(#mt${u}silver)" stroke="#6c727b" stroke-width=".5"/><text y="${r1(y + h * .66)}" text-anchor="middle" dominant-baseline="central" font-family="Montserrat,Arial" font-weight="800" font-size="${r1(w * .45)}" fill="#4b5563">${esc((el.text || "F").slice(0, 2))}</text>`;
			case "button_2hole": { const r = Math.min(w, h) / 2; return `<circle r="${r1(r)}" fill="${c1}" stroke="${c2}"/><circle r="${r1(r * .78)}" fill="none" stroke="${c2}" stroke-width=".5" opacity=".6"/><circle cx="${r1(-r * .28)}" r="${r1(r * .14)}" fill="${c2}"/><circle cx="${r1(r * .28)}" r="${r1(r * .14)}" fill="${c2}"/>`; }
			case "button_shank": { const r = Math.min(w, h) / 2; return `<circle r="${r1(r)}" fill="url(#mt${u}${el.accent === "silver" ? "silver" : "gold"})" stroke="#8a6420" stroke-width=".6"/><circle r="${r1(r * .6)}" fill="none" stroke="#fff6d5" stroke-width=".6" opacity=".7"/>`; }
			case "button_pearl": { const r = Math.min(w, h) / 2; return `<circle r="${r1(r)}" fill="url(#mt${u}silver)" stroke="#9aa1aa"/><circle r="${r1(r * .72)}" fill="#f8f5f0"/><circle cx="${r1(-r * .25)}" cy="${r1(-r * .25)}" r="${r1(r * .25)}" fill="#ffffff"/>`; }
			case "button_wood": { const r = Math.min(w, h) / 2; return `<circle r="${r1(r)}" fill="#b07a46" stroke="#6b4423"/><path d="M${r1(-r * .8)} ${r1(-r * .2)}Q0 ${r1(-r * .5)} ${r1(r * .8)} ${r1(-r * .1)}M${r1(-r * .7)} ${r1(r * .3)}Q0 ${r1(r * .1)} ${r1(r * .7)} ${r1(r * .4)}" stroke="#8a5a2e" fill="none" stroke-width=".6"/><circle cx="${r1(-r * .25)}" r="${r1(r * .12)}" fill="#4a2e14"/><circle cx="${r1(r * .25)}" r="${r1(r * .12)}" fill="#4a2e14"/>`; }
			case "button_covered": { const r = Math.min(w, h) / 2; return `<circle r="${r1(r)}" fill="${c1}" stroke="${c2}"/><circle cx="${r1(-r * .25)}" cy="${r1(-r * .25)}" r="${r1(r * .45)}" fill="#fff" opacity=".18"/>`; }
			case "button_logo": { const r = Math.min(w, h) / 2; return `<circle r="${r1(r)}" fill="url(#mt${u}silver)" stroke="#6c727b"/><circle r="${r1(r * .78)}" fill="none" stroke="#6c727b" stroke-width=".5" stroke-dasharray="1 1"/><text text-anchor="middle" dominant-baseline="central" font-family="Montserrat,Arial" font-weight="800" font-size="${r1(r * .9)}" fill="#4b5563">${esc((el.text || "F").slice(0, 2))}</text>`; }
			case "button_jeans": { const r = Math.min(w, h) / 2; return `<circle r="${r1(r)}" fill="url(#mt${u}gold)" stroke="#8a6420"/><circle r="${r1(r * .7)}" fill="none" stroke="#8a6420" stroke-width=".7"/><circle r="${r1(r * .22)}" fill="#8a6420"/>`; }
			case "label_loop": return `<path d="M${x} ${y}H${-x}V${-y - 4}Q0 ${-y + 2} ${x} ${-y - 4}Z" fill="${c1}" stroke="${c2}"/><text y="${r1(-h * .05)}" text-anchor="middle" dominant-baseline="central" font-family="Montserrat,Arial" font-weight="800" font-size="${r1(w * .38)}" fill="${c2}" transform="rotate(-90)">${esc((el.text || "FS").slice(0, 6))}</text>`;
			case "label_rubber": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r1(h * .35)}" fill="${c1}" stroke="${shade(FSA.base(c1), -0.3)}" stroke-width="1.5"/><rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="${r1(h * .3)}" fill="none" stroke="#fff" stroke-opacity=".35"/><text text-anchor="middle" dominant-baseline="central" font-family="Russo One,Arial" font-size="${r1(h * .46)}" fill="${c2}">${esc(el.text || "FIBERSOFT")}</text>`;
			case "label_size": return rect(x, y, w, h, c1, c2, 1) + `<text text-anchor="middle" dominant-baseline="central" font-family="Montserrat,Arial" font-weight="800" font-size="${r1(h * .6)}" fill="${c2}">${esc(el.text || "M")}</text>`;
			case "label_printed": return `<text y="${r1(-h * .2)}" text-anchor="middle" dominant-baseline="central" font-family="Montserrat,Arial" font-weight="800" font-size="${r1(h * .34)}" fill="${c2}">${esc(el.text || "FIBERSOFT")}</text><text y="${r1(h * .24)}" text-anchor="middle" dominant-baseline="central" font-family="Montserrat,Arial" font-size="${r1(h * .2)}" fill="${c2}">100% COTTON · M</text>`;
			case "label_flag": return `<path d="M${x} ${y}H${-x}V${-y}H${x}Z" fill="${c1}" stroke="${c2}"/><text text-anchor="middle" dominant-baseline="central" font-family="Montserrat,Arial" font-weight="800" font-size="${r1(w * .55)}" fill="${c2}" transform="rotate(-90)">${esc((el.text || "FS").slice(0, 4))}</text>`;
			case "label_hangtag": return `<path d="M${x} ${y + w * .3}L0 ${y}L${-x} ${y + w * .3}V${-y}H${x}Z" fill="${c1}" stroke="${c2}"/><circle cy="${r1(y + w * .32)}" r="2.2" fill="#fff" stroke="${c2}"/><path d="M0 ${r1(y + w * .32)}Q${-w * .5} ${y - h * .2} ${-w * .2} ${y - h * .35}" fill="none" stroke="#9aa1aa" stroke-width=".8"/><text y="${r1(h * .08)}" text-anchor="middle" dominant-baseline="central" font-family="Abril Fatface,Georgia" font-size="${r1(w * .26)}" fill="${c2}">${esc((el.text || "FS").slice(0, 8))}</text>`;
			case "patch_hex": return `<path d="${shapeD("hexagon", w, h)}" fill="${c2}"/><path d="${shapeD("hexagon", w - 7, h - 7)}" fill="${c1}"/><path d="${shapeD("hexagon", w - 4, h - 4)}" fill="none" stroke="${th}" stroke-dasharray="1.5 1.2" stroke-width="2"/><text text-anchor="middle" dominant-baseline="central" font-family="Russo One,Arial" font-size="${r1(h * .22)}" fill="${c2}">${esc(el.text || "CREW")}</text>`;
			case "patch_star": return `<path d="${shapeD("star", w, h)}" fill="${c2}" stroke="${c2}" stroke-width="3" stroke-linejoin="round"/><path d="${shapeD("star", w - 8, h - 8)}" fill="${c1}"/><text y="${r1(h * .06)}" text-anchor="middle" dominant-baseline="central" font-family="Graduate,Georgia" font-size="${r1(h * .16)}" fill="${c2}">${esc((el.text || "1").slice(0, 3))}</text>`;
			case "patch_oval": return `<ellipse rx="${r1(w / 2)}" ry="${r1(h / 2)}" fill="${c2}"/><ellipse rx="${r1(w / 2 - 3.5)}" ry="${r1(h / 2 - 3.5)}" fill="${c1}"/><ellipse rx="${r1(w / 2 - 2)}" ry="${r1(h / 2 - 2)}" fill="none" stroke="${th}" stroke-dasharray="1.5 1.2" stroke-width="1.6"/><text text-anchor="middle" dominant-baseline="central" font-family="Special Elite,Courier New" font-size="${r1(h * .26)}" fill="${c2}">${esc(el.text || "AUTHENTIC")}</text>`;
			case "patch_flag": { const n = 7; let st2 = ""; for (let i = 0; i < n; i++) if (i % 2 === 0) st2 += `<rect x="${x}" y="${r1(y + (i * h) / n)}" width="${w}" height="${r1(h / n)}" fill="${el.accent || "#c62828"}"/>`; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c1}" stroke="${shade(FSA.base(c1), -0.35)}"/>${st2}<rect x="${x}" y="${y}" width="${r1(w * .42)}" height="${r1(h * .57)}" fill="${el.thread || "#1b2a4a"}"/>${[0, 1, 2].map((i) => `<circle cx="${r1(x + w * .1 + i * w * .11)}" cy="${r1(y + h * .28)}" r="1.4" fill="#fff"/>`).join("")}`; }
			case "patch_rocker": return `<path d="M${x} ${-y}Q0 ${y - h * .6} ${-x} ${-y}L${-x - w * .02} ${-y - h * .45}Q0 ${y + h * .1} ${x + w * .02} ${-y - h * .45}Z" fill="${c1}" stroke="${c2}" stroke-width="2.5"/><path id="rk${u}${esc(el.id || "x")}" d="M${x + 6} ${r1(-y - h * .25)}Q0 ${r1(y - h * .32)} ${-x - 6} ${r1(-y - h * .25)}" fill="none"/><text font-family="Graduate,Georgia" font-size="${r1(h * .4)}" fill="${c2}" text-anchor="middle"><textPath href="#rk${u}${esc(el.id || "x")}" startOffset="50%">${esc(el.text || "CALIFORNIA")}</textPath></text>`;
			case "patch_chenille": return `<text text-anchor="middle" dominant-baseline="central" font-family="Graduate,Georgia" font-size="${r1(h * .95)}" fill="${c1}" stroke="${c2}" stroke-width="${r1(h * .1)}" paint-order="stroke" stroke-linejoin="round">${esc((el.text || "F").slice(0, 2))}</text><text text-anchor="middle" dominant-baseline="central" font-family="Graduate,Georgia" font-size="${r1(h * .95)}" fill="url(#tx${u}wool)" opacity=".35">${esc((el.text || "F").slice(0, 2))}</text>`;
			case "patch_ribbon": return `<path d="${shapeD("banner", w, h)}" fill="${c1}" stroke="${c2}" stroke-width="1.5"/><text text-anchor="middle" dominant-baseline="central" font-family="Alfa Slab One,Georgia" font-size="${r1(h * .36)}" fill="${c2}">${esc(el.text || "CHAMPIONS")}</text>`;
			case "drawcord_flat": case "drawcord_knot": {
				const flat = el.trim === "drawcord_flat";
				const cd = `M${-w * .22} ${y}Q${-w * .3} ${y + h * .5} ${-w * .25} ${-y - 8}M${w * .22} ${y}Q${w * .3} ${y + h * .5} ${w * .25} ${-y - 8}`;
				const ends = flat ? `<rect x="${r1(-w * .25 - 3)}" y="${r1(-y - 10)}" width="6" height="10" rx="1" fill="${c2}"/><rect x="${r1(w * .25 - 3)}" y="${r1(-y - 10)}" width="6" height="10" rx="1" fill="${c2}"/>` : `<circle cx="${r1(-w * .25)}" cy="${r1(-y - 6)}" r="4" fill="${c1}" stroke="${c2}"/><circle cx="${r1(w * .25)}" cy="${r1(-y - 6)}" r="4" fill="${c1}" stroke="${c2}"/>`;
				return `<path d="${cd}" stroke="${c2}" stroke-width="${flat ? 6.5 : 5}" fill="none" stroke-linecap="round" opacity=".5"/><path d="${cd}" stroke="${c1}" stroke-width="${flat ? 5.5 : 4}" fill="none" stroke-linecap="round"/>${ends}<circle cx="${r1(-w * .22)}" cy="${y}" r="3" fill="url(#mt${u}silver)"/><circle cx="${r1(w * .22)}" cy="${y}" r="3" fill="url(#mt${u}silver)"/>`;
			}
			case "stopper": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r1(w * .3)}" fill="${c1}" stroke="${c2}"/><rect x="${r1(-w * .22)}" y="${r1(y + 2)}" width="${r1(w * .44)}" height="${r1(h * .25)}" rx="1" fill="${c2}" opacity=".6"/><circle r="${r1(w * .16)}" fill="${c2}"/>`;
			case "d_ring": return `<path d="M${x + 2} ${y + 2}H${-x - 5}A${h * .4} ${h * .4} 0 0 1 ${-x - 5} ${-y - 2}H${x + 2}Z" fill="none" stroke="url(#mt${u}silver)" stroke-width="2.6"/><path d="M${x + 2} ${y + 2}V${-y - 2}" stroke="#6c727b" stroke-width="1.2"/>`;
			case "buckle": return `<rect x="${x}" y="${y}" width="${w * .45}" height="${h}" rx="3" fill="${c1 === "#e9e4d8" ? "#2f3338" : c1}"/><path d="M${x + w * .45} ${y + 2}L${-x} 0L${x + w * .45} ${-y - 2}Z" fill="${c1 === "#e9e4d8" ? "#2f3338" : c1}"/><rect x="${r1(x + w * .1)}" y="${r1(-h * .15)}" width="${r1(w * .25)}" height="${r1(h * .3)}" fill="#111" opacity=".35"/>`;
			case "belt_buckle": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="none" stroke="url(#mt${u}${el.accent === "silver" ? "silver" : "gold"})" stroke-width="3.2"/><path d="M0 ${y + 2}V${-y - 2}" stroke="url(#mt${u}${el.accent === "silver" ? "silver" : "gold"})" stroke-width="2"/>`;
			case "hanger_loop": return `<path d="M${x + 2} ${-y}V${y + w * .4}A${w / 2 - 2} ${w / 2 - 2} 0 0 1 ${-x - 2} ${y + w * .4}V${-y}" fill="none" stroke="${c1}" stroke-width="4"/>`;
			case "piping": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${c1}"/><rect x="${x}" y="${y}" width="${w}" height="${h * .4}" rx="${h / 4}" fill="#fff" opacity=".3"/>`;
			case "elastic": { let g = ""; for (let i = 1; i < 16; i++) g += `M${r1(x + (w * i) / 16)} ${y + 2}V${-y - 2}`; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c1}" stroke="${c2}" stroke-width=".6"/><path d="${g}" stroke="${c2}" stroke-width=".6" opacity=".55"/>`; }
			case "lace": { let sc = ""; const n = Math.max(4, Math.round(w / 12)); for (let i = 0; i < n; i++) { const cx0 = x + (w * (i + .5)) / n; sc += `<circle cx="${r1(cx0)}" cy="${r1(-y - h * .3)}" r="${r1(w / n / 2)}" fill="${c1}"/><circle cx="${r1(cx0)}" cy="${r1(-y - h * .3)}" r="${r1(w / n / 5)}" fill="none" stroke="${c2}" stroke-width=".6"/>`; } return `<rect x="${x}" y="${y}" width="${w}" height="${h * .45}" fill="${c1}"/>${sc}`; }
			case "pocket_patch": return rect(x, y, w, h, c1) + st(`M${x + 3} ${y + 7}H${-x - 3}M${x + 3} ${y + 3}V${-y - 3}H${-x - 3}V${y + 3}`);
			case "pocket_flap": return rect(x, y + h * 0.2, w, h * 0.8, c1) + `<path d="M${x - 1} ${y}H${-x + 1}V${y + h * 0.32}L0 ${y + h * 0.42}L${x - 1} ${y + h * 0.32}Z" fill="${c1}" stroke="${c2}"/>` + st(`M${x + 3} ${y + 3}H${-x - 3}`) + btn(0, y + h * 0.3, Math.min(w, h) * 0.07);
			case "pocket_kangaroo": return `<path d="M${x + w * .18} ${y}H${-x - w * .18}Q${-x - 3} ${y + h * .35} ${-x} ${-y}H${x}Q${x + 3} ${y + h * .35} ${x + w * .18} ${y}Z" fill="${c1}" stroke="${c2}"/>` + st(`M${-x - w * .18 + 3} ${y + 2}Q${-x - 6} ${y + h * .35} ${-x - 3} ${-y - 2}M${x + w * .18 - 3} ${y + 2}Q${x + 6} ${y + h * .35} ${x + 3} ${-y - 2}`);
			case "pocket_cargo": return rect(x, y + h * .18, w, h * .82, c1) + `<path d="M${x} ${y + h * .3}V${-y}M${-x} ${y + h * .3}V${-y}M0 ${y + h * .3}V${-y}" stroke="${c2}" stroke-width=".6" opacity=".6"/>` + rect(x - 1.5, y, w + 3, h * 0.26, c1) + btn(0, y + h * 0.13, Math.min(w, h) * 0.07);
			case "pocket_welt": return rect(x, y, w, h, c1, c2, 1) + `<path d="M${x + 2} 0H${-x - 2}" stroke="${c2}"/>`;
			case "pocket_zip": return rect(x, y, w, h, c1, c2, 1) + `<path d="M${x + 3} 0H${-x - 3}" stroke="${el.accent || "#c9ccd1"}" stroke-width="3" stroke-dasharray="1.2 1"/><rect x="${r1(-x - 8)}" y="-3" width="6" height="10" rx="2" fill="url(#mt${u}silver)"/>`;
			case "zip_v": return zipV(0, y, h);
			case "zip_h": return `<g transform="rotate(-90)">${zipV(0, -w / 2, w)}</g>`;
			case "button": return btn(0, 0, Math.min(w, h) / 2);
			case "button_row": { const n = Math.max(2, Math.round(h / (w * 4))); let s = ""; for (let i = 0; i < n; i++) s += btn(0, y + w / 2 + (i * (h - w)) / (n - 1), w / 2); return s; }
			case "snap": return `<circle r="${r1(Math.min(w, h) / 2)}" fill="url(#mt${u}silver)" stroke="#6c727b"/><circle r="${r1(Math.min(w, h) / 4)}" fill="none" stroke="#6c727b"/>`;
			case "toggle": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="${c1}" stroke="${c2}"/><path d="M${x} 0H${-x}" stroke="${c2}" opacity=".5"/>`;
			case "rivet": return `<circle r="${r1(Math.min(w, h) / 2)}" fill="url(#mt${u}gold)" stroke="#8a6420" stroke-width=".5"/>`;
			case "eyelet": return `<circle r="${r1(Math.min(w, h) / 2)}" fill="url(#mt${u}silver)"/><circle r="${r1(Math.min(w, h) / 4)}" fill="#2f3338"/>`;
			case "label_woven": return rect(x, y, w, h, c1, c2, 1) + `<text y="1" text-anchor="middle" dominant-baseline="central" font-family="Montserrat,Arial" font-weight="800" font-size="${r1(h * 0.42)}" fill="${c2}">${esc(el.text || "BRAND")}</text>`;
			case "label_leather": return rect(x, y, w, h, c1 || "#a0522d", c2, 3) + st(`M${x + 3} ${y + 3}H${-x - 3}V${-y - 3}H${x + 3}Z`) + `<text y="1" text-anchor="middle" dominant-baseline="central" font-family="Alfa Slab One,Georgia" font-size="${r1(h * 0.34)}" fill="${shade(FSA.base(c1), -0.45)}">${esc(el.text || "EST. 2026")}</text>`;
			case "patch_round": return `<circle r="${r1(Math.min(w, h) / 2)}" fill="${c2}"/><circle r="${r1(Math.min(w, h) / 2 - 4)}" fill="${c1}"/>` + `<circle r="${r1(Math.min(w, h) / 2 - 2)}" fill="none" stroke="${th}" stroke-dasharray="1.5 1.2" stroke-width="2"/><text text-anchor="middle" dominant-baseline="central" font-family="Graduate,Georgia" font-size="${r1(h * 0.2)}" fill="${c2}">${esc(el.text || "TEAM")}</text>`;
			case "patch_shield": return `<path d="${shapeD("shield", w, h)}" fill="${c1}" stroke="${c2}" stroke-width="3"/><path d="${shapeD("shield", w - 7, h - 7)}" fill="none" stroke="${th}" stroke-dasharray="1.5 1.2" stroke-width="1.6"/><text y="-2" text-anchor="middle" dominant-baseline="central" font-family="Graduate,Georgia" font-size="${r1(h * 0.22)}" fill="${c2}">${esc(el.text || "FC")}</text>`;
			case "patch_rect": return rect(x, y, w, h, c1, c2, h * 0.45) + `<rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="${h * 0.35}" fill="none" stroke="${th}" stroke-dasharray="1.5 1.2" stroke-width="1.4"/><text text-anchor="middle" dominant-baseline="central" font-family="Pacifico,cursive" font-size="${r1(h * 0.42)}" fill="${c2}">${esc(el.text || "Name")}</text>`;
			case "drawcord": return `<path d="M${-w * .22} ${y}Q${-w * .3} ${y + h * .5} ${-w * .25} ${-y - 8}M${w * .22} ${y}Q${w * .3} ${y + h * .5} ${w * .25} ${-y - 8}" stroke="${c1}" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="${r1(-w * .25 - 2.5)}" y="${r1(-y - 10)}" width="5" height="10" rx="2" fill="${c2}"/><rect x="${r1(w * .25 - 2.5)}" y="${r1(-y - 10)}" width="5" height="10" rx="2" fill="${c2}"/><circle cx="${r1(-w * .22)}" cy="${y}" r="3" fill="url(#mt${u}silver)"/><circle cx="${r1(w * .22)}" cy="${y}" r="3" fill="url(#mt${u}silver)"/>`;
			case "velcro": return rect(x, y, w, h, c1, c2, 2) + `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" fill="url(#tx${u}mesh)" opacity=".5"/>`;
			case "reflective": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#d9dde2" stroke="#9aa1aa" stroke-width=".6"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#tx${u}sheen)" opacity=".8"/>`;
			case "tape": return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c1}"/>`;
			case "zip_puller": return `<rect x="${x}" y="${y}" width="${w}" height="${h * .4}" rx="2" fill="url(#mt${u}silver)"/><rect x="${x + 1}" y="${y + h * .35}" width="${w - 2}" height="${h * .65}" rx="${w / 2 - 1}" fill="url(#mt${u}silver)" stroke="#6c727b" stroke-width=".5"/>`;
		}
		if (FSA.trimExtra && FSA.trimExtra[el.trim]) return FSA.trimExtra[el.trim](el, u, { x, y, w, h, c1, c2, th, st, rect, btn, shade, esc, r1, shapeD });
		return rect(x, y, w, h, c1);
	}

	// ---------- artwork element ----------
	FSA.FONTS = [["Anton", 400], ["Bebas Neue", 400], ["Oswald", 700], ["Montserrat", 800], ["Montserrat", 400], ["Poppins", 700], ["Poppins", 400], ["Pacifico", 400], ["Permanent Marker", 400], ["Lobster", 400], ["Playfair Display", 700], ["Dancing Script", 700], ["Bangers", 400], ["Graduate", 400], ["Black Ops One", 400], ["Alfa Slab One", 400], ["Great Vibes", 400], ["Orbitron", 700], ["Righteous", 400], ["Caveat", 700],
		["Arial", 700], ["Georgia", 400], ["Impact", 400], ["Courier New", 700], ["Times New Roman", 400]];
	function textMarkup(el, u, defs) {
		const lines = String(el.text || "").split("\n");
		const fs = el.size || 40, lh = fs * (el.lh || 1.15), ls = el.ls || 0;
		const pf = FSA.paint(el.fill || "#111111", u);
		if (pf.def) defs.push(pf.def);
		const fam = `'${el.font || "Montserrat"}', ${/Script|Vibes|Pacifico|Lobster|Caveat/.test(el.font) ? "cursive" : "sans-serif"}`;
		const attrs = `font-family="${esc(fam)}" font-size="${r1(fs)}" font-weight="${el.weight || 700}"${el.italic ? ' font-style="italic"' : ""} letter-spacing="${ls}" fill="${pf.fill}"${el.stroke && el.sw ? ` stroke="${el.stroke}" stroke-width="${el.sw}" paint-order="stroke" stroke-linejoin="round"` : ""}${el.uppercase ? ' style="text-transform:uppercase"' : ""}`;
		const anchor = el.align === "left" ? "start" : el.align === "right" ? "end" : "middle";
		const curve = el.curve || 0;
		if (!curve) {
			const x0 = el.align === "left" ? -(el.w || 0) / 2 : el.align === "right" ? (el.w || 0) / 2 : 0;
			const y0 = (-(lines.length - 1) * lh) / 2;
			const t = lines.map((l, i) => `<tspan x="${r1(x0)}" y="${r1(y0 + i * lh)}">${esc(l) || " "}</tspan>`).join("");
			return `<text ${attrs} text-anchor="${anchor}" dominant-baseline="central">${t}</text>`;
		}
		const R = (fs * 5000) / (Math.abs(curve) * 40) + fs * 0.2, up = curve > 0;
		return lines.map((l, i) => {
			const r = up ? R + (lines.length - 1 - i) * lh : R + i * lh;
			const yo = up ? (i - (lines.length - 1) / 2) * lh : (i - (lines.length - 1) / 2) * lh;
			const id = "tp" + u + esc(el.id) + "_" + i;
			const pd = up ? `M${-r} ${r1(r + yo)}A${r1(r)} ${r1(r)} 0 0 1 ${r} ${r1(r + yo)}` : `M${-r} ${r1(-r + yo)}A${r1(r)} ${r1(r)} 0 0 0 ${r} ${r1(-r + yo)}`;
			defs.push(`<path id="${id}" d="${pd}"/>`);
			return `<text ${attrs} text-anchor="middle" dominant-baseline="central"><textPath href="#${id}" startOffset="50%">${esc(l)}</textPath></text>`;
		}).join("");
	}
	FSA.elMarkup = function (el, u, defs) {
		let inner = "";
		const fx = el.effect ? ` filter="url(#ef${u}${el.effect})"` : "";
		if (el.type === "text") inner = textMarkup(el, u, defs);
		else if (el.type === "image") {
			const flt = el.mono ? ` filter="url(#ef${u}gray)"` : "";
			inner = `<image href="${esc(el.src)}" x="${r1(-el.w / 2)}" y="${r1(-el.h / 2)}" width="${r1(el.w)}" height="${r1(el.h)}" preserveAspectRatio="none"${flt}/>`;
			if (el.tint) inner = `<g>${inner}<rect x="${r1(-el.w / 2)}" y="${r1(-el.h / 2)}" width="${r1(el.w)}" height="${r1(el.h)}" fill="${el.tint}" style="mix-blend-mode:color"/></g>`;
		} else if (el.type === "shape") {
			const pf = FSA.paint(el.fill || "#111", u);
			if (pf.def) defs.push(pf.def);
			const isLine = el.shape === "line";
			inner = `<path d="${shapeD(el.shape, el.w, el.h)}" fill="${isLine ? "none" : pf.fill}" stroke="${isLine ? FSA.base(el.fill || "#111") : el.stroke || "none"}" stroke-width="${isLine ? el.sw || 4 : el.sw || 0}" stroke-linejoin="round"/>`;
		} else if (el.type === "icon") {
			const ic = (window.FSA_ASSETS && FSA_ASSETS.icons[el.icon]) || { m: "f", s: "" };
			const col = FSA.base(el.fill || "#111");
			const pf = FSA.paint(el.fill || "#111", u);
			if (pf.def) defs.push(pf.def);
			const style = ic.m === "o" ? `fill="none" stroke="${col}" stroke-width="${el.sw || 2}" stroke-linecap="round" stroke-linejoin="round"` : `fill="${pf.fill}"`;
			inner = `<g transform="translate(${r1(-el.w / 2)} ${r1(-el.h / 2)}) scale(${r1((el.w / 24) * 1000) / 1000} ${r1((el.h / 24) * 1000) / 1000})" ${style}>${ic.s}</g>`;
		} else if (el.type === "trim") inner = trimSVG(el, u);
		else if (FSA.elExtra && FSA.elExtra[el.type]) inner = FSA.elExtra[el.type](el, u, defs);
		const tr = `translate(${r1(el.x)} ${r1(el.y)})${el.rot ? ` rotate(${r1(el.rot)})` : ""}${el.fx || el.fy ? ` scale(${el.fx ? -1 : 1} ${el.fy ? -1 : 1})` : ""}`;
		const blend = "";
		return `<g class="fsa-el" data-id="${esc(el.id)}" transform="${tr}" style="opacity:${el.opacity == null ? 1 : el.opacity}${blend}${el.hidden ? ";display:none" : ""}"><g class="fsa-elc"${fx}>${inner}</g></g>`;
	};

	// ---------- piece markup ----------
	function pieceMarkup(B, piece, view, u, fig, defs, mode) {
		const sketch = mode === "sketch", flat = mode === "flat" || sketch;
		const g = FSA.pieceGeo(B, piece, view);
		const k = B.k, tone = FSA.TONES[(fig && fig.tone) || "white"] || FSA.TONES.white;
		const pid = piece.uid + view + u;
		const sil = [];
		let s = "";
		const thread = FSA.threadOf(piece);
		const bodyBase = FSA.base(FSA.colorOf(piece, "body"));
		g.items.forEach((it) => {
			switch (it.t) {
				case "part": {
					if (it.skin) { s += `<path d="${it.d}" fill="${tone[1]}"/>`; break; }
					if (it.metal) { s += `<path d="${it.d}" fill="url(#mt${u}silver)" stroke="#6c727b" stroke-width=".6"/>`; break; }
					const spec = sketch ? "#ffffff" : FSA.colorOf(piece, it.k);
					const pf = FSA.paint(spec, u);
					if (pf.def) defs.push(pf.def);
					const base = FSA.base(spec);
					s += `<path class="fsa-part" data-piece="${piece.uid}" data-part="${it.k}" d="${it.d}" fill="${pf.fill}" stroke="${sketch ? "#1f2937" : flat ? shade(strokeFor(base), -0.25) : strokeFor(base)}" stroke-width="${r1((flat ? 1.7 : 1.1) * Math.max(0.7, k))}" stroke-linejoin="round" fill-rule="nonzero"/>`;
					if (it.rib) s += `<path d="${it.d}" fill="url(#tx${u}rib)" opacity=".35" style="mix-blend-mode:multiply;pointer-events:none"/>`;
					if (it.fur) s += `<path d="${it.d}" fill="none" stroke="${shade(base, -0.15)}" stroke-width="5" stroke-dasharray="1 2.2" stroke-linecap="round" style="pointer-events:none"/>`;
					if (it.sil !== false) sil.push(it.d);
					break;
				}
				case "stitch": s += `<path d="${it.d}" fill="none" stroke="${sketch ? "#4b5563" : thread}" stroke-width="${r1(0.9 * Math.max(0.8, k))}" stroke-dasharray="${r1(3.2 * k)} ${r1(2 * k)}" opacity=".9" style="pointer-events:none"/>`; break;
				case "fray": s += `<path d="${it.d}" fill="none" stroke="${shade(bodyBase, 0.55)}" stroke-width="${r1(1.1 * k)}" stroke-linecap="round" style="pointer-events:none"/>`; break;
				case "rip": s += `<path d="${it.d}" fill="none" stroke="#1f2937" stroke-opacity=".35" stroke-width="${r1(2.2 * k)}" stroke-linecap="round" style="pointer-events:none"/><path d="${it.d}" fill="none" stroke="#f4f2ee" stroke-width="${r1(1.2 * k)}" stroke-linecap="round" style="pointer-events:none"/>`; break;
				case "seam": s += `<path d="${it.d}" fill="none" stroke="${sketch ? "#1f2937" : strokeFor(bodyBase)}" stroke-width="${r1(1 * Math.max(0.8, k))}" opacity="${it.op || 0.75}" style="pointer-events:none"/>`; break;
				case "teeth": {
					const zc = FSA.base(FSA.colorOf(piece, it.k));
					s += `<path d="${it.d}" fill="none" stroke="${zc}" stroke-width="${r1(it.w)}" stroke-dasharray="${r1(1.4 * k)} ${r1(1.1 * k)}" style="pointer-events:none"/><path d="${it.d}" fill="none" stroke="${shade(zc, -0.4)}" stroke-width=".5" style="pointer-events:none"/>`;
					break;
				}
				case "puller": { const p = it.p, sc = it.s; s += `<g transform="translate(${r1(p.x)} ${r1(p.y)}) scale(${r1(sc * 100) / 100})" style="pointer-events:none"><rect x="-3.5" y="-4" width="7" height="9" rx="1.5" fill="url(#mt${u}silver)" stroke="#6c727b" stroke-width=".5"/><rect x="-2.4" y="4" width="4.8" height="13" rx="2.4" fill="url(#mt${u}silver)" stroke="#6c727b" stroke-width=".5"/></g>`; break; }
				case "cord": { const cc = FSA.base(FSA.colorOf(piece, it.k)); s += `<path d="${it.d}" fill="none" stroke="${shade(cc, -0.3)}" stroke-width="${r1(it.w + 1)}" stroke-linecap="round"/><path d="${it.d}" fill="none" stroke="${cc}" stroke-width="${r1(it.w)}" stroke-linecap="round"/>`; break; }
				case "dots": { const cc = it.k === "rivet" ? `url(#mt${u}gold)` : it.k === "zip" ? `url(#mt${u}silver)` : FSA.base(FSA.colorOf(piece, it.k)); s += it.pts.map((p) => `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="${r1(it.r)}" fill="${cc}" stroke="rgba(0,0,0,.35)" stroke-width=".5"/>`).join(""); break; }
				case "buttons": {
					const bc = it.metal ? `url(#mt${u}silver)` : FSA.base(FSA.colorOf(piece, it.k));
					const sc = it.metal ? "#6c727b" : strokeFor(FSA.base(FSA.colorOf(piece, it.k)));
					s += it.pts.map((p) => it.snap ? `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="${r1(it.r)}" fill="${bc}" stroke="${sc}"/><circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="${r1(it.r * 0.5)}" fill="none" stroke="${sc}"/>`
						: `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="${r1(it.r)}" fill="${bc}" stroke="${sc}" stroke-width=".8"/><circle cx="${r1(p.x - it.r * 0.3)}" cy="${r1(p.y)}" r="${r1(it.r * 0.14)}" fill="${sc}"/><circle cx="${r1(p.x + it.r * 0.3)}" cy="${r1(p.y)}" r="${r1(it.r * 0.14)}" fill="${sc}"/>`).join("");
					break;
				}
				case "quilt": {
					const qid = "q" + pid;
					defs.push(`<clipPath id="${qid}"><path d="${it.clip}"/>${it.sleeves.map((x) => `<path d="${x}"/>`).join("")}</clipPath><pattern id="${qid}p" patternUnits="userSpaceOnUse" x="0" y="${r1(it.y0)}" width="600" height="${r1(it.step)}"><rect width="600" height="${r1(it.step)}" fill="url(#sh${u}Q)"/></pattern>`);
					let lines = "";
					for (let y = it.y0; y < it.y1; y += it.step) lines += `M0 ${r1(y)}H600`;
					s += `<g clip-path="url(#${qid})" style="pointer-events:none;mix-blend-mode:multiply"><rect x="0" y="${r1(it.y0 - it.step)}" width="600" height="${r1(it.y1 - it.y0 + it.step * 2)}" fill="url(#${qid}p)"/></g><g clip-path="url(#${qid})" style="pointer-events:none"><path d="${lines}" stroke="${thread}" stroke-width="1" stroke-dasharray="3 2"/></g>`;
					break;
				}
				case "neck": if (fig && fig.show !== false && !mode) s += FSA._figCache.neckTop; break;
				case "head": if (fig && fig.show !== false && !mode) s += FSA._figCache.headOnly; break;
			}
		});
		const silD = sil.join(" ");
		const clipPaths = sil.map((x) => `<path d="${x}"/>`).join("");
		defs.push(`<clipPath id="cp${pid}">${clipPaths}</clipPath>`);
		const bb = FSA.bboxOf(silD);
		const fab = flat ? "" : FSA.fabricOverlay(piece.fabric || "cotton", u, { x: 0, y: 0, w: 600, h: 800 });
		const R = (fill) => `<rect x="${r1(bb.x)}" y="${r1(bb.y)}" width="${r1(bb.w)}" height="${r1(bb.h)}" fill="${fill}"/>`;
		const mul = `<g clip-path="url(#cp${pid})" style="pointer-events:none;mix-blend-mode:multiply">${R(`url(#sh${u}H)`)}${R(`url(#sh${u}V)`)}${g.folds.length ? `<path d="${g.folds.join(" ")}" fill="none" stroke="#000" stroke-opacity=".24" stroke-width="${r1(3.2 * k)}" stroke-linecap="round" filter="url(#ef${u}soft)"/>` : ""}</g>`;
		const scr = `<g clip-path="url(#cp${pid})" style="pointer-events:none;mix-blend-mode:screen">${R(`url(#sh${u}L)`)}</g>`;
		const shadeMarkup = flat ? "" : mode === "ghost" ? mul : mul + scr;
		return { markup: `<g class="fsa-piece" data-piece="${piece.uid}">${s}${fab ? `<g clip-path="url(#cp${pid})" style="pointer-events:none;mix-blend-mode:multiply">${fab}</g>` : ""}${shadeMarkup}</g>`, sil: silD, shade: shadeMarkup, anchors: g.anchors, clips: clipPaths };
	}

	// background: "#hex" | "linear:#a,#b" | "radial:#a,#b"
	FSA.BACKGROUNDS = ["#f4f5f7", "#ffffff", "#f5f1e8", "#e9e4d8", "#eef2ff", "#ecfdf5", "#fdf2f8", "#1f2937", "#111111", "linear:#eef2ff,#fdf2f8", "linear:#fff7ed,#fde68a", "linear:#ecfeff,#c7d2fe", "radial:#ffffff,#d1d5db", "radial:#374151,#111827", "linear:#1b2333,#3b4256", "linear:#f5f1e8,#d8c3a5"];
	FSA.bgPaint = function (bg, id) {
		bg = bg || "#ffffff";
		const m = /^(linear|radial):(#[0-9a-f]{3,6}),(#[0-9a-f]{3,6})$/i.exec(bg);
		if (!m) return { fill: bg, def: "" };
		const gid = "bg" + (id || "");
		const def = m[1] === "linear" ? `<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m[2]}"/><stop offset="1" stop-color="${m[3]}"/></linearGradient>` : `<radialGradient id="${gid}" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="${m[2]}"/><stop offset="1" stop-color="${m[3]}"/></radialGradient>`;
		return { fill: `url(#${gid})`, def };
	};
	FSA.bboxOf = function (dstr) {
		const n = (dstr.match(/-?\d+(\.\d+)?/g) || []).map(Number);
		let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
		for (let i = 0; i + 1 < n.length; i += 2) { const x = n[i], y = n[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
		if (x0 > x1) return { x: 0, y: 0, w: 600, h: 800 };
		return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
	};

	// ---------- full view ----------
	// returns { body, defs, anchors, sil }
	FSA.renderView = function (design, view, opt) {
		opt = opt || {};
		const u = opt.uid || "";
		const mode = design.mode && design.mode !== "mannequin" ? design.mode : "";
		const fig0 = design.figure || {};
		const fig = mode ? Object.assign({}, fig0, { show: false }) : fig0;
		const B = FSA.body(fig.type, fig.build);
		const F = FSA.figureSVG(B, { tone: fig.tone, uid: u, head: fig.head !== false }, view);
		FSA._figCache = F;
		const defs = [F.defs, FSA.fabricDefs(u), fxDefs(u)];
		let body = "";
		if (opt.bg !== false && design.bg) { const bp = FSA.bgPaint(design.bg, "rv" + u); defs.push(bp.def); body += `<rect x="-2000" y="-2000" width="4600" height="4800" fill="${bp.fill}" class="fsa-bg"/>`; }
		if (fig.show !== false) body += F.body;
		const sils = [], shades = [], anchors = {}, clips = [];
		const pieces = (design.pieces || []).slice().sort((a, b) => SLOT_ORDER.indexOf(FSA.STYLE[a.style]?.slot) - SLOT_ORDER.indexOf(FSA.STYLE[b.style]?.slot));
		if (mode === "ghost" && view === "front") {
			const tp = pieces.filter((p) => ["top", "outer", "full"].includes((FSA.STYLE[p.style] || {}).slot) && !p.hidden)[0];
			if (tp) body += `<ellipse cx="${B.cx}" cy="${r1(B.neckY + 3 * B.k)}" rx="${r1(B.neckW + 9 * B.k)}" ry="${r1(13 * B.k)}" fill="${shade(FSA.base(FSA.colorOf(tp, "collar")), -0.32)}"/>`;
		}
		pieces.forEach((p) => {
			if (!FSA.STYLE[p.style] || p.hidden) return;
			const r = pieceMarkup(B, p, view, u, fig, defs, mode);
			body += r.markup;
			sils.push(r.sil);
			shades.push(r.shade);
			clips.push(r.clips);
			Object.assign(anchors, r.anchors);
		});
		const drop = view === "back" ? ["chest", "leftChest", "rightChest", "full", "bib"] : ["back", "yoke", "backPocket"];
		drop.forEach((k) => delete anchors[k]);
		if (view === "back") [["sleeveR", "sleeveL"], ["thighR", "thighL"]].forEach(([a, b]) => { if (anchors[a] && anchors[b]) { const t = anchors[a]; anchors[a] = anchors[b]; anchors[b] = t; } });
		const gc = "gc" + view + u;
		defs.push(`<clipPath id="${gc}">${clips.join("")}</clipPath>`);
		const els = (design.views && design.views[view]) || [];
		let art = "";
		els.forEach((el) => {
			const m = FSA.elMarkup(el, u, defs);
			const bl = el.blend && el.blend !== "normal" ? ` style="mix-blend-mode:${el.blend}"` : "";
			art += el.clip === false || !sils.length ? (bl ? `<g${bl}>${m}</g>` : m) : `<g clip-path="url(#${gc})"${bl}>${m}</g>`;
		});
		if (art && (mode === "flat" || mode === "sketch")) body += `<g class="fsa-art">${art}</g>`;
		else if (art) {
			body += `<g class="fsa-art">${art}</g>`;
			const am = "am" + view + u;
			defs.push(`<mask id="${am}" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="4600" height="4800"><g filter="url(#ef${u}white)">${art.replace(/class="fsa-el"/g, 'class="fsa-mask"').replace(/data-id="[^"]*"/g, "")}</g></mask>`);
			body += `<g mask="url(#${am})" style="pointer-events:none" class="fsa-artshade">${shades.join("")}</g>`;
		}
		return { body, defs: defs.join(""), anchors, B, sil: sils.join(" ") };
	};

	// figure crop box
	FSA.cropBox = function (design, slot) {
		const B = FSA.body(design.figure.type, design.figure.build);
		const k = B.k, ext = (B.Hd.x - B.cx) + 50 * k;
		let x = B.cx - ext, y = B.top - 32 * k, w = ext * 2, h = B.flY - y + 14 * k;
		if (slot === "feet") slot = "socks";
		if (slot === "face" || slot === "headband") slot = "head";
		if (slot === "neck" || slot === "apron" || slot === "belt") slot = "top";
		if (slot === "head") { y = B.top - 40 * k; h = B.hRy * 2 + 80 * k; w = h; x = B.cx - w / 2; }
		else if (slot === "socks") { y = B.knY - 10 * k; h = B.flY - y + 10 * k; w = h * 0.9; x = B.cx - w / 2; }
		else if (slot === "bottom") { y = B.waY - 30 * k; h = B.flY - y + 12 * k; w = Math.max(w * 0.8, h * 0.62); x = B.cx - w / 2; }
		else if (slot === "top" || slot === "outer") { y = B.top - 30 * k; h = (B.crY + 120 * k) - y; w = Math.max(w, h * 0.8); x = B.cx - w / 2; }
		return { x: r1(x), y: r1(y), w: r1(w), h: r1(h) };
	};

	// full standalone svg (both views side-by-side when views has 2)
	FSA.svgString = function (design, views, opt) {
		opt = opt || {};
		const u = opt.uid || "x";
		const box = opt.box || FSA.cropBox(design);
		const gap = opt.gap == null ? 24 : opt.gap;
		let defs = "", body = "";
		views.forEach((v, i) => {
			const r = FSA.renderView(design, v, { uid: u + i, bg: false });
			defs += r.defs;
			body += `<g transform="translate(${r1(i * (box.w + gap))} 0)">${r.body}</g>`;
		});
		const W = box.w * views.length + gap * (views.length - 1);
		const footH = opt.footer ? 44 : 0;
		const bgp = FSA.bgPaint(design.bg || "#ffffff", "sv" + u);
		defs += bgp.def;
		const bg = opt.transparent ? "" : `<rect x="${box.x}" y="${box.y}" width="${r1(W)}" height="${r1(box.h + footH)}" fill="${bgp.fill}"/>`;
		const foot = opt.footer ? `<text x="${r1(box.x + 12)}" y="${r1(box.y + box.h + 26)}" font-family="Montserrat,Arial" font-weight="800" font-size="15" fill="#1f2937">${esc(opt.footer[0] || "")}</text><text x="${r1(box.x + W - 12)}" y="${r1(box.y + box.h + 26)}" text-anchor="end" font-family="Montserrat,Arial" font-size="12" fill="#6b7280">${esc(opt.footer[1] || "")}</text>` : "";
		const labels = opt.labels ? views.map((v, i) => `<text x="${r1(box.x + i * (box.w + gap) + box.w / 2)}" y="${r1(box.y + 18)}" text-anchor="middle" font-family="Montserrat,Arial" font-weight="800" font-size="12" letter-spacing="2" fill="#9ca3af">${v.toUpperCase()}</text>`).join("") : "";
		return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${box.x} ${box.y} ${r1(W)} ${r1(box.h + footH)}" width="${r1(W * (opt.scale || 1))}" height="${r1((box.h + footH) * (opt.scale || 1))}">${opt.style ? `<style>${opt.style}</style>` : ""}<defs>${defs}</defs>${bg}${body}${labels}${foot}</svg>`;
	};

	FSA.thumbStyle = function (styleId, figType, uid) {
		const d = FSA.newDesign(figType || "men");
		d.bg = "";
		d.figure.tone = "grey";
		const st = FSA.STYLE[styleId];
		if (st.slot === "head" || st.slot === "socks") d.figure.head = st.slot === "head";
		d.pieces = [Object.assign(FSA.newPiece(styleId), { fabric: ["rib", "pique", "mesh", "twill", "corduroy", "nylon", "satin"].includes(st.fabric) ? st.fabric : "none" })];
		return FSA.svgString(d, ["front"], { uid: "t" + (uid || styleId), box: FSA.cropBox(d, st.slot), transparent: true });
	};

	// ---------- export helpers ----------
	const blobToData = (b) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });
	FSA.inlineImages = async function (svg) {
		const urls = Array.from(new Set((svg.match(/href="([^"#][^"]*)"/g) || []).map((m) => m.slice(6, -1)).filter((x) => !x.startsWith("data:"))));
		for (const url of urls) {
			try {
				const real = url.replace(/&amp;/g, "&");
				const b = await (await fetch(real, { credentials: "same-origin" })).blob();
				const data = await blobToData(b);
				svg = svg.split(`href="${url}"`).join(`href="${data}"`);
			} catch (e) { /* leave as is */ }
		}
		return svg;
	};
	FSA.fontCSS = function (design) {
		const used = new Set();
		Object.values(design.views || {}).forEach((els) => els.forEach((e) => { if (e.type === "text") used.add(e.font || "Montserrat"); }));
		used.add("Montserrat");
		(design.views && Object.values(design.views).flat().some((e) => e.type === "trim")) && ["Graduate", "Pacifico", "Alfa Slab One"].forEach((f) => used.add(f));
		const fonts = (window.FSA_ASSETS && FSA_ASSETS.fonts) || [];
		let css = fonts.filter((f) => used.has(f.family)).map((f) => `@font-face{font-family:'${f.family}';font-weight:${f.weight};src:url(${f.data}) format('woff2');}`).join("");
		(FSA.customFonts || []).forEach((f) => { if (used.has(f.family) && f.data) css += `@font-face{font-family:'${f.family}';src:url(${f.data});}`; });
		return css;
	};
	FSA.rasterize = async function (svg, w, h, type, bg) {
		svg = await FSA.inlineImages(svg);
		const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
		const img = new Image();
		await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
		await new Promise((r) => setTimeout(r, 60));
		const cv = document.createElement("canvas");
		cv.width = Math.round(w); cv.height = Math.round(h);
		const cx = cv.getContext("2d");
		if (type === "image/jpeg" || bg) { cx.fillStyle = bg || "#ffffff"; cx.fillRect(0, 0, cv.width, cv.height); }
		cx.drawImage(img, 0, 0, cv.width, cv.height);
		URL.revokeObjectURL(url);
		return cv.toDataURL(type || "image/png", 0.92);
	};
	// render views to an image; returns dataURL
	FSA.exportImage = async function (design, views, o) {
		o = o || {};
		const box = o.box || FSA.cropBox(design);
		const style = FSA.fontCSS(design);
		const d2 = o.figure === false ? Object.assign({}, design, { figure: Object.assign({}, design.figure, { show: false }) }) : design;
		const svg = FSA.svgString(d2, views, { uid: "e", box, transparent: o.transparent, footer: o.footer, labels: o.labels, style });
		const vb = svg.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
		const target = o.height || 1400;
		const sc = target / vb[3];
		return FSA.rasterize(svg, vb[2] * sc, vb[3] * sc, o.type, o.transparent ? null : null);
	};
	FSA.exportSVG = async function (design, views, o) {
		o = o || {};
		const style = FSA.fontCSS(design);
		const svg = FSA.svgString(design, views, { uid: "e", box: FSA.cropBox(design), labels: views.length > 1, style, transparent: o.transparent });
		return FSA.inlineImages(svg);
	};
})();

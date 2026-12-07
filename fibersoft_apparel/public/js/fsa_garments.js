/* Fibersoft Apparel Studio — parametric garment generators and style catalogue */
(function () {
	const FSA = window.FSA;
	const { P, lerp, clamp, r1 } = FSA.u;
	const { d, mirror, poly, sub, add, mul, len, unit, along, plen, mx } = FSA.g;

	// reverse a segment list that starts with ['M', p]
	function rev(segs) {
		const pts = [];
		let cur = null;
		const out = [];
		segs.forEach((g) => {
			if (g[0] === "M") { cur = g[1]; return; }
			if (g[0] === "Z") return;
			const end = g[g.length - 1];
			out.push({ g, from: cur });
			cur = end;
		});
		const r = [["M", cur]];
		for (let i = out.length - 1; i >= 0; i--) {
			const { g, from } = out[i];
			if (g[0] === "L") r.push(["L", from]);
			else if (g[0] === "Q") r.push(["Q", g[1], from]);
			else if (g[0] === "C") r.push(["C", g[2], g[1], from]);
		}
		return r;
	}
	const noM = (s) => s.filter((g) => g[0] !== "M");
	// symmetric closed shape from a right-half open path NP→...→end (both ends on centre or mirrored)
	function sym(right, joinBottom = "L", ctl) {
		const left = rev(mirror(right));
		const bottom = joinBottom === "Q" ? [["Q", ctl, left[0][1]]] : [["L", left[0][1]]];
		return [...right, ...bottom, ...noM(left), ["Z"]];
	}
	const both = (segs) => d(segs) + " " + d(mirror(segs));
	FSA.g.rev = rev;

	// ---------- TOP (tees, shirts, hoodies, jackets, dresses, bodysuits) ----------
	function top(B, o, view) {
		const k = B.k, c = B.cx, back = view === "back", I = [], F = [];
		const fit = o.fit || "regular";
		const E = ({ slim: 3, regular: 9, relaxed: 16, oversized: 26 }[fit] || 9) * k;
		const straight = { slim: 0.2, regular: 0.6, relaxed: 0.85, oversized: 1 }[fit] || 0.6;
		const sleeve = o.sleeve || "short", neck = o.neck || "crew", len_ = o.length || "regular";
		const drop = !!o.drop || fit === "oversized";
		let nh = B.neckW + 5 * k + ({ scoop: 10, boat: 22, square: 8, v: 2 }[neck] || 0) * k + (sleeve === "tank" ? 8 * k : 0);
		const npY = B.neckY - 3 * k;
		const NP = P(c + nh, npY);
		let SP = P(c + B.shW + E * 0.35 + (drop ? 14 * k : 0), B.shY + 6 * k + (drop ? 10 * k : 0));
		if (sleeve === "tank") SP = P(c + nh + 15 * k, B.shY + 2 * k);
		const AP = P(c + B.chW + E, B.apY + E * 0.5 + ({ none: 6, tank: 28 }[sleeve] || 0) * k + (drop ? 12 * k : 0));
		const hemYs = { crop: B.waY - 12 * k, regular: B.hiY + (B.crY - B.hiY) * 0.8, long: B.crY + 28 * k, tunic: B.crY + (B.knY - B.crY) * 0.5,
			"dress-mini": B.crY + (B.knY - B.crY) * 0.35, "dress-knee": B.knY + 8 * k, "dress-midi": B.knY + (B.anY - B.knY) * 0.5, "dress-maxi": B.anY - 6 * k, bodysuit: B.crY };
		const hemY = hemYs[len_] || hemYs.regular;
		const wx = lerp(B.torsoAt(B.waY), Math.max(B.chW, B.hiW), straight) + E * 1.05;
		const WP = P(c + wx, B.waY);
		let hx;
		if (hemY < B.waY) hx = Math.max(B.torsoAt(hemY) + E, B.chW * 0.9 + E * 0.6);
		else hx = Math.max(B.torsoAt(Math.min(hemY, B.hiY)) + E * 0.9, wx);
		if (hemY > B.hiY) hx = Math.max(hx, B.hiW + E) + (o.flare || 0) * k * clamp((hemY - B.hiY) / (B.knY - B.hiY), 0, 1.7);
		const rib = !!o.rib, ribH = 18 * k;
		const raglan = !!o.raglan && sleeve !== "none" && sleeve !== "tank";
		const sleeveless = sleeve === "none" || sleeve === "tank";

		// --- neckline (from left NP to right NP) ---
		const depthF = { crew: 20, v: 62, scoop: 42, boat: 9, square: 44, mock: 16, turtle: 16, polo: 16, shirt: 14, band: 14, hood: 24, lapel: 0, bomber: 18, henley: 18 }[neck];
		const depth = (back ? ({ v: 8, scoop: 10, square: 12, boat: 5 }[neck] || 5) : depthF == null ? 20 : depthF) * k;
		const breakY = B.apY + 55 * k;
		function neckline(npl, npr, y0, dp) {
			if (!back && (neck === "v" || neck === "lapel")) return [["L", P(c, neck === "lapel" ? breakY : y0 + dp)], ["L", npr]];
			if (!back && neck === "square") return [["L", P(npl.x, y0 + dp)], ["L", P(npr.x, y0 + dp)], ["L", npr]];
			return [["C", P(npl.x, y0 + dp * 0.9), P(c - (npr.x - c) * 0.55, y0 + dp), P(c, y0 + dp)], ["C", P(c + (npr.x - c) * 0.55, y0 + dp), P(npr.x, y0 + dp * 0.9), npr]];
		}
		const neckSeamY = (back ? npY + depth : neck === "lapel" ? breakY : npY + depth);

		// --- right half path NP → hem corner ---
		const R = [["M", NP]];
		if (raglan) R.push(["L", AP]);
		else {
			R.push(["L", SP]);
			if (sleeveless) R.push(["Q", P(AP.x - 12 * k, SP.y + (AP.y - SP.y) * 0.8), AP]);
			else R.push(["L", AP]);
		}
		let HP;
		if (len_ === "bodysuit") {
			HP = P(c + B.hiW + E * 0.5, B.crY - 24 * k);
			R.push(["C", P(AP.x, AP.y + (WP.y - AP.y) * 0.4), P(WP.x, WP.y - (WP.y - AP.y) * 0.3), WP]);
			R.push(["C", P(WP.x, WP.y + 20 * k), P(HP.x + 2, HP.y - 20 * k), HP]);
			const G = P(c + 12 * k, B.crY + 12 * k);
			R.push(["Q", P(c + B.thW * 0.8, B.crY - 6 * k), G]);
			HP = G;
		} else {
			HP = P(c + hx, hemY);
			if (hemY > B.waY + 25 * k) {
				R.push(["C", P(AP.x, AP.y + (WP.y - AP.y) * 0.4), P(WP.x, WP.y - (WP.y - AP.y) * 0.35), WP]);
				R.push(["C", P(WP.x, WP.y + (HP.y - WP.y) * 0.3), P(HP.x - (HP.x - WP.x) * 0.25, HP.y - (HP.y - WP.y) * 0.35), HP]);
			} else R.push(["C", P(AP.x, AP.y + (HP.y - AP.y) * 0.45), P(HP.x, HP.y - (HP.y - AP.y) * 0.3), HP]);
		}
		const hemCurve = o.hem === "curved" ? P(c, hemY + 14 * k) : null;
		const left = rev(mirror(R));
		const bodyD = d([...R, hemCurve ? ["Q", hemCurve, left[0][1]] : ["L", left[0][1]], ...noM(left), ...neckline(mx(NP), NP, npY, depth), ["Z"]]);

		// --- sleeves (right; mirrored) ---
		const sleeveParts = [];
		let sleeveEnd = null;
		if (!sleeveless) {
			const pl = B.arm, Ltot = plen(pl), L1 = B.armLens[0], L2 = B.armLens[1];
			const sEnd = { cap: L1 * 0.18, short: L1 * 0.5, elbow: L1 + 8 * k, "3q": L1 + L2 * 0.62, long: L1 + L2 + 8 * k }[sleeve] || L1 * 0.5;
			const ease = E * 0.45 + 3 * k;
			const wAt = (s) => B.armW(Math.min(s, Ltot)) + ease + (sleeve === "short" || sleeve === "cap" ? 4 * k : 0) + (o.cuffs && s > L1 + L2 * 0.8 ? -2 * k : 0);
			const samples = [L1 * 0.22, L1 * 0.6, L1, L1 + L2 * 0.5, sEnd].filter((s, i, a) => s <= sEnd && (i === a.length - 1 || s < sEnd - 6 * k));
			const outer = [], inner = [];
			samples.forEach((s) => { const a = along(pl, s), w = wAt(s); outer.push(add(a.p, mul(a.n, w))); inner.push(add(a.p, mul(a.n, -w))); });
			const ae = along(pl, sEnd), we = wAt(sEnd);
			const oEnd = add(ae.p, mul(ae.n, we));
			let iEnd = add(ae.p, mul(ae.n, -we));
			if (iEnd.x < AP.x - 2 * k && iEnd.y > AP.y) { const t = (oEnd.x - (AP.x - 2 * k)) / (oEnd.x - iEnd.x); iEnd = P(oEnd.x + (iEnd.x - oEnd.x) * t, oEnd.y + (iEnd.y - oEnd.y) * t); }
			const start = raglan ? P(c + nh - 2 * k, npY + 3 * k) : SP;
			const seg = [["M", start]];
			if (raglan) seg.push(["Q", P(SP.x - 6 * k, SP.y - 4 * k), P(SP.x + 2 * k, SP.y + 6 * k)]);
			const pts = [raglan ? P(SP.x + 2 * k, SP.y + 6 * k) : SP, ...outer.slice(0, -1), oEnd];
			FSA.g.smooth(pts, false, 0.5, true).forEach((g) => seg.push(g));
			seg.push(["L", iEnd]);
			const ip = [iEnd, ...inner.slice(0, -1).reverse().filter((q) => q.y > AP.y + 6 * k), AP];
			FSA.g.smooth(ip, false, 0.5, true).forEach((g) => seg.push(g));
			if (raglan) seg.push(["Q", P(c + nh + (AP.x - c - nh) * 0.45, (npY + AP.y) / 2 + 4 * k), start]);
			else seg.push(["Q", P(SP.x - 6 * k, (SP.y + AP.y) / 2), SP]);
			seg.push(["Z"]);
			sleeveParts.push(seg);
			sleeveEnd = { ae, we, sEnd, pl, wAt, oEnd, iEnd, L1, L2 };
			// sleeve hem stitch
			const st = add(ae.p, mul(ae.dir, -6 * k));
			I.__sleeveStitch = [add(st, mul(ae.n, we)), add(st, mul(ae.n, -we))];
			// folds
			F.push(d([["M", add(AP, P(-2 * k, 4 * k))], ["Q", add(AP, P(-14 * k, 18 * k)), add(AP, P(-24 * k, 22 * k))]]));
			if (sleeve === "long" || sleeve === "3q") {
				const el = along(pl, L1);
				F.push(d([["M", add(el.p, mul(el.n, -B.elW * 0.8))], ["Q", add(el.p, P(0, -4 * k)), add(el.p, mul(el.n, B.elW * 0.4))]]));
			}
		} else {
			F.push(d([["M", add(AP, P(-4 * k, 6 * k))], ["Q", add(AP, P(-12 * k, 20 * k)), add(AP, P(-20 * k, 30 * k))]]));
		}
		F.push(d([["M", P(c + wx - 6 * k, B.waY - 20 * k)], ["Q", P(c + wx - 18 * k, B.waY), P(c + wx - 10 * k, B.waY + 26 * k)]]));

		// ===== emit items in draw order =====
		// hood behind (back of neck) / lapel inner shirt
		const hood = neck === "hood" ? o.hood || "down" : null;
		const yb = npY + 8 * k, wo = nh + 24 * k, yt = npY - 28 * k;
		if (!back && neck === "lapel") {
			I.push({ t: "part", k: "inner", d: d(poly([P(c - nh - 2, npY - 3 * k), P(c + nh + 2, npY - 3 * k), P(c + nh * 0.6, breakY), P(c, breakY + 8 * k), P(c - nh * 0.6, breakY)])) });
			I.push({ t: "part", k: "inner", d: both([["M", P(c, npY + 14 * k)], ["L", P(c + nh - 2, npY - 6 * k)], ["L", P(c + nh + 6 * k, npY + 8 * k)], ["L", P(c + 6 * k, npY + 24 * k)], ["Z"]]), sil: false });
			if (o.tie) I.push({ t: "part", k: "tie", d: d([["M", P(c - 5 * k, npY + 14 * k)], ["L", P(c + 5 * k, npY + 14 * k)], ["L", P(c + 8 * k, breakY - 5 * k)], ["L", P(c, breakY + 6 * k)], ["L", P(c - 8 * k, breakY - 5 * k)], ["Z"]]), sil: false });
		}
		if (!back && (neck === "shirt" || neck === "polo")) {
			I.push({ t: "part", k: "collar", d: d([["M", P(c - nh - 1, npY + 4 * k)], ["Q", P(c - nh - 2, npY - 14 * k), P(c, npY - 16 * k)], ["Q", P(c + nh + 2, npY - 14 * k), P(c + nh + 1, npY + 4 * k)], ["Z"]]), rib: neck === "polo" });
			I.push({ t: "neck" });
		}
		// sleeves under body when raglan? draw body first, then sleeves (sleeves overlap armhole seam)
		I.push({ t: "part", k: "body", d: bodyD, main: true });
		sleeveParts.forEach((s) => { I.push({ t: "part", k: "sleeves", d: d(s) }); I.push({ t: "part", k: "sleeves", d: d(mirror(s)) }); });
		if (o.sleeveStripe && sleeveEnd) {
			const { pl, wAt, sEnd } = sleeveEnd, sw = 7 * k;
			const A = [], Bq = [];
			for (let s = 8 * k; s <= sEnd - 4 * k; s += 14 * k) { const a = along(pl, s), w = wAt(s); A.push(add(a.p, mul(a.n, w - 3 * k))); Bq.push(add(a.p, mul(a.n, w - 3 * k - sw))); }
			if (A.length > 1) { const seg = [...poly([...A, ...Bq.reverse()])]; I.push({ t: "part", k: "stripe", d: d(seg) + " " + d(mirror(seg)), sil: false }); }
		}
		if (sleeveEnd && (o.cuffs || (rib && sleeve === "long"))) {
			const { pl, wAt, sEnd } = sleeveEnd, cl = (sleeve === "long" ? 18 : 9) * k;
			const a0 = along(pl, sEnd - cl), a1 = along(pl, sEnd), w0 = wAt(sEnd - cl), w1 = wAt(sEnd) - (sleeve === "long" ? 2 * k : 0);
			const seg = poly([add(a0.p, mul(a0.n, w0)), add(a1.p, mul(a1.n, w1)), add(a1.p, mul(a1.n, -w1)), add(a0.p, mul(a0.n, -w0))]);
			I.push({ t: "part", k: "cuffs", d: d(seg) + " " + d(mirror(seg)), rib: true, sil: false });
		} else if (I.__sleeveStitch) {
			const s = I.__sleeveStitch, seg = [["M", s[0]], ["L", s[1]]];
			I.push({ t: "stitch", d: d(seg) + " " + d(mirror(seg)) });
		}
		if (!raglan && !sleeveless) {
			const seam = [["M", SP], ["Q", P(SP.x - 6 * k, (SP.y + AP.y) / 2), AP]];
			I.push({ t: "stitch", d: both(seam), off: true });
		}
		if (sleeveless) {
			const seam = [["M", P(SP.x - 3 * k, SP.y + 3 * k)], ["Q", P(AP.x - 15 * k, SP.y + (AP.y - SP.y) * 0.8), P(AP.x - 2 * k, AP.y - 2 * k)]];
			I.push({ t: "stitch", d: both(seam) });
		}
		// hem band / hem stitch / slits
		if (rib && len_ !== "bodysuit") {
			const yT = hemY - ribH, xT = Math.max(B.torsoAt(Math.min(yT, B.hiY)) + E * 0.9, wx);
			I.push({ t: "part", k: "hem", d: d(poly([P(c - xT, yT), P(c + xT, yT), P(c + hx - 5 * k, hemY), P(c - hx + 5 * k, hemY)])), rib: true });
		} else if (len_ !== "bodysuit") {
			const y = hemY - 6 * k;
			I.push({ t: "stitch", d: hemCurve ? d([["M", P(c - hx + 2, y)], ["Q", P(c, hemY + 8 * k), P(c + hx - 2, y)]]) : d([["M", P(c - hx + 2, y)], ["L", P(c + hx - 2, y)]]) });
			if (o.hem === "split") I.push({ t: "seam", d: both([["M", P(c + hx - 1, hemY)], ["L", P(c + hx - 3 * k, hemY - 34 * k)]]) });
		} else {
			I.push({ t: "part", k: "hem", d: d(poly([P(c - 13 * k, B.crY + 2 * k), P(c + 13 * k, B.crY + 2 * k), P(c + 12 * k, B.crY + 12 * k), P(c - 12 * k, B.crY + 12 * k)])), rib: true });
			I.push({ t: "dots", pts: [P(c - 7 * k, B.crY + 7 * k), P(c, B.crY + 7 * k), P(c + 7 * k, B.crY + 7 * k)], r: 2.2 * k, k: "buttons" });
		}
		if (o.belt && hemY > B.waY + 30 * k) {
			const y0 = B.waY - 7 * k, y1 = B.waY + 7 * k, x0 = B.torsoAt(y0) + E * 0.6, x1 = B.torsoAt(y1) + E * 0.6;
			I.push({ t: "part", k: "belt", d: d(poly([P(c - x0, y0), P(c + x0, y0), P(c + x1, y1), P(c - x1, y1)])), sil: false });
		}
		if (o.waistSeam && !o.belt) I.push({ t: "seam", d: d([["M", P(c - wx, B.waY)], ["Q", P(c, B.waY + 4 * k), P(c + wx, B.waY)]]) });
		if (o.quilt) I.push({ t: "quilt", y0: SP.y + 26 * k, y1: hemY - (rib ? ribH : 8 * k), step: 30 * k, clip: bodyD, sleeves: sleeveParts.map((s) => d(s) + " " + d(mirror(s))) });
		if (back && o.yoke) I.push({ t: "stitch", d: d([["M", P(c - B.shW - E * 0.35, B.shY + 34 * k)], ["Q", P(c, B.shY + 40 * k), P(c + B.shW + E * 0.35, B.shY + 34 * k)]]) });
		if (back && o.backSeam) I.push({ t: "seam", d: d([["M", P(c, npY + depth)], ["L", P(c, hemY)]]) });

		// --- neck finishes ---
		const bandNeck = ["crew", "v", "scoop", "boat", "bomber", "henley"].includes(neck) || (back && ["mock", "turtle", "polo", "shirt", "band", "lapel", "hood"].includes(neck) === false && neck !== "square");
		if ((bandNeck && neck !== "square") || (back && neck === "square")) {
			const bw = (neck === "bomber" ? 11 : 7) * k;
			const npl2 = P(c - nh - 2 * k, npY + bw * 0.6), npr2 = P(c + nh + 2 * k, npY + bw * 0.6);
			const s1 = [["M", mx(NP)], ...neckline(mx(NP), NP, npY, depth)];
			const s2 = [["M", npl2], ...neckline(npl2, npr2, npY + bw * 0.6, depth + bw * (neck === "v" && !back ? 0.4 : 0.45))];
			I.push({ t: "part", k: "collar", d: d([...s1, ["L", npr2], ...noM(rev(s2)), ["Z"]]), rib: true, sil: false });
		}
		if (neck === "mock" || neck === "turtle" || (neck === "band" && !back)) {
			const topY = neck === "turtle" ? B.chinY + 4 * k : neck === "mock" ? npY - 20 * k : npY - 9 * k;
			const s1 = [["M", mx(NP)], ...[["C", P(mx(NP).x, npY + 16 * k), P(c - nh * 0.5, npY + 16 * k), P(c, npY + 16 * k)], ["C", P(c + nh * 0.5, npY + 16 * k), P(NP.x, npY + 16 * k), NP]]];
			const tw = neck === "band" ? nh - 1 : B.neckW + 6 * k;
			I.push({ t: "part", k: "collar", d: d([...s1, ["L", P(c + tw, topY)], ["Q", P(c, topY + (back ? -2 : 8) * k), P(c - tw, topY)], ["Z"]]), rib: neck !== "band", sil: false });
			if (neck === "turtle") I.push({ t: "seam", d: d([["M", P(c - tw - 1, (topY + npY) / 2)], ["Q", P(c, (topY + npY) / 2 + 9 * k), P(c + tw + 1, (topY + npY) / 2)]]) });
			if (neck === "band" && !back) I.push({ t: "seam", d: d([["M", P(c, topY + 8 * k)], ["L", P(c, npY + 16 * k)]]) });
		}
		if (back && (neck === "shirt" || neck === "polo" || neck === "lapel" || neck === "band")) {
			const h = (neck === "band" ? 10 : neck === "lapel" ? 11 : 18) * k;
			I.push({ t: "part", k: "collar", d: d([["M", P(c - nh - 6 * k, npY + 8 * k)], ["Q", P(c, npY + 14 * k), P(c + nh + 6 * k, npY + 8 * k)], ["L", P(c + nh, npY - h)], ["Q", P(c, npY - h - 3 * k), P(c - nh, npY - h)], ["Z"]]), rib: neck === "polo", sil: false });
			if (neck !== "band") I.push({ t: "seam", d: d([["M", P(c - nh - 2 * k, npY - 2 * k)], ["Q", P(c, npY + 2 * k), P(c + nh + 2 * k, npY - 2 * k)]]) });
		}
		if (!back && (neck === "shirt" || neck === "polo")) {
			const r = neck === "polo"
				? [["M", P(c + 1 * k, npY + 18 * k)], ["L", P(c + nh - 1, npY - 7 * k)], ["Q", P(c + nh + 12 * k, npY - 2 * k)], P(c + nh + 18 * k, npY + 16 * k)]
				: null;
			const leaf = neck === "polo"
				? [["M", P(c + 1 * k, npY + 18 * k)], ["L", P(c + nh - 1, npY - 7 * k)], ["Q", P(c + nh + 14 * k, npY - 3 * k), P(c + nh + 17 * k, npY + 18 * k)], ["Q", P(c + nh * 0.6, npY + 30 * k), P(c + 7 * k, npY + 30 * k)], ["Z"]]
				: [["M", P(c + 1 * k, npY + 16 * k)], ["L", P(c + nh - 1, npY - 7 * k)], ["Q", P(c + nh + 11 * k, npY - 3 * k), P(c + nh + 17 * k, npY + 20 * k)], ["L", P(c + 9 * k, npY + 36 * k)], ["Z"]];
			I.push({ t: "part", k: "collar", d: d(mirror(leaf)), rib: neck === "polo", sil: false });
			I.push({ t: "part", k: "collar", d: d(leaf), rib: neck === "polo", sil: false });
		}
		if (!back && neck === "lapel") {
			const A = P(c + nh - 1, npY - 4 * k), N1 = P(c + nh + 13 * k, npY + 26 * k), N2 = P(c + nh + 7 * k, npY + 33 * k), T = P(c + nh + 25 * k, npY + 44 * k), Bp = P(c + 2 * k, breakY);
			const lap = [["M", A], ["L", N1], ["L", N2], ["L", T], ["Q", P(c + nh + 14 * k, (T.y + breakY) / 2 + 12 * k), Bp], ["L", A], ["Z"]];
			I.push({ t: "part", k: "collar", d: d(mirror(lap)), sil: false });
			I.push({ t: "part", k: "collar", d: d(lap), sil: false });
		}
		// hood
		if (hood && !back) {
			const up = hood === "up";
			const outer = up
				? [["M", P(c - wo - 4 * k, yb + 6 * k)], ["C", P(c - B.hRx - 28 * k, B.chinY), P(c - B.hRx - 26 * k, B.top), P(c, B.top - 16 * k)], ["C", P(c + B.hRx + 26 * k, B.top), P(c + B.hRx + 28 * k, B.chinY), P(c + wo + 4 * k, yb + 6 * k)], ["Z"]]
				: [["M", P(c - wo, yb + 4 * k)], ["C", P(c - wo - 2 * k, yb - 22 * k), P(c - 22 * k, yt), P(c, yt)], ["C", P(c + 22 * k, yt), P(c + wo + 2 * k, yb - 22 * k), P(c + wo, yb + 4 * k)], ["Z"]];
			I.push({ t: "part", k: "hood", d: d(outer) });
			if (up) {
				I.push({ t: "part", k: "lining", d: `M${c - B.hRx - 7 * k} ${B.hCy + 6 * k}a${B.hRx + 7 * k} ${B.hRy + 10 * k} 0 1 0 ${2 * (B.hRx + 7 * k)} 0a${B.hRx + 7 * k} ${B.hRy + 10 * k} 0 1 0 ${-2 * (B.hRx + 7 * k)} 0Z`, sil: false });
				I.push({ t: "head" });
				I.push({ t: "stitch", d: `M${c - B.hRx - 11 * k} ${B.hCy + 6 * k}a${B.hRx + 11 * k} ${B.hRy + 14 * k} 0 1 0 ${2 * (B.hRx + 11 * k)} 0a${B.hRx + 11 * k} ${B.hRy + 14 * k} 0 1 0 ${-2 * (B.hRx + 11 * k)} 0Z` });
			} else {
				I.push({ t: "part", k: "lining", d: d([["M", P(c - nh - 6 * k, yb)], ["C", P(c - nh - 8 * k, yb - 18 * k), P(c - 14 * k, yt + 8 * k), P(c, yt + 8 * k)], ["C", P(c + 14 * k, yt + 8 * k), P(c + nh + 8 * k, yb - 18 * k), P(c + nh + 6 * k, yb)], ["Z"]]), sil: false });
				I.push({ t: "neck" });
			}
			const flap = [["M", P(c + nh + 4 * k, yb - 8 * k)], ["C", P(c + nh + 2 * k, yb + 12 * k), P(c + 14 * k, npY + 30 * k), P(c - 2 * k, npY + 40 * k)], ["L", P(c - 1 * k, npY + 52 * k)], ["C", P(c + 18 * k, npY + 46 * k), P(c + wo - 4 * k, yb + 22 * k), P(c + wo, yb + 4 * k)], ["C", P(c + wo + 1 * k, yb - 8 * k), P(c + nh + 14 * k, yb - 12 * k), P(c + nh + 4 * k, yb - 8 * k)], ["Z"]];
			I.push({ t: "part", k: "hood", d: d(mirror(flap)), sil: false });
			I.push({ t: "part", k: "hood", d: d(flap), sil: false });
			if (o.drawcord !== false && o.open !== "zip") {
				const cord = (x) => d([["M", P(x, npY + 40 * k)], ["Q", P(x + 2 * k, npY + 80 * k), P(x - 1 * k, npY + 112 * k)]]);
				I.push({ t: "cord", d: cord(c - 11 * k) + " " + cord(c + 11 * k), k: "drawcord", w: 3.2 * k });
				I.push({ t: "dots", pts: [P(c - 11 * k, npY + 40 * k), P(c + 11 * k, npY + 40 * k)], r: 2.4 * k, k: "zip" });
			}
		}
		if (hood && back) {
			const shp = hood === "up"
				? [["M", P(c - wo - 6 * k, yb + 30 * k)], ["C", P(c - B.hRx - 30 * k, B.chinY), P(c - B.hRx - 26 * k, B.top - 4 * k), P(c, B.top - 16 * k)], ["C", P(c + B.hRx + 26 * k, B.top - 4 * k), P(c + B.hRx + 30 * k, B.chinY), P(c + wo + 6 * k, yb + 30 * k)], ["Q", P(c, yb + 44 * k), P(c - wo - 6 * k, yb + 30 * k)], ["Z"]]
				: [["M", P(c - nh - 14 * k, npY - 8 * k)], ["C", P(c - nh - 34 * k, npY + 26 * k), P(c - 30 * k, B.apY + 46 * k), P(c, B.apY + 60 * k)], ["C", P(c + 30 * k, B.apY + 46 * k), P(c + nh + 34 * k, npY + 26 * k), P(c + nh + 14 * k, npY - 8 * k)], ["Q", P(c, npY - 16 * k), P(c - nh - 14 * k, npY - 8 * k)], ["Z"]];
			I.push({ t: "part", k: "hood", d: d(shp) });
			I.push({ t: "seam", d: hood === "up" ? d([["M", P(c, B.top - 16 * k)], ["L", P(c, yb + 37 * k)]]) : d([["M", P(c, npY - 12 * k)], ["L", P(c, B.apY + 60 * k)]]) });
			F.push(d([["M", P(c - 20 * k, npY + 10 * k)], ["Q", P(c - 14 * k, B.apY + 10 * k), P(c - 4 * k, B.apY + 40 * k)]]));
		}
		// --- front openings ---
		const openTop = !back ? (hood ? npY + 50 * k : neck === "lapel" ? breakY : neckSeamY + (neck === "mock" || neck === "turtle" || neck === "band" ? -2 * k : 0)) : 0;
		const openBot = len_ === "bodysuit" ? B.crY - 30 * k : hemY;
		if (!back && (o.open === "zip" || o.open === "halfzip")) {
			const y1 = o.open === "halfzip" ? Math.min(openTop + 90 * k, openBot - 20 * k) : openBot;
			const y0 = (neck === "mock" || neck === "turtle") ? (neck === "turtle" ? B.chinY + 6 * k : npY - 18 * k) : openTop;
			I.push({ t: "part", k: "zip", d: d(poly([P(c - 3.2 * k, y0), P(c + 3.2 * k, y0), P(c + 3.2 * k, y1), P(c - 3.2 * k, y1)])), sil: false, zipTape: true });
			I.push({ t: "teeth", d: d([["M", P(c, y0 + 2)], ["L", P(c, y1 - 2)]]), k: "zip", w: 3.4 * k });
			I.push({ t: "puller", p: P(c, y0 + 6 * k), k: "zip", s: k });
		}
		if (!back && (o.open === "buttons" || o.open === "polo" || o.open === "henley" || o.open === "snaps" || o.open === "halfbuttons")) {
			const full = o.open === "buttons" || o.open === "snaps";
			const y0 = openTop - (neck === "shirt" || neck === "polo" ? 12 * k : 0), y1 = full ? openBot - (rib ? ribH : 0) : y0 + (o.open === "halfbuttons" ? 120 : 72) * k;
			const pw = (o.open === "snaps" ? 6 : 8) * k;
			if (o.open !== "snaps") I.push({ t: "part", k: "placket", d: d(poly([P(c - pw, y0), P(c + pw, y0), P(c + pw, y1), P(c - pw, y1)])), sil: false });
			const n = full ? Math.max(3, Math.round((y1 - y0) / (o.buttonGap || 52) / k)) : o.open === "halfbuttons" ? 4 : 3;
			const pts = [];
			for (let i = 0; i < n; i++) pts.push(P(c, y0 + (full ? 14 * k : 10 * k) + i * ((y1 - y0 - (full ? 28 * k : 20 * k)) / Math.max(1, n - 1))));
			I.push({ t: "buttons", pts, r: (o.open === "snaps" ? 4.2 : 3.6) * k, k: "buttons", snap: o.open === "snaps" });
		}
		if (!back && o.open === "doublebreast") {
			const pts = [];
			for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) pts.push(P(c + sx * 18 * k, breakY + 18 * k + i * 34 * k));
			I.push({ t: "buttons", pts, r: 4 * k, k: "buttons" });
		}
		// --- pockets ---
		if (!back && o.pocket) {
			const pk = o.pocket, bt = (rib ? hemY - ribH : hemY - 8 * k);
			if (pk === "kangaroo") {
				const pb = bt - 4 * k, pt = pb - Math.min(78 * k, (pb - B.waY) + 40 * k), tb = 36 * k * Math.min(1.25, B.build), bb = 54 * k * Math.min(1.25, B.build);
				const pd = [["M", P(c - tb, pt)], ["L", P(c + tb, pt)], ["Q", P(c + bb - 4 * k, pt + 22 * k), P(c + bb, pb)], ["L", P(c - bb, pb)], ["Q", P(c - bb + 4 * k, pt + 22 * k), P(c - tb, pt)], ["Z"]];
				if (o.open === "zip") {
					I.push({ t: "part", k: "pocket", d: d([["M", P(c + 5 * k, pt)], ["L", P(c + tb, pt)], ["Q", P(c + bb - 4 * k, pt + 22 * k), P(c + bb, pb)], ["L", P(c + 5 * k, pb)], ["Z"]]) + " " + d(mirror([["M", P(c + 5 * k, pt)], ["L", P(c + tb, pt)], ["Q", P(c + bb - 4 * k, pt + 22 * k), P(c + bb, pb)], ["L", P(c + 5 * k, pb)], ["Z"]])), sil: false });
				} else I.push({ t: "part", k: "pocket", d: d(pd), sil: false });
				I.push({ t: "seam", d: both([["M", P(c + tb + 2 * k, pt + 2 * k)], ["Q", P(c + bb - 7 * k, pt + 22 * k), P(c + bb - 3 * k, pb - 2 * k)]]) });
			}
			const patch = (cx, cy, w, h, flap, pointed) => {
				const s = pointed ? poly([P(cx - w / 2, cy - h / 2), P(cx + w / 2, cy - h / 2), P(cx + w / 2, cy + h / 2 - 5 * k), P(cx, cy + h / 2 + 2 * k), P(cx - w / 2, cy + h / 2 - 5 * k)]) : poly([P(cx - w / 2, cy - h / 2), P(cx + w / 2, cy - h / 2), P(cx + w / 2, cy + h / 2), P(cx - w / 2, cy + h / 2)]);
				I.push({ t: "part", k: "pocket", d: d(s), sil: false });
				if (flap) { I.push({ t: "part", k: "pocket", d: d(poly([P(cx - w / 2 - 1.5 * k, cy - h / 2 - 3 * k), P(cx + w / 2 + 1.5 * k, cy - h / 2 - 3 * k), P(cx + w / 2 + 1.5 * k, cy - h / 2 + 9 * k), P(cx, cy - h / 2 + 13 * k), P(cx - w / 2 - 1.5 * k, cy - h / 2 + 9 * k)])), sil: false }); I.push({ t: "buttons", pts: [P(cx, cy - h / 2 + 8 * k)], r: 2.6 * k, k: "buttons" }); }
			};
			const chx = B.chW * 0.48;
			if (pk === "chest") patch(c + chx, B.apY + 16 * k, 26 * k, 30 * k, false, neck === "shirt");
			if (pk === "chest2") { patch(c + chx, B.apY + 18 * k, 28 * k, 32 * k, true, true); patch(c - chx, B.apY + 18 * k, 28 * k, 32 * k, true, true); }
			if (pk === "patch2" || pk === "flap2" || pk === "welt2") {
				const py = bt - 34 * k, px = Math.min(hx * 0.55, hx - 26 * k);
				if (pk === "patch2") { patch(c + px, py, 38 * k, 42 * k, false); patch(c - px, py, 38 * k, 42 * k, false); }
				if (pk === "flap2") for (const sx of [1, -1]) I.push({ t: "part", k: "pocket", d: d(poly([P(c + sx * px - 19 * k, py - 14 * k), P(c + sx * px + 19 * k, py - 14 * k), P(c + sx * px + 19 * k, py - 2 * k), P(c + sx * px - 19 * k, py - 2 * k)])), sil: false });
				if (pk === "welt2") for (const sx of [1, -1]) I.push({ t: "part", k: "pocket", d: d(poly([P(c + sx * (px - 10 * k), py - 22 * k), P(c + sx * (px - 4 * k), py - 24 * k), P(c + sx * (px + 12 * k), py + 18 * k), P(c + sx * (px + 6 * k), py + 20 * k)])), sil: false });
			}
		}
		// waist detail for denim jacket etc
		if (o.hemBand && !rib) {
			const yT = hemY - 16 * k, xT = Math.max(B.torsoAt(Math.min(yT, B.hiY)) + E * 0.9, wx);
			I.push({ t: "part", k: "hem", d: d(poly([P(c - xT, yT), P(c + xT, yT), P(c + hx, hemY), P(c - hx, hemY)])), sil: false });
			I.push({ t: "stitch", d: d([["M", P(c - xT, yT + 4 * k)], ["L", P(c + xT, yT + 4 * k)]]) });
		}
		if (!back && o.yokeFront) I.push({ t: "stitch", d: both([["M", P(c + nh + 2 * k, npY + 30 * k)], ["Q", P(c + B.chW * 0.6, npY + 34 * k), P(SP.x - 4 * k, SP.y + 24 * k)]]) });
		return { items: I, folds: F, hemY, anchors: { chest: P(c, B.apY + 34 * k), leftChest: P(c + B.chW * 0.48, B.apY + 12 * k), rightChest: P(c - B.chW * 0.48, B.apY + 12 * k), full: P(c, (B.apY + Math.min(hemY, B.crY)) / 2 + 6 * k), back: P(c, B.apY + 30 * k), yoke: P(c, B.shY + 34 * k),
			sleeveR: sleeveEnd ? along(B.arm, Math.min(sleeveEnd.sEnd * 0.55, B.armLens[0] * 0.55)).p : null, sleeveL: sleeveEnd ? mx(along(B.arm, Math.min(sleeveEnd.sEnd * 0.55, B.armLens[0] * 0.55)).p) : null } };
	}

	// ---------- BOTTOM (pants, jeans, shorts, joggers, dungarees, shalwar) ----------
	function bottom(B, o, view) {
		const k = B.k, c = B.cx, back = view === "back", I = [], F = [];
		const fit = o.fit || "regular";
		const E = ({ skinny: 1.5, slim: 4, regular: 9, relaxed: 14, wide: 20, flare: 4, bootcut: 4, jogger: 10, baggy: 26, palazzo: 30, parachute: 18 }[fit] || 9) * k;
		const wt = B.waY + ({ low: 52, mid: 26, high: 2 }[o.rise || "mid"] || 26) * k;
		const tw = (y) => B.torsoAt(y);
		const xw = tw(wt) + E * 0.4 + 1.5 * k;
		const bandH = (o.waist === "elastic" || o.waist === "drawstring" ? 20 : o.waist === "seam" ? 0 : 15) * k;
		const hipY = Math.max(B.hiY, wt + bandH + 10 * k), hipX = B.hiW + E;
		const crY = B.crY + E * 0.25 + 4 * k;
		const len_ = o.length || "full";
		const hemY = { brief: B.crY + 14 * k, short: B.crY + (B.knY - B.crY) * 0.42, bermuda: B.knY - 14 * k, capri: B.knY + (B.anY - B.knY) * 0.55, midcalf: B.knY + (B.anY - B.knY) * 0.32, ankle: B.anY - 14 * k, full: B.anY + 18 * k }[len_] || B.anY + 18 * k;
		const legE = (y) => {
			const t = clamp((y - B.crY) / (B.anY - B.crY), 0, 1);
			if (fit === "flare") return E + (t > 0.45 ? (t - 0.45) * 60 * k : 0);
			if (fit === "bootcut") return E + (t > 0.55 ? (t - 0.55) * 28 * k : 0);
			if (fit === "palazzo") return E + t * 26 * k;
			if (fit === "parachute") return lerp(E, 8 * k, Math.pow(t, 3));
			if (fit === "wide") return E + t * 10 * k;
			if (fit === "jogger") return lerp(E, 3 * k, Math.pow(t, 1.6));
			if (fit === "shalwar") return 26 * k * (1 - Math.pow(t, 3)) + 3 * k;
			if (fit === "skinny") return E;
			return lerp(E, E * 0.8, t);
		};
		const short = hemY < B.knY;
		const lw = (y) => { const L = B.legAt(y); return { c: L.c, w: L.w + legE(y) + (short ? 5 * k : 0) }; };
		// right half: centre waist → outer → hem → inner → crotch
		const kY = Math.min(B.knY, hemY), out = [], inn = [];
		const ys = [B.crY + 30 * k, (B.crY + kY) / 2, kY, (kY + hemY) / 2, hemY].filter((y, i, a) => y <= hemY && (i === a.length - 1 || y < hemY - 8 * k));
		ys.forEach((y) => { const L = lw(y); out.push(P(L.c + L.w, y)); inn.push(P(L.c - L.w, y)); });
		const hemL = lw(hemY);
		const oHem = P(hemL.c + hemL.w, hemY), iHem = P(hemL.c - hemL.w, hemY);
		const R = [["M", P(c, wt)], ["L", P(c + xw, wt)], ["C", P(c + xw + 2 * k, wt + (hipY - wt) * 0.5), P(c + hipX, hipY - 18 * k), P(c + hipX, hipY)]];
		FSA.g.smooth([P(c + hipX, hipY), ...out.slice(0, -1), oHem], false, 0.5, true).forEach((g) => R.push(g));
		R.push(["L", iHem]);
		FSA.g.smooth([iHem, ...inn.slice(0, -1).reverse(), P(c + 2 * k, crY + 6 * k)], false, 0.5, true).forEach((g) => R.push(g));
		R.push(["Q", P(c + 1 * k, crY), P(c, crY)]);
		const L = rev(mirror(R));
		const bodyD = d([...R, ...noM(L), ["Z"]]);
		// bib (dungarees) behind body top
		if (o.bib) {
			const bt = B.apY + 6 * k, bwT = Math.min(B.chW * 0.55, 40 * k), bwB = xw * 0.75;
			if (!back) {
				I.push({ t: "part", k: "body", d: d(poly([P(c - bwT, bt), P(c + bwT, bt), P(c + bwB, wt + 4), P(c - bwB, wt + 4)])) });
				I.push({ t: "stitch", d: d(poly([P(c - bwT + 3 * k, bt + 3 * k), P(c + bwT - 3 * k, bt + 3 * k), P(c + bwB - 3 * k, wt), P(c - bwB + 3 * k, wt)], false)) });
				I.push({ t: "part", k: "pocket", d: d(poly([P(c - bwT * 0.6, bt + 18 * k), P(c + bwT * 0.6, bt + 18 * k), P(c + bwT * 0.6, bt + 48 * k), P(c - bwT * 0.6, bt + 48 * k)])), sil: false });
			} else I.push({ t: "part", k: "body", d: d(poly([P(c - bwB * 0.9, B.waY - 10 * k), P(c + bwB * 0.9, B.waY - 10 * k), P(c + xw, wt + 4), P(c - xw, wt + 4)])) });
			const strap = (sx) => {
				const a = back ? P(c + sx * bwB * 0.6, B.waY - 8 * k) : P(c + sx * (bwT - 5 * k), bt + 2 * k);
				const b = P(c + sx * (B.shW * 0.45), B.shY - 2 * k);
				const n = unit(sub(b, a)), nn = P(n.y * 5.5 * k, -n.x * 5.5 * k);
				return d(poly([add(a, nn), add(b, nn), sub(b, nn), sub(a, nn)]));
			};
			I.push({ t: "part", k: "strap", d: strap(1) + " " + strap(-1), sil: false, late: true });
			if (!back) I.push({ t: "buttons", pts: [P(c - bwT + 6 * k, bt + 7 * k), P(c + bwT - 6 * k, bt + 7 * k)], r: 4.2 * k, k: "buttons", late: true });
		}
		I.push({ t: "part", k: "body", d: bodyD, main: true });
		// side stripes
		if (o.stripe) {
			const sw = 7 * k, gap = o.stripe === "double" ? 4 * k : 0;
			const st = (off) => {
				const A = [P(c + xw - off, wt + bandH), P(c + hipX - off, hipY), ...out.map((p) => P(p.x - off, p.y))];
				A[A.length - 1] = P(oHem.x - off, hemY - (o.cuff === "rib" ? 18 * k : 0));
				const Bq = A.map((p) => P(p.x - sw, p.y)).reverse();
				const sg = poly([...A, ...Bq]);
				return d(sg) + " " + d(mirror(sg));
			};
			let sd = st(2 * k);
			if (o.stripe === "double") sd += " " + st(2 * k + sw + gap);
			I.push({ t: "part", k: "stripe", d: sd, sil: false });
		}
		// waistband
		if (bandH > 0) {
			const x2 = tw(wt + bandH) + E * 0.4 + 2 * k;
			I.push({ t: "part", k: "waistband", d: d(poly([P(c - xw, wt), P(c + xw, wt), P(c + x2, wt + bandH), P(c - x2, wt + bandH)])), rib: o.waist === "elastic" || o.waist === "drawstring", sil: false });
			if (o.waist === "belt") {
				const loops = back ? [0, 0.6, 0.95] : [0.55, 0.95];
				const pts = [];
				loops.forEach((f) => { pts.push(f); });
				const ld = loops.map((f) => [1, -1].map((sx) => (f === 0 && sx < 0) ? "" : d(poly([P(c + sx * f * xw - 2.5 * k, wt - 1), P(c + sx * f * xw + 2.5 * k, wt - 1), P(c + sx * f * xw + 2.5 * k, wt + bandH + 3 * k), P(c + sx * f * xw - 2.5 * k, wt + bandH + 3 * k)]))).join(" ")).join(" ");
				I.push({ t: "part", k: "waistband", d: ld, sil: false });
				if (!back) I.push({ t: "buttons", pts: [P(c + 4 * k, wt + bandH / 2)], r: 3.6 * k, k: "rivet", metal: true });
				if (back && o.label) I.push({ t: "part", k: "label", d: d(poly([P(c + xw * 0.45, wt + 2 * k), P(c + xw * 0.8, wt + 2 * k), P(c + xw * 0.8, wt + bandH + 6 * k), P(c + xw * 0.45, wt + bandH + 6 * k)])), sil: false });
			}
			if (o.waist === "drawstring" && !back) {
				const cord = (x, dx) => d([["M", P(x, wt + bandH * 0.55)], ["Q", P(x + dx, wt + bandH + 22 * k), P(x + dx * 0.4, wt + bandH + 42 * k)]]);
				I.push({ t: "cord", d: cord(c - 6 * k, -5 * k) + " " + cord(c + 6 * k, 5 * k), k: "drawcord", w: 2.6 * k });
				I.push({ t: "dots", pts: [P(c - 6 * k, wt + bandH * 0.55), P(c + 6 * k, wt + bandH * 0.55)], r: 2 * k, k: "zip" });
			}
		}
		const bb = wt + bandH;
		// fly / centre seam
		if (!back) {
			if (o.fly !== "none" && o.waist !== "elastic" && o.waist !== "drawstring" && o.waist !== "seam") I.push({ t: "stitch", d: d([["M", P(c + 12 * k, bb)], ["L", P(c + 12 * k, crY - 22 * k)], ["Q", P(c + 11 * k, crY - 10 * k), P(c, crY - 8 * k)]]) });
			I.push({ t: "seam", d: d([["M", P(c, bb)], ["L", P(c, crY)]]) });
		} else {
			I.push({ t: "seam", d: d([["M", P(c, wt)], ["L", P(c, crY)]]) });
			if (o.yoke) I.push({ t: "stitch", d: d([["M", P(c - hipX + 2, bb + 22 * k)], ["L", P(c, bb + 36 * k)], ["L", P(c + hipX - 2, bb + 22 * k)]]) });
		}
		// front pockets
		if (!back && o.pockets) {
			if (o.pockets === "slant") I.push({ t: "stitch", d: both([["M", P(c + xw * 0.55, bb)], ["L", P(c + xw + (hipX - xw) * 0.6, bb + 42 * k)]]) });
			if (o.pockets === "jeans") {
				I.push({ t: "seam", d: both([["M", P(c + xw * 0.42, bb)], ["Q", P(c + xw * 0.48, bb + 34 * k), P(c + xw + (hipX - xw) * 0.5, bb + 36 * k)]]) });
				I.push({ t: "stitch", d: d(poly([P(c + xw * 0.62, bb + 3 * k), P(c + xw * 0.85, bb + 3 * k), P(c + xw * 0.85, bb + 18 * k), P(c + xw * 0.62, bb + 18 * k)], false)) });
				I.push({ t: "dots", pts: [P(c + xw * 0.44, bb + 2 * k), P(c - xw * 0.44, bb + 2 * k), P(c + xw + (hipX - xw) * 0.48, bb + 35 * k), P(c - xw - (hipX - xw) * 0.48, bb + 35 * k)], r: 1.8 * k, k: "rivet" });
			}
			if (o.pockets === "side") I.push({ t: "seam", d: both([["M", P(c + xw + 1, bb + 4 * k)], ["L", P(c + hipX - 1, bb + 44 * k)]]) });
		}
		if (back && o.backPockets) {
			const py = bb + 26 * k, px = xw * 0.5, w = Math.min(34 * k, xw * 0.62), h = 38 * k;
			for (const sx of [1, -1]) {
				const cx = c + sx * px;
				if (o.backPockets === "patch") {
					I.push({ t: "part", k: "pocket", d: d(poly([P(cx - w / 2, py), P(cx + w / 2, py), P(cx + w / 2, py + h - 7 * k), P(cx, py + h), P(cx - w / 2, py + h - 7 * k)])), sil: false });
					I.push({ t: "stitch", d: d([["M", P(cx - w / 2 + 4 * k, py + 12 * k)], ["Q", P(cx, py + 20 * k), P(cx + w / 2 - 4 * k, py + 12 * k)]]) });
				} else if (o.backPockets === "flap") {
					I.push({ t: "part", k: "pocket", d: d(poly([P(cx - w / 2, py), P(cx + w / 2, py), P(cx + w / 2, py + 12 * k), P(cx - w / 2, py + 12 * k)])), sil: false });
					I.push({ t: "buttons", pts: [P(cx, py + 7 * k)], r: 2.6 * k, k: "buttons" });
				} else I.push({ t: "part", k: "pocket", d: d(poly([P(cx - w / 2, py + 4 * k), P(cx + w / 2, py + 4 * k), P(cx + w / 2, py + 8 * k), P(cx - w / 2, py + 8 * k)])), sil: false });
			}
		}
		// cargo pockets
		if (o.cargo && hemY > B.crY + 60 * k) {
			const y0 = B.crY + 24 * k, y1 = Math.min(y0 + 58 * k, hemY - 16 * k);
			const L0 = lw(y0), L1 = lw(y1);
			const cx0 = L0.c + L0.w * 0.42, cx1 = L1.c + L1.w * 0.42, w = Math.min(L0.w, L1.w) * 0.95;
			const seg = poly([P(cx0 - w / 2, y0), P(cx0 + w / 2, y0), P(cx1 + w / 2, y1), P(cx1 - w / 2, y1)]);
			const flap = poly([P(cx0 - w / 2 - 1.5 * k, y0 - 4 * k), P(cx0 + w / 2 + 1.5 * k, y0 - 4 * k), P(cx0 + w / 2 + 1.5 * k, y0 + 10 * k), P(cx0 - w / 2 - 1.5 * k, y0 + 10 * k)]);
			I.push({ t: "part", k: "pocket", d: d(seg) + " " + d(mirror(seg)), sil: false });
			I.push({ t: "part", k: "pocket", d: d(flap) + " " + d(mirror(flap)), sil: false });
			I.push({ t: "buttons", pts: [P(cx0, y0 + 5 * k), mx(P(cx0, y0 + 5 * k))], r: 2.6 * k, k: "buttons" });
		}
		// cuffs / hems
		const hemSeg = (sg) => d(sg) + " " + d(mirror(sg));
		if (o.cuff === "rib" || o.cuff === "turnup") {
			const ch = (o.cuff === "rib" ? 18 : 13) * k, y0 = hemY - ch, L0 = lw(y0);
			const seg = poly([P(L0.c - L0.w, y0), P(L0.c + L0.w, y0), P(oHem.x - (o.cuff === "rib" ? 1 : -1) * k, hemY), P(iHem.x + (o.cuff === "rib" ? 1 : -1) * k, hemY)]);
			I.push({ t: "part", k: "cuffs", d: hemSeg(seg), rib: o.cuff === "rib", sil: false });
		} else if (o.hem === "frayed") {
			let z = "";
			const n = 12;
			for (const side of [1, -1]) for (let i = 0; i <= n; i++) {
				const x = iHem.x + ((oHem.x - iHem.x) * i) / n, X = side > 0 ? x : 2 * c - x;
				z += `M${r1(X)} ${r1(hemY - 1)}l${r1((i % 2 ? 1.5 : -1.5) * k * side)} ${r1((5 + (i % 3) * 2.5) * k)}`;
			}
			I.push({ t: "fray", d: z });
		} else {
			const y = hemY - 6 * k, L0 = lw(y), seg = [["M", P(L0.c - L0.w + 1, y)], ["L", P(L0.c + L0.w - 1, y)]];
			I.push({ t: "stitch", d: hemSeg(seg) });
			if (o.hem === "split") I.push({ t: "seam", d: hemSeg([["M", P(oHem.x - 1, hemY)], ["Q", P(oHem.x - 6 * k, hemY - 10 * k), P(oHem.x - 3 * k, hemY - 24 * k)]]) });
			if (o.hem === "gathered") { let g = ""; for (let i = 1; i < 6; i++) { const x = iHem.x + ((oHem.x - iHem.x) * i) / 6; g += `M${r1(x)} ${r1(hemY - 2 * k)}l0 ${r1(-10 * k)}`; } I.push({ t: "seam", d: g + " " + g.replace(/M(-?[\d.]+)/g, (m0, x) => "M" + r1(2 * c - +x)), op: 0.45 }); }
			if (o.hem === "toggle") {
				const tx_ = oHem.x - 6 * k;
				I.push({ t: "cord", d: hemSeg([["M", P(tx_, hemY - 3 * k)], ["Q", P(tx_ + 5 * k, hemY + 8 * k), P(tx_ + 2 * k, hemY + 20 * k)]]), k: "drawcord", w: 2.2 * k });
				const tg = poly([P(tx_ - 3 * k, hemY + 9 * k), P(tx_ + 7 * k, hemY + 9 * k), P(tx_ + 7 * k, hemY + 15 * k), P(tx_ - 3 * k, hemY + 15 * k)]);
				I.push({ t: "part", k: "zip", d: hemSeg(tg), sil: false });
			}
		}
		if (o.sidePanel && !back) {
			const A = [P(c + xw - 1, wt + bandH), P(c + hipX - 1, hipY), ...out.map((p0) => P(p0.x - 1, p0.y))];
			A[A.length - 1] = P(oHem.x - 1, hemY);
			const pw = 16 * k, Bq = A.map((p0) => P(p0.x - pw, p0.y)).reverse();
			I.push({ t: "part", k: "panel", d: hemSeg(poly([...A, ...Bq])), sil: false });
		}
		if (o.kneePatch && hemY > B.knY + 20 * k) {
			const L0 = lw(B.knY), pt = poly([P(L0.c - L0.w * 0.7, B.knY - 22 * k), P(L0.c + L0.w * 0.7, B.knY - 22 * k), P(L0.c + L0.w * 0.66, B.knY + 22 * k), P(L0.c - L0.w * 0.66, B.knY + 22 * k)]);
			I.push({ t: "part", k: "patch", d: hemSeg(pt), sil: false });
			I.push({ t: "stitch", d: hemSeg(poly([P(L0.c - L0.w * 0.62, B.knY - 18 * k), P(L0.c + L0.w * 0.62, B.knY - 18 * k), P(L0.c + L0.w * 0.58, B.knY + 18 * k), P(L0.c - L0.w * 0.58, B.knY + 18 * k)])) });
		}
		if (o.rips && !back && hemY > B.crY + 50 * k) {
			const rip = (y, wd) => { const L0 = lw(y); const x0 = L0.c - L0.w * wd, x1 = L0.c + L0.w * wd * 0.8; let s0 = ""; for (let i = 0; i < 4; i++) { const yy = y + i * 4 * k; s0 += `M${r1(x0 + i * k)} ${r1(yy)}C${r1(x0 + (x1 - x0) * .3)} ${r1(yy - 2 * k)} ${r1(x0 + (x1 - x0) * .7)} ${r1(yy + 2 * k)} ${r1(x1 - i * k)} ${r1(yy)}`; } return s0; };
			let rd = "";
			if (hemY > B.knY) rd += rip(B.knY - 8 * k, 0.55);
			if (o.rips === "distressed") rd += rip(B.crY + 40 * k, 0.35) + (hemY > B.knY + 40 * k ? rip(B.knY + 34 * k, 0.3) : "");
			I.push({ t: "rip", d: rd + " " + rd.replace(/([MC ])(-?[\d.]+) /g, (m0, a, x) => a + r1(2 * c - +x) + " ") });
		}
		if (o.hammerLoop && !back) {
			const L0 = lw(B.crY + 30 * k);
			I.push({ t: "part", k: "pocket", d: d(poly([P(L0.c + L0.w - 6 * k, hipY + 6 * k), P(L0.c + L0.w - 1, hipY + 6 * k), P(L0.c + L0.w - 1, B.crY + 34 * k), P(L0.c + L0.w - 6 * k, B.crY + 34 * k)])), sil: false });
			I.push({ t: "part", k: "pocket", d: d(poly([P(L0.c + L0.w * 0.1, B.crY + 16 * k), P(L0.c + L0.w * 0.75, B.crY + 16 * k), P(L0.c + L0.w * 0.75, B.crY + 60 * k), P(L0.c + L0.w * 0.1, B.crY + 60 * k)])), sil: false });
		}
		if (o.beltStrap && bandH > 0) {
			const x2 = tw(wt + bandH) + E * 0.4 + 2 * k, b0 = wt + bandH * 0.22, b1 = wt + bandH * 0.82;
			I.push({ t: "part", k: "belt", d: d(poly([P(c - xw - 1, b0), P(c + xw + 1, b0), P(c + x2 + 1, b1), P(c - x2 - 1, b1)])), sil: false, late: true });
			if (!back) I.push({ t: "part", k: "rivet", d: d(poly([P(c - 7 * k, b0 - 2 * k), P(c + 7 * k, b0 - 2 * k), P(c + 7 * k, b1 + 2 * k), P(c - 7 * k, b1 + 2 * k)])), sil: false, late: true, metal: true });
		}
		if (o.crease && !short) I.push({ t: "seam", d: both([["M", P(lw(hipY + 20 * k).c, hipY + 20 * k)], ["L", P(lw(hemY).c, hemY - 4 * k)]]), op: 0.35 });
		if (o.pleat && !back) { I.push({ t: "seam", d: both([["M", P(c + xw * 0.38, bb)], ["L", P(c + xw * 0.4, bb + 30 * k)]]) }); if (o.pleat === 2 || o.pleat === "2") I.push({ t: "seam", d: both([["M", P(c + xw * 0.58, bb)], ["L", P(c + xw * 0.6, bb + 26 * k)]]) }); }
		// folds
		F.push(both([["M", P(c + 4 * k, crY - 6 * k)], ["Q", P(c + 14 * k, crY + 8 * k), P(c + 24 * k, crY + 14 * k)]]));
		if (!short) F.push(both([["M", P(lw(B.knY).c - 10 * k, B.knY - 4 * k)], ["Q", P(lw(B.knY).c, B.knY + 4 * k), P(lw(B.knY).c + 12 * k, B.knY - 2 * k)]]));
		if (fit === "jogger" || fit === "shalwar") F.push(both([["M", P(lw(hemY - 30 * k).c - 8 * k, hemY - 34 * k)], ["Q", P(lw(hemY - 30 * k).c, hemY - 24 * k), P(lw(hemY - 30 * k).c + 9 * k, hemY - 32 * k)]]));
		return { items: I, folds: F, hemY, anchors: { thighR: P(lw(B.crY + 40 * k).c + 4 * k, B.crY + 40 * k), thighL: mx(P(lw(B.crY + 40 * k).c + 4 * k, B.crY + 40 * k)), hip: P(c + xw * 0.6, bb + 20 * k), backPocket: P(c + xw * 0.5, bb + 40 * k), bib: P(c, B.apY + 30 * k) } };
	}

	// ---------- SKIRT ----------
	function skirt(B, o, view) {
		const k = B.k, c = B.cx, I = [], F = [];
		const wt = B.waY + 6 * k, xw = B.torsoAt(wt) + 3 * k;
		const hemY = { mini: B.crY + 34 * k, knee: B.knY - 4 * k, midi: B.knY + (B.anY - B.knY) * 0.5, maxi: B.anY - 6 * k }[o.length || "knee"];
		const flare = (o.flare || 20) * k;
		const hx = B.hiW + 6 * k + flare * clamp((hemY - B.hiY) / (B.knY - B.hiY), 0.3, 1.6);
		const R = [["M", P(c, wt)], ["L", P(c + xw, wt)], ["C", P(c + xw + 4 * k, wt + 30 * k), P(c + B.hiW + 6 * k, B.hiY - 20 * k), P(c + B.hiW + 6 * k, B.hiY)], ["L", P(c + hx, hemY)]];
		const L = rev(mirror(R));
		I.push({ t: "part", k: "body", d: d([...R, ["Q", P(c, hemY + 10 * k), L[0][1]], ...noM(L), ["Z"]]), main: true });
		const bh = (o.waist === "elastic" ? 16 : 11) * k;
		I.push({ t: "part", k: "waistband", d: d(poly([P(c - xw, wt), P(c + xw, wt), P(c + B.torsoAt(wt + bh) + 3 * k, wt + bh), P(c - B.torsoAt(wt + bh) - 3 * k, wt + bh)])), rib: o.waist === "elastic", sil: false });
		if (o.pleats) { const n = 6; let s = ""; for (let i = 1; i < n; i++) { const t = i / n - 0.5; s += d([["M", P(c + t * 2 * xw * 0.95, wt + bh)], ["L", P(c + t * 2 * hx * 0.97, hemY + (1 - 4 * t * t) * 9 * k)]]) + " "; } I.push({ t: "seam", d: s }); }
		if (o.slit && view === "back") I.push({ t: "seam", d: d([["M", P(c, hemY + 8 * k)], ["L", P(c, hemY - 50 * k)]]) });
		I.push({ t: "stitch", d: d([["M", P(c - hx + 3 * k, hemY - 5 * k)], ["Q", P(c, hemY + 4 * k), P(c + hx - 3 * k, hemY - 5 * k)]]) });
		F.push(both([["M", P(c + B.hiW * 0.4, B.hiY + 10 * k)], ["L", P(c + hx * 0.55, hemY - 10 * k)]]));
		return { items: I, folds: F, hemY, anchors: { hip: P(c + xw * 0.55, wt + 40 * k) } };
	}

	// ---------- SOCKS ----------
	function socks(B, o, view) {
		const k = B.k, I = [], F = [], back = view === "back";
		const top = { noshow: B.anY + 12 * k, ankle: B.anY - 16 * k, quarter: B.anY - 32 * k, crew: B.anY - (B.anY - B.knY) * 0.45, knee: B.knY + 16 * k, otk: B.knY - 34 * k }[o.height || "crew"];
		const A = B.legAt(B.anY);
		const ys = [top, (top + B.anY) / 2, B.anY].filter((y, i, a) => i === 0 || y > a[i - 1] + 2);
		const out = ys.map((y) => { const L = B.legAt(y); return P(L.c + L.w + 1.5 * k, y); });
		const inn = ys.map((y) => { const L = B.legAt(y); return P(L.c - L.w - 1.5 * k, y); });
		const foot = [P(A.c + A.w + 4 * k, B.flY - 7 * k), P(A.c + B.foot * 0.38, B.flY + 1), P(A.c - A.w - 3 * k, B.flY)];
		const seg = FSA.g.smooth([...out, ...foot, ...inn.reverse()], true, 0.4);
		const D = d(seg) + " " + d(mirror(seg));
		I.push({ t: "part", k: "body", d: D, main: true });
		const cuffH = (o.height === "noshow" ? 4 : 12) * k, L0 = B.legAt(top), L1 = B.legAt(top + cuffH);
		const cuff = poly([P(L0.c - L0.w - 2 * k, top), P(L0.c + L0.w + 2 * k, top), P(L1.c + L1.w + 2 * k, top + cuffH), P(L1.c - L1.w - 2 * k, top + cuffH)]);
		I.push({ t: "part", k: "cuffs", d: d(cuff) + " " + d(mirror(cuff)), rib: true, sil: false });
		if (o.band && o.height !== "noshow") { const y0 = top + cuffH + 6 * k, a = B.legAt(y0), b2 = B.legAt(y0 + 16 * k); const bd = poly([P(a.c - a.w - 1.5 * k, y0), P(a.c + a.w + 1.5 * k, y0), P(b2.c + b2.w + 1.5 * k, y0 + 16 * k), P(b2.c - b2.w - 1.5 * k, y0 + 16 * k)]); I.push({ t: "part", k: "band", d: d(bd) + " " + d(mirror(bd)), sil: false }); }
		for (let i = 0; i < (o.stripes || 0); i++) {
			const y0 = top + cuffH + 5 * k + i * 11 * k, a = B.legAt(y0), b = B.legAt(y0 + 6 * k);
			const s = poly([P(a.c - a.w - 1.5 * k, y0), P(a.c + a.w + 1.5 * k, y0), P(b.c + b.w + 1.5 * k, y0 + 6 * k), P(b.c - b.w - 1.5 * k, y0 + 6 * k)]);
			I.push({ t: "part", k: "stripe", d: d(s) + " " + d(mirror(s)), sil: false });
		}
		if (!back) {
			const t = poly([P(A.c - A.w - 3 * k, B.flY - 10 * k), P(A.c + A.w + 4.5 * k, B.flY - 10 * k), P(A.c + A.w + 4 * k, B.flY - 6 * k), P(A.c + B.foot * 0.38, B.flY + 1), P(A.c - A.w - 3 * k, B.flY)]);
			I.push({ t: "part", k: "toe", d: d(t) + " " + d(mirror(t)), sil: false });
		} else {
			const h = poly([P(A.c - A.w - 1 * k, B.anY + 4 * k), P(A.c + A.w + 1 * k, B.anY + 4 * k), P(A.c + A.w + 3 * k, B.flY - 2 * k), P(A.c - A.w - 3 * k, B.flY - 2 * k)]);
			I.push({ t: "part", k: "heel", d: d(h) + " " + d(mirror(h)), sil: false });
		}
		return { items: I, folds: F, hemY: B.flY, anchors: { sock: P(B.legAt(top + 30 * k).c, top + 30 * k) } };
	}

	// ---------- HEADWEAR ----------
	function headwear(B, o, view) {
		const k = B.k, c = B.cx, I = [], F = [], back = view === "back", type = o.type || "cap";
		const rx = B.hRx + 3 * k, cy = B.hCy, top = B.top;
		if (type === "beanie") {
			const st = o.beanie || "cuffed";
			const bot = cy - 2 * k + (st === "fisherman" ? -22 * k : 0), cuffT = bot - (st === "fisherman" ? 14 : 24) * k;
			const tp = st === "slouchy" ? top - 22 * k : st === "fisherman" ? top + 4 * k : top - 6 * k;
			const lean = st === "slouchy" && !back ? 10 * k : 0;
			I.push({ t: "part", k: "body", d: d([["M", P(c - rx - 1 * k, bot)], ["C", P(c - rx - 4 * k, tp), P(c + rx + 4 * k + lean, tp - lean * 0.4), P(c + rx + 1 * k, bot)], ["Z"]]), rib: true, main: true });
			if (st !== "cuffless") I.push({ t: "part", k: "cuffs", d: d([["M", P(c - rx - 3 * k, bot + 2 * k)], ["Q", P(c, bot + 8 * k), P(c + rx + 3 * k, bot + 2 * k)], ["L", P(c + rx + 2 * k, cuffT)], ["Q", P(c, cuffT + 4 * k), P(c - rx - 2 * k, cuffT)], ["Z"]]), rib: true });
			else I.push({ t: "stitch", d: d([["M", P(c - rx, bot - 4 * k)], ["Q", P(c, bot + 2 * k), P(c + rx, bot - 4 * k)]]) });
			if (o.pompom) I.push({ t: "part", k: "pompom", d: `M${c - 17 * k + lean} ${tp + 2 * k}a${17 * k} ${16 * k} 0 1 0 ${34 * k} 0a${17 * k} ${16 * k} 0 1 0 ${-34 * k} 0Z`, fur: true });
			if (!back && o.label) I.push({ t: "part", k: "label", d: d(poly([P(c - 11 * k, (bot + cuffT) / 2 - 5 * k), P(c + 11 * k, (bot + cuffT) / 2 - 5 * k), P(c + 11 * k, (bot + cuffT) / 2 + 5 * k), P(c - 11 * k, (bot + cuffT) / 2 + 5 * k)])), sil: false });
			return { items: I, folds: F, hemY: bot, anchors: { cap: P(c, (bot + cuffT) / 2) } };
		}
		if (type === "bucket" || type === "sunhat") {
			const bot = cy - 4 * k, wide = type === "sunhat" ? 48 : 22;
			I.push({ t: "part", k: "body", d: d([["M", P(c - rx + 2 * k, bot)], ["C", P(c - rx, top - 8 * k), P(c + rx, top - 8 * k), P(c + rx - 2 * k, bot)], ["Z"]]), main: true });
			I.push({ t: "part", k: "brim", d: d([["M", P(c - rx - 2 * k, bot - 4 * k)], ["L", P(c + rx + 2 * k, bot - 4 * k)], ["L", P(c + rx + wide * k, bot + (wide / 1.3) * k)], ["Q", P(c, bot + (wide / 1.3 + 9) * k), P(c - rx - wide * k, bot + (wide / 1.3) * k)], ["Z"]]) });
			if (type === "sunhat" || o.band) I.push({ t: "part", k: "band", d: d(poly([P(c - rx + 1 * k, bot - 13 * k), P(c + rx - 1 * k, bot - 13 * k), P(c + rx - 1 * k, bot - 4 * k), P(c - rx + 1 * k, bot - 4 * k)])), sil: false });
			I.push({ t: "stitch", d: d([["M", P(c - rx - wide * 0.6 * k, bot + wide * 0.5 * k)], ["Q", P(c, bot + (wide * 0.5 + 7) * k), P(c + rx + wide * 0.6 * k, bot + wide * 0.5 * k)]]) });
			return { items: I, folds: F, hemY: bot, anchors: { cap: P(c, bot - 26 * k) } };
		}
		// caps: cap, dad, fivepanel, trucker, fitted, visor
		const bot = cy - 10 * k;
		const h = { dad: 0.72, fivepanel: 1.05, trucker: 1.18, fitted: 1.05 }[type] || 1;
		const crownTop = bot - (bot - (top - 14 * k)) * h;
		const visor = type === "visor";
		const brimDrop = (o.brim === "flat" || type === "fivepanel" ? 14 : 26) * k;
		if (!visor) {
			const crown = [["M", P(c - rx - 1 * k, bot + 4 * k)], ["C", P(c - rx - 3 * k, crownTop), P(c + rx + 3 * k, crownTop), P(c + rx + 1 * k, bot + 4 * k)], ["Z"]];
			if (type === "trucker") I.push({ t: "part", k: "mesh", d: d(crown), main: true });
			else I.push({ t: "part", k: "body", d: d(crown), main: true });
		} else {
			I.push({ t: "part", k: "body", d: d([["M", P(c - rx - 2 * k, bot - 8 * k)], ["Q", P(c, bot - 14 * k), P(c + rx + 2 * k, bot - 8 * k)], ["L", P(c + rx + 2 * k, bot + 5 * k)], ["Q", P(c, bot), P(c - rx - 2 * k, bot + 5 * k)], ["Z"]]), main: true, rib: true });
		}
		if (!back) {
			if (!visor) {
				const fw = type === "fivepanel" || type === "trucker" ? 0.86 : 0.72;
				const fp = [["M", P(c - rx * fw, bot + 4 * k)], ["C", P(c - rx * (fw + 0.08), crownTop + 8 * k), P(c + rx * (fw + 0.08), crownTop + 8 * k), P(c + rx * fw, bot + 4 * k)], ["Z"]];
				I.push({ t: "part", k: "front", d: d(fp), sil: false });
				if (type !== "fivepanel" && type !== "trucker") I.push({ t: "seam", d: d([["M", P(c, crownTop + 7 * k)], ["L", P(c, bot + 4 * k)]]) });
				if (o.eyelets !== false && type !== "trucker") I.push({ t: "dots", pts: [P(c - rx * 0.5, crownTop + (bot - crownTop) * 0.28), P(c + rx * 0.5, crownTop + (bot - crownTop) * 0.28)], r: 1.7 * k, k: "front" });
			}
			const brim = [["M", P(c - rx - 6 * k, bot + 2 * k)], ["Q", P(c, bot + brimDrop), P(c + rx + 6 * k, bot + 2 * k)], ["Q", P(c, bot + 10 * k), P(c - rx - 6 * k, bot + 2 * k)], ["Z"]];
			I.push({ t: "part", k: "brim", d: d(brim) });
			if (o.sandwich) I.push({ t: "part", k: "sandwich", d: d([["M", P(c - rx - 6 * k, bot + 2 * k)], ["Q", P(c, bot + brimDrop), P(c + rx + 6 * k, bot + 2 * k)], ["Q", P(c, bot + brimDrop - 5 * k), P(c - rx - 6 * k, bot + 2 * k)], ["Z"]]), sil: false });
			I.push({ t: "stitch", d: d([["M", P(c - rx - 1 * k, bot + 6 * k)], ["Q", P(c, bot + brimDrop - 5 * k), P(c + rx + 1 * k, bot + 6 * k)]]) });
			if (!visor) I.push({ t: "stitch", d: d([["M", P(c - rx * 0.4, bot + 8 * k)], ["Q", P(c, bot + brimDrop - 9 * k), P(c + rx * 0.4, bot + 8 * k)]]) });
		} else if (!visor) {
			const cl = o.closure || (type === "fitted" ? "fitted" : type === "dad" ? "strap" : "snap");
			if (cl !== "fitted") {
				I.push({ t: "part", k: "hair", d: d([["M", P(c - 13 * k, bot + 4 * k)], ["Q", P(c, bot - 20 * k), P(c + 13 * k, bot + 4 * k)], ["Z"]]), sil: false, skin: true });
				I.push({ t: "part", k: "strap", d: d(poly([P(c - 16 * k, bot - 1 * k), P(c + 16 * k, bot - 1 * k), P(c + 16 * k, bot + 5 * k), P(c - 16 * k, bot + 5 * k)])), sil: false });
				if (cl === "snap") I.push({ t: "dots", pts: [-10, -5, 0, 5, 10].map((x) => P(c + x * k, bot + 2 * k)), r: 1.4 * k, k: "front" });
				if (cl === "strap" || cl === "buckle") I.push({ t: "part", k: "rivet", d: d(poly([P(c + 6 * k, bot - 3 * k), P(c + 13 * k, bot - 3 * k), P(c + 13 * k, bot + 7 * k), P(c + 6 * k, bot + 7 * k)])), sil: false, metal: true });
			}
			I.push({ t: "seam", d: both([["M", P(c + 2 * k, crownTop + 7 * k)], ["Q", P(c + rx * 0.55, crownTop + 24 * k), P(c + rx * 0.62, bot)]]) });
		}
		if (!visor) I.push({ t: "buttons", pts: [P(c, crownTop + 8 * k)], r: 3.6 * k, k: o.buttonColor ? "buttons" : "front" });
		return { items: I, folds: F, hemY: bot, anchors: { cap: P(c, (bot + crownTop) / 2 + 6 * k), capBack: P(c, crownTop + (bot - crownTop) * 0.45) } };
	}

	FSA.GENS = { top, bottom, skirt, socks, headwear };

	// ---------- style catalogue ----------
	const T = (o) => ["top", o], Bm = (o) => ["bottom", o];
	const S = (id, label, cat, slot, gens, colors, extra) => Object.assign({ id, label, cat, slot, gens, colors: colors || {} }, extra || {});
	FSA.CATS = ["T-Shirts & Tops", "Shirts", "Hoodies & Sweats", "Jackets & Coats", "Pants & Jeans", "Shorts", "Dresses & Skirts", "Eastern Wear", "Kids & Baby", "Socks", "Headwear"];
	FSA.STYLES = [
		S("tshirt", "Crew-neck T-shirt", "T-Shirts & Tops", "top", [T({ neck: "crew", sleeve: "short" })], { body: "#ffffff" }),
		S("tshirt_v", "V-neck T-shirt", "T-Shirts & Tops", "top", [T({ neck: "v", sleeve: "short", fit: "slim" })], { body: "#1b2a4a" }),
		S("tshirt_long", "Long-sleeve T-shirt", "T-Shirts & Tops", "top", [T({ neck: "crew", sleeve: "long", cuffs: true })], { body: "#2f3338" }),
		S("tshirt_os", "Oversized T-shirt", "T-Shirts & Tops", "top", [T({ neck: "crew", sleeve: "elbow", fit: "oversized" })], { body: "#e9e4d8" }),
		S("raglan", "Raglan baseball tee", "T-Shirts & Tops", "top", [T({ neck: "crew", sleeve: "3q", raglan: true })], { body: "#ffffff", sleeves: "#1b2a4a", collar: "#1b2a4a" }),
		S("polo", "Polo shirt", "T-Shirts & Tops", "top", [T({ neck: "polo", sleeve: "short", open: "polo", cuffs: true, hem: "split" })], { body: "#24477d" }, { fabric: "pique" }),
		S("henley", "Henley", "T-Shirts & Tops", "top", [T({ neck: "henley", sleeve: "long", open: "henley", cuffs: true })], { body: "#8a7a3d" }),
		S("jersey", "Sports jersey", "T-Shirts & Tops", "top", [T({ neck: "v", sleeve: "short", raglan: true, fit: "relaxed" })], { body: "#c62828", sleeves: "#111111", collar: "#111111" }, { fabric: "mesh" }),
		S("tank", "Tank top", "T-Shirts & Tops", "top", [T({ neck: "scoop", sleeve: "tank" })], { body: "#ffffff" }),
		S("muscle", "Sleeveless tee", "T-Shirts & Tops", "top", [T({ neck: "crew", sleeve: "none", fit: "relaxed" })], { body: "#111111" }),
		S("crop", "Crop top", "T-Shirts & Tops", "top", [T({ neck: "crew", sleeve: "short", length: "crop", fit: "slim" })], { body: "#f6a5c0" }),
		S("tunic_top", "Long line tee", "T-Shirts & Tops", "top", [T({ neck: "scoop", sleeve: "3q", length: "long", fit: "relaxed", hem: "curved" })], { body: "#c0e8d5" }),

		S("shirt", "Dress shirt", "Shirts", "top", [T({ neck: "shirt", sleeve: "long", open: "buttons", cuffs: true, pocket: "chest", hem: "curved", fit: "slim", yoke: true })], { body: "#ffffff" }, { fabric: "poly" }),
		S("shirt_short", "Short-sleeve shirt", "Shirts", "top", [T({ neck: "shirt", sleeve: "short", open: "buttons", pocket: "chest", yoke: true })], { body: "#6fa8dc" }, { fabric: "linen" }),
		S("denim_shirt", "Denim shirt", "Shirts", "top", [T({ neck: "shirt", sleeve: "long", open: "buttons", cuffs: true, pocket: "chest2", yoke: true, yokeFront: true, hem: "curved" })], { body: "#4a6fa5", buttons: "#d9d4cc" }, { fabric: "denim", thread: "#d4892a" }),
		S("flannel", "Check flannel shirt", "Shirts", "top", [T({ neck: "shirt", sleeve: "long", open: "buttons", cuffs: true, pocket: "chest2", hem: "curved", fit: "relaxed" })], { body: { p: "plaid", c1: "#8e1b2e", c2: "#111111", c3: "#f4b400", s: 1.2 } }, { fabric: "fleece" }),
		S("work_shirt", "Uniform / work shirt", "Shirts", "top", [T({ neck: "shirt", sleeve: "short", open: "buttons", pocket: "chest2", fit: "regular" })], { body: "#5f6670" }, { fabric: "twill" }),

		S("hoodie", "Pullover hoodie", "Hoodies & Sweats", "top", [T({ neck: "hood", hood: "down", sleeve: "long", rib: true, pocket: "kangaroo", fit: "relaxed" })], { body: "#9aa1aa" }, { fabric: "fleece" }),
		S("hoodie_zip", "Zip hoodie", "Hoodies & Sweats", "top", [T({ neck: "hood", hood: "down", sleeve: "long", rib: true, pocket: "kangaroo", open: "zip", fit: "relaxed" })], { body: "#111111", zip: "#c9ccd1" }, { fabric: "fleece" }),
		S("hoodie_up", "Hoodie (hood up)", "Hoodies & Sweats", "top", [T({ neck: "hood", hood: "up", sleeve: "long", rib: true, pocket: "kangaroo", fit: "relaxed" })], { body: "#1f8a5b" }, { fabric: "fleece" }),
		S("hoodie_os", "Oversized hoodie", "Hoodies & Sweats", "top", [T({ neck: "hood", hood: "down", sleeve: "long", rib: true, pocket: "kangaroo", fit: "oversized" })], { body: "#e9e4d8" }, { fabric: "fleece" }),
		S("sweatshirt", "Crew sweatshirt", "Hoodies & Sweats", "top", [T({ neck: "crew", sleeve: "long", rib: true, fit: "relaxed", raglan: false })], { body: "#24477d" }, { fabric: "fleece" }),
		S("quarter_zip", "Quarter-zip pullover", "Hoodies & Sweats", "top", [T({ neck: "mock", sleeve: "long", rib: true, open: "halfzip", fit: "regular" })], { body: "#2f3338" }, { fabric: "fleece" }),
		S("turtleneck", "Turtleneck sweater", "Hoodies & Sweats", "top", [T({ neck: "turtle", sleeve: "long", rib: true, fit: "slim" })], { body: "#c8a27a" }, { fabric: "wool" }),

		S("bomber", "Bomber jacket", "Jackets & Coats", "outer", [T({ neck: "bomber", sleeve: "long", rib: true, open: "zip", pocket: "welt2", fit: "relaxed" })], { body: "#556b2f", collar: "#111111", cuffs: "#111111", hem: "#111111" }, { fabric: "nylon" }),
		S("varsity", "Varsity jacket", "Jackets & Coats", "outer", [T({ neck: "bomber", sleeve: "long", rib: true, open: "snaps", pocket: "welt2", fit: "relaxed" })], { body: "#1b2a4a", sleeves: "#f5f1e8", collar: { p: "stripes", c1: "#1b2a4a", c2: "#f5f1e8", s: 0.5 }, cuffs: { p: "stripes", c1: "#1b2a4a", c2: "#f5f1e8", s: 0.5 }, hem: { p: "stripes", c1: "#1b2a4a", c2: "#f5f1e8", s: 0.5 }, buttons: "#f5f1e8" }, { fabric: "wool" }),
		S("denim_jacket", "Denim jacket", "Jackets & Coats", "outer", [T({ neck: "shirt", sleeve: "long", open: "buttons", cuffs: true, pocket: "chest2", hemBand: true, yokeFront: true, length: "regular" })], { body: "#4a6fa5", buttons: "#c8a27a" }, { fabric: "denim", thread: "#d4892a" }),
		S("puffer", "Puffer jacket", "Jackets & Coats", "outer", [T({ neck: "mock", sleeve: "long", open: "zip", quilt: true, fit: "oversized", cuffs: true, pocket: "welt2" })], { body: "#111111" }, { fabric: "nylon" }),
		S("gilet", "Puffer gilet", "Jackets & Coats", "outer", [T({ neck: "mock", sleeve: "none", open: "zip", quilt: true, fit: "relaxed", pocket: "welt2" })], { body: "#1b2a4a" }, { fabric: "nylon" }),
		S("windbreaker", "Windbreaker", "Jackets & Coats", "outer", [T({ neck: "hood", hood: "down", sleeve: "long", open: "halfzip", cuffs: true, pocket: "kangaroo", fit: "relaxed" })], { body: "#2f6fbd", sleeves: "#f6e05e" }, { fabric: "nylon" }),
		S("track_jacket", "Track jacket", "Jackets & Coats", "outer", [T({ neck: "mock", sleeve: "long", rib: true, open: "zip", sleeveStripe: true, pocket: "welt2" })], { body: "#111111", stripe: "#ffffff" }, { fabric: "poly" }),
		S("blazer", "Blazer", "Jackets & Coats", "outer", [T({ neck: "lapel", sleeve: "long", open: "buttons", buttonGap: 70, pocket: "flap2", length: "long", fit: "slim", backSeam: true })], { body: "#1b2a4a", inner: "#ffffff" }, { fabric: "wool" }),
		S("coat", "Overcoat", "Jackets & Coats", "outer", [T({ neck: "lapel", sleeve: "long", open: "doublebreast", pocket: "flap2", length: "tunic", fit: "regular", backSeam: true })], { body: "#7b4a2a", inner: "#e9e4d8" }, { fabric: "wool" }),
		S("waistcoat", "Waistcoat", "Jackets & Coats", "outer", [T({ neck: "v", sleeve: "none", open: "buttons", buttonGap: 30, pocket: "welt2", fit: "slim" })], { body: "#2f3338" }, { fabric: "twill" }),

		S("jeans", "Slim jeans", "Pants & Jeans", "bottom", [Bm({ fit: "slim", waist: "belt", pockets: "jeans", backPockets: "patch", yoke: true, label: true })], { body: "#2f4f7f", rivet: "#c8a27a", label: "#a0522d" }, { fabric: "denim", thread: "#d4892a" }),
		S("jeans_wide", "Wide-leg jeans", "Pants & Jeans", "bottom", [Bm({ fit: "wide", rise: "high", waist: "belt", pockets: "jeans", backPockets: "patch", yoke: true })], { body: "#6f8fb8", rivet: "#c8a27a" }, { fabric: "denim", thread: "#d4892a" }),
		S("chinos", "Chinos", "Pants & Jeans", "bottom", [Bm({ fit: "slim", waist: "belt", pockets: "slant", backPockets: "welt" })], { body: "#c8a27a" }, { fabric: "twill" }),
		S("trousers", "Formal trousers", "Pants & Jeans", "bottom", [Bm({ fit: "regular", waist: "belt", pockets: "slant", backPockets: "welt", crease: true, pleat: true })], { body: "#2f3338" }, { fabric: "wool" }),
		S("joggers", "Joggers", "Pants & Jeans", "bottom", [Bm({ fit: "jogger", waist: "drawstring", pockets: "side", cuff: "rib" })], { body: "#9aa1aa" }, { fabric: "fleece" }),
		S("trackpants", "Track pants", "Pants & Jeans", "bottom", [Bm({ fit: "regular", waist: "drawstring", pockets: "side", stripe: "double" })], { body: "#111111", stripe: "#ffffff" }, { fabric: "poly" }),
		S("cargo", "Cargo pants", "Pants & Jeans", "bottom", [Bm({ fit: "relaxed", waist: "belt", pockets: "slant", cargo: true, backPockets: "flap" })], { body: "#556b2f" }, { fabric: "twill" }),
		S("leggings", "Leggings", "Pants & Jeans", "bottom", [Bm({ fit: "skinny", waist: "elastic", rise: "high", fly: "none", length: "ankle" })], { body: "#111111" }, { fabric: "poly" }),
		S("dungarees", "Dungarees", "Pants & Jeans", "overall", [Bm({ fit: "relaxed", waist: "seam", pockets: "jeans", backPockets: "patch", bib: true, fly: "none" })], { body: "#4a6fa5", strap: "#4a6fa5", buttons: "#c9ccd1", rivet: "#c8a27a" }, { fabric: "denim", thread: "#d4892a" }),

		S("shorts", "Sweat shorts", "Shorts", "bottom", [Bm({ length: "short", fit: "regular", waist: "drawstring", pockets: "side" })], { body: "#9aa1aa" }, { fabric: "fleece" }),
		S("chino_shorts", "Chino shorts", "Shorts", "bottom", [Bm({ length: "bermuda", fit: "regular", waist: "belt", pockets: "slant", backPockets: "welt", cuff: "turnup" })], { body: "#e8c39e" }, { fabric: "twill" }),
		S("denim_shorts", "Denim shorts", "Shorts", "bottom", [Bm({ length: "short", fit: "regular", waist: "belt", pockets: "jeans", backPockets: "patch", yoke: true })], { body: "#6f8fb8", rivet: "#c8a27a" }, { fabric: "denim", thread: "#d4892a" }),
		S("cargo_shorts", "Cargo shorts", "Shorts", "bottom", [Bm({ length: "bermuda", fit: "relaxed", waist: "belt", pockets: "slant", cargo: true, backPockets: "flap" })], { body: "#8a7a3d" }, { fabric: "twill" }),
		S("sport_shorts", "Sport shorts", "Shorts", "bottom", [Bm({ length: "short", fit: "relaxed", waist: "elastic", fly: "none", stripe: "single" })], { body: "#1b2a4a", stripe: "#f4b400" }, { fabric: "mesh" }),
		S("swim_shorts", "Swim shorts", "Shorts", "bottom", [Bm({ length: "short", fit: "regular", waist: "drawstring", pockets: "side" })], { body: { p: "floral", c1: "#2f6fbd", c2: "#f6a5c0", c3: "#ffffff" } }, { fabric: "poly" }),

		S("tshirt_dress", "T-shirt dress", "Dresses & Skirts", "full", [T({ neck: "crew", sleeve: "short", length: "dress-knee", flare: 14, fit: "regular" })], { body: "#111111" }),
		S("aline_dress", "A-line dress", "Dresses & Skirts", "full", [T({ neck: "scoop", sleeve: "none", length: "dress-knee", flare: 55, fit: "slim", belt: true })], { body: "#c62828", belt: "#111111" }, { fabric: "poly" }),
		S("maxi_dress", "Maxi dress", "Dresses & Skirts", "full", [T({ neck: "v", sleeve: "tank", length: "dress-maxi", flare: 40, fit: "slim", waistSeam: true })], { body: { p: "floral", c1: "#f5f1e8", c2: "#e4572e", c3: "#0f766e" } }, { fabric: "satin" }),
		S("shirt_dress", "Shirt dress", "Dresses & Skirts", "full", [T({ neck: "shirt", sleeve: "3q", open: "buttons", length: "dress-knee", flare: 22, belt: true, fit: "regular" })], { body: "#6fa8dc", belt: "#6fa8dc" }, { fabric: "linen" }),
		S("skirt_mini", "Mini skirt", "Dresses & Skirts", "bottom", [["skirt", { length: "mini", flare: 18 }]], { body: "#111111" }, { fabric: "twill" }),
		S("skirt_aline", "A-line skirt", "Dresses & Skirts", "bottom", [["skirt", { length: "knee", flare: 34 }]], { body: "#8e1b2e" }),
		S("skirt_pleated", "Pleated skirt", "Dresses & Skirts", "bottom", [["skirt", { length: "knee", flare: 46, pleats: true }]], { body: { p: "plaid", c1: "#1b2a4a", c2: "#2f6fbd", c3: "#f4b400" } }, { fabric: "wool" }),
		S("skirt_maxi", "Maxi skirt", "Dresses & Skirts", "bottom", [["skirt", { length: "maxi", flare: 40, waist: "elastic" }]], { body: "#c0e8d5" }, { fabric: "satin" }),

		S("kurta", "Kurta", "Eastern Wear", "top", [T({ neck: "band", sleeve: "long", open: "halfbuttons", length: "tunic", hem: "split", fit: "regular", cuffs: true })], { body: "#f5f1e8", buttons: "#c8a27a" }, { fabric: "linen" }),
		S("kameez", "Kameez (women)", "Eastern Wear", "top", [T({ neck: "scoop", sleeve: "3q", length: "dress-knee", hem: "split", flare: 12, fit: "slim" })], { body: { p: "floral", c1: "#f6a5c0", c2: "#c62828", c3: "#0f766e" } }, { fabric: "linen" }),
		S("shalwar", "Shalwar", "Eastern Wear", "bottom", [Bm({ fit: "shalwar", waist: "elastic", fly: "none", length: "full" })], { body: "#f5f1e8" }, { fabric: "linen" }),
		S("straight_trouser", "Straight trouser", "Eastern Wear", "bottom", [Bm({ fit: "regular", waist: "elastic", fly: "none", length: "ankle" })], { body: "#ffffff" }, { fabric: "linen" }),
		S("waistcoat_e", "Eastern waistcoat", "Eastern Wear", "outer", [T({ neck: "band", sleeve: "none", open: "buttons", buttonGap: 34, pocket: "welt2", fit: "slim" })], { body: "#2f3338", buttons: "#c8a27a" }, { fabric: "wool" }),
		S("sherwani", "Sherwani", "Eastern Wear", "outer", [T({ neck: "band", sleeve: "long", open: "buttons", buttonGap: 38, length: "dress-knee", flare: 6, fit: "slim", cuffs: true })], { body: "#f0e2c0", buttons: "#c8a27a", collar: "#f0e2c0" }, { fabric: "satin" }),

		S("onesie", "Baby bodysuit", "Kids & Baby", "full", [T({ neck: "crew", sleeve: "short", length: "bodysuit", fit: "regular" })], { body: "#ffffff" }, { kids: true }),
		S("onesie_long", "Long-sleeve bodysuit", "Kids & Baby", "full", [T({ neck: "crew", sleeve: "long", length: "bodysuit", cuffs: true })], { body: "#9fd3f0" }, { kids: true }),
		S("romper", "Romper", "Kids & Baby", "full", [Bm({ length: "short", fit: "relaxed", waist: "seam", fly: "none" }), T({ neck: "crew", sleeve: "short", length: "crop", fit: "relaxed", open: "henley" })], { body: "#f6e05e" }, { kids: true }),
		S("dungaree_shorts", "Dungaree shorts", "Kids & Baby", "overall", [Bm({ length: "short", fit: "relaxed", waist: "seam", pockets: "jeans", bib: true, fly: "none" })], { body: "#e4572e", strap: "#e4572e", buttons: "#ffffff" }, { kids: true, fabric: "twill" }),
		S("sleepsuit", "Sleepsuit", "Kids & Baby", "full", [Bm({ length: "full", fit: "regular", waist: "seam", fly: "none", cuff: "rib" }), T({ neck: "crew", sleeve: "long", length: "crop", cuffs: true, open: "snaps", fit: "regular" })], { body: { p: "dots", c1: "#c0e8d5", c2: "#ffffff", s: 0.7 } }, { kids: true }),
		S("kids_hoodie", "Kids hoodie", "Kids & Baby", "top", [T({ neck: "hood", hood: "down", sleeve: "long", rib: true, pocket: "kangaroo", open: "zip", fit: "relaxed" })], { body: "#e91e63" }, { kids: true, fabric: "fleece" }),

		S("socks_crew", "Crew socks", "Socks", "socks", [["socks", { height: "crew", stripes: 2 }]], { body: "#ffffff", stripe: "#c62828", cuffs: "#ffffff", toe: "#d8d2c4", heel: "#d8d2c4" }, { fabric: "rib" }),
		S("socks_ankle", "Ankle socks", "Socks", "socks", [["socks", { height: "ankle" }]], { body: "#111111", toe: "#5f6670", heel: "#5f6670" }),
		S("socks_knee", "Knee-high socks", "Socks", "socks", [["socks", { height: "knee", stripes: 3 }]], { body: "#1b2a4a", stripe: "#f4b400", toe: "#1b2a4a", heel: "#1b2a4a" }, { fabric: "rib" }),

		S("cap", "Baseball cap", "Headwear", "head", [["headwear", { type: "cap" }]], { body: "#1b2a4a", brim: "#1b2a4a" }, { fabric: "twill" }),
		S("trucker", "Trucker cap", "Headwear", "head", [["headwear", { type: "trucker" }]], { mesh: { p: "mesh", c1: "#ffffff", c2: "#5f6670" }, front: "#111111", brim: "#111111" }),
		S("snapback", "Snapback (flat brim)", "Headwear", "head", [["headwear", { type: "cap", brim: "flat" }]], { body: "#111111", brim: "#c62828" }, { fabric: "twill" }),
		S("beanie", "Beanie", "Headwear", "head", [["headwear", { type: "beanie", pompom: true }]], { body: "#c62828", pompom: "#ffffff" }, { fabric: "wool" }),
		S("bucket", "Bucket hat", "Headwear", "head", [["headwear", { type: "bucket" }]], { body: "#e9e4d8" }, { fabric: "twill" }),
	];
	FSA.STYLES.push(
		// tops & outerwear (v2)
		S("rugby", "Rugby shirt", "T-Shirts & Tops", "top", [T({ neck: "polo", sleeve: "long", open: "polo", cuffs: true, fit: "relaxed" })], { body: { p: "stripes", c1: "#1b2a4a", c2: "#f4b400", s: 2.4 }, collar: "#ffffff", cuffs: "#1b2a4a" }, { fabric: "pique" }),
		S("polo_long", "Long-sleeve polo", "T-Shirts & Tops", "top", [T({ neck: "polo", sleeve: "long", open: "polo", cuffs: true })], { body: "#5f6670" }, { fabric: "pique" }),
		S("baseball_jersey", "Baseball jersey", "T-Shirts & Tops", "top", [T({ neck: "v", sleeve: "short", open: "buttons", fit: "relaxed", hem: "curved" })], { body: { p: "pinstripe", c1: "#ffffff", c2: "#1b2a4a", s: 1 }, placket: "#ffffff" }, { fabric: "mesh" }),
		S("camp_shirt", "Camp-collar shirt", "Shirts", "top", [T({ neck: "shirt", sleeve: "short", open: "buttons", fit: "relaxed", pocket: "chest" })], { body: { p: "floral", c1: "#0f5e63", c2: "#f6a5c0", c3: "#f6e05e", s: 1.1 } }, { fabric: "satin" }),
		S("oxford", "Oxford shirt", "Shirts", "top", [T({ neck: "shirt", sleeve: "long", open: "buttons", cuffs: true, pocket: "chest", hem: "curved", yoke: true })], { body: "#cfe3ff" }, { fabric: "twill" }),
		S("crop_hoodie", "Cropped hoodie", "Hoodies & Sweats", "top", [T({ neck: "hood", hood: "down", sleeve: "long", rib: true, length: "crop", fit: "relaxed" })], { body: "#b39ddb" }, { fabric: "fleece" }),
		S("cardigan", "Cardigan", "Hoodies & Sweats", "outer", [T({ neck: "v", sleeve: "long", open: "buttons", buttonGap: 40, rib: true, cuffs: true, pocket: "patch2", fit: "relaxed" })], { body: "#8a7a3d" }, { fabric: "wool" }),
		S("sweater_vest", "Sweater vest", "Hoodies & Sweats", "top", [T({ neck: "v", sleeve: "none", rib: true, fit: "regular" })], { body: { p: "argyle", c1: "#1b2a4a", c2: "#8e1b2e", c3: "#f5f1e8", s: 0.9 }, collar: "#1b2a4a", hem: "#1b2a4a" }, { fabric: "wool" }),
		S("puffer_long", "Long puffer coat", "Jackets & Coats", "outer", [T({ neck: "hood", hood: "down", sleeve: "long", open: "zip", quilt: true, length: "dress-knee", flare: 6, fit: "oversized", cuffs: true, drawcord: false })], { body: "#2f3338" }, { fabric: "nylon" }),
		S("coach_jacket", "Coach jacket", "Jackets & Coats", "outer", [T({ neck: "shirt", sleeve: "long", open: "snaps", cuffs: true, pocket: "welt2", fit: "relaxed" })], { body: "#111111", buttons: "#c9ccd1" }, { fabric: "nylon" }),
		S("hoodie_baby", "Hooded baby bodysuit", "Kids & Baby", "full", [T({ neck: "hood", hood: "down", sleeve: "long", length: "bodysuit", open: "zip", cuffs: true, drawcord: false })], { body: "#f8c8b0" }, { kids: true, fabric: "fleece" }),
		S("baby_dress", "Baby dress", "Kids & Baby", "full", [T({ neck: "crew", sleeve: "cap", length: "dress-mini", flare: 40, fit: "relaxed" })], { body: { p: "dots", c1: "#ffd1dc", c2: "#ffffff", s: 0.6 } }, { kids: true }),
		// pants (v2)
		S("skinny_jeans", "Skinny jeans", "Pants & Jeans", "bottom", [Bm({ fit: "skinny", waist: "belt", pockets: "jeans", backPockets: "patch", yoke: true, label: true })], { body: "#1f3557", rivet: "#c8a27a", label: "#a0522d" }, { fabric: "denim", thread: "#d4892a" }),
		S("ripped_jeans", "Ripped jeans", "Pants & Jeans", "bottom", [Bm({ fit: "slim", waist: "belt", pockets: "jeans", backPockets: "patch", yoke: true, rips: "distressed", hem: "frayed", length: "ankle" })], { body: "#6f8fb8", rivet: "#c8a27a" }, { fabric: "denim", thread: "#d4892a" }),
		S("bootcut", "Bootcut jeans", "Pants & Jeans", "bottom", [Bm({ fit: "bootcut", waist: "belt", pockets: "jeans", backPockets: "patch", yoke: true })], { body: "#2f4f7f", rivet: "#c8a27a" }, { fabric: "denim", thread: "#d4892a" }),
		S("flare_jeans", "Flared jeans", "Pants & Jeans", "bottom", [Bm({ fit: "flare", rise: "high", waist: "belt", pockets: "jeans", backPockets: "patch", yoke: true })], { body: "#4a6fa5", rivet: "#c8a27a" }, { fabric: "denim", thread: "#d4892a" }),
		S("pleated_trousers", "Pleated trousers", "Pants & Jeans", "bottom", [Bm({ fit: "relaxed", rise: "high", waist: "belt", pockets: "slant", backPockets: "welt", crease: true, pleat: 2, beltStrap: true, cuff: "turnup" })], { body: "#c3b091", belt: "#3b2a1a" }, { fabric: "wool" }),
		S("palazzo", "Palazzo pants", "Pants & Jeans", "bottom", [Bm({ fit: "palazzo", rise: "high", waist: "elastic", fly: "none" })], { body: "#e8c39e" }, { fabric: "satin" }),
		S("culottes", "Culottes", "Pants & Jeans", "bottom", [Bm({ fit: "wide", rise: "high", waist: "plain", length: "midcalf", pockets: "slant", pleat: true })], { body: "#2f3338" }, { fabric: "twill" }),
		S("parachute", "Parachute pants", "Pants & Jeans", "bottom", [Bm({ fit: "parachute", waist: "drawstring", pockets: "side", cargo: true, hem: "toggle" })], { body: "#d8d2c4", drawcord: "#111111" }, { fabric: "nylon" }),
		S("carpenter", "Carpenter pants", "Pants & Jeans", "bottom", [Bm({ fit: "relaxed", waist: "belt", pockets: "jeans", backPockets: "patch", hammerLoop: true, kneePatch: true })], { body: "#c8a27a", patch: "#c8a27a" }, { fabric: "twill", thread: "#3b2a1a" }),
		S("cord_pants", "Corduroy pants", "Pants & Jeans", "bottom", [Bm({ fit: "regular", waist: "belt", pockets: "slant", backPockets: "welt" })], { body: "#7b4a2a" }, { fabric: "corduroy" }),
		S("pajama", "Pajama pants", "Pants & Jeans", "bottom", [Bm({ fit: "relaxed", waist: "drawstring", fly: "none" })], { body: { p: "plaid", c1: "#8e1b2e", c2: "#1b2a4a", c3: "#f5f1e8", s: 1.2 } }, { fabric: "fleece" }),
		S("chef_pants", "Chef pants", "Pants & Jeans", "bottom", [Bm({ fit: "relaxed", waist: "drawstring", pockets: "side", fly: "none" })], { body: { p: "checker", c1: "#ffffff", c2: "#111111", s: 0.4 } }, { fabric: "twill" }),
		S("track_panel", "Panel track pants", "Pants & Jeans", "bottom", [Bm({ fit: "jogger", waist: "drawstring", pockets: "side", cuff: "rib", sidePanel: true })], { body: "#1b2a4a", panel: "#c62828" }, { fabric: "poly" }),
		// shorts (v2)
		S("board_shorts", "Board shorts", "Shorts", "bottom", [Bm({ length: "bermuda", fit: "relaxed", waist: "drawstring", sidePanel: true, fly: "none" })], { body: "#0f766e", panel: "#f6e05e" }, { fabric: "poly" }),
		S("running_shorts", "Running shorts", "Shorts", "bottom", [Bm({ length: "brief", fit: "relaxed", waist: "elastic", hem: "split", fly: "none" })], { body: "#ff2d95" }, { fabric: "poly" }),
		S("bike_shorts", "Bike shorts", "Shorts", "bottom", [Bm({ length: "short", fit: "skinny", waist: "elastic", rise: "high", fly: "none" })], { body: "#111111" }, { fabric: "poly" }),
		S("basketball_shorts", "Basketball shorts", "Shorts", "bottom", [Bm({ length: "bermuda", fit: "baggy", waist: "elastic", sidePanel: true, fly: "none" })], { body: "#24477d", panel: "#ffffff" }, { fabric: "mesh" }),
		S("cutoffs", "Denim cut-offs", "Shorts", "bottom", [Bm({ length: "short", fit: "regular", waist: "belt", pockets: "jeans", backPockets: "patch", hem: "frayed", rips: "distressed", yoke: true })], { body: "#6f8fb8", rivet: "#c8a27a" }, { fabric: "denim", thread: "#d4892a" }),
		S("pleated_shorts", "Pleated shorts", "Shorts", "bottom", [Bm({ length: "bermuda", fit: "relaxed", rise: "high", waist: "belt", pockets: "slant", pleat: 2, cuff: "turnup", beltStrap: true })], { body: "#e9e4d8", belt: "#3b2a1a" }, { fabric: "linen" }),
		S("jogger_shorts", "Jogger shorts", "Shorts", "bottom", [Bm({ length: "short", fit: "regular", waist: "drawstring", pockets: "side", cuff: "rib" })], { body: "#556b2f" }, { fabric: "fleece" }),
		S("tennis_skirt", "Pleated tennis skirt", "Dresses & Skirts", "bottom", [["skirt", { length: "mini", flare: 46, pleats: true }]], { body: "#ffffff" }, { fabric: "poly" }),
		// socks (v2)
		S("socks_noshow", "No-show socks", "Socks", "socks", [["socks", { height: "noshow" }]], { body: "#e9e4d8", toe: "#d8d2c4", heel: "#d8d2c4" }),
		S("socks_quarter", "Quarter socks", "Socks", "socks", [["socks", { height: "quarter", band: true }]], { body: "#ffffff", band: "#111111" }, { fabric: "rib" }),
		S("socks_sport", "Sport crew socks", "Socks", "socks", [["socks", { height: "crew", stripes: 3 }]], { body: "#ffffff", stripe: "#1b2a4a", toe: "#9aa1aa", heel: "#9aa1aa" }, { fabric: "rib" }),
		S("socks_argyle", "Argyle dress socks", "Socks", "socks", [["socks", { height: "crew" }]], { body: { p: "argyle", c1: "#1b2a4a", c2: "#8e1b2e", c3: "#f5f1e8", s: 0.5 }, cuffs: "#1b2a4a", toe: "#1b2a4a", heel: "#1b2a4a" }, { fabric: "wool" }),
		S("socks_otk", "Over-the-knee socks", "Socks", "socks", [["socks", { height: "otk", stripes: 2 }]], { body: "#111111", stripe: "#ffffff", toe: "#111111", heel: "#111111" }, { fabric: "rib" }),
		S("socks_fun", "Fun print socks", "Socks", "socks", [["socks", { height: "crew", band: true }]], { body: { p: "hearts", c1: "#ffd1dc", c2: "#e91e63", s: 0.5 }, band: "#e91e63" }),
		// headwear (v2)
		S("dad_cap", "Dad cap", "Headwear", "head", [["headwear", { type: "dad", closure: "strap" }]], { body: "#e9e4d8", brim: "#e9e4d8" }, { fabric: "twill" }),
		S("five_panel", "5-panel camp cap", "Headwear", "head", [["headwear", { type: "fivepanel", closure: "strap" }]], { body: "#556b2f", front: "#556b2f", brim: "#556b2f" }, { fabric: "nylon" }),
		S("fitted_cap", "Fitted cap", "Headwear", "head", [["headwear", { type: "fitted", brim: "flat", sandwich: true }]], { body: "#1b2a4a", brim: "#1b2a4a", sandwich: "#c62828" }, { fabric: "wool" }),
		S("visor", "Sports visor", "Headwear", "head", [["headwear", { type: "visor" }]], { body: "#ffffff", brim: "#ffffff" }, { fabric: "poly" }),
		S("sunhat", "Sun hat", "Headwear", "head", [["headwear", { type: "sunhat" }]], { body: "#e8c39e", brim: "#e8c39e", band: "#111111" }, { fabric: "linen" }),
		S("beanie_slouchy", "Slouchy beanie", "Headwear", "head", [["headwear", { type: "beanie", beanie: "slouchy" }]], { body: "#9aa1aa" }, { fabric: "wool" }),
		S("beanie_fisherman", "Fisherman beanie", "Headwear", "head", [["headwear", { type: "beanie", beanie: "fisherman", label: true }]], { body: "#e4572e", label: "#ffffff" }, { fabric: "wool" }),
	);
	FSA.STYLE = {};
	FSA.STYLES.forEach((s) => (FSA.STYLE[s.id] = s));

	// options editable in the UI, per generator
	FSA.OPTIONS = {
		top: [
			["fit", "Fit", [["slim", "Slim"], ["regular", "Regular"], ["relaxed", "Relaxed"], ["oversized", "Oversized"]]],
			["sleeve", "Sleeves", [["none", "Sleeveless"], ["tank", "Tank straps"], ["cap", "Cap"], ["short", "Short"], ["elbow", "Elbow"], ["3q", "3/4"], ["long", "Long"]]],
			["neck", "Neckline / collar", [["crew", "Crew"], ["v", "V-neck"], ["scoop", "Scoop"], ["boat", "Boat"], ["square", "Square"], ["henley", "Henley"], ["mock", "Mock neck"], ["turtle", "Turtleneck"], ["polo", "Polo collar"], ["shirt", "Shirt collar"], ["band", "Band / mandarin"], ["bomber", "Rib collar"], ["lapel", "Lapel (blazer)"], ["hood", "Hood"]]],
			["hood", "Hood position", [["down", "Down"], ["up", "Up"]], (o) => o.neck === "hood"],
			["length", "Length", [["crop", "Cropped"], ["regular", "Regular"], ["long", "Long"], ["tunic", "Tunic"], ["dress-mini", "Mini dress"], ["dress-knee", "Knee dress"], ["dress-midi", "Midi dress"], ["dress-maxi", "Maxi dress"], ["bodysuit", "Bodysuit (snaps)"]]],
			["flare", "Flare", "range:0:80", (o) => /dress|tunic/.test(o.length || "")],
			["open", "Front opening", [["", "None"], ["zip", "Full zip"], ["halfzip", "Half zip"], ["buttons", "Buttons"], ["snaps", "Snaps"], ["polo", "Polo placket"], ["henley", "Henley placket"], ["halfbuttons", "Half placket"], ["doublebreast", "Double-breasted"]]],
			["pocket", "Pockets", [["", "None"], ["kangaroo", "Kangaroo"], ["chest", "Chest pocket"], ["chest2", "Two chest flap pockets"], ["patch2", "Two patch pockets"], ["flap2", "Two flap pockets"], ["welt2", "Two welt pockets"]]],
			["hem", "Hem", [["straight", "Straight"], ["curved", "Curved"], ["split", "Side slits"]]],
			["rib", "Rib hem band", "bool"], ["cuffs", "Cuffs", "bool"], ["raglan", "Raglan sleeves", "bool"], ["sleeveStripe", "Sleeve stripes", "bool"],
			["quilt", "Quilted (puffer)", "bool"], ["belt", "Waist belt", "bool"], ["yoke", "Back yoke", "bool"], ["tie", "Tie", "bool", (o) => o.neck === "lapel"],
		],
		bottom: [
			["fit", "Fit", [["skinny", "Skinny"], ["slim", "Slim"], ["regular", "Regular"], ["relaxed", "Relaxed"], ["wide", "Wide leg"], ["flare", "Flared"], ["bootcut", "Bootcut"], ["palazzo", "Palazzo"], ["parachute", "Parachute"], ["jogger", "Jogger taper"], ["baggy", "Baggy"], ["shalwar", "Shalwar"]]],
			["length", "Length", [["brief", "Brief"], ["short", "Short"], ["bermuda", "Bermuda"], ["capri", "Capri"], ["midcalf", "Mid-calf (culotte)"], ["ankle", "Ankle"], ["full", "Full length"]]],
			["rise", "Rise", [["low", "Low"], ["mid", "Mid"], ["high", "High"]]],
			["waist", "Waistband", [["belt", "Belt loops"], ["plain", "Plain"], ["elastic", "Elastic"], ["drawstring", "Elastic + drawstring"], ["seam", "Seam only"]]],
			["pockets", "Front pockets", [["", "None"], ["slant", "Slant"], ["jeans", "Jeans (5-pocket)"], ["side", "Side seam"]]],
			["backPockets", "Back pockets", [["", "None"], ["patch", "Patch"], ["welt", "Welt"], ["flap", "Flap"]]],
			["stripe", "Side stripe", [["", "None"], ["single", "Single"], ["double", "Double"]]],
			["cuff", "Leg cuff", [["", "None"], ["rib", "Rib cuff"], ["turnup", "Turn-up"]]],
			["hem", "Hem finish", [["", "Stitched hem"], ["frayed", "Raw / frayed"], ["split", "Side split"], ["gathered", "Gathered"], ["toggle", "Toggle drawcord"]], (o) => !o.cuff],
			["rips", "Distressing", [["", "None"], ["knee", "Knee rips"], ["distressed", "Heavily distressed"]]],
			["pleat", "Front pleats", [["", "None"], ["1", "Single pleat"], ["2", "Double pleat"]]],
			["fly", "Fly", [["zip", "Zip fly"], ["none", "No fly"]]],
			["cargo", "Cargo pockets", "bool"], ["sidePanel", "Contrast side panel", "bool"], ["kneePatch", "Knee patches", "bool"], ["hammerLoop", "Hammer loop", "bool"], ["beltStrap", "Belt", "bool"], ["bib", "Bib & straps", "bool"], ["crease", "Front crease", "bool"], ["yoke", "Back yoke", "bool"], ["label", "Back label patch", "bool"],
		],
		skirt: [["length", "Length", [["mini", "Mini"], ["knee", "Knee"], ["midi", "Midi"], ["maxi", "Maxi"]]], ["flare", "Flare", "range:0:90"], ["waist", "Waistband", [["plain", "Plain"], ["elastic", "Elastic"]]], ["pleats", "Pleats", "bool"], ["slit", "Back slit", "bool"]],
		socks: [["height", "Height", [["noshow", "No-show"], ["ankle", "Ankle"], ["quarter", "Quarter"], ["crew", "Crew"], ["knee", "Knee-high"], ["otk", "Over the knee"]]], ["stripes", "Stripes", "range:0:5"], ["band", "Logo band", "bool"]],
		headwear: [["type", "Type", [["cap", "Baseball cap (6-panel)"], ["dad", "Dad cap"], ["fivepanel", "5-panel"], ["trucker", "Trucker"], ["fitted", "Fitted"], ["visor", "Visor"], ["beanie", "Beanie"], ["bucket", "Bucket hat"], ["sunhat", "Sun hat"]]],
			["brim", "Brim", [["curved", "Curved"], ["flat", "Flat"]], (o) => ["cap", "dad", "trucker", "fitted", "visor"].includes(o.type || "cap")],
			["closure", "Back closure", [["snap", "Snapback"], ["strap", "Strap"], ["buckle", "Metal buckle"], ["fitted", "Fitted (closed)"]], (o) => ["cap", "dad", "fivepanel", "trucker"].includes(o.type || "cap")],
			["beanie", "Beanie style", [["cuffed", "Cuffed"], ["slouchy", "Slouchy"], ["fisherman", "Fisherman"], ["cuffless", "No cuff"]], (o) => o.type === "beanie"],
			["eyelets", "Eyelets", "bool", (o) => !["beanie", "bucket", "sunhat", "visor"].includes(o.type)], ["sandwich", "Sandwich brim", "bool", (o) => !["beanie", "bucket", "sunhat"].includes(o.type)],
			["pompom", "Pom-pom", "bool", (o) => o.type === "beanie"], ["label", "Front label", "bool", (o) => o.type === "beanie"], ["band", "Hat band", "bool", (o) => o.type === "bucket"]],
	};
	FSA.OPT_DEFAULTS = {
		top: { fit: "regular", sleeve: "short", neck: "crew", hood: "down", length: "regular", hem: "straight", open: "", pocket: "" },
		bottom: { fit: "regular", length: "full", rise: "mid", waist: "plain", pockets: "", backPockets: "", stripe: "", cuff: "", fly: "zip" },
		skirt: { length: "knee", waist: "plain", flare: 20 }, socks: { height: "crew", stripes: 0 }, headwear: { type: "cap", brim: "curved", eyelets: true, beanie: "cuffed" },
	};
	FSA.PART_LABELS = { body: "Body", sleeves: "Sleeves", collar: "Collar / neck", cuffs: "Cuffs", hem: "Hem band", hood: "Hood", lining: "Hood lining", pocket: "Pockets", placket: "Placket", zip: "Zip & eyelets", buttons: "Buttons", drawcord: "Drawcords", inner: "Inner shirt", tie: "Tie", stripe: "Stripes", waistband: "Waistband", label: "Label patch", strap: "Straps", heel: "Heel", toe: "Toe", brim: "Brim", front: "Front panel", mesh: "Mesh panels", pompom: "Pom-pom", belt: "Belt", rivet: "Rivets", hair: "Opening", panel: "Side panels", patch: "Patches", band: "Band", sandwich: "Under-brim" };
})();

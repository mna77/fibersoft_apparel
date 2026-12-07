/* Fibersoft Apparel Studio v3 — accessories (on-figure), collar trims, production callouts */
(function () {
	const FSA = window.FSA;
	const { P, clamp, r1, esc } = FSA.u;
	const { d, mirror, poly, sub, add, mul, unit, along, mx } = FSA.g;
	const both = (segs) => d(segs) + " " + d(mirror(segs));
	const ell = (cx, cy, rx, ry) => `M${r1(cx - rx)} ${r1(cy)}a${r1(rx)} ${r1(ry)} 0 1 0 ${r1(2 * rx)} 0a${r1(rx)} ${r1(ry)} 0 1 0 ${r1(-2 * rx)} 0Z`;

	// ---------- accessory generator ----------
	function acc(B, o, view) {
		const k = B.k, c = B.cx, I = [], F = [], back = view === "back", t = o.type || "tie";
		const npY = B.neckY - 3 * k, an = {};
		const part = (key, dd, extra) => I.push(Object.assign({ t: "part", k: key, d: dd }, extra || {}));
		switch (t) {
			case "tie": case "skinnytie": {
				if (back) break;
				const w = (t === "skinnytie" ? 7 : 10) * k, top = npY + 12 * k, end = B.waY + 6 * k;
				part("body", d([["M", P(c - 7 * k, top)], ["L", P(c + 7 * k, top)], ["L", P(c + 5 * k, top + 13 * k)], ["L", P(c - 5 * k, top + 13 * k)], ["Z"]]), { main: true });
				part("body", d([["M", P(c - 4 * k, top + 13 * k)], ["L", P(c + 4 * k, top + 13 * k)], ["L", P(c + w, end - 12 * k)], ["L", P(c, end)], ["L", P(c - w, end - 12 * k)], ["Z"]]));
				if (o.clip) part("rivet", d(poly([P(c - 11 * k, B.apY + 30 * k), P(c + 11 * k, B.apY + 30 * k), P(c + 11 * k, B.apY + 34 * k), P(c - 11 * k, B.apY + 34 * k)])), { metal: true, sil: false });
				an.tie = P(c, B.apY + 50 * k);
				break;
			}
			case "bowtie": {
				if (back) break;
				const y = npY + 16 * k;
				part("body", d([["M", P(c, y)], ["L", P(c - 20 * k, y - 10 * k)], ["Q", P(c - 24 * k, y), P(c - 20 * k, y + 10 * k)], ["Z"]]) + " " + d([["M", P(c, y)], ["L", P(c + 20 * k, y - 10 * k)], ["Q", P(c + 24 * k, y), P(c + 20 * k, y + 10 * k)], ["Z"]]), { main: true });
				part("body", ell(c, y, 5 * k, 6 * k));
				break;
			}
			case "scarf": {
				const nh = B.neckW + 9 * k;
				part("body", d([["M", P(c - nh - 4 * k, npY + 12 * k)], ["Q", P(c, npY + (back ? 8 : 30) * k), P(c + nh + 4 * k, npY + 12 * k)], ["L", P(c + nh, npY - 14 * k)], ["Q", P(c, npY - 4 * k), P(c - nh, npY - 14 * k)], ["Z"]]), { main: true });
				if (!back) {
					part("body", d([["M", P(c + 4 * k, npY + 20 * k)], ["L", P(c + 22 * k, npY + 18 * k)], ["L", P(c + 26 * k, B.waY - 10 * k)], ["L", P(c + 8 * k, B.waY - 4 * k)], ["Z"]]));
					part("body", d([["M", P(c + 10 * k, npY + 22 * k)], ["L", P(c + 26 * k, npY + 22 * k)], ["L", P(c + 34 * k, B.apY + 70 * k)], ["L", P(c + 16 * k, B.apY + 76 * k)], ["Z"]]));
					I.push({ t: "fray", d: [0, 4, 8, 12, 16].map((i) => `M${r1(c + 8 * k + i * k)} ${r1(B.waY - 4 * k)}l0 ${r1(8 * k)}`).join("") });
				}
				I.push({ t: "seam", d: d([["M", P(c - nh, npY + 2 * k)], ["Q", P(c, npY + 14 * k), P(c + nh, npY + 2 * k)]]), op: 0.4 });
				break;
			}
			case "bandana": {
				const nh = B.neckW + 7 * k;
				part("body", back ? d([["M", P(c - nh, npY - 4 * k)], ["Q", P(c, npY + 8 * k), P(c + nh, npY - 4 * k)], ["L", P(c + nh, npY + 4 * k)], ["Q", P(c, npY + 16 * k), P(c - nh, npY + 4 * k)], ["Z"]])
					: d([["M", P(c - nh - 3 * k, npY - 2 * k)], ["Q", P(c, npY + 6 * k), P(c + nh + 3 * k, npY - 2 * k)], ["L", P(c, npY + 46 * k)], ["Z"]]), { main: true });
				an.bandana = P(c, npY + 20 * k);
				break;
			}
			case "lanyard": {
				const by = B.apY + 52 * k;
				I.push({ t: "cord", d: back ? d([["M", P(c - B.neckW - 2 * k, npY)], ["Q", P(c, npY + 10 * k), P(c + B.neckW + 2 * k, npY)]]) : d([["M", P(c - B.neckW - 2 * k, npY - 2 * k)], ["Q", P(c - 14 * k, by - 30 * k), P(c, by - 18 * k)], ["Q", P(c + 14 * k, by - 30 * k), P(c + B.neckW + 2 * k, npY - 2 * k)]]), k: "strap", w: 4 * k });
				if (!back) {
					part("rivet", d(poly([P(c - 3 * k, by - 19 * k), P(c + 3 * k, by - 19 * k), P(c + 3 * k, by - 12 * k), P(c - 3 * k, by - 12 * k)])), { metal: true, sil: false });
					part("card", d([["M", P(c - 20 * k, by - 12 * k)], ["L", P(c + 20 * k, by - 12 * k)], ["L", P(c + 20 * k, by + 40 * k)], ["L", P(c - 20 * k, by + 40 * k)], ["Z"]]), { main: true });
					part("strap", d(poly([P(c - 20 * k, by - 12 * k), P(c + 20 * k, by - 12 * k), P(c + 20 * k, by - 2 * k), P(c - 20 * k, by - 2 * k)])), { sil: false });
					part("photo", d(poly([P(c - 9 * k, by + 2 * k), P(c + 9 * k, by + 2 * k), P(c + 9 * k, by + 21 * k), P(c - 9 * k, by + 21 * k)])), { sil: false });
					an.badge = P(c, by + 30 * k);
				}
				break;
			}
			case "apron": case "waistapron": case "chefapron": {
				const bib = t !== "waistapron", top = bib ? B.apY - 10 * k : B.waY + 4 * k, bot = t === "chefapron" ? B.knY + 20 * k : t === "waistapron" ? B.crY + 50 * k : B.knY - 6 * k;
				const tw = bib ? 34 * k : B.torsoAt(B.waY) + 10 * k, ww = B.torsoAt(B.waY) + 12 * k, bw = B.hiW + 16 * k;
				if (back) {
					I.push({ t: "cord", d: d([["M", P(c - ww, B.waY)], ["Q", P(c, B.waY + 6 * k), P(c + ww, B.waY)]]), k: "strap", w: 4 * k });
					I.push({ t: "cord", d: d([["M", P(c - 4 * k, B.waY)], ["Q", P(c - 14 * k, B.waY + 30 * k), P(c - 10 * k, B.waY + 52 * k)]]) + " " + d([["M", P(c + 4 * k, B.waY)], ["Q", P(c + 14 * k, B.waY + 30 * k), P(c + 10 * k, B.waY + 52 * k)]]), k: "strap", w: 4 * k });
					if (bib) I.push({ t: "cord", d: both([["M", P(c + B.neckW + 2 * k, npY)], ["L", P(c + B.chW * 0.7, B.waY)]]), k: "strap", w: 4 * k });
					break;
				}
				const R = bib ? [["M", P(c - tw, top)], ["L", P(c + tw, top)], ["Q", P(c + tw + 2 * k, B.waY - 30 * k), P(c + ww, B.waY)], ["L", P(c + bw, bot)], ["Q", P(c, bot + 6 * k), P(c - bw, bot)], ["L", P(c - ww, B.waY)], ["Q", P(c - tw - 2 * k, B.waY - 30 * k), P(c - tw, top)], ["Z"]] : [["M", P(c - tw, top)], ["L", P(c + tw, top)], ["L", P(c + bw, bot)], ["Q", P(c, bot + 6 * k), P(c - bw, bot)], ["Z"]];
				part("body", d(R), { main: true });
				I.push({ t: "stitch", d: d(R) });
				if (bib) I.push({ t: "cord", d: d([["M", P(c - tw + 2 * k, top)], ["Q", P(c, npY - 40 * k), P(c + tw - 2 * k, top)]]), k: "strap", w: 4 * k });
				I.push({ t: "cord", d: d([["M", P(c - ww, B.waY)], ["L", P(c - ww - 8 * k, B.waY + 2 * k)]]) + " " + d([["M", P(c + ww, B.waY)], ["L", P(c + ww + 8 * k, B.waY + 2 * k)]]), k: "strap", w: 4 * k });
				if (o.pocket !== false) { const py = (bib ? B.waY + 26 * k : top + 26 * k); part("pocket", d(poly([P(c - bw * 0.62, py), P(c + bw * 0.62, py), P(c + bw * 0.62, py + 34 * k), P(c - bw * 0.62, py + 34 * k)])), { sil: false }); I.push({ t: "seam", d: d([["M", P(c, py)], ["L", P(c, py + 34 * k)]]) }); }
				an.apron = P(c, bib ? top + 32 * k : top + 14 * k);
				break;
			}
			case "tote": case "crossbody": case "beltbag": case "backpack": {
				if (t === "backpack") {
					const tw = B.chW * 0.82;
					if (back) {
						part("body", d([["M", P(c - tw, B.shY + 20 * k)], ["Q", P(c, B.shY + 4 * k), P(c + tw, B.shY + 20 * k)], ["L", P(c + tw + 4 * k, B.waY + 20 * k)], ["Q", P(c, B.waY + 34 * k), P(c - tw - 4 * k, B.waY + 20 * k)], ["Z"]]), { main: true });
						part("pocket", d([["M", P(c - tw * 0.7, B.apY + 50 * k)], ["L", P(c + tw * 0.7, B.apY + 50 * k)], ["L", P(c + tw * 0.75, B.waY + 14 * k)], ["Q", P(c, B.waY + 24 * k), P(c - tw * 0.75, B.waY + 14 * k)], ["Z"]]), { sil: false });
						I.push({ t: "teeth", d: d([["M", P(c - tw * 0.6, B.apY + 54 * k)], ["L", P(c + tw * 0.6, B.apY + 54 * k)]]), k: "zip", w: 3 * k });
						I.push({ t: "cord", d: d([["M", P(c - 14 * k, B.shY + 12 * k)], ["Q", P(c, B.shY - 4 * k), P(c + 14 * k, B.shY + 12 * k)]]), k: "strap", w: 3.5 * k });
						an.bag = P(c, B.apY + 20 * k);
					} else {
						const st = [["M", P(c + B.neckW + 10 * k, B.shY)], ["Q", P(c + B.chW * 0.62, B.apY), P(c + B.chW * 0.72, B.waY + 10 * k)]];
						I.push({ t: "cord", d: both(st), k: "strap", w: 9 * k });
						I.push({ t: "dots", pts: [P(c + B.chW * 0.62, B.apY + 30 * k), mx(P(c + B.chW * 0.62, B.apY + 30 * k))], r: 3.2 * k, k: "rivet" });
					}
					break;
				}
				if (t === "beltbag") {
					const y = B.apY + 40 * k;
					I.push({ t: "cord", d: d([["M", P(c - B.chW - 6 * k, B.apY - 10 * k)], ["L", P(c + B.chW + 6 * k, B.waY + 10 * k)]]), k: "strap", w: 7 * k });
					if (!back) {
						part("body", d([["M", P(c - 34 * k, y - 14 * k)], ["Q", P(c, y - 24 * k), P(c + 34 * k, y + 2 * k)], ["Q", P(c + 38 * k, y + 22 * k), P(c + 18 * k, y + 24 * k)], ["Q", P(c - 20 * k, y + 14 * k), P(c - 38 * k, y + 2 * k)], ["Q", P(c - 40 * k, y - 8 * k), P(c - 34 * k, y - 14 * k)], ["Z"]]), { main: true });
						I.push({ t: "teeth", d: d([["M", P(c - 30 * k, y - 8 * k)], ["Q", P(c, y - 16 * k), P(c + 30 * k, y + 6 * k)]]), k: "zip", w: 3 * k });
						an.bag = P(c, y + 6 * k);
					}
					break;
				}
				const hx = B.Hd.x + 6 * k, hy = B.Hd.y;
				if (t === "crossbody") {
					const bx = c + B.hiW + 6 * k, by = B.hiY - 8 * k;
					I.push({ t: "cord", d: d([["M", P(c - B.neckW - 6 * k, B.shY - 2 * k)], ["L", P(bx, by - 24 * k)]]), k: "strap", w: 4 * k });
					part("body", d([["M", P(bx - 26 * k, by - 24 * k)], ["L", P(bx + 22 * k, by - 24 * k)], ["Q", P(bx + 26 * k, by - 24 * k), P(bx + 26 * k, by - 18 * k)], ["L", P(bx + 26 * k, by + 14 * k)], ["Q", P(bx + 26 * k, by + 20 * k), P(bx + 20 * k, by + 20 * k)], ["L", P(bx - 20 * k, by + 20 * k)], ["Q", P(bx - 26 * k, by + 20 * k), P(bx - 26 * k, by + 14 * k)], ["Z"]]), { main: true });
					if (!back) { part("pocket", d([["M", P(bx - 26 * k, by - 24 * k)], ["L", P(bx + 26 * k, by - 24 * k)], ["L", P(bx + 26 * k, by - 4 * k)], ["Q", P(bx, by + 4 * k), P(bx - 26 * k, by - 4 * k)], ["Z"]]), { sil: false }); I.push({ t: "dots", pts: [P(bx, by - 2 * k)], r: 3 * k, k: "rivet" }); }
					an.bag = P(bx, by + 8 * k);
					break;
				}
				// tote carried in the right hand
				const w2 = 34 * k, top = hy - 8 * k;
				I.push({ t: "cord", d: d([["M", P(hx - 18 * k, top)], ["Q", P(hx, top - 40 * k), P(hx + 18 * k, top)]]), k: "strap", w: 4 * k });
				part("body", d(poly([P(hx - w2, top), P(hx + w2, top), P(hx + w2 + 4 * k, top + 80 * k), P(hx - w2 - 4 * k, top + 80 * k)])), { main: true });
				I.push({ t: "stitch", d: d([["M", P(hx - w2 + 2 * k, top + 6 * k)], ["L", P(hx + w2 - 2 * k, top + 6 * k)]]) });
				an.bag = P(hx, top + 42 * k);
				break;
			}
			case "sneakers": case "boots": case "slides": case "loafers": {
				const segs = [];
				const A = B.legAt(B.anY), fl = B.flY + 2 * k;
				const top = t === "boots" ? B.anY - 44 * k : t === "slides" ? B.flY - 14 * k : t === "loafers" ? B.flY - 18 * k : B.anY - 4 * k;
				const L0 = B.legAt(Math.min(top, B.anY));
				const w = t === "boots" ? 5 * k : 3 * k;
				const sh = [P(L0.c - L0.w - w, top), P(L0.c + L0.w + w, top), P(A.c + A.w + 7 * k, fl - 10 * k), P(A.c + B.foot * 0.48, fl - 2 * k), P(A.c + B.foot * 0.45, fl + 2 * k), P(A.c - A.w - 6 * k, fl + 2 * k), P(A.c - A.w - 7 * k, fl - 8 * k)];
				const sp = FSA.g.smooth(sh, true, 0.35);
				part("body", d(sp) + " " + d(mirror(sp)), { main: true });
				const sole = poly([P(A.c - A.w - 8 * k, fl - 3 * k), P(A.c + B.foot * 0.48, fl - 3 * k), P(A.c + B.foot * 0.48, fl + 4 * k), P(A.c - A.w - 8 * k, fl + 4 * k)]);
				part("sole", d(sole) + " " + d(mirror(sole)), { sil: false });
				if (t === "sneakers" && !back) {
					let lc = "";
					for (let i = 0; i < 3; i++) { const y = B.anY + 4 * k + i * 6 * k; lc += `M${r1(A.c - 5 * k)} ${r1(y)}L${r1(A.c + 6 * k)} ${r1(y + 2 * k)}`; }
					I.push({ t: "cord", d: lc + " " + lc.replace(/([ML])(-?[\d.]+) /g, (m0, a, x) => a + r1(2 * c - +x) + " "), k: "laces", w: 1.6 * k });
					const sw = [["M", P(A.c - A.w - 4 * k, fl - 8 * k)], ["Q", P(A.c, fl - 4 * k), P(A.c + B.foot * 0.36, fl - 14 * k)]];
					I.push({ t: "cord", d: both(sw), k: "stripe", w: 3 * k });
				}
				if (t === "slides" && !back) { const sb = poly([P(A.c - A.w - 5 * k, fl - 16 * k), P(A.c + A.w + 8 * k, fl - 16 * k), P(A.c + A.w + 8 * k, fl - 6 * k), P(A.c - A.w - 5 * k, fl - 6 * k)]); part("stripe", d(sb) + " " + d(mirror(sb)), { sil: false }); }
				if (t === "boots") { const pt = poly([P(L0.c - 3 * k, top - 6 * k), P(L0.c + 3 * k, top - 6 * k), P(L0.c + 3 * k, top + 4 * k), P(L0.c - 3 * k, top + 4 * k)]); part("stripe", d(pt) + " " + d(mirror(pt)), { sil: false }); }
				if (t === "loafers" && !back) I.push({ t: "seam", d: both([["M", P(A.c - A.w - 2 * k, fl - 12 * k)], ["Q", P(A.c + 2 * k, fl - 18 * k), P(A.c + A.w + 6 * k, fl - 10 * k)]]) });
				an.shoe = P(A.c + 4 * k, fl - 8 * k);
				break;
			}
			case "gloves": case "wristband": case "watch": {
				const L = FSA.g.plen(B.arm), a = along(B.arm, L), hand = add(B.Wr, mul(a.dir, 30 * k * (B.type === "baby" ? 0.7 : 1)));
				if (t === "gloves") {
					const cuff = along(B.arm, L - 14 * k), w = B.wrW + 3 * k;
					const g = FSA.g.smooth([add(cuff.p, mul(cuff.n, w)), add(hand, mul(a.n, w * 1.2)), add(hand, mul(a.dir, 24 * k)), add(hand, mul(a.n, -w * 1.1)), add(cuff.p, mul(cuff.n, -w))], true, 0.4);
					part("body", d(g) + " " + d(mirror(g)), { main: true });
					const cb = poly([add(cuff.p, mul(cuff.n, w + 1)), add(along(B.arm, L - 4 * k).p, mul(a.n, w + 1)), add(along(B.arm, L - 4 * k).p, mul(a.n, -w - 1)), add(cuff.p, mul(cuff.n, -w - 1))]);
					part("cuffs", d(cb) + " " + d(mirror(cb)), { rib: true, sil: false });
				} else {
					const s0 = along(B.arm, L - 16 * k), s1 = along(B.arm, L - (t === "watch" ? 8 : 2) * k), w = B.wrW + 2 * k;
					const b2 = poly([add(s0.p, mul(s0.n, w)), add(s1.p, mul(s1.n, w)), add(s1.p, mul(s1.n, -w)), add(s0.p, mul(s0.n, -w))]);
					part("body", t === "watch" ? d(b2) : d(b2) + " " + d(mirror(b2)), { main: true, rib: t === "wristband" });
					if (t === "watch") { const fx = (s0.p.x + s1.p.x) / 2, fy = (s0.p.y + s1.p.y) / 2; part("rivet", ell(fx, fy, w * 0.78, w * 0.78), { metal: true, sil: false }); part("face", ell(fx, fy, w * 0.6, w * 0.6), { sil: false }); I.push({ t: "seam", d: `M${r1(fx)} ${r1(fy)}l0 ${r1(-w * 0.45)}M${r1(fx)} ${r1(fy)}l${r1(w * 0.32)} 0`, op: 0.9 }); }
				}
				break;
			}
			case "headband": {
				const y = B.hCy - B.hRy * 0.45, rx = B.hRx + 2 * k;
				part("body", d([["M", P(c - rx, y - 6 * k)], ["Q", P(c, y - 16 * k), P(c + rx, y - 6 * k)], ["L", P(c + rx, y + 8 * k)], ["Q", P(c, y - 2 * k), P(c - rx, y + 8 * k)], ["Z"]]), { main: true, rib: true });
				an.headband = P(c, y - 2 * k);
				break;
			}
			case "mask": {
				if (back) { I.push({ t: "cord", d: d([["M", P(c - B.hRx, B.hCy)], ["Q", P(c, B.hCy + 6 * k), P(c + B.hRx, B.hCy)]]), k: "strap", w: 2 * k }); break; }
				const y0 = B.hCy + B.hRy * 0.1, y1 = B.chinY + 4 * k, rx = B.hRx - 1 * k;
				part("body", d([["M", P(c - rx, y0 + 2 * k)], ["Q", P(c, y0 - 8 * k), P(c + rx, y0 + 2 * k)], ["L", P(c + rx - 4 * k, y1 - 8 * k)], ["Q", P(c, y1 + 6 * k), P(c - rx + 4 * k, y1 - 8 * k)], ["Z"]]), { main: true });
				I.push({ t: "seam", d: d([["M", P(c, y0 - 3 * k)], ["L", P(c, y1)]]), op: 0.5 });
				an.mask = P(c, (y0 + y1) / 2 + 2 * k);
				break;
			}
			case "belt": {
				const y0 = B.waY + 22 * k, y1 = y0 + 12 * k, x0 = B.torsoAt(y0) + 8 * k, x1 = B.torsoAt(y1) + 8 * k;
				part("body", d(poly([P(c - x0, y0), P(c + x0, y0), P(c + x1, y1), P(c - x1, y1)])), { main: true });
				I.push({ t: "stitch", d: d([["M", P(c - x0 + 2, y0 + 2 * k)], ["L", P(c + x0 - 2, y0 + 2 * k)]]) + d([["M", P(c - x1 + 2, y1 - 2 * k)], ["L", P(c + x1 - 2, y1 - 2 * k)]]) });
				if (!back) part("buckle", d(poly([P(c - 10 * k, y0 - 3 * k), P(c + 10 * k, y0 - 3 * k), P(c + 10 * k, y1 + 3 * k), P(c - 10 * k, y1 + 3 * k)])), { metal: true, sil: false });
				break;
			}
		}
		return { items: I, folds: F, hemY: B.flY, anchors: an };
	}
	FSA.GENS.acc = acc;

	const A = (id, label, cat, slot, type, colors, extra) => Object.assign({ id, label, cat, slot, gens: [["acc", { type }]], colors: colors || {}, acc: true, fabric: "none" }, extra || {});
	FSA.ACC_CATS = ["Neckwear", "Bags", "Footwear", "Aprons", "Hands & wrist", "Head & face", "Belts"];
	const ACCS = [
		A("acc_tie", "Classic tie", "Neckwear", "neck", "tie", { body: { p: "stripes", c1: "#8e1b2e", c2: "#1b2a4a", a: 45, s: 0.6 } }, { fabric: "satin" }),
		A("acc_skinnytie", "Skinny tie", "Neckwear", "neck", "skinnytie", { body: "#111111" }, { fabric: "satin" }),
		A("acc_bowtie", "Bow tie", "Neckwear", "neck", "bowtie", { body: "#8e1b2e" }, { fabric: "satin" }),
		A("acc_scarf", "Knit scarf", "Neckwear", "neck", "scarf", { body: { p: "stripes", c1: "#c62828", c2: "#f5f1e8", s: 1.4 } }, { fabric: "wool" }),
		A("acc_bandana", "Bandana", "Neckwear", "neck", "bandana", { body: { p: "paisley", c1: "#c62828", c2: "#ffffff", c3: "#111111", s: 0.5 } }),
		A("acc_lanyard", "Lanyard & ID card", "Neckwear", "neck", "lanyard", { strap: "#1b2a4a", card: "#ffffff", photo: "#d8d2c4" }),
		A("acc_tote", "Tote bag", "Bags", "bag", "tote", { body: "#e9e4d8", strap: "#e9e4d8" }, { fabric: "linen" }),
		A("acc_backpack", "Backpack", "Bags", "bag", "backpack", { body: "#1b2a4a", strap: "#111111", pocket: "#24477d" }, { fabric: "nylon" }),
		A("acc_crossbody", "Crossbody bag", "Bags", "bag", "crossbody", { body: "#7b4a2a", strap: "#3b2a1a", pocket: "#7b4a2a" }, { fabric: "leather" }),
		A("acc_beltbag", "Belt bag", "Bags", "bag", "beltbag", { body: "#111111", strap: "#2f3338" }, { fabric: "nylon" }),
		A("acc_sneakers", "Sneakers", "Footwear", "feet", "sneakers", { body: "#ffffff", sole: "#f1efe9", laces: "#ffffff", stripe: "#111111" }),
		A("acc_boots", "Chelsea boots", "Footwear", "feet", "boots", { body: "#3b2a1a", sole: "#111111", stripe: "#111111" }, { fabric: "leather" }),
		A("acc_loafers", "Loafers", "Footwear", "feet", "loafers", { body: "#5f3b25", sole: "#2f2f2f" }, { fabric: "leather" }),
		A("acc_slides", "Slides", "Footwear", "feet", "slides", { body: "#111111", sole: "#111111", stripe: "#ffffff" }),
		A("acc_apron", "Bib apron", "Aprons", "apron", "apron", { body: "#1b2a4a", strap: "#c8a27a", pocket: "#1b2a4a" }, { fabric: "twill" }),
		A("acc_chefapron", "Chef apron (long)", "Aprons", "apron", "chefapron", { body: "#ffffff", strap: "#ffffff", pocket: "#ffffff" }, { fabric: "twill" }),
		A("acc_waistapron", "Waist apron", "Aprons", "apron", "waistapron", { body: "#2f3338", strap: "#2f3338", pocket: "#2f3338" }, { fabric: "denim" }),
		A("acc_gloves", "Gloves", "Hands & wrist", "hands", "gloves", { body: "#2f3338", cuffs: "#2f3338" }, { fabric: "wool" }),
		A("acc_wristband", "Sweatbands", "Hands & wrist", "wrist", "wristband", { body: "#ffffff" }, { fabric: "rib" }),
		A("acc_watch", "Watch", "Hands & wrist", "wrist", "watch", { body: "#111111", face: "#f8fafc" }),
		A("acc_headband", "Sports headband", "Head & face", "headband", "headband", { body: "#ffffff" }, { fabric: "rib" }),
		A("acc_mask", "Face mask", "Head & face", "face", "mask", { body: "#9fd3f0", strap: "#ffffff" }, { fabric: "cotton" }),
		A("acc_belt", "Leather belt", "Belts", "belt", "belt", { body: "#3b2a1a" }, { fabric: "leather" }),
		A("acc_webbelt", "Web belt", "Belts", "belt", "belt", { body: "#556b2f" }, { fabric: "twill" }),
	];
	ACCS.forEach((s) => { FSA.STYLES.push(s); FSA.STYLE[s.id] = s; });
	FSA.OPTIONS.acc = [["clip", "Tie clip", "bool", (o) => o.type === "tie"], ["pocket", "Pockets", "bool", (o) => /apron/.test(o.type)]];
	FSA.OPT_DEFAULTS.acc = { pocket: true };
	Object.assign(FSA.PART_LABELS, { card: "ID card", photo: "Photo", sole: "Sole", laces: "Laces", buckle: "Buckle", face: "Watch face" });
	FSA.PLACES = Object.assign(FSA.PLACES || {}, { tie: "Tie", bandana: "Bandana", badge: "ID card", apron: "Apron bib", bag: "Bag", shoe: "Shoe", headband: "Headband", mask: "Face mask" });

	// ---------- collar trims ----------
	const X = (fn) => fn;
	const collars = {
		collar_point: X((el, u, h) => { const { w, x, y, c1, c2 } = h, leaf = (s) => `<path d="M0 ${r1(-y * 0.2)}L${r1(s * w * 0.05)} ${r1(y)}L${r1(s * w * 0.38)} ${r1(y * 0.9)}Q${r1(s * w * 0.5)} ${r1(y * 0.2)} ${r1(s * w * 0.26)} ${r1(-y)}Z" fill="${c1}" stroke="${c2}" stroke-linejoin="round"/>`; return `<path d="M${r1(x * 0.55)} ${r1(y)}Q0 ${r1(y * 1.35)} ${r1(-x * 0.55)} ${r1(y)}L${r1(-x * 0.5)} ${r1(y * 0.6)}Q0 ${r1(y * 0.9)} ${r1(x * 0.5)} ${r1(y * 0.6)}Z" fill="${c1}" stroke="${c2}"/>${leaf(-1)}${leaf(1)}`; }),
		collar_buttondown: X((el, u, h) => collars.collar_point(el, u, h) + h.btn(-h.w * 0.25, -h.y * 0.75, h.w * 0.035) + h.btn(h.w * 0.25, -h.y * 0.75, h.w * 0.035)),
		collar_spread: X((el, u, h) => { const { w, x, y, c1, c2 } = h, leaf = (s) => `<path d="M0 ${r1(-y * 0.1)}L${r1(s * w * 0.06)} ${r1(y)}L${r1(s * w * 0.48)} ${r1(y * 0.6)}Q${r1(s * w * 0.5)} ${r1(y * 0.2)} ${r1(s * w * 0.3)} ${r1(-y * 0.6)}Z" fill="${c1}" stroke="${c2}"/>`; return leaf(-1) + leaf(1); }),
		collar_polo: X((el, u, h) => { const { w, y, c1, c2 } = h, leaf = (s) => `<path d="M0 ${r1(-y * 0.1)}L${r1(s * w * 0.06)} ${r1(y)}L${r1(s * w * 0.44)} ${r1(y * 0.8)}Q${r1(s * w * 0.52)} ${r1(y * 0.1)} ${r1(s * w * 0.3)} ${r1(-y)}Z" fill="${c1}" stroke="${c2}"/><path d="M${r1(s * w * 0.08)} ${r1(y * 0.8)}L${r1(s * w * 0.4)} ${r1(y * 0.65)}" stroke="${c2}" stroke-width="1.6"/>`; return leaf(-1) + leaf(1) + `<rect x="${r1(-w * 0.06)}" y="${r1(-y * 0.1)}" width="${r1(w * 0.12)}" height="${r1(-y * 1.1)}" fill="${c1}" stroke="${c2}"/>` + h.btn(0, -y * 0.3, w * 0.03) + h.btn(0, -y * 0.75, w * 0.03); }),
		collar_mandarin: X((el, u, h) => { const { x, y, c1, c2 } = h; return `<path d="M${x} ${r1(y * 0.2)}Q0 ${r1(y * 1.3)} ${-x} ${r1(y * 0.2)}L${r1(-x * 0.98)} ${r1(-y)}Q${r1(-x * 0.3)} ${r1(-y * 0.6)} ${r1(-x * 0.05)} ${r1(-y * 0.2)}L${r1(x * 0.05)} ${r1(-y * 0.2)}Q${r1(x * 0.3)} ${r1(-y * 0.6)} ${r1(x * 0.98)} ${r1(-y)}Z" fill="${c1}" stroke="${c2}"/>` + h.st(`M${r1(x * 0.9)} ${r1(y * 0.05)}Q0 ${r1(y * 1.05)} ${r1(-x * 0.9)} ${r1(y * 0.05)}`); }),
		collar_peterpan: X((el, u, h) => { const { w, y, c1, c2 } = h, leaf = (s) => `<path d="M${r1(s * w * 0.02)} ${r1(y)}Q${r1(s * w * 0.5)} ${r1(y * 0.95)} ${r1(s * w * 0.48)} ${r1(y * 0.1)}Q${r1(s * w * 0.42)} ${r1(-y)} ${r1(s * w * 0.02)} ${r1(-y * 0.6)}Z" fill="${c1}" stroke="${c2}"/>`; return leaf(-1) + leaf(1) + h.st(`M${r1(-w * 0.04)} ${r1(-y * 0.45)}Q${r1(-w * 0.44)} ${r1(-y * 0.8)} ${r1(-w * 0.43)} ${r1(y * 0.1)}M${r1(w * 0.04)} ${r1(-y * 0.45)}Q${r1(w * 0.44)} ${r1(-y * 0.8)} ${r1(w * 0.43)} ${r1(y * 0.1)}`); }),
		collar_sailor: X((el, u, h) => { const { x, y, w, c1, c2 } = h, acc = el.accent || "#ffffff"; return `<path d="M${x} ${y}L0 ${-y}L${-x} ${y}L${r1(-x * 0.78)} ${y}L0 ${r1(-y * 0.55)}L${r1(x * 0.78)} ${y}Z" fill="${c1}" stroke="${c2}"/><path d="M${r1(x * 0.92)} ${r1(y * 0.94)}L0 ${r1(-y * 0.88)}L${r1(-x * 0.92)} ${r1(y * 0.94)}" fill="none" stroke="${acc}" stroke-width="${r1(w * 0.025)}"/><path d="M${r1(-w * 0.08)} ${r1(-y * 0.5)}L0 ${r1(-y * 0.2)}L${r1(w * 0.08)} ${r1(-y * 0.5)}" fill="${el.thread || "#c62828"}" stroke="${c2}"/>`; }),
		collar_lapel: X((el, u, h) => { const { w, y, c1, c2 } = h, lap = (s) => `<path d="M${r1(s * w * 0.12)} ${r1(y)}L${r1(s * w * 0.3)} ${r1(y * 0.55)}L${r1(s * w * 0.26)} ${r1(y * 0.42)}L${r1(s * w * 0.48)} ${r1(y * 0.1)}L${r1(s * w * 0.02)} ${r1(-y)}L${r1(s * w * 0.06)} ${r1(y)}Z" fill="${c1}" stroke="${c2}" stroke-linejoin="round"/>`; return lap(-1) + lap(1); }),
		collar_shawl: X((el, u, h) => { const { w, y, c1, c2 } = h, s0 = (s) => `<path d="M${r1(s * w * 0.1)} ${r1(y)}Q${r1(s * w * 0.6)} ${r1(y * 0.2)} ${r1(s * w * 0.04)} ${r1(-y)}L${r1(s * w * 0.02)} ${r1(-y * 0.3)}Q${r1(s * w * 0.32)} ${r1(y * 0.2)} ${r1(s * w * 0.02)} ${r1(-y * 0.9)}" fill="${c1}" stroke="${c2}"/>`; return s0(-1) + s0(1); }),
		collar_ruffle: X((el, u, h) => { const { w, x, y, c1, c2 } = h; let p = `M${x} ${r1(y * 0.2)}`; const n = 10; for (let i = 1; i <= n; i++) { const xx = x + (w * i) / n, yy = y * 0.2 + Math.sin((Math.PI * i) / n) * -y * 0.9; p += `Q${r1(xx - w / n / 2)} ${r1(yy + (i % 2 ? 6 : -6))} ${r1(xx)} ${r1(yy)}`; } return `<path d="${p}L${r1(-x * 0.7)} ${r1(y)}Q0 ${r1(y * 0.2)} ${r1(x * 0.7)} ${r1(y)}Z" fill="${c1}" stroke="${c2}"/>`; }),
		collar_rib_crew: X((el, u, h) => { const { x, y, c1, c2 } = h; return `<path d="M${x} ${r1(-y)}Q0 ${r1(y * 1.6)} ${-x} ${r1(-y)}L${r1(-x * 0.72)} ${r1(-y)}Q0 ${r1(y * 0.6)} ${r1(x * 0.72)} ${r1(-y)}Z" fill="${c1}" stroke="${c2}"/><path d="M${x} ${r1(-y)}Q0 ${r1(y * 1.6)} ${-x} ${r1(-y)}L${r1(-x * 0.72)} ${r1(-y)}Q0 ${r1(y * 0.6)} ${r1(x * 0.72)} ${r1(-y)}Z" fill="url(#tx${u}rib)" opacity=".4"/>`; }),
		collar_rib_v: X((el, u, h) => { const { x, y, c1, c2 } = h; return `<path d="M${x} ${-y}L0 ${y}L${-x} ${-y}L${r1(-x * 0.72)} ${-y}L0 ${r1(y * 0.55)}L${r1(x * 0.72)} ${-y}Z" fill="${c1}" stroke="${c2}"/><path d="M0 ${r1(y * 0.55)}L0 ${y}" stroke="${c2}"/>`; }),
		collar_pussybow: X((el, u, h) => { const { w, y, c1, c2 } = h; return `<path d="M0 ${r1(-y * 0.4)}Q${r1(-w * 0.45)} ${r1(-y)} ${r1(-w * 0.4)} ${r1(-y * 0.1)}Q${r1(-w * 0.3)} ${r1(y * 0.1)} 0 ${r1(-y * 0.4)}ZM0 ${r1(-y * 0.4)}Q${r1(w * 0.45)} ${r1(-y)} ${r1(w * 0.4)} ${r1(-y * 0.1)}Q${r1(w * 0.3)} ${r1(y * 0.1)} 0 ${r1(-y * 0.4)}Z" fill="${c1}" stroke="${c2}"/><path d="M${r1(-w * 0.04)} ${r1(-y * 0.3)}L${r1(-w * 0.18)} ${y}L${r1(-w * 0.08)} ${r1(y * 0.9)}L0 ${r1(-y * 0.2)}L${r1(w * 0.1)} ${r1(y * 0.95)}L${r1(w * 0.2)} ${r1(y * 0.85)}L${r1(w * 0.04)} ${r1(-y * 0.3)}Z" fill="${c1}" stroke="${c2}"/><ellipse cy="${r1(-y * 0.38)}" rx="${r1(w * 0.06)}" ry="${r1(-y * 0.16)}" fill="${c1}" stroke="${c2}"/>`; }),
		collar_fur: X((el, u, h) => { const { x, y, w, c1, c2 } = h; return `<path d="M${x} ${r1(-y)}Q0 ${r1(y * 1.4)} ${-x} ${r1(-y)}L${r1(-x * 0.62)} ${r1(-y)}Q0 ${r1(y * 0.3)} ${r1(x * 0.62)} ${r1(-y)}Z" fill="${c1}" stroke="${c2}" stroke-width="${r1(w * 0.03)}" stroke-dasharray="1 2.4" stroke-linecap="round"/><path d="M${x} ${r1(-y)}Q0 ${r1(y * 1.4)} ${-x} ${r1(-y)}L${r1(-x * 0.62)} ${r1(-y)}Q0 ${r1(y * 0.3)} ${r1(x * 0.62)} ${r1(-y)}Z" fill="url(#tx${u}wool)" opacity=".5"/>`; }),
		collar_hood: X((el, u, h) => { const { x, y, c1, c2 } = h; return `<path d="M${x} ${y}C${r1(x * 1.05)} ${r1(-y * 0.6)} ${r1(x * 0.5)} ${-y} 0 ${-y}C${r1(-x * 0.5)} ${-y} ${r1(-x * 1.05)} ${r1(-y * 0.6)} ${-x} ${y}L${r1(-x * 0.55)} ${y}C${r1(-x * 0.6)} ${r1(-y * 0.2)} ${r1(-x * 0.3)} ${r1(-y * 0.6)} 0 ${r1(-y * 0.6)}C${r1(x * 0.3)} ${r1(-y * 0.6)} ${r1(x * 0.6)} ${r1(-y * 0.2)} ${r1(x * 0.55)} ${y}Z" fill="${c1}" stroke="${c2}"/>`; }),
	};
	FSA.trimExtra = Object.assign(FSA.trimExtra || {}, collars);
	const CF = ["collar", "Collars", [["collar_point", "Point collar", 90, 50], ["collar_buttondown", "Button-down collar", 90, 50], ["collar_spread", "Spread collar", 100, 44], ["collar_polo", "Polo collar + placket", 96, 70], ["collar_mandarin", "Mandarin / band", 90, 30], ["collar_peterpan", "Peter Pan collar", 96, 46], ["collar_sailor", "Sailor collar", 110, 80], ["collar_lapel", "Notch lapels", 110, 120], ["collar_shawl", "Shawl collar", 100, 120], ["collar_ruffle", "Ruffle collar", 100, 40], ["collar_rib_crew", "Rib crew neckband", 90, 34], ["collar_rib_v", "Rib V-neckband", 80, 70], ["collar_pussybow", "Pussy-bow collar", 90, 80], ["collar_fur", "Fur collar", 110, 46], ["collar_hood", "Hood (flat)", 110, 100]]];
	FSA.TRIM_FAMILIES.unshift(CF);
	CF[2].forEach((t) => { FSA.TRIMS.push(t); FSA.TRIM[t[0]] = t; FSA.TRIM_FAMILY[t[0]] = "collar"; });

	// ---------- production callouts (notes) ----------
	FSA.elExtra = Object.assign(FSA.elExtra || {}, {
		note: (el) => {
			const S = el.w ? el.w / 120 : el.s || 1, r = 10 * S, lx = el.lx == null ? 70 : el.lx, ly = el.ly == null ? -40 : el.ly, col = el.fill || "#e11d48";
			const txt = String(el.text || "Note"), tw = Math.max(40, txt.length * 6.2 * S + 16);
			const bx = lx > 0 ? lx : lx - tw;
			return `<line x1="0" y1="0" x2="${r1(lx)}" y2="${r1(ly)}" stroke="${col}" stroke-width="1.4" stroke-dasharray="3 2"/><circle r="${r1(r * 0.45)}" fill="${col}"/><rect x="${r1(bx)}" y="${r1(ly - 11 * S)}" width="${r1(tw)}" height="${r1(22 * S)}" rx="${r1(6 * S)}" fill="#ffffff" stroke="${col}" stroke-width="1.4"/><circle cx="${r1(bx + 11 * S)}" cy="${r1(ly)}" r="${r1(8 * S)}" fill="${col}"/><text x="${r1(bx + 11 * S)}" y="${r1(ly + 0.5)}" text-anchor="middle" dominant-baseline="central" font-family="Montserrat,Arial" font-weight="800" font-size="${r1(9 * S)}" fill="#fff">${esc(el.n || "1")}</text><text x="${r1(bx + 23 * S)}" y="${r1(ly + 0.5)}" dominant-baseline="central" font-family="Montserrat,Arial" font-weight="600" font-size="${r1(9.5 * S)}" fill="#1f2937">${esc(txt)}</text>`;
		},
	});
	// tight thumbnails for accessories
	FSA.accBox = function (design, st) {
		const B = FSA.body(design.figure.type, design.figure.build), k = B.k, c = B.cx, t = st.gens[0][1].type;
		const sq = (cx, cy, s) => ({ x: r1(cx - s / 2), y: r1(cy - s / 2), w: r1(s), h: r1(s) });
		if (st.slot === "feet") return sq(c, B.flY - 30 * k, 140 * k);
		if (st.slot === "face" || st.slot === "headband") return sq(c, B.hCy, B.hRy * 2 + 50 * k);
		if (st.slot === "hands" || st.slot === "wrist") return sq(B.Wr.x + 6 * k, B.Wr.y + 10 * k, 90 * k);
		if (st.slot === "belt") return sq(c, B.waY + 28 * k, B.hiW * 2 + 50 * k);
		if (t === "bowtie") return sq(c, B.neckY + 14 * k, 90 * k);
		if (t === "tote") return sq(B.Hd.x, B.Hd.y + 20 * k, 150 * k);
		if (t === "crossbody") return sq(c + 40 * k, B.waY, 240 * k);
		if (t === "beltbag" || t === "backpack") return sq(c, B.apY + 40 * k, 250 * k);
		if (/tie|bandana|scarf|lanyard/.test(t)) return sq(c, B.apY + 20 * k, 200 * k);
		return null;
	};
	const thumb0 = FSA.thumbStyle;
	FSA.thumbStyle = function (styleId, figType, uid) {
		const st = FSA.STYLE[styleId];
		if (!st || !st.acc) return thumb0(styleId, figType, uid);
		const d = FSA.newDesign(figType || "men");
		d.bg = ""; d.figure.tone = "grey"; d.figure.head = true;
		d.pieces = [FSA.newPiece(styleId)];
		return FSA.svgString(d, [st.gens[0][1].type === "backpack" ? "back" : "front"], { uid: "t" + (uid || styleId), box: FSA.accBox(d, st) || FSA.cropBox(d, st.slot), transparent: true });
	};
})();

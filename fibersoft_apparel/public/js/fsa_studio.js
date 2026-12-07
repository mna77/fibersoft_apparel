/* Fibersoft Apparel Studio — editor core */
(function () {
	const FSA = window.FSA;
	const { esc, r1, clamp } = FSA.u;
	const I = (n, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"${extra || ""}>${(FSA_ASSETS.ui || {})[n] || ""}</svg>`;
	FSA.I = I;
	const svgURI = (s) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s).replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29");
	FSA.svgURI = svgURI;
	const __ = window.__ || ((s) => s);
	const METHODS = ["Screen print", "Embroidery", "DTF transfer", "DTG print", "Sublimation", "Heat transfer vinyl", "Puff print", "Chenille patch", "Woven patch", "Sewn trim", "Laser etch", "Foil print"];
	FSA.METHODS = METHODS;
	const PLACES = { chest: "Centre chest", leftChest: "Left chest", rightChest: "Right chest", full: "Full front", back: "Full back", yoke: "Upper back", sleeveR: "Left sleeve", sleeveL: "Right sleeve", thighR: "Left thigh", thighL: "Right thigh", hip: "Hip", backPocket: "Back pocket", bib: "Bib", cap: "Cap front", sock: "Sock" };
	FSA.PLACES = Object.assign(PLACES, FSA.PLACES || {});

	FSA.loadFonts = function () {
		if (FSA._fonts) return FSA._fonts;
		const all = (FSA_ASSETS.fonts || []).map((f) => {
			try { const ff = new FontFace(f.family, `url(${f.data})`, { weight: String(f.weight) }); return ff.load().then((x) => document.fonts.add(x)).catch(() => 0); } catch (e) { return 0; }
		});
		FSA._fonts = Promise.all(all);
		return FSA._fonts;
	};

	class Studio {
		constructor(wrapper) {
			this.wrapper = wrapper;
			this.d = FSA.newDesign((frappe.boot.fsa && frappe.boot.fsa.default_figure) || "men");
			this.d.figure.tone = (frappe.boot.fsa && frappe.boot.fsa.default_tone) || "white";
			this.view = "front";
			this.sel = null; this.selPiece = null;
			this.hist = []; this.fut = [];
			this.cam = { x: 300, y: 400, z: 1 };
			this.tab = "garments";
			this.bb = {};
			this.meta = { status: "Draft" };
			this.sizes = [];
			this.name = null;
			this.unit = (frappe.boot.fsa && frappe.boot.fsa.unit) || "cm";
			this.thumbs = {};
			this.recent = [];
			this.session = [];
			this.opt = { guides: false, grid: false, adapt: true };
			this.build();
			FSA.loadFonts().then(() => this.render());
		}
		// ---------- layout ----------
		build() {
			const root = (this.root = document.createElement("div"));
			root.className = "fsa-root";
			root.innerHTML = `
<div class="fsa-top">
	<div class="fsa-brand"><img src="${FSA_ASSETS.logo}" alt=""><div class="bt"><b>${__("Apparel Studio")}</b><small>Fibersoft ERP · v3</small></div></div>
	<div class="fsa-sep"></div>
	<input class="fsa-title" data-k="title" value="${esc(this.d.title)}" title="${__("Design name")}">
	<span class="fsa-badge" data-k="status"></span>
	<div class="fsa-sep"></div>
	<button class="fsa-btn ic ghost" data-act="undo" title="${__("Undo")} (Ctrl+Z)">${I("undo")}</button>
	<button class="fsa-btn ic ghost" data-act="redo" title="${__("Redo")} (Ctrl+Y)">${I("redo")}</button>
	<div class="fsa-sep"></div>
	<div class="fsa-seg" data-k="views"><button data-view="front" class="on">${__("Front")}</button><button data-view="back">${__("Back")}</button><button data-view="both">${__("Both")}</button></div>
	<div class="fsa-seg" data-k="modes" title="${__("Display mode")}">${FSA.MODES.map(([m, l]) => `<button data-mode="${m}" class="${m === "mannequin" ? "on" : ""}" title="${__(l)}">${__({ mannequin: "Mannequin", ghost: "Ghost", flat: "Flat", sketch: "Sketch" }[m])}</button>`).join("")}</div>
	<div class="fsa-grow"></div>
	<button class="fsa-btn fsa-cmdk" data-act="cmdk" title="${__("Search everything")} (Ctrl+K)">${I("search")}<span>${__("Search")}</span><kbd>Ctrl K</kbd></button>
	<button class="fsa-btn" data-act="colorways" title="${__("Colourways")}">${I("swatch")}<span data-k="cwname">${__("Main")}</span></button>
	<button class="fsa-btn" data-act="details" title="${__("Details")}">${I("list")}<span>${__("Details")}</span></button>
	<button class="fsa-btn" data-act="import" title="${__("Import")}">${I("import")}<span>${__("Import")}</span></button>
	<button class="fsa-btn" data-act="export" title="${__("Export")}">${I("export")}<span>${__("Export")}</span></button>
	<button class="fsa-btn" data-act="attach" title="${__("Attach to document")}">${I("clip")}<span>${__("Attach")}</span></button>
	<button class="fsa-btn pri" data-act="save">${I("save")}<span>${__("Save")}</span></button>
	<button class="fsa-btn ic ghost" data-act="shortcuts" title="${__("Keyboard shortcuts")} (?)">${I("kbd")}</button>
	<button class="fsa-btn ic ghost" data-act="more" title="${__("More")}">${I("more")}</button>
</div>
<div class="fsa-rail">${[["garments", "shirt", __("Garments")], ["templates", "tpl", __("Templates")], ["text", "type", __("Text")], ["graphics", "shape", __("Graphics")], ["trims", "trim", __("Trims")], ["colours", "palette", __("Colours")], ["uploads", "upload", __("Uploads")], ["figure", "user", __("Figure")], ["layers", "layers", __("Layers")], ["designs", "folder", __("Designs")]]
		.map(([k, ic, l]) => `<button data-tab="${k}" class="${k === this.tab ? "on" : ""}">${I(ic)}<span>${l}</span></button>`).join("")}</div>
<div class="fsa-left"><div class="hd"><span data-k="lefttitle"></span><button class="fsa-btn ic ghost sm x" data-act="closeleft" title="${__("Hide panel")}">${I("x")}</button></div><div class="fsa-scroll" data-k="left"></div></div>
<div class="fsa-canvas" data-k="canvas"><svg class="stage" xmlns="http://www.w3.org/2000/svg"></svg>
	<div class="fsa-toast" data-k="toast"></div>
	<div class="fsa-float" data-k="info"></div>
	<div class="fsa-zoombar"><button data-act="zout" title="${__("Zoom out")} (−)">${I("zout")}</button><span data-act="zfit" data-k="zoom" title="${__("Fit to screen")} (0)">100%</span><button data-act="zin" title="${__("Zoom in")} (+)">${I("zin")}</button><i></i><button data-act="zfit" title="${__("Fit")} (0)">${I("fit")}</button><button data-act="guides" title="${__("Print area guides")}">${I("target")}</button><button data-act="grid" title="${__("Grid")}">${I("grid")}</button></div>
	<div class="fsa-ctx" data-k="ctx"></div>
	<input type="file" data-k="file" accept="image/*,.svg" multiple style="display:none"><input type="file" data-k="fileimp" accept=".json,.fsad,image/*,.svg" multiple style="display:none">
</div>
<div class="fsa-right"><div class="hd" data-k="righttitle"></div><div class="fsa-scroll" data-k="right"></div></div>`;
			this.wrapper.appendChild(root);
			this.$ = (k) => root.querySelector(`[data-k="${k}"]`);
			this.svg = root.querySelector("svg.stage");
			this.canvas = this.$("canvas");
			this.bind();
			this.renderLeft();
			this.renderProps();
		}
		toast(msg, ms) {
			const t = this.$("toast");
			t.textContent = msg;
			t.classList.add("on");
			clearTimeout(this._tt);
			this._tt = setTimeout(() => t.classList.remove("on"), ms || 1800);
		}
		// ---------- state helpers ----------
		B() { return FSA.body(this.d.figure.type, this.d.figure.build); }
		views() { return this.view === "both" ? ["front", "back"] : [this.view]; }
		curView() { return this.sel ? this.sel.view : this.view === "both" ? "front" : this.view; }
		els(v) { return (this.d.views[v] = this.d.views[v] || []); }
		find(id) {
			for (const v of ["front", "back"]) { const a = this.els(v); const i = a.findIndex((e) => e.id === id); if (i >= 0) return { el: a[i], view: v, idx: i, arr: a }; }
			return null;
		}
		selEl() { return this.sel ? (this.find(this.sel.id) || {}).el : null; }
		piece(uid) { return this.d.pieces.find((p) => p.uid === uid); }
		snapshot() { return JSON.stringify(this.d); }
		push() {
			this.hist.push(this.snapshot());
			if (this.hist.length > 100) this.hist.shift();
			this.fut = [];
			this.dirty = true;
		}
		undo() { if (!this.hist.length) return; this.fut.push(this.snapshot()); this.d = JSON.parse(this.hist.pop()); this.afterLoad(true); }
		redo() { if (!this.fut.length) return; this.hist.push(this.snapshot()); this.d = JSON.parse(this.fut.pop()); this.afterLoad(true); }
		afterLoad(keepCam) {
			if (this.sel && !this.find(this.sel.id)) this.sel = null;
			if (this.selPiece && !this.piece(this.selPiece.uid)) this.selPiece = null;
			(this.d.fonts || []).forEach((f) => this.registerFont(f.family, f.data, true));
			this.$("title").value = this.d.title || "";
			this.render(!keepCam);
			this.renderLeft();
			this.renderProps();
			this.updateTop();
		}
		commit(full = true) {
			this.dirty = true;
			if (full) this.render(); else this.drawUI();
			this.renderProps();
			if (this.tab === "layers") this.renderLeft();
			this.autosave();
			this.updateTop();
		}
		autosave() {
			clearTimeout(this._as);
			this._as = setTimeout(() => { try { localStorage.setItem("fsa-draft", JSON.stringify({ d: this.d, name: this.name, meta: this.meta, sizes: this.sizes, t: Date.now() })); } catch (e) { /* storage full or blocked */ } }, 600);
		}
		updateTop() {
			const n = this.root.querySelector('[data-act="undo"]'), m = this.root.querySelector('[data-act="redo"]');
			n.disabled = !this.hist.length; m.disabled = !this.fut.length;
			this.root.querySelectorAll('[data-k="views"] button').forEach((b) => b.classList.toggle("on", b.dataset.view === this.view));
			this.root.querySelectorAll('[data-k="modes"] button').forEach((b) => b.classList.toggle("on", b.dataset.mode === (this.d.mode || "mannequin")));
			const st = this.$("status");
			st.textContent = (this.name ? this.name + " · " : "") + (this.meta.status || "Draft") + (this.dirty ? " •" : "");
			st.className = "fsa-badge" + (this.name ? " p" : "");
			this.$("cwname").textContent = (this.d.colorways[this.d.cw || 0] || {}).name || __("Main");
			this.root.querySelectorAll('[data-act="guides"]').forEach((b) => b.classList.toggle("on", this.opt.guides));
			this.root.querySelectorAll('[data-act="grid"]').forEach((b) => b.classList.toggle("on", this.opt.grid));
			this.canvas.classList.toggle("grid-on", this.opt.grid);
			this.renderInfo();
		}
		renderInfo() {
			const B = this.B(), els = this.views().reduce((a, v) => a + this.els(v).length, 0);
			const fig = FSA.FIGURES.find((f) => f.id === this.d.figure.type);
			this.$("info").innerHTML = `<span class="fsa-pill"><b>${__(fig ? fig.label : "")}</b> · ${this.d.pieces.length} ${__("garments")} · ${els} ${__("artwork")}</span><span class="fsa-pill">${__("Drag to pan · scroll to zoom · paste or drop images")}</span>`;
			const e = this.selEl();
			this.$("ctx").innerHTML = e ? [["dup", "copy", __("Duplicate")], ["bring", "bring", __("Bring forward")], ["send", "send", __("Send backward")], ["del", "trash", __("Delete")]]
				.map(([a, ic, t]) => `<button class="fsa-btn ic" data-act="${a}" title="${t}">${I(ic)}</button>`).join("") : "";
			void B;
		}
		// ---------- rendering ----------
		render(fit) {
			const views = this.views();
			const box = (this.box = FSA.cropBox(this.d));
			this.gap = 50;
			let defs = "", body = "";
			this.geo = {};
			views.forEach((v, i) => {
				const r = FSA.renderView(this.d, v, { uid: "s" + v[0], bg: false });
				this.geo[v] = r;
				defs += r.defs;
				const lbl = views.length > 1 ? `<text x="${r1(box.x + box.w / 2)}" y="${r1(box.y + 16)}" text-anchor="middle" font-size="${r1(11 * this.B().k + 3)}" font-weight="700" letter-spacing="2" fill="#9ca3af" font-family="Montserrat,Arial">${v === "front" ? __("FRONT") : __("BACK")}</text>` : "";
				const bgp = FSA.bgPaint(this.d.bg, "bd" + v[0]);
				defs += bgp.def;
				const board = `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="${r1(8 * this.B().k + 4)}" fill="${bgp.fill}" filter="url(#fsaBoard)" class="fsa-bg"/>`;
				body += `<g class="fsa-view" data-view="${v}" transform="translate(${r1(i * (box.w + this.gap))} 0)">${board}${r.body}${lbl}<g class="fsa-guides"></g><g class="fsa-ui"></g></g>`;
			});
			this.svg.innerHTML = `<defs><filter id="fsaBoard" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="3" stdDeviation="6" flood-color="#1f2937" flood-opacity=".08"/></filter>${defs}</defs>${body}`;
			if (fit || !this._camInit) { this.fit(); this._camInit = true; } else this.applyCam();
			this.measure();
			this.drawGuides();
			this.drawUI();
			this.renderInfo();
		}
		renderSoon() { if (this._raf) return; this._raf = requestAnimationFrame(() => { this._raf = 0; this.render(); }); }
		measure() {
			this.svg.querySelectorAll(".fsa-view").forEach((g) => {
				const v = g.dataset.view;
				g.querySelectorAll(".fsa-el").forEach((n) => {
					try { const b = n.querySelector(".fsa-elc").getBBox(); this.bb[n.dataset.id] = { x: b.x, y: b.y, w: b.width, h: b.height, view: v }; } catch (e) { /* hidden */ }
				});
			});
		}
		fullW() { const n = this.views().length; return this.box.w * n + this.gap * (n - 1); }
		fit() { const W = this.fullW(); this.cam = { x: this.box.x + W / 2, y: this.box.y + this.box.h / 2, z: 1 }; this.applyCam(); }
		applyCam() {
			const cw = this.svg.clientWidth || 800, ch = this.svg.clientHeight || 600;
			const W = this.fullW() * 1.06, H = this.box.h * 1.06;
			let vw = W / this.cam.z, vh = H / this.cam.z;
			if (vw / vh < cw / ch) vw = (vh * cw) / ch; else vh = (vw * ch) / cw;
			this.vb = { x: this.cam.x - vw / 2, y: this.cam.y - vh / 2, w: vw, h: vh };
			this.px = vw / cw;
			this.svg.setAttribute("viewBox", `${r1(this.vb.x)} ${r1(this.vb.y)} ${r1(vw)} ${r1(vh)}`);
			this.$("zoom").textContent = Math.round(this.cam.z * 100) + "%";
			if (this._camInit) this.drawUI();
		}
		zoomAt(f, cx, cy) {
			const rect = this.svg.getBoundingClientRect();
			const sx = cx == null ? 0.5 : (cx - rect.left) / rect.width, sy = cy == null ? 0.5 : (cy - rect.top) / rect.height;
			const px = this.vb.x + sx * this.vb.w, py = this.vb.y + sy * this.vb.h;
			this.cam.z = clamp(this.cam.z * f, 0.2, 10);
			this.applyCam();
			this.cam.x += px - (this.vb.x + sx * this.vb.w);
			this.cam.y += py - (this.vb.y + sy * this.vb.h);
			this.applyCam();
		}
		viewG(v) { return this.svg.querySelector(`.fsa-view[data-view="${v}"]`); }
		loc(e, v) {
			const g = this.viewG(v) || this.svg;
			const m = g.getScreenCTM();
			if (!m) return { x: 0, y: 0 };
			const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
			return { x: p.x, y: p.y };
		}
		viewAtEvent(e) {
			const vs = this.views();
			if (vs.length === 1) return vs[0];
			const p = this.loc(e, "front");
			return p.x > this.box.x + this.box.w + this.gap / 2 ? "back" : "front";
		}
		drawGuides() {
			this.svg.querySelectorAll(".fsa-guides").forEach((g) => (g.innerHTML = ""));
			if (!this.opt.guides) return;
			const B = this.B(), cm = B.pxPerCm;
			const areas = { front: [["full", 28, 36, __("Front print 28×36 cm")], ["leftChest", 10, 10, __("Left chest 10×10")], ["sleeveR", 8, 8, __("Sleeve 8×8")], ["thighR", 10, 14, __("Thigh 10×14")], ["cap", 10, 5, __("Cap 10×5")]], back: [["back", 30, 40, __("Back print 30×40 cm")], ["yoke", 26, 7, __("Neck / yoke 26×7")], ["backPocket", 8, 8, ""]] };
			this.views().forEach((v) => {
				const g = this.viewG(v).querySelector(".fsa-guides"), an = (this.geo[v] || {}).anchors || {};
				let s = "";
				(areas[v] || []).forEach(([k, w, h, l]) => {
					const a = an[k];
					if (!a) return;
					const W = w * cm, H = h * cm, y = k === "full" || k === "back" ? a.y - H * 0.42 : a.y - H / 2;
					s += `<rect x="${r1(a.x - W / 2)}" y="${r1(y)}" width="${r1(W)}" height="${r1(H)}" fill="rgba(109,40,217,.04)" stroke="#8b5cf6" stroke-dasharray="4 3" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
					if (l) s += `<text x="${r1(a.x)}" y="${r1(y - 3 * B.k)}" text-anchor="middle" font-size="${r1(7 * B.k + 2)}" fill="#7c3aed" font-family="Montserrat,Arial" font-weight="700" pointer-events="none">${esc(l)}</text>`;
				});
				s += `<line x1="${B.cx}" y1="${r1(B.top - 30)}" x2="${B.cx}" y2="${r1(B.flY + 10)}" stroke="#a78bfa" stroke-dasharray="2 4" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
				g.innerHTML = s;
			});
		}
		drawUI(guide) {
			this.svg.querySelectorAll(".fsa-ui").forEach((g) => (g.innerHTML = ""));
			const px = this.px || 1;
			// selected garment piece outline
			if (this.selPiece && !this.sel) {
				this.views().forEach((v) => {
					const g = this.viewG(v);
					if (!g) return;
					const paths = Array.from(g.querySelectorAll(`.fsa-part[data-piece="${this.selPiece.uid}"]`)).filter((p) => !this.selPiece.part || p.dataset.part === this.selPiece.part);
					g.querySelector(".fsa-ui").innerHTML = paths.map((p) => `<path d="${p.getAttribute("d")}" fill="none" stroke="#7c3aed" stroke-width="1.6" stroke-dasharray="5 3" vector-effect="non-scaling-stroke" pointer-events="none"/>`).join("");
				});
			}
			if (guide) {
				const g = this.viewG(guide.view);
				if (g) g.querySelector(".fsa-ui").innerHTML += guide.lines.map((l) => `<line x1="${r1(l[0])}" y1="${r1(l[1])}" x2="${r1(l[2])}" y2="${r1(l[3])}" stroke="#ec4899" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`).join("");
			}
			const el = this.selEl();
			if (!el) return;
			const v = this.sel.view, g = this.viewG(v);
			if (!g) return;
			const node = g.querySelector(`.fsa-el[data-id="${CSS.escape(el.id)}"]`);
			const b = this.bb[el.id];
			if (!node || !b) return;
			const hs = 9 * px, pad = 3 * px;
			const x = b.x - pad, y = b.y - pad, w = b.w + pad * 2, h = b.h + pad * 2;
			const sx = el.fx ? -1 : 1, sy = el.fy ? -1 : 1;
			const tr = `translate(${r1(el.x)} ${r1(el.y)})${el.rot ? ` rotate(${r1(el.rot)})` : ""}`;
			const H = (cx, cy, k, cur) => `<rect data-h="${k}" x="${cx - hs / 2}" y="${cy - hs / 2}" width="${hs}" height="${hs}" rx="${hs * 0.25}" fill="#fff" stroke="#7c3aed" stroke-width="1.4" vector-effect="non-scaling-stroke" style="cursor:${cur}"/>`;
			const X = (v) => v * sx, Y = (v) => v * sy;
			const lock = el.locked;
			const cmW = (b.w / this.B().pxPerCm), cmH = (b.h / this.B().pxPerCm);
			const u = this.unit === "inch" ? 2.54 : 1;
			const label = `${r1(cmW / u)} × ${r1(cmH / u)} ${this.unit === "inch" ? "in" : "cm"}`;
			let s = `<g transform="${tr}"><rect x="${Math.min(X(x), X(x + w))}" y="${Math.min(Y(y), Y(y + h))}" width="${w}" height="${h}" fill="none" stroke="#7c3aed" stroke-width="1.4" vector-effect="non-scaling-stroke" pointer-events="none"${lock ? ' stroke-dasharray="4 3"' : ""}/>`;
			if (!lock) {
				s += H(X(x), Y(y), "nw", "nwse-resize") + H(X(x + w), Y(y), "ne", "nesw-resize") + H(X(x), Y(y + h), "sw", "nesw-resize") + H(X(x + w), Y(y + h), "se", "nwse-resize");
				if (el.type !== "text") s += H(X(x + w), Y(y + h / 2), "e", "ew-resize") + H(X(x), Y(y + h / 2), "w", "ew-resize") + H(X(x + w / 2), Y(y), "n", "ns-resize") + H(X(x + w / 2), Y(y + h), "s", "ns-resize");
				const ry = Math.min(Y(y), Y(y + h)) - 26 * px;
				s += `<line x1="${X(x + w / 2)}" y1="${Math.min(Y(y), Y(y + h))}" x2="${X(x + w / 2)}" y2="${ry}" stroke="#7c3aed" stroke-width="1.2" vector-effect="non-scaling-stroke" pointer-events="none"/><circle data-h="rot" cx="${X(x + w / 2)}" cy="${ry}" r="${hs * 0.62}" fill="#7c3aed" stroke="#fff" stroke-width="1.5" vector-effect="non-scaling-stroke" style="cursor:grab"/>`;
			}
			s += `</g><g transform="translate(${r1(el.x)} ${r1(el.y + Math.max(b.h, b.w) / 2 + 16 * px)})" pointer-events="none"><rect x="${-34 * px}" y="${-9 * px}" width="${68 * px}" height="${18 * px}" rx="${9 * px}" fill="#7c3aed"/><text text-anchor="middle" dominant-baseline="central" font-size="${10.5 * px}" fill="#fff" font-family="Montserrat,Arial" font-weight="700">${label}</text></g>`;
			g.querySelector(".fsa-ui").innerHTML += s;
		}
		quickTransform(el) {
			const n = this.svg.querySelector(`.fsa-el[data-id="${CSS.escape(el.id)}"]`);
			if (n) n.setAttribute("transform", `translate(${r1(el.x)} ${r1(el.y)})${el.rot ? ` rotate(${r1(el.rot)})` : ""}${el.fx || el.fy ? ` scale(${el.fx ? -1 : 1} ${el.fy ? -1 : 1})` : ""}`);
		}
		// ---------- interaction ----------
		bind() {
			const root = this.root;
			root.addEventListener("click", (e) => {
				const a = e.target.closest("[data-act]");
				if (a && root.contains(a) && !a.closest(".fsa-scroll")) { this.act(a.dataset.act, a, e); return; }
				const t = e.target.closest("[data-tab]");
				if (t) { this.setTab(t.dataset.tab, true); return; }
				const vb = e.target.closest("[data-view]");
				if (vb && vb.tagName === "BUTTON") { this.setView(vb.dataset.view); return; }
				const mb = e.target.closest("[data-mode]");
				if (mb && mb.tagName === "BUTTON" && mb.closest('[data-k="modes"]')) this.setMode(mb.dataset.mode);
			});
			this.$("title").addEventListener("change", (e) => { this.push(); this.d.title = e.target.value.trim() || __("Untitled design"); this.commit(false); });
			const sv = this.svg;
			sv.addEventListener("pointerdown", (e) => this.down(e));
			window.addEventListener("pointermove", (this._mv = (e) => this.move(e)));
			window.addEventListener("pointerup", (this._up = (e) => this.up(e)));
			sv.addEventListener("wheel", (e) => { e.preventDefault(); const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)); this.zoomAt(f, e.clientX, e.clientY); }, { passive: false });
			sv.addEventListener("dblclick", (e) => {
				const n = e.target.closest(".fsa-el");
				if (n) { const f = this.find(n.dataset.id); if (f && f.el.type === "text") { const ta = this.root.querySelector('[data-k="right"] textarea'); if (ta) { ta.focus(); ta.select(); } } }
				else if (!e.target.closest(".fsa-part")) this.act("zfit");
			});
			new ResizeObserver(() => this._camInit && this.applyCam()).observe(this.canvas);
			window.addEventListener("keydown", (this._kd = (e) => this.key(e)), true);
			window.addEventListener("keyup", (this._ku = (e) => { if (e.code === "Space") { this.space = false; this.canvas.classList.remove("space"); } }));
			document.addEventListener("paste", (this._ps = (e) => this.paste(e)));
			// file inputs
			this.$("file").addEventListener("change", (e) => { Array.from(e.target.files).forEach((f) => this.addImageFile(f)); e.target.value = ""; });
			this.$("fileimp").addEventListener("change", (e) => { Array.from(e.target.files).forEach((f) => this.importFile(f)); e.target.value = ""; });
			// drag & drop
			const cv = this.canvas;
			cv.addEventListener("dragover", (e) => { e.preventDefault(); cv.classList.add("drop"); });
			cv.addEventListener("dragleave", (e) => { if (e.target === cv || e.target === sv) cv.classList.remove("drop"); });
			cv.addEventListener("drop", (e) => {
				e.preventDefault();
				cv.classList.remove("drop");
				const v = this.viewAtEvent(e), p = this.loc(e, v);
				const data = e.dataTransfer.getData("text/fsa");
				if (data) { this.dropItem(JSON.parse(data), v, p); return; }
				const files = Array.from(e.dataTransfer.files || []);
				files.forEach((f, i) => {
					if (/json|fsad/.test(f.name)) this.importFile(f);
					else if (f.type.startsWith("image/") || /\.svg$/i.test(f.name)) this.addImageFile(f, { view: v, x: p.x + i * 12, y: p.y + i * 12 });
				});
			});
		}
		isTyping(e) { const t = e.target; return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable); }
		active() { return this.root.isConnected && this.root.offsetParent !== null && !document.querySelector(".modal.show") && !document.querySelector(".fsa-cmd-bg"); }
		key(e) {
			if (!this.active() || this.isTyping(e)) return;
			const c = e.ctrlKey || e.metaKey, k = e.key;
			const el = this.selEl();
			if (e.code === "Space") { this.space = true; this.canvas.classList.add("space"); e.preventDefault(); return; }
			if (c && k.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? this.redo() : this.undo(); return; }
			if (c && k.toLowerCase() === "y") { e.preventDefault(); this.redo(); return; }
			if (c && k.toLowerCase() === "s") { e.preventDefault(); e.stopPropagation(); this.save(); return; }
			if (c && k.toLowerCase() === "k") { e.preventDefault(); e.stopPropagation(); this.commandPalette(); return; }
			if (k === "?" || (e.shiftKey && e.code === "Slash")) { e.preventDefault(); e.stopPropagation(); if (!document.querySelector(".fsa-keys")) this.shortcuts(); return; }
			if (!c && !e.altKey && "1234".includes(k) && k.length === 1) { this.setMode(FSA.MODES[+k - 1][0]); return; }
			if (!c && k.toLowerCase() === "f" && !el) { this.setView("front"); return; }
			if (!c && k.toLowerCase() === "b" && !el) { this.setView("back"); return; }
			if (!c && k.toLowerCase() === "g") { this.act("grid"); return; }
			if (!c && k.toLowerCase() === "t") { this.addEl(this.makeItem({ kind: "text", el: FSA.TEXT_STYLES[1].el })); return; }
			if (c && k.toLowerCase() === "d") { e.preventDefault(); this.act("dup"); return; }
			if (c && k.toLowerCase() === "c" && el) { this.clip = JSON.parse(JSON.stringify(el)); return; }
			if (c && k.toLowerCase() === "v" && this.clip) { e.preventDefault(); this._pasteInternal = true; const n = Object.assign({}, this.clip, { id: FSA.uid("e"), x: this.clip.x + 10, y: this.clip.y + 10 }); this.addEl(n, this.curView()); this.clip = n; return; }
			if (k === "Delete" || k === "Backspace") { if (el) { e.preventDefault(); this.act("del"); } return; }
			if (k === "Escape") { this.sel = null; this.selPiece = null; this.drawUI(); this.renderProps(); return; }
			if (k === "+" || k === "=") { this.zoomAt(1.2); return; }
			if (k === "-" || k === "_") { this.zoomAt(1 / 1.2); return; }
			if (k === "0") { this.fit(); return; }
			if (k === "]" && el) { this.act(c ? "front" : "bring"); return; }
			if (k === "[" && el) { this.act(c ? "back" : "send"); return; }
			if (k.startsWith("Arrow") && el && !el.locked) {
				e.preventDefault();
				if (!this._nudging) { this.push(); this._nudging = true; }
				const s = (e.shiftKey ? 10 : 1) * (this.px || 1);
				if (k === "ArrowLeft") el.x -= s; if (k === "ArrowRight") el.x += s; if (k === "ArrowUp") el.y -= s; if (k === "ArrowDown") el.y += s;
				this.quickTransform(el); this.drawUI();
				clearTimeout(this._nt); this._nt = setTimeout(() => { this._nudging = false; this.commit(); }, 400);
			}
		}
		down(e) {
			if (e.button === 2) return;
			const t = e.target, v = (t.closest(".fsa-view") || {}).dataset ? (t.closest(".fsa-view") || {}).dataset.view || this.viewAtEvent(e) : this.viewAtEvent(e);
			const p = this.loc(e, v);
			if (e.button === 1 || this.space) return this.startPan(e);
			const h = t.closest("[data-h]");
			const el = this.selEl();
			if (h && el) {
				const b = this.bb[el.id];
				this.drag = { type: h.dataset.h === "rot" ? "rot" : "resize", h: h.dataset.h, view: this.sel.view, el0: JSON.parse(JSON.stringify(el)), b0: Object.assign({}, b), p0: p, moved: false };
				this.svg.setPointerCapture(e.pointerId);
				return;
			}
			const n = t.closest(".fsa-el");
			if (n) {
				const f = this.find(n.dataset.id);
				if (f) {
					this.sel = { view: f.view, id: f.el.id };
					this.selPiece = null;
					this.drawUI();
					this.renderProps();
					this.renderInfo();
					if (this.tab === "layers") this.renderLeft();
					if (!f.el.locked) { this.drag = { type: "move", view: f.view, el0: { x: f.el.x, y: f.el.y }, p0: p, moved: false, alt: e.altKey }; this.svg.setPointerCapture(e.pointerId); }
					return;
				}
			}
			const part = t.closest(".fsa-part");
			if (part) {
				this.sel = null;
				this.selPiece = { uid: part.dataset.piece, part: part.dataset.part };
				this.drawUI(); this.renderProps(); this.renderInfo();
				if (this.tab === "layers") this.renderLeft();
				this.startPan(e, true);
				return;
			}
			if (this.sel || this.selPiece) { this.sel = null; this.selPiece = null; this.drawUI(); this.renderProps(); this.renderInfo(); if (this.tab === "layers") this.renderLeft(); }
			this.startPan(e);
		}
		startPan(e, soft) {
			this.drag = { type: "pan", sx: e.clientX, sy: e.clientY, cx: this.cam.x, cy: this.cam.y, soft, moved: false };
			this.svg.setPointerCapture(e.pointerId);
		}
		move(e) {
			const D = this.drag;
			if (!D) return;
			if (D.type === "pan") {
				const dx = e.clientX - D.sx, dy = e.clientY - D.sy;
				if (Math.abs(dx) + Math.abs(dy) > 3) { D.moved = true; this.canvas.classList.add("panning"); }
				if (!D.moved) return;
				this.cam.x = D.cx - dx * this.px; this.cam.y = D.cy - dy * this.px;
				this.applyCam();
				return;
			}
			const el = this.selEl();
			if (!el) return;
			const p = this.loc(e, D.view);
			if (!D.moved) { if (Math.hypot(p.x - D.p0.x, p.y - D.p0.y) < 2 * this.px) return; this.push(); D.moved = true; }
			if (D.type === "move") {
				let nx = D.el0.x + p.x - D.p0.x, ny = D.el0.y + p.y - D.p0.y;
				const lines = [], tol = 6 * this.px, B = this.B();
				if (!e.altKey) {
					if (Math.abs(nx - B.cx) < tol) { nx = B.cx; lines.push([B.cx, B.top - 40, B.cx, B.flY + 10]); }
					const an = (this.geo[D.view] || {}).anchors || {};
					for (const k in an) {
						const a = an[k];
						if (!a) continue;
						if (Math.abs(ny - a.y) < tol && Math.abs(nx - a.x) < 80 * B.k) { ny = a.y; lines.push([a.x - 60 * B.k, a.y, a.x + 60 * B.k, a.y]); break; }
					}
				}
				el.x = nx; el.y = ny;
				this.quickTransform(el);
				this.drawUI({ view: D.view, lines });
			} else if (D.type === "rot") {
				let a = (Math.atan2(p.y - el.y, p.x - el.x) * 180) / Math.PI + 90;
				if (e.shiftKey) a = Math.round(a / 15) * 15;
				else { const s = Math.round(a / 45) * 45; if (Math.abs(a - s) < 4) a = s; }
				el.rot = ((Math.round(a * 10) / 10) + 360) % 360;
				if (el.rot > 180) el.rot -= 360;
				this.quickTransform(el);
				this.drawUI();
			} else if (D.type === "resize") {
				const r = -((el.rot || 0) * Math.PI) / 180, dx = p.x - el.x, dy = p.y - el.y;
				const lx = Math.abs(dx * Math.cos(r) - dy * Math.sin(r)), ly = Math.abs(dx * Math.sin(r) + dy * Math.cos(r));
				const b0 = D.b0, e0 = D.el0, hh = D.h;
				const keep = el.type === "text" || ((el.type === "image" || el.type === "icon") ? !e.shiftKey : e.shiftKey);
				let sxx = 1, syy = 1;
				if (hh === "e" || hh === "w") sxx = Math.max(0.05, lx / (b0.w / 2));
				else if (hh === "n" || hh === "s") syy = Math.max(0.05, ly / (b0.h / 2));
				else { const s = Math.max(0.05, Math.max(lx / (b0.w / 2), ly / (b0.h / 2))); sxx = keep ? s : Math.max(0.05, lx / (b0.w / 2)); syy = keep ? s : Math.max(0.05, ly / (b0.h / 2)); }
				if (el.type === "text") { el.size = Math.max(3, r1(e0.size * Math.max(sxx, syy))); if (e0.sw) el.sw = r1(e0.sw * Math.max(sxx, syy)); }
				else { el.w = Math.max(2, e0.w * sxx); el.h = Math.max(2, e0.h * syy); }
				this.renderSoon();
			}
		}
		up(e) {
			const D = this.drag;
			if (!D) return;
			this.drag = null;
			this.canvas.classList.remove("panning");
			try { this.svg.releasePointerCapture(e.pointerId); } catch (x) { /* not captured */ }
			if (D.type === "pan") { if (!D.moved && !D.soft) { /* click on empty */ } return; }
			if (D.moved) this.commit();
		}
		setView(v) {
			this.view = v;
			if (this.sel && v !== "both" && this.sel.view !== v) this.sel = null;
			this.render(true);
			this.renderProps();
			this.updateTop();
			if (this.tab === "layers") this.renderLeft();
		}
		setTab(t, toggle) {
			if (toggle && this.tab === t && !this.root.classList.contains("no-left")) { this.root.classList.add("no-left"); this.root.querySelectorAll(".fsa-rail button").forEach((b) => b.classList.remove("on")); setTimeout(() => this.applyCam(), 30); return; }
			this.tab = t;
			this.root.classList.remove("no-left");
			this.root.querySelectorAll(".fsa-rail button").forEach((b) => b.classList.toggle("on", b.dataset.tab === t));
			this.renderLeft();
			setTimeout(() => this.applyCam(), 30);
		}
		// ---------- element operations ----------
		defaultPos(view, kind) {
			const an = (this.geo[view] || FSA.renderView(this.d, view, { uid: "dp" })).anchors || {};
			const a = (kind === "small" ? an.leftChest : null) || (view === "back" ? an.back : an.full || an.chest) || an.hip || an.cap || an.sock || an.bib || { x: 300, y: 300 };
			return { x: a.x, y: a.y };
		}
		addEl(el, view, at) {
			view = view || this.curView();
			this.push();
			el.id = el.id || FSA.uid("e");
			if (el.x == null || at) { const p = at || this.defaultPos(view); el.x = p.x; el.y = p.y; }
			if (!el.method) el.method = el.type === "trim" ? "Sewn trim" : el.effect === "embroidery" ? "Embroidery" : "Screen print";
			this.els(view).push(el);
			this.sel = { view, id: el.id };
			this.selPiece = null;
			if (this.view !== "both" && this.view !== view) this.view = view;
			this.commit();
			return el;
		}
		dropItem(item, view, p) {
			if (item.kind === "style") { this.addStyle(item.id); return; }
			const el = this.makeItem(item);
			if (el) this.addEl(el, view, p);
		}
		makeItem(item) {
			const k = this.B().k;
			if (item.kind === "icon") return { type: "icon", icon: item.id, w: 70 * k, h: 70 * k, fill: this.garmentDark() ? "#ffffff" : "#111111", sw: 2 };
			if (item.kind === "shape") return { type: "shape", shape: item.id, w: (item.id === "line" ? 120 : item.id === "banner" ? 150 : 80) * k, h: (item.id === "line" ? 2 : item.id === "banner" ? 44 : 80) * k, fill: "#6d28d9", sw: item.id === "line" ? 4 : 0 };
			if (item.kind === "trim" && /^pocket/.test(item.id)) {
				const t = FSA.TRIM[item.id], top = this.d.pieces.filter((p) => ["top", "outer", "full", "overall"].includes(FSA.STYLE[p.style].slot)).pop();
				return { type: "trim", trim: item.id, w: t[2] * k, h: t[3] * k, fill: top ? FSA.base(FSA.colorOf(top, "body")) : "#d8d2c4", method: "Sewn trim" };
			}
			if (item.kind === "trim") { const t = FSA.TRIM[item.id]; return { type: "trim", trim: item.id, w: t[2] * k, h: t[3] * k, fill: /^(patch|label)/.test(item.id) ? "#ffffff" : /^pocket/.test(item.id) ? "#d8d2c4" : "#2f3338", accent: /^(patch|label)/.test(item.id) ? "#1b2a4a" : "" }; }
			if (item.kind === "text") { const el = Object.assign({ type: "text" }, JSON.parse(JSON.stringify(item.el)), { size: (item.el.size || 30) * k, sw: item.el.sw ? item.el.sw * k : 0 }); if (el.fill === "#111111" && this.garmentDark()) el.fill = "#ffffff"; return el; }
			if (item.kind === "image") return { type: "image", src: item.src, w: item.w, h: item.h, name: item.name };
			return null;
		}
		garmentDark(view) {
			const tp = this.d.pieces.filter((p) => ["top", "outer", "full", "overall"].includes((FSA.STYLE[p.style] || {}).slot)).pop() || this.d.pieces[0];
			if (!tp || this.d.mode === "sketch") return false;
			return FSA.c.lum(FSA.base(FSA.colorOf(tp, "body"))) < 0.45;
		}
		setMode(m) {
			if ((this.d.mode || "mannequin") === m) return;
			this.push();
			this.d.mode = m === "mannequin" ? undefined : m;
			this.commit();
			this.toast(__((FSA.MODES.find((x) => x[0] === m) || [0, m])[1]) + " " + __("mode"));
		}
		addStyle(id) {
			this.push();
			const p = FSA.addPiece(this.d, id);
			this.selPiece = { uid: p.uid };
			this.sel = null;
			this.commit();
			this.renderLeft();
			this.toast(__("Added") + ": " + __(FSA.STYLE[id].label));
			this.recentPush && this.recentPush("style", id);
		}
		act(a, btn, e) {
			const el = this.selEl(), f = el && this.find(el.id);
			switch (a) {
				case "undo": return this.undo();
				case "redo": return this.redo();
				case "zin": return this.zoomAt(1.25);
				case "zout": return this.zoomAt(0.8);
				case "zfit": return this.fit();
				case "guides": this.opt.guides = !this.opt.guides; this.drawGuides(); return this.updateTop();
				case "grid": this.opt.grid = !this.opt.grid; return this.updateTop();
				case "closeleft": this.root.classList.add("no-left"); this.root.querySelectorAll(".fsa-rail button").forEach((b) => b.classList.remove("on")); return setTimeout(() => this.applyCam(), 30);
				case "save": return this.save();
				case "export": return this.exportDialog();
				case "import": return this.importMenu(btn);
				case "attach": return this.attachDialog();
				case "details": return this.detailsDialog();
				case "colorways": return this.colorwayMenu(btn);
				case "more": return this.moreMenu(btn);
				case "shortcuts": return this.shortcuts();
				case "cmdk": return this.commandPalette();
				case "dup": if (!el) return; return this.addEl(Object.assign(JSON.parse(JSON.stringify(el)), { id: FSA.uid("e"), x: el.x + 12 * this.B().k, y: el.y + 12 * this.B().k }), f.view);
				case "del": if (!el) return; this.push(); f.arr.splice(f.idx, 1); this.sel = null; return this.commit();
				case "bring": if (!el || f.idx >= f.arr.length - 1) return; this.push(); f.arr.splice(f.idx, 1); f.arr.splice(f.idx + 1, 0, el); return this.commit();
				case "send": if (!el || f.idx <= 0) return; this.push(); f.arr.splice(f.idx, 1); f.arr.splice(f.idx - 1, 0, el); return this.commit();
				case "front": if (!el) return; this.push(); f.arr.splice(f.idx, 1); f.arr.push(el); return this.commit();
				case "back": if (!el) return; this.push(); f.arr.splice(f.idx, 1); f.arr.unshift(el); return this.commit();
			}
		}
		// ---------- images ----------
		readFile(f) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); }); }
		loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
		async prepImage(data, max) {
			const img = await this.loadImg(data);
			let w = img.naturalWidth || 400, h = img.naturalHeight || 400;
			if (/^data:image\/svg/.test(data)) return { data, w, h };
			max = max || 2400;
			if (Math.max(w, h) > max) {
				const s = max / Math.max(w, h), cv = document.createElement("canvas");
				cv.width = Math.round(w * s); cv.height = Math.round(h * s);
				cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
				w = cv.width; h = cv.height;
				data = cv.toDataURL(/png|gif|webp/.test(data.slice(0, 30)) ? "image/png" : "image/jpeg", 0.92);
			}
			return { data, w, h };
		}
		fitSize(w, h, target) { const k = this.B().k, t = (target || 130) * k, s = t / Math.max(w, h); return { w: w * s, h: h * s }; }
		async addImageFile(file, at) {
			if (file.size > 15 * 1024 * 1024) { frappe.msgprint(__("That image is larger than 15 MB.")); return; }
			const raw = await this.readFile(file);
			const p = await this.prepImage(raw);
			const sz = this.fitSize(p.w, p.h);
			const el = this.addEl({ type: "image", src: p.data, w: sz.w, h: sz.h, name: file.name, ratio: true }, at ? at.view : null, at);
			this.uploadAndSwap(el.id, p.data, file.name, p.w, p.h);
		}
		async addImageURL(src, name, at, natural) {
			let w = natural && natural.w, h = natural && natural.h;
			if (!w) { try { const i = await this.loadImg(src); w = i.naturalWidth; h = i.naturalHeight; } catch (e) { w = h = 300; } }
			const sz = this.fitSize(w || 300, h || 300);
			return this.addEl({ type: "image", src, w: sz.w, h: sz.h, name, ratio: true }, at ? at.view : null, at);
		}
		uploadAndSwap(id, data, name, w, h) {
			frappe.call({ method: "fibersoft_apparel.api.upload_asset", args: { data_url: data, filename: name || "artwork.png", category: "Logo", customer: this.meta.customer || null, width: w, height: h }, freeze: false })
				.then((r) => {
					const m = r.message;
					if (!m) return;
					const f = this.find(id);
					if (f && f.el.src === data) f.el.src = m.file_url;
					this.session.unshift({ file: m.file_url, name: m.asset_name });
					this.hist.forEach((s, i) => { if (s.includes(data.slice(0, 200))) this.hist[i] = s.split(data).join(m.file_url); });
					this.render();
					if (this.tab === "uploads") this.renderLeft();
				}).catch(() => { /* keep embedded copy */ });
		}
		paste(e) {
			if (!this.active() || this.isTyping(e)) return;
			const items = Array.from((e.clipboardData || {}).items || []);
			const img = items.find((i) => i.type.startsWith("image/"));
			if (img) { e.preventDefault(); const f = img.getAsFile(); this.addImageFile(new File([f], "pasted-image.png", { type: f.type })); return; }
			if (this._pasteInternal) { this._pasteInternal = false; return; }
			const txt = (e.clipboardData || window.clipboardData).getData("text");
			if (txt && txt.trim()) {
				e.preventDefault();
				if (/^https?:\/\/\S+\.(png|jpe?g|webp|gif|svg)(\?\S*)?$/i.test(txt.trim())) this.addImageURL(txt.trim(), "image");
				else this.addEl({ type: "text", text: txt.trim().slice(0, 300), font: "Montserrat", weight: 800, size: 28 * this.B().k, fill: "#111111" });
			}
		}
		registerFont(family, data, silent) {
			FSA.customFonts = FSA.customFonts || [];
			if (!FSA.customFonts.find((f) => f.family === family)) FSA.customFonts.push({ family, data });
			try { const ff = new FontFace(family, `url(${data})`); ff.load().then((x) => { document.fonts.add(x); if (!silent) this.render(); else this.renderSoon(); }); } catch (e) { /* bad font */ }
		}
	}
	FSA.Studio = Studio;
})();

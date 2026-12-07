/* Fibersoft Apparel Studio v2 — modern libraries, colour themes, command palette, shortcuts, layouts */
(function () {
	const FSA = window.FSA;
	const { esc, r1 } = FSA.u;
	const I = FSA.I, svgURI = FSA.svgURI, swatchBg = FSA.swatchBg;
	const __ = window.__ || ((s) => s);
	const S = FSA.Studio.prototype;
	const html = (el, s) => { el.innerHTML = s; return el; };
	const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };

	// ---------- favourites & recent ----------
	S.favs = function () { return (this._favs = this._favs || store("fsa-fav") || {}); };
	S.isFav = function (kind, id) { return !!(this.favs()[kind + ":" + id]); };
	S.toggleFav = function (kind, id) { const f = this.favs(), k = kind + ":" + id; if (f[k]) delete f[k]; else f[k] = 1; store("fsa-fav", f); };
	S.recentList = function (kind) { const r = (this._rec = this._rec || store("fsa-recent") || {}); return r[kind] || []; };
	S.recentPush = function (kind, id) { const r = (this._rec = this._rec || store("fsa-recent") || {}); r[kind] = [id].concat((r[kind] || []).filter((x) => x !== id)).slice(0, 10); store("fsa-recent", r); };
	const favKey = (kind, id, on) => `<span class="fsa-fav ${on ? "on" : ""}" data-fav="${kind}:${esc(id)}" title="${__("Favourite")}">${I("star")}</span>`;
	S.bindFav = function (box, redraw) {
		box.querySelectorAll("[data-fav]").forEach((f) => f.addEventListener("click", (e) => {
			e.stopPropagation();
			const [kind, ...rest] = f.dataset.fav.split(":");
			this.toggleFav(kind, rest.join(":"));
			redraw();
		}));
	};
	const chips = (list, cur, attr, counts) => `<div class="fsa-chips">${list.map(([v, l]) => `<span class="fsa-chip ${v === cur ? "on" : ""}" data-${attr}="${esc(v)}">${esc(l)}${counts && counts[v] != null ? `<i>${counts[v]}</i>` : ""}</span>`).join("")}</div>`;
	const search = (attr, val, ph) => `<div class="fsa-search">${I("search")}<input class="fsa-in" data-${attr} placeholder="${esc(ph)}" value="${esc(val || "")}"></div>`;
	const sec = (title, count, body, extra) => `<div class="fsa-lib"><div class="fsa-lib-h"><b>${esc(title)}</b>${count != null ? `<span>${count}</span>` : ""}${extra || ""}</div>${body}</div>`;
	S.bindSearch = function (box, attr, key, redraw) {
		const i = box.querySelector(`[data-${attr}]`);
		if (!i) return;
		i.addEventListener("input", () => { this[key] = i.value; clearTimeout(this["_t" + key]); this["_t" + key] = setTimeout(() => { redraw(); const j = box.querySelector(`[data-${attr}]`); if (j) { j.focus(); j.setSelectionRange(j.value.length, j.value.length); } }, 220); });
	};

	// ---------- garments ----------
	S.left_garments = function (box) {
		const cat = this._gcat || "All", q = (this._gq || "").toLowerCase();
		const used = new Set(this.d.pieces.map((p) => p.style));
		const counts = { All: FSA.STYLES.length, Favourites: FSA.STYLES.filter((s) => this.isFav("style", s.id)).length };
		FSA.CATS.forEach((c) => (counts[c] = FSA.STYLES.filter((s) => s.cat === c).length));
		const list = FSA.STYLES.filter((s) => (cat === "All" || s.cat === cat || (cat === "Favourites" && this.isFav("style", s.id))) && (!q || (s.label + " " + s.cat).toLowerCase().includes(q)));
		const card = (s) => `<div class="fsa-card g ${used.has(s.id) ? "on" : ""}" draggable="true" data-s="${s.id}" title="${esc(__(s.label))}">${favKey("style", s.id, this.isFav("style", s.id))}<img loading="lazy" src="${this.styleThumb(s.id)}"><div class="cap">${esc(__(s.label))}</div><span class="fsa-add">${I("plus")}</span></div>`;
		const rec = this.recentList("style").filter((id) => FSA.STYLE[id]);
		let body;
		if (cat === "All" && !q) body = (rec.length ? sec(__("Recently used"), rec.length, `<div class="fsa-strip">${rec.map((id) => card(FSA.STYLE[id])).join("")}</div>`) : "") + FSA.CATS.map((c) => sec(__(c), counts[c], `<div class="fsa-grid">${FSA.STYLES.filter((s) => s.cat === c).map(card).join("")}</div>`, `<a href="#" data-c="${esc(c)}">${__("See all")}</a>`)).join("");
		else body = `<div class="fsa-grid">${list.map(card).join("") || `<div class="fsa-empty" style="grid-column:1/4">${__("Nothing found")}</div>`}</div>`;
		html(box, search("q", this._gq, __("Search 120+ garments…")) + chips([["All", __("All")], ["Favourites", "★ " + __("Favourites")], ...FSA.CATS.map((c) => [c, __(c)])], cat, "c", counts) + body);
		this.bindSearch(box, "q", "_gq", () => this.left_garments(box));
		box.querySelectorAll("[data-c]").forEach((c) => c.addEventListener("click", (e) => { e.preventDefault(); this._gcat = c.dataset.c; this.left_garments(box); box.scrollTop = 0; }));
		box.querySelectorAll("[data-s]").forEach((c) => {
			c.addEventListener("click", () => { this.addStyle(c.dataset.s); });
			c.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/fsa", JSON.stringify({ kind: "style", id: c.dataset.s })));
		});
		this.bindFav(box, () => this.left_garments(box));
	};

	// ---------- templates ----------
	S.left_templates = function (box) {
		const fig = this._tfig || "all", cat = this._tcat || "All", q = (this._tq || "").toLowerCase();
		this._tthumbs = this._tthumbs || {};
		const thumb = (t) => {
			const f = this.opt.adapt ? this.d.figure.type : t.fig, key = t.id + f;
			if (!this._tthumbs[key]) this._tthumbs[key] = svgURI(FSA.thumbDesign(FSA.buildTemplate(t, f), key));
			return this._tthumbs[key];
		};
		const figs = [["all", __("All")], ...FSA.FIGURES.map((f) => [f.id, __(f.label)])];
		const fc = { all: FSA.TEMPLATES.length };
		FSA.FIGURES.forEach((f) => (fc[f.id] = FSA.TEMPLATES.filter((t) => t.fig === f.id).length));
		const base = FSA.TEMPLATES.filter((t) => (fig === "all" || t.fig === fig) && (!q || (t.name + " " + t.cat).toLowerCase().includes(q)));
		const cats = Array.from(new Set(base.map((t) => t.cat)));
		const list = base.filter((t) => cat === "All" || t.cat === cat);
		html(box, `${search("tq", this._tq, __("Search templates…"))}<div class="fsa-figchips">${figs.map(([v, l]) => `<button class="${v === fig ? "on" : ""}" data-tf="${v}">${l}<i>${fc[v]}</i></button>`).join("")}</div>
${chips([["All", __("All styles")], ...cats.map((c) => [c, __(c)]), ["Saved", "★ " + __("My templates")]], cat, "c")}
<label class="fsa-chk"><input type="checkbox" data-adapt ${this.opt.adapt ? "checked" : ""}> ${__("Show on the current figure")}</label>
<div class="fsa-grid g2 tpl" data-list>${cat === "Saved" ? `<div class="fsa-empty" style="grid-column:1/3">${__("Loading…")}</div>` : list.map((t) => `<div class="fsa-card tp" data-t="${t.id}"><span class="fsa-figtag">${esc(__((FSA.FIGURES.find((f) => f.id === t.fig) || {}).label || ""))}</span><img loading="lazy" src="${thumb(t)}"><div class="cap">${esc(__(t.name))}</div><div class="sub">${esc(__(t.cat))} · ${t.pieces.length} ${__("pieces")}</div><span class="fsa-use">${__("Use template")}</span></div>`).join("") || `<div class="fsa-empty" style="grid-column:1/3">${__("Nothing found")}</div>`}</div>`);
		this.bindSearch(box, "tq", "_tq", () => this.left_templates(box));
		box.querySelector("[data-adapt]").addEventListener("change", (e) => { this.opt.adapt = e.target.checked; this.left_templates(box); });
		box.querySelectorAll("[data-tf]").forEach((c) => c.addEventListener("click", () => { this._tfig = c.dataset.tf; this._tcat = "All"; this.left_templates(box); }));
		box.querySelectorAll("[data-c]").forEach((c) => c.addEventListener("click", () => { this._tcat = c.dataset.c; this.left_templates(box); }));
		box.querySelectorAll("[data-t]").forEach((c) => c.addEventListener("click", () => this.useTemplate(FSA.TEMPLATES.find((t) => t.id === c.dataset.t))));
		if (cat === "Saved") frappe.call("fibersoft_apparel.api.list_designs", { templates: 1 }).then((r) => {
			const rows = r.message || [], l = box.querySelector("[data-list]");
			if (!l) return;
			l.innerHTML = rows.length ? rows.map((d) => `<div class="fsa-card tp" data-n="${esc(d.name)}"><img src="${esc(d.front_image || "")}"><div class="cap">${esc(d.title)}</div><div class="sub">${esc(d.template_category || "")}</div></div>`).join("") : `<div class="fsa-empty" style="grid-column:1/3">${__("Save any design as a template from More → Save as template.")}</div>`;
			l.querySelectorAll("[data-n]").forEach((c) => c.addEventListener("click", () => this.openDesign(c.dataset.n, true)));
		});
	};

	// ---------- text ----------
	S.fontPreview = (e, max) => `font-family:'${e.font}';font-weight:${e.weight};font-size:${Math.min(max || 28, e.size * 0.55)}px;${e.italic ? "font-style:italic;" : ""}color:${typeof e.fill === "string" ? e.fill : e.fill.c2};${e.stroke ? `-webkit-text-stroke:${Math.min(1.5, (e.sw || 2) / 2)}px ${e.stroke};` : ""}letter-spacing:${(e.ls || 0) / 2}px;line-height:1.1;${typeof e.fill === "string" && FSA.c.lum(e.fill) > 0.8 ? "background:#1f2937;border-radius:6px;padding:2px 6px;" : ""}${e.effect === "glow" ? "text-shadow:0 0 6px #22d3ee;" : e.effect === "shadow" ? "text-shadow:2px 2px 2px rgba(0,0,0,.35);" : ""}`;
	S.lockupSVG = function (lk, uid) {
		const defs = [];
		let body = "";
		lk.items.forEach((it, i) => { const el = Object.assign({}, it, { id: "lk" + uid + i, x: it.dx || 0, y: it.dy || 0 }); body += FSA.elMarkup(el, "lk" + uid, defs); });
		return `<svg viewBox="-110 -95 220 190" xmlns="http://www.w3.org/2000/svg"><defs>${FSA.fxDefs ? FSA.fxDefs("lk" + uid) : ""}${defs.join("")}</defs>${body}</svg>`;
	};
	S.addLockup = function (lk, view, at) {
		view = view || this.curView();
		const k = this.B().k, p = at || this.defaultPos(view);
		this.push();
		const dark = this.garmentDark();
		lk.items.forEach((it) => {
			const el = JSON.parse(JSON.stringify(it));
			el.id = FSA.uid("e");
			el.x = p.x + (it.dx || 0) * k; el.y = p.y + (it.dy || 0) * k;
			delete el.dx; delete el.dy; delete el.at;
			if (el.size) el.size *= k;
			if (el.w) { el.w *= k; el.h *= k; }
			if (el.sw && el.type === "text") el.sw *= k;
			if (dark && el.fill === "#111111") el.fill = "#ffffff";
			if (dark && el.fill === "#1b2a4a") el.fill = "#f4b400";
			el.method = el.method || "Screen print";
			this.els(view).push(el);
			this.sel = { view, id: el.id };
		});
		this.selPiece = null;
		this.commit();
		this.toast(__("Added") + ": " + __(lk.n) + " · " + __("each part stays editable"));
	};
	S.left_text = function (box) {
		const tab = this._ttab || "styles";
		const tabs = `<div class="fsa-subtabs">${[["styles", __("Text styles")], ["lockups", __("Lockups")], ["fonts", __("Fonts")]].map(([k, l]) => `<button data-tt="${k}" class="${k === tab ? "on" : ""}">${l}</button>`).join("")}</div>`;
		let body = "";
		if (tab === "styles") {
			const g = this._tg || "All";
			const groups = ["All", ...FSA.TEXT_GROUPS];
			body = `<button class="fsa-btn pri" style="width:100%;margin-bottom:10px" data-add>${I("plus")}${__("Add a text box")} <kbd>T</kbd></button>${chips(groups.map((x) => [x, __(x)]), g, "g")}` +
				FSA.TEXT_GROUPS.filter((x) => g === "All" || x === g).map((grp) => sec(__(grp), null, `<div class="fsa-grid g2">${FSA.TEXT_STYLES.map((t, i) => [t, i]).filter(([t]) => t.g === grp).map(([t, i]) => `<div class="fsa-tcard" draggable="true" data-i="${i}"><div class="pv" style="${this.fontPreview(t.el)}">${esc(t.el.text)}</div><small>${esc(__(t.n))}</small></div>`).join("")}</div>`)).join("");
		} else if (tab === "lockups") {
			body = `<div class="fsa-mini" style="margin-bottom:8px">${__("Ready-made text + graphic combinations. Every part stays separately editable.")}</div><div class="fsa-grid g2">${FSA.LOCKUPS.map((lk, i) => `<div class="fsa-card lk" data-lk="${i}" draggable="true"><div class="lkpv">${this.lockupSVG(lk, i)}</div><div class="cap">${esc(__(lk.n))}</div><span class="fsa-add">${I("plus")}</span></div>`).join("")}</div>`;
		} else {
			const fonts = FSA.FONTS.concat((FSA.customFonts || []).map((f) => [f.family, 400]));
			const sel = this.selEl();
			body = `<div class="fsa-mini" style="margin-bottom:8px">${sel && sel.type === "text" ? __("Click a font to apply it to the selected text.") : __("Click a font to add text in it.")}</div><div class="fsa-fontgrid">${fonts.map(([f, w]) => `<div class="fsa-font" data-font="${esc(f)}|${w}"><span style="font-family:'${esc(f)}';font-weight:${w}">${esc(f)}</span><small>${w >= 700 ? __("Bold") : __("Regular")}</small></div>`).join("")}</div>
<div class="fsa-sec"><div class="st">${__("Your own font")}</div><button class="fsa-btn sm" data-font-up>${I("upload")}${__("Upload font (TTF / OTF / WOFF)")}</button><input type="file" accept=".ttf,.otf,.woff,.woff2" data-fontin style="display:none"></div>`;
		}
		html(box, tabs + body);
		box.querySelectorAll("[data-tt]").forEach((b) => b.addEventListener("click", () => { this._ttab = b.dataset.tt; this.left_text(box); }));
		box.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => { this._tg = b.dataset.g; this.left_text(box); }));
		const add = box.querySelector("[data-add]");
		if (add) add.addEventListener("click", () => this.addEl(this.makeItem({ kind: "text", el: FSA.TEXT_STYLES[1].el })));
		box.querySelectorAll("[data-i]").forEach((c) => {
			const t = FSA.TEXT_STYLES[c.dataset.i];
			c.addEventListener("click", () => { this.addEl(this.makeItem({ kind: "text", el: t.el })); this.recentPush("text", c.dataset.i); });
			c.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/fsa", JSON.stringify({ kind: "text", el: t.el })));
		});
		box.querySelectorAll("[data-lk]").forEach((c) => {
			c.addEventListener("click", () => this.addLockup(FSA.LOCKUPS[c.dataset.lk]));
			c.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/fsa", JSON.stringify({ kind: "lockup", i: +c.dataset.lk })));
		});
		box.querySelectorAll("[data-font]").forEach((c) => c.addEventListener("click", () => {
			const [f, w] = c.dataset.font.split("|"), el = this.selEl();
			if (el && el.type === "text") { this.push(); el.font = f; el.weight = +w; this.commit(); this.toast(__("Font") + ": " + f); }
			else this.addEl(this.makeItem({ kind: "text", el: { text: f, font: f, weight: +w, size: 34, fill: "#111111" } }));
		}));
		const fi = box.querySelector("[data-fontin]");
		if (fi) {
			box.querySelector("[data-font-up]").addEventListener("click", () => fi.click());
			fi.addEventListener("change", async () => {
				const f = fi.files[0];
				if (!f) return;
				if (f.size > 2.5 * 1024 * 1024) { frappe.msgprint(__("Please use a font file under 2.5 MB.")); return; }
				const data = await this.readFile(f);
				const fam = f.name.replace(/\.[^.]+$/, "").replace(/[^\w ]+/g, " ").trim() || "Custom font";
				this.push();
				this.d.fonts = (this.d.fonts || []).filter((x) => x.family !== fam).concat([{ family: fam, data }]);
				this.registerFont(fam, data);
				this.left_text(box);
				this.toast(__("Font added") + ": " + fam);
			});
		}
	};

	// ---------- graphics ----------
	S.left_graphics = function (box) {
		const tab = this._gtab || "icons";
		const tabs = `<div class="fsa-subtabs">${[["icons", __("Icons")], ["shapes", __("Shapes")]].map(([k, l]) => `<button data-gt="${k}" class="${k === tab ? "on" : ""}">${l}</button>`).join("")}</div>`;
		const icon = (n) => { const ic = FSA_ASSETS.icons[n]; return `<div class="fsa-card ic" draggable="true" data-ic="${n}" title="${esc(n.replace(/-/g, " "))}">${favKey("icon", n, this.isFav("icon", n))}<svg viewBox="0 0 24 24" ${ic.m === "o" ? 'fill="none" stroke="#374151" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"' : 'fill="#374151"'}>${ic.s}</svg></div>`; };
		let body = "";
		if (tab === "icons") {
			const cats = FSA_ASSETS.iconCats || {}, c = this._icat || "All", q = (this._iq || "").toLowerCase();
			const all = Object.keys(FSA_ASSETS.icons);
			const counts = { All: all.length, Favourites: all.filter((n) => this.isFav("icon", n)).length };
			Object.keys(cats).forEach((k) => (counts[k] = cats[k].length));
			const rec = this.recentList("icon").filter((n) => FSA_ASSETS.icons[n]);
			if (q) body = `<div class="fsa-grid g5">${all.filter((n) => n.replace(/-/g, " ").includes(q)).map(icon).join("") || `<div class="fsa-empty" style="grid-column:1/6">${__("Nothing found")}</div>`}</div>`;
			else if (c === "All") body = (rec.length ? sec(__("Recently used"), rec.length, `<div class="fsa-grid g5">${rec.map(icon).join("")}</div>`) : "") + Object.keys(cats).map((k) => sec(__(k), cats[k].length, `<div class="fsa-grid g5">${cats[k].map(icon).join("")}</div>`)).join("");
			else if (c === "Favourites") body = `<div class="fsa-grid g5">${all.filter((n) => this.isFav("icon", n)).map(icon).join("") || `<div class="fsa-empty" style="grid-column:1/6">${__("Tap the star on any icon to keep it here.")}</div>`}</div>`;
			else body = `<div class="fsa-grid g5">${(cats[c] || []).map(icon).join("")}</div>`;
			body = search("iq", this._iq, __("Search 260+ icons…")) + chips([["All", __("All")], ["Favourites", "★"], ...Object.keys(cats).map((k) => [k, __(k)])], c, "ic2", counts) + body;
		} else {
			const prev = (sh) => `<svg viewBox="-50 -50 100 100"><path d="${FSA.shapeD(sh, sh === "line" ? 80 : sh === "banner" ? 90 : 80, sh === "line" ? 2 : sh === "banner" ? 30 : 80)}" fill="${sh === "line" ? "none" : "url(#shg)"}" stroke="#6d28d9" stroke-width="${sh === "line" ? 5 : 0}"/></svg>`;
			body = `<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="shg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#db2777"/></linearGradient></defs></svg><div class="fsa-grid g4">${FSA.SHAPES.map(([k, l]) => `<div class="fsa-card shp" draggable="true" data-sh="${k}" title="${esc(__(l))}">${prev(k)}<div class="cap">${esc(__(l))}</div></div>`).join("")}</div><div class="fsa-tip" style="margin-top:12px">${__("Shapes, icons and text can all use gradients and patterns — choose them in the colour box on the right.")}</div>`;
		}
		html(box, tabs + body);
		box.querySelectorAll("[data-gt]").forEach((b) => b.addEventListener("click", () => { this._gtab = b.dataset.gt; this.left_graphics(box); }));
		box.querySelectorAll("[data-ic2]").forEach((b) => b.addEventListener("click", () => { this._icat = b.dataset.ic2; this.left_graphics(box); box.scrollTop = 0; }));
		this.bindSearch(box, "iq", "_iq", () => this.left_graphics(box));
		box.querySelectorAll("[data-ic]").forEach((c) => { c.addEventListener("click", () => { this.addEl(this.makeItem({ kind: "icon", id: c.dataset.ic })); this.recentPush("icon", c.dataset.ic); }); c.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/fsa", JSON.stringify({ kind: "icon", id: c.dataset.ic }))); });
		box.querySelectorAll("[data-sh]").forEach((c) => { c.addEventListener("click", () => this.addEl(this.makeItem({ kind: "shape", id: c.dataset.sh }))); c.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/fsa", JSON.stringify({ kind: "shape", id: c.dataset.sh }))); });
		this.bindFav(box, () => this.left_graphics(box));
	};

	// ---------- trims ----------
	S.trimPreview = function (key, size) {
		this._trimDefs = this._trimDefs || (FSA.fxDefs ? FSA.fxDefs("") : "") + FSA.fabricDefs("");
		const t = FSA.TRIM[key], w = t[2], h = t[3], m = Math.max(w, h) * 0.6 + 4;
		const fam = FSA.TRIM_FAMILY[key];
		const el = { id: "tp" + key, trim: key, w, h, x: 0, y: 0, type: "trim", fill: fam === "patch" || fam === "label" ? "#ffffff" : fam === "pocket" ? "#c9d4e5" : fam === "cord" ? "#2f3338" : "#d8d2c4", accent: fam === "patch" || fam === "label" ? "#1b2a4a" : "" };
		return `<svg viewBox="${-m} ${-m} ${m * 2} ${m * 2}" style="width:${size}px;height:${size}px"><defs>${this._trimDefs}</defs>${FSA.elMarkup(el, "", []).replace(/<g class="fsa-el"[^>]*>/, "<g>")}</svg>`;
	};
	S.left_trims = function (box) {
		const fam = this._tfam || "all";
		const fams = [["all", __("All")], ...FSA.TRIM_FAMILIES.map(([id, l, items]) => [id, __(l)])];
		const counts = { all: FSA.TRIMS.length };
		FSA.TRIM_FAMILIES.forEach(([id, , items]) => (counts[id] = items.length));
		const card = (t) => `<div class="fsa-card tr" draggable="true" data-tr="${t[0]}" title="${esc(__(t[1]))}">${favKey("trim", t[0], this.isFav("trim", t[0]))}<div class="tpv">${this.trimPreview(t[0], 58)}</div><div class="cap">${esc(__(t[1]))}</div><span class="fsa-add">${I("plus")}</span></div>`;
		const favs = FSA.TRIMS.filter((t) => this.isFav("trim", t[0]));
		html(box, `<div class="fsa-mini" style="margin-bottom:8px">${__("Every pocket, zip, button, label and patch comes in several styles. Select a placed trim to switch its style on the right.")}</div>${chips(fams, fam, "fm", counts)}` +
			(favs.length && fam === "all" ? sec("★ " + __("Favourites"), favs.length, `<div class="fsa-grid">${favs.map(card).join("")}</div>`) : "") +
			FSA.TRIM_FAMILIES.filter(([id]) => fam === "all" || fam === id).map(([id, l, items]) => sec(__(l), items.length, `<div class="fsa-grid">${items.map(card).join("")}</div>`)).join(""));
		box.querySelectorAll("[data-fm]").forEach((b) => b.addEventListener("click", () => { this._tfam = b.dataset.fm; this.left_trims(box); box.scrollTop = 0; }));
		box.querySelectorAll("[data-tr]").forEach((c) => { c.addEventListener("click", () => this.addEl(this.makeItem({ kind: "trim", id: c.dataset.tr }))); c.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/fsa", JSON.stringify({ kind: "trim", id: c.dataset.tr }))); });
		this.bindFav(box, () => this.left_trims(box));
	};

	// ---------- colours (palettes, patterns, fabrics) ----------
	S.applyPalette = function (pal, scope) {
		const [main, acc, trim, bottom, ink] = pal;
		this.push();
		this.d.pieces.forEach((p) => {
			const slot = (FSA.STYLE[p.style] || {}).slot;
			if (scope && scope !== p.uid) return;
			const c = p.colors;
			if (slot === "bottom" && !scope) { c.body = bottom; c.waistband = bottom; ["stripe", "panel"].forEach((k) => (c[k] = acc)); c.cuffs = bottom; return; }
			if (slot === "socks") { c.body = trim === "#ffffff" ? "#ffffff" : main; c.stripe = acc; c.cuffs = c.body; c.band = acc; c.toe = acc; c.heel = acc; return; }
			if (slot === "head") { c.body = main; c.brim = acc === "#ffffff" ? main : acc; c.front = main; c.pompom = acc; c.sandwich = acc; return; }
			c.body = main; c.sleeves = main;
			["collar", "cuffs", "hem"].forEach((k) => (c[k] = acc));
			["pocket", "placket", "hood"].forEach((k) => (c[k] = main));
			c.stripe = acc; c.drawcord = acc; c.buttons = trim; c.zip = trim === "#ffffff" ? "#c9ccd1" : trim; c.panel = acc; c.strap = main;
			delete c.lining;
		});
		["front", "back"].forEach((v) => this.els(v).forEach((e) => { if ((e.type === "text" || e.type === "icon") && typeof e.fill === "string") e.fill = ink; }));
		this.commit();
	};
	S.paletteSVG = function (pal) { return `<div class="fsa-pal">${pal.map((c) => `<i style="background:${c}"></i>`).join("")}</div>`; };
	S.left_colours = function (box) {
		const tab = this._ctab || "themes";
		const tabs = `<div class="fsa-subtabs">${[["themes", __("Colour themes")], ["patterns", __("Patterns")], ["fabrics", __("Fabrics")]].map(([k, l]) => `<button data-ct="${k}" class="${k === tab ? "on" : ""}">${l}</button>`).join("")}</div>`;
		let body = "";
		const tgt = this.selPiece && this.piece(this.selPiece.uid);
		if (tab === "themes") {
			body = `<div class="fsa-mini" style="margin-bottom:8px">${tgt ? __("Applies to the selected garment") + `: <b>${esc(__(FSA.STYLE[tgt.style].label))}</b>` : __("One click recolours the whole outfit — body, trims, bottoms, socks, cap and the artwork ink.")}</div>` +
				FSA.PALETTE_GROUPS.map((g) => sec(__(g), FSA.PALETTES.filter((p) => p[1] === g).length, `<div class="fsa-pals">${FSA.PALETTES.map((p, i) => [p, i]).filter(([p]) => p[1] === g).map(([p, i]) => `<div class="fsa-palcard" data-pal="${i}">${this.paletteSVG(p[2])}<span>${esc(__(p[0]))}</span></div>`).join("")}</div>`)).join("");
		} else if (tab === "patterns") {
			body = `<div class="fsa-mini" style="margin-bottom:8px">${tgt ? __("Click to apply to") + ` <b>${esc(__(FSA.PART_LABELS[this.selPiece.part || "body"] || "Body"))}</b> ${__("of")} ${esc(__(FSA.STYLE[tgt.style].label))}` : __("Select a garment (click it on the canvas) or a shape/text, then click a pattern.")}</div><div class="fsa-grid g3p">${FSA.PATTERNS.filter((p) => p[0] !== "solid" && p[0] !== "image").map(([k, l]) => { const spec = this.patternDemo(k); return `<div class="fsa-pat" data-pat="${k}"><div class="sw" style="${swatchBg(spec)}"></div><span>${esc(__(l))}</span></div>`; }).join("")}</div>`;
		} else {
			body = `<div class="fsa-mini" style="margin-bottom:8px">${tgt ? __("Fabric for") + ` <b>${esc(__(FSA.STYLE[tgt.style].label))}</b>` : __("Applies to every garment. Select one garment first to change only that one.")}</div><div class="fsa-grid g3p">${FSA.FABRICS.map(([k, l]) => `<div class="fsa-pat ${tgt && tgt.fabric === k ? "on" : ""}" data-fab="${k}"><div class="sw" style="${this.fabricSwatch(k)}"></div><span>${esc(__(l))}</span></div>`).join("")}</div>`;
		}
		html(box, tabs + body);
		box.querySelectorAll("[data-ct]").forEach((b) => b.addEventListener("click", () => { this._ctab = b.dataset.ct; this.left_colours(box); }));
		box.querySelectorAll("[data-pal]").forEach((c) => c.addEventListener("click", () => { const p = FSA.PALETTES[c.dataset.pal]; this.applyPalette(p[2], tgt ? tgt.uid : null); this.toast(__("Colour theme") + ": " + __(p[0])); }));
		box.querySelectorAll("[data-pat]").forEach((c) => c.addEventListener("click", () => {
			const k = c.dataset.pat, el = this.selEl();
			this.push();
			if (el && (el.type === "shape" || el.type === "text" || el.type === "icon")) { const b0 = FSA.base(el.fill || "#111111"); el.fill = Object.assign(this.patternDemo(k), { c1: b0 }); }
			else {
				const p = tgt || this.d.pieces.filter((x) => ["top", "outer", "full", "overall"].includes(FSA.STYLE[x.style].slot)).pop() || this.d.pieces[0];
				if (!p) return;
				const part = (this.selPiece && this.selPiece.part) || "body";
				const b0 = FSA.base(FSA.colorOf(p, part));
				p.colors[part] = Object.assign(this.patternDemo(k), { c1: b0 });
			}
			this.commit();
		}));
		box.querySelectorAll("[data-fab]").forEach((c) => c.addEventListener("click", () => { this.push(); (tgt ? [tgt] : this.d.pieces).forEach((p) => (p.fabric = c.dataset.fab)); this.commit(); this.left_colours(box); }));
	};
	S.patternDemo = function (k) {
		const pal = { tiedye: ["#f6a5c0", "#9fd3f0", "#f6e05e"], camo: ["#8a7a3d", "#556b2f", "#3d3b2a"], digicamo: ["#9aa1aa", "#5f6670", "#2f3338"], leopard: ["#e8c39e", "#3b2a1a", "#a0522d"], floral: ["#f5f1e8", "#e4572e", "#0f766e"], plaid: ["#8e1b2e", "#111111", "#f4b400"], argyle: ["#1b2a4a", "#8e1b2e", "#f5f1e8"], paisley: ["#f5e6c8", "#c8553d", "#0f5e63"], colorblock: ["#1b2a4a", "#ffffff", "#c62828"], ombre: ["#f6e05e", "#e4572e", "#8e1b2e"], gradient: ["#6fa8dc", "#1b2a4a"] }[k] || ["#ffffff", "#1b2a4a", "#c62828"];
		return { p: k, c1: pal[0], c2: pal[1], c3: pal[2] || "#f4b400", s: 1 };
	};
	S.fabricSwatch = function (k) {
		const ov = FSA.fabricOverlay(k, "fs", { x: 0, y: 0, w: 60, h: 60 });
		const s = `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60"><defs>${FSA.fabricDefs("fs")}</defs><rect width="60" height="60" fill="#c9d4e5"/><g style="mix-blend-mode:multiply">${ov}</g></svg>`;
		return `background:url('${svgURI(s)}') center/cover`;
	};

	// ---------- figure (adds modes & backgrounds) ----------
	const oldFigure = S.left_figure;
	S.left_figure = function (box) {
		oldFigure.call(this, box);
		const cur = this.d.mode || "mannequin";
		const modes = `<div class="fsa-sec"><div class="st">${__("Display mode")}</div><div class="fsa-modes">${FSA.MODES.map(([m, l], i) => `<button data-md="${m}" class="${m === cur ? "on" : ""}"><b>${i + 1}</b>${__(l)}</button>`).join("")}</div></div>`;
		const bgSec = Array.from(box.querySelectorAll(".fsa-sec")).find((x) => (x.textContent || "").includes(__("Background")));
		if (bgSec) bgSec.outerHTML = `<div class="fsa-sec"><div class="st">${__("Background")}</div><div class="fsa-sws" style="grid-template-columns:repeat(8,1fr)">${FSA.BACKGROUNDS.map((c) => `<div class="fsa-sw ${this.d.bg === c ? "on" : ""}" data-bg2="${c}" style="background:${c.includes(":") ? (c.startsWith("linear") ? `linear-gradient(${c.split(":")[1]})` : `radial-gradient(${c.split(":")[1]})`) : c}"></div>`).join("")}</div><div class="fsa-row" style="margin-top:8px"><label>${__("Custom")}</label><div class="v"><input type="color" data-bgc2 value="${/^#[0-9a-f]{6}$/i.test(this.d.bg || "") ? this.d.bg : "#f4f5f7"}"></div></div></div>`;
		box.insertAdjacentHTML("afterbegin", "");
		const first = box.querySelector(".fsa-sec");
		if (first) first.insertAdjacentHTML("beforebegin", modes); else box.insertAdjacentHTML("beforeend", modes);
		box.querySelectorAll("[data-md]").forEach((b) => b.addEventListener("click", () => { this.setMode(b.dataset.md); this.left_figure(box); }));
		box.querySelectorAll("[data-bg2]").forEach((c) => c.addEventListener("click", () => { this.push(); this.d.bg = c.dataset.bg2; this.commit(); this.left_figure(box); }));
		const bc = box.querySelector("[data-bgc2]");
		if (bc) { bc.addEventListener("input", () => { this.d.bg = bc.value; this.renderSoon(); }); bc.addEventListener("change", () => { this.push(); this.commit(); }); }
	};

	// ---------- inspector: design / piece / element extras ----------
	S.propsDesign = function (box, hd) {
		hd.innerHTML = `${I("hanger")} ${__("Design")}`;
		const pieces = this.d.pieces;
		const quick = FSA.PALETTES.filter((p) => ["Trending", "Corporate", "Sports", "Eastern"].includes(p[1])).slice(0, 8);
		html(box, `<div class="fsa-sec"><div class="st">${__("Outfit")}<span class="r"><a href="#" data-gtab>+ ${__("Add garment")}</a></span></div>${pieces.length ? pieces.map((p) => `<div class="fsa-part-row" data-p="${p.uid}"><img class="th" src="${this.styleThumb(p.style)}"><div class="nm">${esc(__(FSA.STYLE[p.style].label))}<div class="fsa-mini">${esc(__(FSA.STYLE[p.style].cat))}</div></div><div class="fsa-sw" style="${swatchBg(FSA.colorOf(p, "body"))}"></div></div>`).join("") : `<div class="fsa-empty">${__("Start by choosing a garment or a template on the left.")}</div>`}</div>
<div class="fsa-sec"><div class="st">${__("Colour themes")}<span class="r"><a href="#" data-allpal>${__("All")} ${FSA.PALETTES.length} ›</a></span></div><div class="fsa-pals two">${quick.map((p) => `<div class="fsa-palcard" data-qp="${esc(p[0])}">${this.paletteSVG(p[2])}<span>${esc(__(p[0]))}</span></div>`).join("")}</div></div>
<div class="fsa-sec"><div class="st">${__("Quick body colour")}</div><div class="fsa-sws">${FSA.SWATCHES.slice(0, 27).map((c) => `<div class="fsa-sw" data-qc="${c}" style="background:${c}"></div>`).join("")}</div></div>
<div class="fsa-sec"><div class="st">${__("Smart tools")}</div><div class="fsa-tools">
<button data-tool="contrast">${I("drop")}<span>${__("Fix artwork contrast")}</span></button><button data-tool="center">${I("center")}<span>${__("Centre all artwork")}</span></button>
<button data-tool="cw">${I("swatch")}<span>${__("Colourway from theme")}</span></button><button data-tool="random">${I("sparkles")}<span>${__("Surprise me")}</span></button></div></div>
<div class="fsa-tip">${I("bulb")} ${__("Click any part of a garment to recolour it. Press")} <kbd>Ctrl K</kbd> ${__("to search everything, or")} <kbd>?</kbd> ${__("for shortcuts.")}</div>`);
		box.querySelectorAll("[data-p]").forEach((r) => r.addEventListener("click", () => { this.selPiece = { uid: r.dataset.p }; this.drawUI(); this.renderProps(); }));
		box.querySelector("[data-gtab]").addEventListener("click", (e) => { e.preventDefault(); this.setTab("garments"); });
		box.querySelector("[data-allpal]").addEventListener("click", (e) => { e.preventDefault(); this._ctab = "themes"; this.setTab("colours"); });
		box.querySelectorAll("[data-qp]").forEach((c) => c.addEventListener("click", () => { const p = FSA.PALETTES.find((x) => x[0] === c.dataset.qp); this.applyPalette(p[2]); this.toast(__("Colour theme") + ": " + __(p[0])); }));
		box.querySelectorAll("[data-qc]").forEach((s) => s.addEventListener("click", () => { this.push(); this.d.pieces.forEach((p) => { if (FSA.STYLE[p.style].slot !== "socks") p.colors.body = s.dataset.qc; }); this.commit(); }));
		box.querySelectorAll("[data-tool]").forEach((b) => b.addEventListener("click", () => this.smartTool(b.dataset.tool)));
	};
	S.smartTool = function (t) {
		if (t === "contrast") {
			this.push();
			const dark = this.garmentDark();
			let n = 0;
			["front", "back"].forEach((v) => this.els(v).forEach((e) => {
				if ((e.type === "text" || e.type === "icon" || e.type === "shape") && typeof e.fill === "string") {
					const l = FSA.c.lum(e.fill);
					if (dark && l < 0.45) { e.fill = "#ffffff"; n++; } else if (!dark && l > 0.8) { e.fill = "#111111"; n++; }
				}
			}));
			this.commit();
			this.toast(n ? `${n} ${__("artwork colours adjusted for contrast")}` : __("All artwork already reads well"));
		} else if (t === "center") { this.push(); ["front", "back"].forEach((v) => this.els(v).forEach((e) => (e.x = this.B().cx))); this.commit(); }
		else if (t === "cw") {
			const d = new frappe.ui.Dialog({ title: __("New colourway from a colour theme"), fields: [{ fieldname: "p", label: __("Colour theme"), fieldtype: "Select", options: FSA.PALETTES.map((p) => p[0]).join("\n"), reqd: 1 }], primary_action_label: __("Create"), primary_action: (v) => {
				d.hide();
				const pal = FSA.PALETTES.find((p) => p[0] === v.p);
				const cws = this.d.colorways;
				cws[this.d.cw || 0].pieces = this.cwSnapshot();
				this.applyPalette(pal[2]);
				cws.push({ name: v.p, pieces: this.cwSnapshot() });
				this.d.cw = cws.length - 1;
				this.commit();
				this.toast(__("Colourway created") + ": " + v.p);
			} });
			d.show();
		} else if (t === "random") { const p = FSA.PALETTES[Math.floor(Math.random() * FSA.PALETTES.length)]; this.applyPalette(p[2]); this.toast(__("Colour theme") + ": " + __(p[0])); }
	};
	const oldPiece = S.propsPiece;
	S.propsPiece = function (p, box, hd) {
		oldPiece.call(this, p, box, hd);
		const st = FSA.STYLE[p.style];
		const same = FSA.STYLES.filter((s) => s.slot === st.slot || (["full", "overall"].includes(st.slot) && ["full", "overall"].includes(s.slot)));
		const strip = `<div class="fsa-sec"><div class="st">${__("Style")} <span class="r fsa-mini">${same.length} ${__("options")}</span></div><div class="fsa-strip big">${same.map((s) => `<div class="fsa-card g ${s.id === p.style ? "on" : ""}" data-swap="${s.id}" title="${esc(__(s.label))}"><img loading="lazy" src="${this.styleThumb(s.id)}"><div class="cap">${esc(__(s.label))}</div></div>`).join("")}</div></div>`;
		const firstSec = box.querySelector(".fsa-sec");
		if (firstSec) {
			const st0 = firstSec.querySelector(".st"); if (st0) st0.textContent = __("Garment");
			const selRow = firstSec.querySelector("[data-style]"); if (selRow && selRow.closest(".fsa-row")) selRow.closest(".fsa-row").style.display = "none";
			firstSec.insertAdjacentHTML("beforebegin", strip);
		}
		const on = box.querySelector(".fsa-strip .on");
		if (on) setTimeout(() => on.scrollIntoView({ block: "nearest", inline: "center" }), 30);
		box.querySelectorAll("[data-swap]").forEach((c) => c.addEventListener("click", () => {
			if (c.dataset.swap === p.style) return;
			this.push();
			const np = FSA.newPiece(c.dataset.swap);
			np.uid = p.uid;
			if (p.colors.body) np.colors.body = p.colors.body;
			Object.assign(p, { style: np.style, opts: np.opts, colors: np.colors, fabric: np.fabric, thread: np.thread });
			this.commit(); this.renderLeft();
		}));
		const pals = `<div class="fsa-sec"><div class="st">${__("Colour themes for this garment")}</div><div class="fsa-pals two">${FSA.PALETTES.slice(0, 6).map((pp, i) => `<div class="fsa-palcard" data-pp="${i}">${this.paletteSVG(pp[2])}<span>${esc(__(pp[0]))}</span></div>`).join("")}</div></div>`;
		const secs = box.querySelectorAll(".fsa-sec");
		if (secs[2]) secs[2].insertAdjacentHTML("afterend", pals);
		box.querySelectorAll("[data-pp]").forEach((c) => c.addEventListener("click", () => this.applyPalette(FSA.PALETTES[c.dataset.pp][2], p.uid)));
	};
	const oldEl = S.propsEl;
	S.propsEl = function (el, box, hd) {
		oldEl.call(this, el, box, hd);
		if (el.type === "trim") {
			const fam = FSA.TRIM_FAMILY[el.trim], items = (FSA.TRIM_FAMILIES.find((f) => f[0] === fam) || [0, 0, []])[2];
			const strip = `<div class="fsa-sec"><div class="st">${__("Style")} <span class="r fsa-mini">${items.length} ${__("options")}</span></div><div class="fsa-grid g4 trs">${items.map((t) => `<div class="fsa-card tr sm ${t[0] === el.trim ? "on" : ""}" data-vt="${t[0]}" title="${esc(__(t[1]))}"><div class="tpv">${this.trimPreview(t[0], 40)}</div><div class="cap">${esc(__(t[1]))}</div></div>`).join("")}</div></div>`;
			box.insertAdjacentHTML("afterbegin", strip);
			box.querySelectorAll("[data-vt]").forEach((c) => c.addEventListener("click", () => {
				const t = FSA.TRIM[c.dataset.vt];
				this.push();
				const sc = Math.sqrt((el.w * el.h) / (FSA.TRIM[el.trim][2] * FSA.TRIM[el.trim][3])) || 1;
				el.trim = t[0]; el.w = t[2] * sc; el.h = t[3] * sc;
				this.commit();
			}));
		}
		if (el.type === "text" || el.type === "icon" || el.type === "shape" || el.type === "image") {
			const smart = `<div class="fsa-sec"><div class="st">${__("Smart")}</div><div class="fsa-tools">${el.type !== "image" ? `<button data-sm="contrast">${I("drop")}<span>${__("Best contrast colour")}</span></button>` : ""}<button data-sm="mirror">${I("fliph")}<span>${__("Mirror to other side of chest")}</span></button><button data-sm="matchcolor">${I("palette")}<span>${__("Match garment trim colour")}</span></button><button data-sm="fit">${I("fit")}<span>${__("Fit to print area")}</span></button></div></div>`;
			const secs = box.querySelectorAll(".fsa-sec");
			(secs[1] || secs[0]).insertAdjacentHTML("afterend", smart);
			box.querySelectorAll("[data-sm]").forEach((b) => b.addEventListener("click", () => {
				const a = b.dataset.sm, B = this.B();
				this.push();
				if (a === "contrast") el.fill = this.garmentDark() ? "#ffffff" : "#111111";
				if (a === "mirror") { const copy = Object.assign(JSON.parse(JSON.stringify(el)), { id: FSA.uid("e"), x: 2 * B.cx - el.x }); this.els(this.sel.view).push(copy); this.sel = { view: this.sel.view, id: copy.id }; }
				if (a === "matchcolor") { const tp = this.d.pieces.filter((p) => ["top", "outer", "full"].includes(FSA.STYLE[p.style].slot)).pop(); if (tp) { const c = FSA.base(FSA.colorOf(tp, "collar")); el.fill = c === FSA.base(FSA.colorOf(tp, "body")) ? (this.garmentDark() ? "#f4b400" : "#1b2a4a") : c; } }
				if (a === "fit") {
					const an = (this.geo[this.sel.view] || {}).anchors || {}, a0 = an.full || an.back || an.chest;
					const bb = this.bb[el.id];
					if (a0 && bb) { const s = Math.min((26 * B.pxPerCm) / bb.w, (32 * B.pxPerCm) / bb.h); el.x = a0.x; el.y = a0.y; if (el.type === "text") { el.size *= s; if (el.sw) el.sw *= s; } else { el.w *= s; el.h *= s; } }
				}
				this.commit();
			}));
		}
	};

	// ---------- drop lockups ----------
	const oldDrop = S.dropItem;
	S.dropItem = function (item, view, p) {
		if (item.kind === "lockup") return this.addLockup(FSA.LOCKUPS[item.i], view, p);
		return oldDrop.call(this, item, view, p);
	};

	// ---------- shortcuts (single place) ----------
	S.shortcuts = function () {
		const K = (keys) => keys.split("+").map((k) => `<kbd>${esc(k)}</kbd>`).join(" ");
		const groups = [
			[__("Editing"), [["Ctrl+Z", __("Undo")], ["Ctrl+Y", __("Redo")], ["Ctrl+D", __("Duplicate")], ["Del", __("Delete selected")], ["Ctrl+C", __("Copy element")], ["Ctrl+V", __("Paste element, image or text")], ["T", __("Add text")], ["Esc", __("Deselect")]]],
			[__("Arrange"), [["←↑→↓", __("Nudge")], ["Shift+Arrow", __("Nudge ×10")], ["]", __("Bring forward")], ["[", __("Send backward")], ["Ctrl+]", __("Bring to front")], ["Ctrl+[", __("Send to back")], ["Shift+Rotate", __("Snap rotation 15°")], ["Alt+Drag", __("Move without snapping")]]],
			[__("View"), [["+", __("Zoom in")], ["−", __("Zoom out")], ["0", __("Fit to screen")], ["Space+Drag", __("Pan")], ["F", __("Front view")], ["B", __("Back view")], ["G", __("Grid")], ["1 2 3 4", __("Mannequin / Ghost / Flat / Sketch")]]],
			[__("Files & search"), [["Ctrl+S", __("Save")], ["Ctrl+K", __("Search everything")], ["?", __("This sheet")], ["Drop files", __("Add images or a design file")], ["Double-click", __("Edit text / fit view")]]],
		];
		this.modal(__("Keyboard shortcuts"), __("Everything you can do from the keyboard, in one place."), `<div class="fsa-keys">${groups.map(([g, rows]) => `<div class="kg"><h4>${g}</h4>${rows.map(([k, l]) => `<div class="kr"><span>${l}</span><span>${K(k)}</span></div>`).join("")}</div>`).join("")}</div>`);
	};

	// ---------- command palette ----------
	S.commandPalette = function () {
		const items = [];
		const act = (label, icon, fn, hint) => items.push({ label, icon, fn, hint, kind: __("Action") });
		act(__("Save design"), "save", () => this.save(), "Ctrl S");
		act(__("Export…"), "export", () => this.exportDialog());
		act(__("Attach to a document…"), "clip", () => this.attachDialog());
		act(__("New design"), "plus", () => this.wizard());
		act(__("Tech pack PDF"), "print", () => this.techPack());
		act(__("Keyboard shortcuts"), "kbd", () => this.shortcuts(), "?");
		act(__("Compare colourways"), "swatch", () => this.compareColorways());
		FSA.MODES.forEach(([m, l], i) => act(__("Display") + ": " + __(l), "eye", () => this.setMode(m), String(i + 1)));
		["front", "back", "both"].forEach((v) => act(__("View") + ": " + __(v), "eye", () => this.setView(v)));
		FSA.FIGURES.forEach((f) => act(__("Figure") + ": " + __(f.label), "user", () => this.setFigure({ type: f.id })));
		FSA.STYLES.forEach((s) => items.push({ label: __(s.label), sub: __(s.cat), img: this.styleThumb(s.id), kind: __("Garment"), fn: () => this.addStyle(s.id) }));
		FSA.TEMPLATES.forEach((t) => items.push({ label: __(t.name), sub: __(t.cat) + " · " + __((FSA.FIGURES.find((f) => f.id === t.fig) || {}).label || ""), icon: "tpl", kind: __("Template"), fn: () => this.useTemplate(t) }));
		FSA.TEXT_STYLES.forEach((t) => items.push({ label: __(t.n), sub: t.el.font, icon: "type", kind: __("Text style"), fn: () => this.addEl(this.makeItem({ kind: "text", el: t.el })) }));
		FSA.LOCKUPS.forEach((l) => items.push({ label: __(l.n), icon: "layers", kind: __("Lockup"), fn: () => this.addLockup(l) }));
		FSA.TRIMS.forEach((t) => items.push({ label: __(t[1]), sub: __((FSA.TRIM_FAMILIES.find((f) => f[0] === FSA.TRIM_FAMILY[t[0]]) || [0, ""])[1]), icon: "trim", kind: __("Trim"), fn: () => this.addEl(this.makeItem({ kind: "trim", id: t[0] })) }));
		Object.keys(FSA_ASSETS.icons).forEach((n) => items.push({ label: n.replace(/-/g, " "), iconSvg: FSA_ASSETS.icons[n], kind: __("Icon"), fn: () => this.addEl(this.makeItem({ kind: "icon", id: n })) }));
		FSA.PALETTES.forEach((p) => items.push({ label: __(p[0]), sub: __(p[1]), pal: p[2], kind: __("Colour theme"), fn: () => this.applyPalette(p[2]) }));
		const bg = document.createElement("div");
		bg.className = "fsa-modal-bg fsa-cmd-bg";
		bg.innerHTML = `<div class="fsa-cmd"><div class="in">${I("search")}<input placeholder="${__("Search garments, templates, text, icons, trims, colours, actions…")}" autofocus><kbd>Esc</kbd></div><div class="res"></div><div class="ft"><span><kbd>↑</kbd><kbd>↓</kbd> ${__("move")}</span><span><kbd>Enter</kbd> ${__("choose")}</span><span>${items.length} ${__("items")}</span></div></div>`;
		document.body.appendChild(bg);
		const inp = bg.querySelector("input"), res = bg.querySelector(".res");
		let cur = 0, shown = [];
		const close = () => bg.remove();
		const draw = () => {
			const q = inp.value.trim().toLowerCase();
			const words = q.split(/\s+/).filter(Boolean);
			shown = (q ? items.filter((it) => words.every((w) => (it.label + " " + (it.sub || "") + " " + it.kind).toLowerCase().includes(w))) : items.filter((it) => it.kind === __("Action")).concat(items.filter((it) => it.kind === __("Template")).slice(0, 6))).slice(0, 60);
			cur = Math.min(cur, Math.max(0, shown.length - 1));
			res.innerHTML = shown.length ? shown.map((it, i) => `<div class="ri ${i === cur ? "on" : ""}" data-i="${i}">${it.img ? `<img src="${it.img}">` : it.iconSvg ? `<svg viewBox="0 0 24 24" ${it.iconSvg.m === "o" ? 'fill="none" stroke="#374151" stroke-width="1.8"' : 'fill="#374151"'}>${it.iconSvg.s}</svg>` : it.pal ? `<span class="pl">${it.pal.slice(0, 4).map((c) => `<i style="background:${c}"></i>`).join("")}</span>` : I(it.icon || "arrowr")}<div class="t"><b>${esc(it.label)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ""}</div><span class="k">${esc(it.kind)}</span>${it.hint ? `<kbd>${esc(it.hint)}</kbd>` : ""}</div>`).join("") : `<div class="fsa-empty">${__("No matches")}</div>`;
			res.querySelectorAll("[data-i]").forEach((r) => r.addEventListener("click", () => { const it = shown[r.dataset.i]; close(); it.fn(); }));
			const on = res.querySelector(".on");
			if (on) on.scrollIntoView({ block: "nearest" });
		};
		inp.addEventListener("input", () => { cur = 0; draw(); });
		inp.addEventListener("keydown", (e) => {
			if (e.key === "ArrowDown") { cur = Math.min(shown.length - 1, cur + 1); draw(); e.preventDefault(); }
			else if (e.key === "ArrowUp") { cur = Math.max(0, cur - 1); draw(); e.preventDefault(); }
			else if (e.key === "Enter") { const it = shown[cur]; if (it) { close(); it.fn(); } e.preventDefault(); }
			else if (e.key === "Escape") close();
			e.stopPropagation();
		});
		bg.addEventListener("pointerdown", (e) => { if (e.target === bg) close(); });
		draw();
		setTimeout(() => inp.focus(), 20);
	};

	// ---------- presentation layouts ----------
	const oldExport = S.exportDialog;
	S.exportDialog = function () {
		const d = new frappe.ui.Dialog({
			title: __("Export"),
			fields: [
				{ fieldname: "layout", label: __("Layout"), fieldtype: "Select", options: ["Mockup image", "Lookbook card", "Tech flat sheet", "Colourway line sheet", "SVG vector", "Design file (.json)", "Tech pack (PDF)"].join("\n"), default: "Mockup image" },
				{ fieldname: "html_help", fieldtype: "HTML", options: `<div class="fsa-layouts">${[["Mockup image", "Front, back or both on the mannequin"], ["Lookbook card", "Hero image with details, colours and artwork list"], ["Tech flat sheet", "Black-line flats, front + back, with specs"], ["Colourway line sheet", "Every colourway side by side"]].map(([k, l]) => `<div class="ly"><b>${__(k)}</b><span>${__(l)}</span></div>`).join("")}</div>` },
				{ fieldname: "format", label: __("File type"), fieldtype: "Select", options: "PNG\nJPG", default: "PNG", depends_on: "eval:!['SVG vector','Design file (.json)','Tech pack (PDF)'].includes(doc.layout)" },
				{ fieldname: "views", label: __("Show"), fieldtype: "Select", options: "Front and back\nFront\nBack", default: "Front and back", depends_on: "eval:['Mockup image','SVG vector'].includes(doc.layout)" },
				{ fieldname: "size", label: __("Size"), fieldtype: "Select", options: "Web (1000 px)\nHigh quality (2000 px)\nPrint (4000 px)", default: "High quality (2000 px)", depends_on: "eval:!['SVG vector','Design file (.json)','Tech pack (PDF)'].includes(doc.layout)" },
				{ fieldname: "bg", label: __("Background"), fieldtype: "Select", options: "Design background\nWhite\nTransparent", default: "Design background", depends_on: "eval:doc.layout=='Mockup image' || doc.layout=='SVG vector'" },
				{ fieldname: "fig", label: __("Show mannequin"), fieldtype: "Check", default: (this.d.mode || "mannequin") === "mannequin" ? 1 : 0, depends_on: "eval:doc.layout=='Mockup image' || doc.layout=='SVG vector'" },
				{ fieldname: "foot", label: __("Add name, code and logo at the bottom"), fieldtype: "Check", default: 1, depends_on: "eval:doc.layout=='Mockup image'" },
			],
			primary_action_label: __("Export"),
			primary_action: async (v) => {
				d.hide();
				const base = (this.d.title || "design").replace(/[^\w\- ]+/g, "").trim() || "design";
				if (v.layout === "Design file (.json)") { this.d.spec = this.buildSpec(); return this.download("data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ app: "Fibersoft Apparel Studio", v: 2, design: this.d, meta: this.meta, sizes: this.sizes }, null, 1)), base + ".json"); }
				if (v.layout === "Tech pack (PDF)") return this.techPack();
				const h = (v.size || "").startsWith("Web") ? 1000 : (v.size || "").startsWith("Print") ? 4000 : 2000;
				const type = v.format === "JPG" ? "image/jpeg" : "image/png", ext = type === "image/jpeg" ? ".jpg" : ".png";
				const views = v.views === "Front" ? ["front"] : v.views === "Back" ? ["back"] : ["front", "back"];
				frappe.dom.freeze(__("Rendering…"));
				try {
					if (v.layout === "SVG vector") {
						const dd = Object.assign({}, this.d, { figure: Object.assign({}, this.d.figure, { show: !!v.fig }), bg: v.bg === "Transparent" ? "" : v.bg === "White" ? "#ffffff" : this.d.bg });
						return this.download("data:image/svg+xml;charset=utf-8," + encodeURIComponent(await FSA.exportSVG(dd, views, { transparent: v.bg === "Transparent" })), base + ".svg");
					}
					if (v.layout === "Lookbook card") return this.download(await this.lookbook(h, type), base + "-lookbook" + ext);
					if (v.layout === "Tech flat sheet") return this.download(await this.techFlat(h, type), base + "-tech-flat" + ext);
					if (v.layout === "Colourway line sheet") return this.download(await this.colorwaySheet(this.d, h, type), base + "-colourways" + ext);
					const transparent = v.bg === "Transparent" && type === "image/png";
					const dd = Object.assign({}, this.d, { figure: Object.assign({}, this.d.figure, { show: !!v.fig }), mode: v.fig ? this.d.mode : this.d.mode || "ghost", bg: transparent ? "" : v.bg === "White" ? "#ffffff" : this.d.bg });
					const footer = v.foot ? [this.d.title, [this.name, (this.d.colorways[this.d.cw || 0] || {}).name].filter(Boolean).join(" · ")] : null;
					let img = await FSA.exportImage(dd, views, { height: h, type, transparent, footer, labels: views.length > 1 });
					if (v.foot) img = await this.stampLogo(img, type);
					this.download(img, base + (views.length > 1 ? "-sheet" : "-" + views[0]) + ext);
				} finally { frappe.dom.unfreeze(); }
			},
		});
		d.show();
		void oldExport;
	};
	S.fitText = function (cx, t, max) { t = String(t); if (cx.measureText(t).width <= max) return t; while (t.length > 3 && cx.measureText(t + "…").width > max) t = t.slice(0, -1); return t + "…"; };
	S.canvasFrom = async function (w, h, bg) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const cx = cv.getContext("2d"); cx.fillStyle = bg || "#ffffff"; cx.fillRect(0, 0, w, h); return [cv, cx]; };
	S.solidBg = function () { const b = this.d.bg || "#ffffff"; return b.includes(":") ? b.split(":")[1].split(",")[0] : b; };
	S.stampLogo = async function (img, type) {
		const im = await this.loadImg(img), logo = await this.loadImg(FSA_ASSETS.logo);
		const [cv, cx] = await this.canvasFrom(im.width, im.height, "#ffffff");
		cx.drawImage(im, 0, 0);
		const s = Math.round(im.height * 0.032);
		cx.globalAlpha = 0.95;
		cx.drawImage(logo, Math.round(im.width / 2 - s / 2), im.height - s - Math.round(s * 0.35), s, s);
		return cv.toDataURL(type || "image/png", 0.92);
	};
	S.lookbook = async function (h, type) {
		const H = h, W = Math.round(h * 1.5), pad = Math.round(H * 0.045);
		const [cv, cx] = await this.canvasFrom(W, H, "#ffffff");
		const hero = await this.loadImg(await FSA.exportImage(this.d, ["front"], { height: H - pad * 2 }));
		const back = await this.loadImg(await FSA.exportImage(this.d, ["back"], { height: Math.round(H * 0.42) }));
		const logo = await this.loadImg(FSA_ASSETS.logo);
		cx.fillStyle = this.solidBg(); cx.fillRect(0, 0, Math.round(W * 0.52), H);
		const hw = hero.width * ((H - pad * 2) / hero.height);
		cx.drawImage(hero, Math.round(W * 0.26 - hw / 2), pad, hw, H - pad * 2);
		const x0 = Math.round(W * 0.56), fs = (f) => Math.round(H * f);
		cx.fillStyle = "#b8892e"; cx.font = `800 ${fs(0.022)}px Montserrat, Arial`; cx.fillText((this.d.colorways[this.d.cw || 0] || {}).name ? __("COLLECTION") + " · " + ((this.d.colorways[this.d.cw || 0] || {}).name || "").toUpperCase() : __("COLLECTION"), x0, pad + fs(0.03));
		cx.fillStyle = "#111827"; cx.font = `800 ${fs(0.058)}px Montserrat, Arial`; cx.fillText(this.d.title || "", x0, pad + fs(0.1));
		cx.fillStyle = "#6b7280"; cx.font = `400 ${fs(0.024)}px Montserrat, Arial`; cx.fillText([this.name, this.d.pieces.map((p) => __(FSA.STYLE[p.style].label)).join(" + ")].filter(Boolean).join(" · ").slice(0, 70), x0, pad + fs(0.145));
		// colour swatches
		let y = pad + fs(0.2), sx = x0;
		cx.fillStyle = "#111827"; cx.font = `800 ${fs(0.02)}px Montserrat, Arial`; cx.fillText(__("COLOURS"), x0, y); y += fs(0.02);
		const seen = new Set();
		this.d.pieces.forEach((p) => this.partsOf(p).forEach((k) => { const c = FSA.base(FSA.colorOf(p, k)); if (seen.has(c) || seen.size >= 8) return; seen.add(c); cx.fillStyle = c; cx.strokeStyle = "#d1d5db"; cx.lineWidth = 2; cx.beginPath(); cx.arc(sx + fs(0.025), y + fs(0.03), fs(0.025), 0, Math.PI * 2); cx.fill(); cx.stroke(); sx += fs(0.065); }));
		y += fs(0.09);
		// artwork list
		const spec = this.buildSpec();
		cx.fillStyle = "#111827"; cx.font = `800 ${fs(0.02)}px Montserrat, Arial`; cx.fillText(__("ARTWORK"), x0, y); y += fs(0.035);
		cx.font = `400 ${fs(0.02)}px Montserrat, Arial`; cx.fillStyle = "#374151";
		(spec.art.length ? spec.art.slice(0, 5) : [{ desc: __("Plain garment — no artwork"), placement: "", method: "" }]).forEach((a) => { cx.fillText(this.fitText(cx, "• " + a.desc + (a.placement ? " — " + a.placement : "") + (a.method ? " · " + a.method : ""), W - x0 - pad), x0, y); y += fs(0.032); });
		const bw = back.width * ((H * 0.42) / back.height);
		cx.fillStyle = "#f6f7f9"; cx.fillRect(x0, H - pad - H * 0.42, W - x0 - pad, H * 0.42);
		cx.drawImage(back, x0 + (W - x0 - pad) / 2 - bw / 2, H - pad - H * 0.42, bw, H * 0.42);
		cx.fillStyle = "#9ca3af"; cx.font = `800 ${fs(0.016)}px Montserrat, Arial`; cx.fillText(__("BACK"), x0 + fs(0.015), H - pad - H * 0.42 + fs(0.03));
		const ls = fs(0.05);
		cx.drawImage(logo, W - pad - ls, pad - fs(0.005), ls, ls);
		return cv.toDataURL(type || "image/png", 0.92);
	};
	S.techFlat = async function (h, type) {
		const d = JSON.parse(JSON.stringify(this.d));
		d.mode = "sketch"; d.bg = "#ffffff";
		const H = h, W = Math.round(h * 1.45), pad = Math.round(H * 0.04);
		const [cv, cx] = await this.canvasFrom(W, H, "#ffffff");
		const img = await this.loadImg(await FSA.exportImage(d, ["front", "back"], { height: Math.round(H * 0.8), labels: true }));
		const iw = Math.min(W * 0.68, img.width * ((H * 0.8) / img.height)), ih = img.height * (iw / img.width);
		cx.drawImage(img, pad, pad + (H - ih) / 2 - pad / 2, iw, ih);
		const x0 = pad * 2 + iw, fs = (f) => Math.round(H * f);
		cx.strokeStyle = "#e5e7eb"; cx.lineWidth = 2; cx.strokeRect(x0 - pad / 2, pad, W - x0 - pad / 2, H - pad * 2);
		const logo = await this.loadImg(FSA_ASSETS.logo);
		cx.drawImage(logo, x0, pad + fs(0.02), fs(0.06), fs(0.06));
		cx.fillStyle = "#111827"; cx.font = `800 ${fs(0.03)}px Montserrat, Arial`; cx.fillText(__("TECH FLAT"), x0 + fs(0.075), pad + fs(0.05));
		cx.font = `400 ${fs(0.02)}px Montserrat, Arial`; cx.fillStyle = "#6b7280"; cx.fillText(this.fitText(cx, [this.name, this.d.title].filter(Boolean).join(" · "), W - x0 - fs(0.1)), x0 + fs(0.075), pad + fs(0.078));
		let y = pad + fs(0.14);
		const spec = this.buildSpec();
		const maxW = W - x0 - pad * 1.2;
		const line = (t, bold) => {
			cx.font = `${bold ? 800 : 400} ${fs(0.019)}px Montserrat, Arial`; cx.fillStyle = bold ? "#111827" : "#374151";
			const words = String(t).split(" "); let ln = "";
			words.forEach((w) => { const test = ln ? ln + " " + w : w; if (cx.measureText(test).width > maxW && ln) { if (y < H - pad * 1.5) cx.fillText(ln, x0, y); y += fs(0.026); ln = "  " + w; } else ln = test; });
			if (y < H - pad * 1.5) cx.fillText(ln, x0, y);
			y += fs(bold ? 0.032 : 0.028);
		};
		spec.pieces.forEach((p) => { line(p.label, true); line(__("Fabric") + ": " + p.fabric); p.colours.slice(0, 4).forEach((c) => line(c.part + ": " + c.value)); y += fs(0.01); });
		if (spec.art.length) { line(__("Artwork"), true); spec.art.slice(0, 6).forEach((a, i) => line(`${i + 1}. ${a.desc} · ${a.w_cm}×${a.h_cm} cm · ${a.method}`)); }
		return cv.toDataURL(type || "image/png", 0.92);
	};
	const oldSheet = S.colorwaySheet;
	S.colorwaySheet = async function (design, h, type) {
		const dd = Object.assign({}, design, { bg: this.solidBg() });
		const saved = this.d.bg;
		this.d.bg = this.solidBg();
		try { return await oldSheet.call(this, dd, h, type); } finally { this.d.bg = saved; }
	};
})();

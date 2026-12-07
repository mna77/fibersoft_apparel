/* Fibersoft Apparel Studio — panels, inspector, dialogs, save / export / attach */
(function () {
	const FSA = window.FSA;
	const { esc, r1, clamp } = FSA.u;
	const I = FSA.I, svgURI = FSA.svgURI;
	const __ = window.__ || ((s) => s);
	const S = FSA.Studio.prototype;
	const html = (el, s) => { el.innerHTML = s; return el; };
	const swatchBg = (spec) => {
		if (!spec || typeof spec === "string") return `background:${spec || "#fff"}`;
		if (spec.p === "image" && spec.img) return `background:url('${spec.img}') center/cover`;
		const pf = FSA.paint(spec, "sw");
		const s = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><defs>${pf.def}</defs><rect width="40" height="40" fill="${pf.fill}"/></svg>`;
		return `background:url('${svgURI(s)}') center/cover`;
	};
	FSA.swatchBg = swatchBg;
	const descFill = (spec) => (typeof spec === "string" ? spec.toUpperCase() : `${(FSA.PATTERNS.find((p) => p[0] === spec.p) || [0, spec.p])[1]} ${[spec.c1, spec.c2, spec.c3].filter(Boolean).join(" / ").toUpperCase()}`);
	FSA.descFill = descFill;

	// ---------- left panel ----------
	S.renderLeft = function () {
		const t = this.tab, box = this.$("left");
		const titles = { garments: __("Garments"), templates: __("Templates"), text: __("Text"), uploads: __("Uploads & images"), graphics: __("Shapes & graphics"), trims: __("Trims & details"), colours: __("Colours, patterns & fabrics"), figure: __("Figure & display"), layers: __("Layers"), designs: __("My designs") };
		this.$("lefttitle").textContent = titles[t] || "";
		this["left_" + t] && this["left_" + t](box);
	};
	S.styleThumb = function (id) {
		const f = this.d.figure.type;
		this.thumbs[f] = this.thumbs[f] || {};
		if (!this.thumbs[f][id]) {
			const st = FSA.STYLE[id];
			const fig = st.kids && (f === "men" || f === "women") ? (st.id.startsWith("onesie") || st.id === "romper" || st.id === "sleepsuit" ? "baby" : "boys") : f;
			const s = FSA.thumbStyle(id, fig);
			this.thumbs[f][id] = svgURI(s);
		}
		return this.thumbs[f][id];
	};
	S.left_garments = function (box) {
		const cat = this._gcat || "All", q = (this._gq || "").toLowerCase();
		const used = new Set(this.d.pieces.map((p) => p.style));
		const list = FSA.STYLES.filter((s) => (cat === "All" || s.cat === cat) && (!q || (s.label + " " + s.cat).toLowerCase().includes(q)));
		html(box, `<div class="fsa-search">${I("search")}<input class="fsa-in" data-q placeholder="${__("Search garments…")}" value="${esc(this._gq || "")}"></div>
<div class="fsa-chips">${["All", ...FSA.CATS].map((c) => `<span class="fsa-chip ${c === cat ? "on" : ""}" data-c="${esc(c)}">${__(c)}</span>`).join("")}</div>
<div class="fsa-mini" style="margin-bottom:8px">${__("Click to dress the figure, or drag onto the canvas. Tops, bottoms, socks and headwear combine into a full outfit.")}</div>
<div class="fsa-grid">${list.map((s) => `<div class="fsa-card ${used.has(s.id) ? "on" : ""}" draggable="true" data-s="${s.id}" title="${esc(__(s.label))}"><img loading="lazy" src="${this.styleThumb(s.id)}"><div class="cap">${esc(__(s.label))}</div></div>`).join("") || `<div class="fsa-empty">${__("Nothing found")}</div>`}</div>`);
		box.querySelector("[data-q]").addEventListener("input", (e) => { this._gq = e.target.value; clearTimeout(this._gqt); this._gqt = setTimeout(() => { this.left_garments(box); const i = box.querySelector("[data-q]"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 200); });
		box.querySelectorAll("[data-c]").forEach((c) => c.addEventListener("click", () => { this._gcat = c.dataset.c; this.left_garments(box); }));
		box.querySelectorAll("[data-s]").forEach((c) => {
			c.addEventListener("click", () => this.addStyle(c.dataset.s));
			c.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/fsa", JSON.stringify({ kind: "style", id: c.dataset.s })));
		});
	};
	S.left_templates = function (box) {
		const cat = this._tcat || "All";
		const list = FSA.TEMPLATES.filter((t) => cat === "All" || t.cat === cat);
		this._tthumbs = this._tthumbs || {};
		const thumb = (t) => {
			const key = t.id + (this.opt.adapt ? this.d.figure.type : t.fig);
			if (!this._tthumbs[key]) this._tthumbs[key] = svgURI(FSA.thumbDesign(FSA.buildTemplate(t, this.opt.adapt ? this.d.figure.type : null), key));
			return this._tthumbs[key];
		};
		html(box, `<label class="fsa-chk"><input type="checkbox" data-adapt ${this.opt.adapt ? "checked" : ""}> ${__("Fit templates to the current figure")}</label>
<div class="fsa-chips">${["All", ...FSA.TPL_CATS, "Saved"].map((c) => `<span class="fsa-chip ${c === cat ? "on" : ""}" data-c="${esc(c)}">${__(c === "Saved" ? "My templates" : c)}</span>`).join("")}</div>
<div class="fsa-grid g2" data-list>${cat === "Saved" ? `<div class="fsa-empty">${__("Loading…")}</div>` : list.map((t) => `<div class="fsa-card" data-t="${t.id}"><img loading="lazy" src="${thumb(t)}"><div class="cap">${esc(__(t.name))}</div><div class="sub">${esc(__(t.cat))}</div></div>`).join("")}</div>`);
		box.querySelector("[data-adapt]").addEventListener("change", (e) => { this.opt.adapt = e.target.checked; this.left_templates(box); });
		box.querySelectorAll("[data-c]").forEach((c) => c.addEventListener("click", () => { this._tcat = c.dataset.c; this.left_templates(box); }));
		box.querySelectorAll("[data-t]").forEach((c) => c.addEventListener("click", () => this.useTemplate(FSA.TEMPLATES.find((t) => t.id === c.dataset.t))));
		if (cat === "Saved") {
			frappe.call("fibersoft_apparel.api.list_designs", { templates: 1 }).then((r) => {
				const rows = r.message || [];
				const l = box.querySelector("[data-list]");
				if (!l) return;
				l.innerHTML = rows.length ? rows.map((d) => `<div class="fsa-card" data-n="${esc(d.name)}"><img src="${esc(d.front_image || "")}"><div class="cap">${esc(d.title)}</div><div class="sub">${esc(d.template_category || "")}</div></div>`).join("") : `<div class="fsa-empty" style="grid-column:1/3">${__("Save any design as a template from Details or More → Save as template.")}</div>`;
				l.querySelectorAll("[data-n]").forEach((c) => c.addEventListener("click", () => this.openDesign(c.dataset.n, true)));
			});
		}
	};
	S.useTemplate = function (t) {
		const go = () => {
			this.push();
			const d = FSA.buildTemplate(t, this.opt.adapt ? this.d.figure.type : null);
			d.figure.tone = this.d.figure.tone;
			d.figure.build = this.opt.adapt ? this.d.figure.build : 1;
			if (this.opt.adapt && d.figure.build !== 1) { const t2 = FSA.buildTemplate(t, this.d.figure.type); d.views = t2.views; }
			this.d = d;
			this.sel = null; this.selPiece = null;
			this.afterLoad();
			this.toast(__("Template loaded") + ": " + __(t.name));
		};
		const hasWork = this.d.pieces.length || this.els("front").length || this.els("back").length;
		if (hasWork) frappe.confirm(__("Replace the current design with this template? You can undo this."), go); else go();
	};
	S.left_text = function (box) {
		const presets = [
			{ n: __("Heading"), el: { text: "HEADLINE", font: "Anton", weight: 400, size: 48, fill: "#111111", ls: 1 } },
			{ n: __("Subheading"), el: { text: "Subheading", font: "Montserrat", weight: 800, size: 24, fill: "#111111" } },
			{ n: __("Body text"), el: { text: "Your text here", font: "Poppins", weight: 400, size: 16, fill: "#111111" } },
			{ n: __("College arch"), el: { text: "UNIVERSITY", font: "Graduate", weight: 400, size: 32, curve: 40, fill: "#f4b400", stroke: "#1b2a4a", sw: 2 } },
			{ n: __("Team number"), el: { text: "23", font: "Graduate", weight: 400, size: 110, fill: "#ffffff", stroke: "#c62828", sw: 4 } },
			{ n: __("Script signature"), el: { text: "Signature", font: "Great Vibes", weight: 400, size: 46, fill: "#111111" } },
			{ n: __("Retro outline"), el: { text: "RETRO", font: "Righteous", weight: 400, size: 50, fill: "#f6e05e", stroke: "#e4572e", sw: 4 } },
			{ n: __("Distressed stamp"), el: { text: "VINTAGE", font: "Black Ops One", weight: 400, size: 46, fill: "#2f3338", effect: "distressed" } },
			{ n: __("Embroidered name"), el: { text: "Ayesha", font: "Pacifico", weight: 400, size: 28, fill: "#c62828", effect: "embroidery", method: "Embroidery" } },
			{ n: __("Comic pop"), el: { text: "WOW!", font: "Bangers", weight: 400, size: 54, fill: "#f6e05e", stroke: "#111111", sw: 3, rot: -8 } },
			{ n: __("Marker hand"), el: { text: "stay wild", font: "Permanent Marker", weight: 400, size: 36, fill: "#111111" } },
			{ n: __("Gradient bold"), el: { text: "SUNSET", font: "Montserrat", weight: 800, size: 46, fill: { p: "gradient", c1: "#f6e05e", c2: "#e91e63", a: 0 } } },
			{ n: __("Tech / esports"), el: { text: "CYBER", font: "Orbitron", weight: 700, size: 40, fill: "#22d3ee", effect: "glow" } },
			{ n: __("Puff 3D"), el: { text: "PUFF", font: "Bebas Neue", weight: 400, size: 60, fill: "#ffffff", effect: "puff", method: "Puff print" } },
		];
		this._tpresets = presets;
		html(box, `<button class="fsa-btn pri" style="width:100%;margin-bottom:12px" data-add>${I("plus")}${__("Add a text box")}</button>
<div class="fsa-mini" style="margin-bottom:8px">${__("Click a style or drag it onto the garment. Double-click text on the canvas to edit it.")}</div>
${presets.map((p, i) => {
		const e = p.el, st = `font-family:'${e.font}';font-weight:${e.weight};font-size:${Math.min(30, e.size * 0.55)}px;color:${typeof e.fill === "string" ? e.fill : e.fill.c2};${e.stroke ? `-webkit-text-stroke:${Math.min(1.5, e.sw / 2)}px ${e.stroke};` : ""}letter-spacing:${(e.ls || 0) / 2}px;line-height:1.1;${typeof e.fill === "string" && e.fill === "#ffffff" ? "background:#1f2937;border-radius:6px;padding:2px 0;" : ""}`;
		return `<div class="fsa-text-preset" draggable="true" data-i="${i}"><div style="${st}">${esc(e.text)}</div><div class="fsa-mini" style="margin-top:3px">${esc(p.n)}</div></div>`;
	}).join("")}
<div class="fsa-sec"><div class="st">${__("Your own font")}</div><button class="fsa-btn sm" data-font>${I("upload")}${__("Upload font (TTF / OTF / WOFF)")}</button><input type="file" accept=".ttf,.otf,.woff,.woff2" data-fontin style="display:none"></div>`);
		box.querySelector("[data-add]").addEventListener("click", () => this.addEl(this.makeItem({ kind: "text", el: presets[1].el })));
		box.querySelectorAll("[data-i]").forEach((c) => {
			c.addEventListener("click", () => this.addEl(this.makeItem({ kind: "text", el: presets[c.dataset.i].el })));
			c.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/fsa", JSON.stringify({ kind: "text", el: presets[c.dataset.i].el })));
		});
		const fi = box.querySelector("[data-fontin]");
		box.querySelector("[data-font]").addEventListener("click", () => fi.click());
		fi.addEventListener("change", async () => {
			const f = fi.files[0];
			if (!f) return;
			if (f.size > 2.5 * 1024 * 1024) { frappe.msgprint(__("Please use a font file under 2.5 MB.")); return; }
			const data = await this.readFile(f);
			const fam = f.name.replace(/\.[^.]+$/, "").replace(/[^\w ]+/g, " ").trim() || "Custom font";
			this.push();
			this.d.fonts = (this.d.fonts || []).filter((x) => x.family !== fam).concat([{ family: fam, data }]);
			this.registerFont(fam, data);
			const el = this.selEl();
			if (el && el.type === "text") { el.font = fam; this.commit(); }
			this.toast(__("Font added") + ": " + fam);
		});
	};
	S.left_uploads = function (box) {
		const ref = this.ref;
		html(box, `<div class="fsa-drop" data-pick>${I("upload", ' style="width:28px;height:28px;color:#7c3aed"')}<b>${__("Upload artwork")}</b>${__("PNG, JPG, SVG, WEBP, GIF · or drop files on the canvas · or paste (Ctrl+V)")}</div>
<div class="fsa-sec"><div class="st">${__("From a web address")}</div><div class="fsa-row"><div class="v"><input class="fsa-in" data-url placeholder="https://…/logo.png"><button class="fsa-btn sm" data-addurl>${__("Add")}</button></div></div></div>
${this.session.length ? `<div class="fsa-sec"><div class="st">${__("Uploaded now")}</div><div class="fsa-uplist">${this.session.slice(0, 12).map((a, i) => `<div class="it" data-ses="${i}" style="background-image:url('${esc(a.file)}')"><span>${esc(a.name || "")}</span></div>`).join("")}</div></div>` : ""}
<div class="fsa-sec"><div class="st">${__("Images on a document")}<span class="r"><a href="#" data-pickdoc>${__("Choose document")}</a></span></div><div data-docimgs>${ref ? `<div class="fsa-mini">${esc(ref.dt)} ${esc(ref.dn)}</div>` : `<div class="fsa-mini">${__("Use images attached to a Sales Order, Customer, Item or any other document — for example the logo a customer sent.")}</div>`}</div></div>
<div class="fsa-sec"><div class="st">${__("Asset library")}<span class="r"><select class="fsa-sel" data-acat style="height:26px;width:auto;font-size:11.5px"><option value="">${__("All")}</option>${["Logo", "Graphic", "Pattern", "Label", "Other"].map((c) => `<option ${this._acat === c ? "selected" : ""}>${c}</option>`).join("")}</select></span></div>
<div class="fsa-search">${I("search")}<input class="fsa-in" data-aq placeholder="${__("Search assets…")}" value="${esc(this._aq || "")}"></div><div class="fsa-uplist" data-assets><div class="fsa-empty" style="grid-column:1/4">${__("Loading…")}</div></div></div>`);
		box.querySelector("[data-pick]").addEventListener("click", () => this.$("file").click());
		box.querySelector("[data-addurl]").addEventListener("click", () => { const u = box.querySelector("[data-url]").value.trim(); if (u) this.addImageURL(u, u.split("/").pop()).catch(() => frappe.msgprint(__("That image could not be loaded."))); });
		box.querySelectorAll("[data-ses]").forEach((c) => c.addEventListener("click", () => { const a = this.session[c.dataset.ses]; this.addImageURL(a.file, a.name); }));
		box.querySelector("[data-pickdoc]").addEventListener("click", (e) => { e.preventDefault(); this.pickDocument((dt, dn) => { this.docSrc = { dt, dn }; this.loadDocImages(box); }); });
		if (this.docSrc || ref) this.loadDocImages(box);
		const loadAssets = () => frappe.call("fibersoft_apparel.api.list_assets", { search: this._aq || "", category: this._acat || "" }).then((r) => {
			const l = box.querySelector("[data-assets]");
			if (!l) return;
			const rows = r.message || [];
			l.innerHTML = rows.length ? rows.map((a) => `<div class="it" draggable="true" data-af="${esc(a.file)}" data-an="${esc(a.asset_name)}" data-aw="${a.width || 0}" data-ah="${a.height || 0}" style="background-image:url('${esc(a.file)}')" title="${esc(a.asset_name)}"><span>${esc(a.asset_name)}</span></div>`).join("") : `<div class="fsa-empty" style="grid-column:1/4">${__("Uploaded artwork is kept here for reuse.")}</div>`;
			l.querySelectorAll("[data-af]").forEach((c) => {
				c.addEventListener("click", () => this.addImageURL(c.dataset.af, c.dataset.an, null, +c.dataset.aw ? { w: +c.dataset.aw, h: +c.dataset.ah } : null));
				c.addEventListener("dragstart", (e) => { const sz = this.fitSize(+c.dataset.aw || 300, +c.dataset.ah || 300); e.dataTransfer.setData("text/fsa", JSON.stringify({ kind: "image", src: c.dataset.af, name: c.dataset.an, w: sz.w, h: sz.h })); });
			});
		});
		loadAssets();
		box.querySelector("[data-aq]").addEventListener("input", (e) => { this._aq = e.target.value; clearTimeout(this._aqt); this._aqt = setTimeout(loadAssets, 300); });
		box.querySelector("[data-acat]").addEventListener("change", (e) => { this._acat = e.target.value; loadAssets(); });
	};
	S.loadDocImages = function (box) {
		const src = this.docSrc || this.ref;
		const el = box.querySelector("[data-docimgs]");
		if (!src || !el) return;
		el.innerHTML = `<div class="fsa-mini">${esc(src.dt)} · ${esc(src.dn)}</div><div class="fsa-uplist" style="margin-top:6px"><div class="fsa-empty" style="grid-column:1/4">${__("Loading…")}</div></div>`;
		frappe.call("fibersoft_apparel.api.doc_images", { doctype: src.dt, name: src.dn }).then((r) => {
			const rows = r.message || [], l = el.querySelector(".fsa-uplist");
			l.innerHTML = rows.length ? rows.map((f) => `<div class="it" data-df="${esc(f.file_url)}" data-dn="${esc(f.file_name)}" style="background-image:url('${esc(f.file_url)}')"><span>${esc(f.file_name)}</span></div>`).join("") : `<div class="fsa-empty" style="grid-column:1/4">${__("No images attached to this document")}</div>`;
			l.querySelectorAll("[data-df]").forEach((c) => c.addEventListener("click", () => this.addImageURL(c.dataset.df, c.dataset.dn)));
		});
	};
	S.pickDocument = function (cb, title) {
		const d = new frappe.ui.Dialog({
			title: title || __("Choose a document"),
			fields: [{ fieldname: "dt", label: __("Document type"), fieldtype: "Link", options: "DocType", reqd: 1, default: (this.ref && this.ref.dt) || "Sales Order", get_query: () => ({ filters: { istable: 0, issingle: 0 } }) }, { fieldname: "dn", label: __("Document"), fieldtype: "Dynamic Link", options: "dt", reqd: 1 }],
			primary_action_label: __("Use"),
			primary_action: (v) => { d.hide(); cb(v.dt, v.dn); },
		});
		d.show();
	};
	S.left_graphics = function (box) {
		const q = (this._iq || "").toLowerCase();
		const icons = Object.keys(FSA_ASSETS.icons || {}).filter((n) => !q || n.includes(q));
		const prev = (sh) => `<svg viewBox="-50 -50 100 100"><path d="${FSA.shapeD(sh, sh === "line" ? 80 : sh === "banner" ? 90 : 80, sh === "line" ? 2 : sh === "banner" ? 30 : 80)}" fill="${sh === "line" ? "none" : "#6d28d9"}" stroke="#6d28d9" stroke-width="${sh === "line" ? 5 : 0}"/></svg>`;
		html(box, `<div class="fsa-sec"><div class="st">${__("Shapes")}</div><div class="fsa-grid g5">${FSA.SHAPES.map(([k, l]) => `<div class="fsa-card ic" draggable="true" data-sh="${k}" title="${esc(__(l))}">${prev(k)}</div>`).join("")}</div></div>
<div class="fsa-sec"><div class="st">${__("Graphics")}</div><div class="fsa-search">${I("search")}<input class="fsa-in" data-iq placeholder="${__("Search graphics…")}" value="${esc(this._iq || "")}"></div>
<div class="fsa-grid g5">${icons.map((n) => { const ic = FSA_ASSETS.icons[n]; return `<div class="fsa-card ic" draggable="true" data-ic="${n}" title="${esc(n.replace(/-/g, " "))}"><svg viewBox="0 0 24 24" ${ic.m === "o" ? 'fill="none" stroke="#374151" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"' : 'fill="#374151"'}>${ic.s}</svg></div>`; }).join("")}</div></div>
<div class="fsa-tip">${__("Tip: any shape, graphic or text can use a pattern or gradient fill — pick it in the colour box on the right.")}</div>`);
		box.querySelectorAll("[data-sh]").forEach((c) => { c.addEventListener("click", () => this.addEl(this.makeItem({ kind: "shape", id: c.dataset.sh }))); c.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/fsa", JSON.stringify({ kind: "shape", id: c.dataset.sh }))); });
		box.querySelectorAll("[data-ic]").forEach((c) => { c.addEventListener("click", () => this.addEl(this.makeItem({ kind: "icon", id: c.dataset.ic }))); c.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/fsa", JSON.stringify({ kind: "icon", id: c.dataset.ic }))); });
		box.querySelector("[data-iq]").addEventListener("input", (e) => { this._iq = e.target.value; clearTimeout(this._iqt); this._iqt = setTimeout(() => { this.left_graphics(box); const i = box.querySelector("[data-iq]"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
	};
	S.left_trims = function (box) {
		this._trimDefs = this._trimDefs || FSA.renderView(FSA.newDesign("men"), "front", { uid: "" }).defs.match(/<radialGradient id="mt(gold|silver)"[\s\S]*?<\/radialGradient>|<pattern id="txmesh"[\s\S]*?<\/pattern>|<linearGradient id="txsheen"[\s\S]*?<\/linearGradient>/g).join("");
		const prev = (t) => {
			const w = t[2], h = t[3], m = Math.max(w, h) * 0.62 + 4;
			const el = { trim: t[0], w, h, fill: /^(patch|label)/.test(t[0]) ? "#ffffff" : "#d8d2c4", accent: /^(patch|label)/.test(t[0]) ? "#1b2a4a" : "", x: 0, y: 0, type: "trim" };
			const defs = [];
			return `<svg viewBox="${-m} ${-m} ${m * 2} ${m * 2}"><defs>${this._trimDefs}${defs.join("")}</defs>${FSA.elMarkup(el, "", defs).replace(/<g class="fsa-el"[^>]*>/, "<g>")}</svg>`;
		};
		const groups = [[__("Pockets"), (t) => t[0].startsWith("pocket")], [__("Closures"), (t) => /^(zip|button|snap|toggle|rivet|eyelet)/.test(t[0])], [__("Labels & patches"), (t) => /^(label|patch)/.test(t[0])], [__("Other details"), (t) => /drawcord|velcro|reflective|tape/.test(t[0])]];
		html(box, `<div class="fsa-mini" style="margin-bottom:6px">${__("Add pockets, zips, buttons, labels and patches anywhere. Garment-level pockets and openings are also in each garment's options.")}</div>` +
			groups.map(([g, f]) => `<div class="fsa-sec"><div class="st">${g}</div><div class="fsa-grid">${FSA.TRIMS.filter(f).map((t) => `<div class="fsa-card" draggable="true" data-tr="${t[0]}" title="${esc(__(t[1]))}"><div style="height:62px;width:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(#fafafa,#f1f2f5)">${prev(t).replace("<svg ", '<svg style="width:54px;height:54px" ')}</div><div class="cap">${esc(__(t[1]))}</div></div>`).join("")}</div></div>`).join(""));
		box.querySelectorAll("[data-tr]").forEach((c) => { c.addEventListener("click", () => this.addEl(this.makeItem({ kind: "trim", id: c.dataset.tr }))); c.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/fsa", JSON.stringify({ kind: "trim", id: c.dataset.tr }))); });
	};
	S.figThumb = function (type) {
		this._fthumb = this._fthumb || {};
		const key = type + this.d.figure.tone;
		if (!this._fthumb[key]) { const d = FSA.newDesign(type); d.bg = ""; d.figure.tone = this.d.figure.tone; this._fthumb[key] = svgURI(FSA.svgString(d, ["front"], { uid: "f" + type, transparent: true, box: FSA.cropBox(d) })); }
		return this._fthumb[key];
	};
	S.left_figure = function (box) {
		const f = this.d.figure;
		html(box, `<div class="fsa-grid g5" style="grid-template-columns:repeat(3,1fr)">${FSA.FIGURES.map((x) => `<div class="fsa-card ${f.type === x.id ? "on" : ""}" data-fig="${x.id}"><img src="${this.figThumb(x.id)}" style="aspect-ratio:3/4"><div class="cap">${__(x.label)}</div></div>`).join("")}</div>
<div class="fsa-sec"><div class="st">${__("Body build")}<span class="r fsa-mini" data-bv>${this.buildLabel(f.build)}</span></div><input type="range" class="fsa-range" style="width:100%" min="0.8" max="1.45" step="0.05" value="${f.build}" data-build><div style="display:flex;justify-content:space-between" class="fsa-mini"><span>${__("Slim")}</span><span>${__("Regular")}</span><span>${__("Plus size")}</span></div></div>
<div class="fsa-sec"><div class="st">${__("Mannequin finish")}</div><div class="fsa-sws" style="grid-template-columns:repeat(5,1fr)">${Object.keys(FSA.TONES).map((t) => `<div class="fsa-sw ${f.tone === t ? "on" : ""}" data-tone="${t}" title="${t}" style="background:linear-gradient(135deg,${FSA.TONES[t][0]},${FSA.TONES[t][1]})"></div>`).join("")}</div></div>
<div class="fsa-sec"><label class="fsa-chk"><input type="checkbox" data-show ${f.show !== false ? "checked" : ""}> ${__("Show mannequin (off = ghost / flat mockup)")}</label><label class="fsa-chk"><input type="checkbox" data-head ${f.head !== false ? "checked" : ""}> ${__("Show head")}</label></div>
<div class="fsa-sec"><div class="st">${__("Background")}</div><div class="fsa-sws">${["#f4f5f7", "#ffffff", "#f5f1e8", "#e9e4d8", "#eef2ff", "#ecfdf5", "#fdf2f8", "#1f2937", "#111111"].map((c) => `<div class="fsa-sw ${this.d.bg === c ? "on" : ""}" data-bg="${c}" style="background:${c}"></div>`).join("")}</div><div class="fsa-row" style="margin-top:8px"><label>${__("Custom")}</label><div class="v"><input type="color" data-bgc value="${this.d.bg && this.d.bg.length === 7 ? this.d.bg : "#f4f5f7"}"></div></div></div>
<div class="fsa-tip">${__("Every garment re-fits itself to the figure in real time — switch between Men, Women, Boys, Girls and Baby, or change the build, and the whole outfit and artwork follow.")}</div>`);
		box.querySelectorAll("[data-fig]").forEach((c) => c.addEventListener("click", () => this.setFigure({ type: c.dataset.fig })));
		const br = box.querySelector("[data-build]");
		br.addEventListener("input", () => { box.querySelector("[data-bv]").textContent = this.buildLabel(+br.value); this.setFigure({ build: +br.value }, true); });
		br.addEventListener("change", () => this.setFigure({ build: +br.value }));
		box.querySelectorAll("[data-tone]").forEach((c) => c.addEventListener("click", () => { this.push(); this.d.figure.tone = c.dataset.tone; this.commit(); this.left_figure(box); }));
		box.querySelector("[data-show]").addEventListener("change", (e) => { this.push(); this.d.figure.show = e.target.checked; this.commit(); });
		box.querySelector("[data-head]").addEventListener("change", (e) => { this.push(); this.d.figure.head = e.target.checked; this.commit(); });
		box.querySelectorAll("[data-bg]").forEach((c) => c.addEventListener("click", () => { this.push(); this.d.bg = c.dataset.bg; this.commit(); this.left_figure(box); }));
		box.querySelector("[data-bgc]").addEventListener("input", (e) => { this.d.bg = e.target.value; this.renderSoon(); });
		box.querySelector("[data-bgc]").addEventListener("change", () => { this.push(); this.commit(); });
	};
	S.buildLabel = (b) => (b < 0.9 ? __("Slim") : b < 1.1 ? __("Regular") : b < 1.25 ? __("Broad") : __("Plus size"));
	// change figure and move artwork with the body (relative to anchors)
	S.setFigure = function (ch, live) {
		const oldB = this.B(), oldAn = {};
		["front", "back"].forEach((v) => (oldAn[v] = FSA.renderView(this.d, v, { uid: "o" }).anchors));
		if (!live && !this._figPushed) this.push();
		this._figPushed = !!live;
		Object.assign(this.d.figure, ch);
		const nb = this.B(), newAn = {};
		["front", "back"].forEach((v) => (newAn[v] = FSA.renderView(this.d, v, { uid: "n" }).anchors));
		const sc = nb.k / oldB.k;
		["front", "back"].forEach((v) => this.els(v).forEach((el) => {
			let best = null, bd = 1e9;
			for (const k in oldAn[v]) { const a = oldAn[v][k]; if (!a || !newAn[v][k]) continue; const dd = Math.hypot(a.x - el.x, a.y - el.y); if (dd < bd) { bd = dd; best = k; } }
			if (best) { const a = oldAn[v][best], b = newAn[v][best]; el.x = b.x + (el.x - a.x) * sc; el.y = b.y + (el.y - a.y) * sc; }
			else { el.x = nb.cx + (el.x - oldB.cx) * sc; el.y = nb.top + (el.y - oldB.top) * sc; }
			if (el.type === "text") { el.size = r1(el.size * sc); if (el.sw) el.sw = r1(el.sw * sc); } else { el.w *= sc; el.h *= sc; }
		}));
		if (live) { this.render(true); return; }
		this.thumbs = {}; this._tthumbs = {};
		this.commit();
		this.render(true);
		if (this.tab === "figure") this.left_figure(this.$("left"));
	};
	S.left_layers = function (box) {
		const icon = (e) => e.type === "text" ? "T" : e.type === "image" ? `<img src="${esc(e.src)}">` : e.type === "icon" ? `<svg viewBox="0 0 24 24" width="18" height="18" ${(FSA_ASSETS.icons[e.icon] || {}).m === "o" ? 'fill="none" stroke="#374151" stroke-width="2"' : 'fill="#374151"'}>${(FSA_ASSETS.icons[e.icon] || {}).s || ""}</svg>` : e.type === "trim" ? "✚" : "◆";
		const name = (e) => e.name && e.type !== "image" ? e.name : e.type === "text" ? String(e.text).split("\n")[0] : e.type === "image" ? (e.name || __("Image")) : e.type === "icon" ? e.icon.replace(/-/g, " ") : e.type === "trim" ? __(FSA.TRIM[e.trim][1]) : __((FSA.SHAPES.find((s) => s[0] === e.shape) || [0, e.shape])[1]);
		const list = (v) => {
			const a = this.els(v).slice().reverse();
			return `<div class="fsa-sec"><div class="st">${v === "front" ? __("Front artwork") : __("Back artwork")}<span class="r fsa-mini">${a.length}</span></div>${a.length ? a.map((e) => `<div class="fsa-layer ${this.sel && this.sel.id === e.id ? "on" : ""}" draggable="true" data-l="${esc(e.id)}"><div class="th">${icon(e)}</div><div class="nm">${esc(name(e))}<div class="fsa-mini">${esc(e.method || "")}</div></div><div class="ac"><button data-la="hide" title="${__("Show / hide")}">${I(e.hidden ? "eyeoff" : "eye")}</button><button data-la="lock" title="${__("Lock")}">${I(e.locked ? "lock" : "unlock")}</button><button data-la="del" title="${__("Delete")}">${I("trash")}</button></div></div>`).join("") : `<div class="fsa-empty">${__("No artwork yet")}</div>`}</div>`;
		};
		html(box, list("front") + list("back") + `<div class="fsa-sec"><div class="st">${__("Garments (outfit)")}</div>${this.d.pieces.map((p) => `<div class="fsa-layer ${this.selPiece && this.selPiece.uid === p.uid ? "on" : ""}" data-p="${p.uid}"><div class="th" style="${swatchBg(FSA.colorOf(p, "body"))}"></div><div class="nm">${esc(__(FSA.STYLE[p.style].label))}<div class="fsa-mini">${esc(__((FSA.FABRICS.find((f) => f[0] === p.fabric) || [0, ""])[1]))}</div></div><div class="ac"><button data-pa="hide">${I(p.hidden ? "eyeoff" : "eye")}</button><button data-pa="del">${I("trash")}</button></div></div>`).join("") || `<div class="fsa-empty">${__("Pick garments from the Garments tab")}</div>`}</div>`);
		box.querySelectorAll("[data-l]").forEach((r) => {
			const id = r.dataset.l;
			r.addEventListener("click", (e) => {
				const f = this.find(id);
				if (!f) return;
				const b = e.target.closest("[data-la]");
				if (b) {
					this.push();
					if (b.dataset.la === "hide") f.el.hidden = !f.el.hidden;
					if (b.dataset.la === "lock") f.el.locked = !f.el.locked;
					if (b.dataset.la === "del") { f.arr.splice(f.idx, 1); if (this.sel && this.sel.id === id) this.sel = null; }
					this.commit(); this.left_layers(box); return;
				}
				this.sel = { view: f.view, id }; this.selPiece = null;
				if (this.view !== "both" && this.view !== f.view) this.setView(f.view);
				this.drawUI(); this.renderProps(); this.renderInfo(); this.left_layers(box);
			});
			r.addEventListener("dragstart", (e) => { this._ldrag = id; e.dataTransfer.effectAllowed = "move"; });
			r.addEventListener("dragover", (e) => { e.preventDefault(); r.classList.add("drag-over"); });
			r.addEventListener("dragleave", () => r.classList.remove("drag-over"));
			r.addEventListener("drop", (e) => {
				e.preventDefault(); e.stopPropagation(); r.classList.remove("drag-over");
				const a = this.find(this._ldrag), b = this.find(id);
				if (!a || !b || a.el === b.el) return;
				this.push();
				a.arr.splice(a.idx, 1);
				const nb = this.find(id);
				b.arr.splice(nb.idx + 1, 0, Object.assign(a.el, {}));
				if (a.view !== b.view) { /* moved to other view */ this.sel = { view: b.view, id: a.el.id }; }
				this.commit(); this.left_layers(box);
			});
		});
		box.querySelectorAll("[data-p]").forEach((r) => r.addEventListener("click", (e) => {
			const p = this.piece(r.dataset.p);
			const b = e.target.closest("[data-pa]");
			if (b) { this.push(); if (b.dataset.pa === "hide") p.hidden = !p.hidden; else { this.d.pieces = this.d.pieces.filter((x) => x !== p); this.selPiece = null; } this.commit(); this.left_layers(box); return; }
			this.sel = null; this.selPiece = { uid: p.uid }; this.drawUI(); this.renderProps(); this.left_layers(box);
		}));
	};
	S.left_designs = function (box) {
		html(box, `<button class="fsa-btn pri" style="width:100%;margin-bottom:10px" data-new>${I("plus")}${__("New design")}</button><div class="fsa-search">${I("search")}<input class="fsa-in" data-dq placeholder="${__("Search by name, customer, garment…")}" value="${esc(this._dq || "")}"></div><div class="fsa-grid g2" data-dl><div class="fsa-empty" style="grid-column:1/3">${__("Loading…")}</div></div>`);
		box.querySelector("[data-new]").addEventListener("click", () => this.wizard());
		const load = () => frappe.call("fibersoft_apparel.api.list_designs", { search: this._dq || "" }).then((r) => {
			const l = box.querySelector("[data-dl]");
			if (!l) return;
			const rows = r.message || [];
			l.innerHTML = rows.length ? rows.map((d) => `<div class="fsa-card ${d.name === this.name ? "on" : ""}" data-n="${esc(d.name)}"><img src="${esc(d.front_image || "")}"><div class="cap">${esc(d.title)}</div><div class="sub">${esc(d.name)} · ${esc(__(d.status || ""))}</div></div>`).join("") : `<div class="fsa-empty" style="grid-column:1/3">${__("No saved designs yet")}</div>`;
			l.querySelectorAll("[data-n]").forEach((c) => c.addEventListener("click", () => this.openDesign(c.dataset.n)));
		});
		load();
		box.querySelector("[data-dq]").addEventListener("input", (e) => { this._dq = e.target.value; clearTimeout(this._dqt); this._dqt = setTimeout(load, 300); });
	};

	// ---------- right panel (inspector) ----------
	S.renderProps = function () {
		const box = this.$("right"), hd = this.$("righttitle");
		const el = this.selEl();
		if (el) return this.propsEl(el, box, hd);
		if (this.selPiece && this.piece(this.selPiece.uid)) return this.propsPiece(this.piece(this.selPiece.uid), box, hd);
		return this.propsDesign(box, hd);
	};
	const row = (label, inner) => `<div class="fsa-row"><label>${label}</label><div class="v">${inner}</div></div>`;
	S.cm = function (px) { const u = this.unit === "inch" ? 2.54 : 1; return r1(px / this.B().pxPerCm / u); };
	S.fromCm = function (v) { const u = this.unit === "inch" ? 2.54 : 1; return v * u * this.B().pxPerCm; };
	S.propsDesign = function (box, hd) {
		hd.innerHTML = `${I("hanger")} ${__("Design")}`;
		const pieces = this.d.pieces;
		html(box, `<div class="fsa-sec"><div class="st">${__("Outfit")}</div>${pieces.length ? pieces.map((p) => `<div class="fsa-part-row" data-p="${p.uid}"><div class="fsa-sw" style="${swatchBg(FSA.colorOf(p, "body"))}"></div><div class="nm">${esc(__(FSA.STYLE[p.style].label))}</div><span class="fsa-mini">${__("Edit")} ›</span></div>`).join("") : `<div class="fsa-empty">${__("Start by choosing a garment or a template on the left.")}</div>`}</div>
<div class="fsa-sec"><div class="st">${__("Quick colour")}</div><div class="fsa-mini" style="margin-bottom:6px">${__("Recolour the main body of every garment")}</div><div class="fsa-sws">${FSA.SWATCHES.slice(0, 27).map((c) => `<div class="fsa-sw" data-qc="${c}" style="background:${c}"></div>`).join("")}</div></div>
<div class="fsa-sec"><div class="st">${__("Shortcuts")}</div><div class="fsa-mini" style="line-height:2">
<span class="fsa-kbd">Ctrl Z</span> ${__("undo")} · <span class="fsa-kbd">Ctrl Y</span> ${__("redo")}<br><span class="fsa-kbd">Ctrl D</span> ${__("duplicate")} · <span class="fsa-kbd">Del</span> ${__("delete")}<br><span class="fsa-kbd">Ctrl C / V</span> ${__("copy, paste images")}<br><span class="fsa-kbd">↑↓←→</span> ${__("nudge")} (<span class="fsa-kbd">Shift</span> ×10)<br><span class="fsa-kbd">+ / −</span> ${__("zoom")} · <span class="fsa-kbd">0</span> ${__("fit")} · <span class="fsa-kbd">Space</span> ${__("pan")}<br><span class="fsa-kbd">[ ]</span> ${__("layer order")} · <span class="fsa-kbd">Ctrl S</span> ${__("save")}</div></div>
<div class="fsa-tip">${__("Click any part of a garment — sleeve, collar, pocket, hood — to recolour it or change its style.")}</div>`);
		box.querySelectorAll("[data-p]").forEach((r) => r.addEventListener("click", () => { this.selPiece = { uid: r.dataset.p }; this.drawUI(); this.renderProps(); }));
		box.querySelectorAll("[data-qc]").forEach((s) => s.addEventListener("click", () => { this.push(); this.d.pieces.forEach((p) => { if (FSA.STYLE[p.style].slot !== "socks") p.colors.body = s.dataset.qc; }); this.commit(); }));
	};
	S.partsOf = function (p) {
		const B = this.B(), keys = [];
		["front", "back"].forEach((v) => FSA.pieceGeo(B, p, v).items.forEach((it) => {
			const k = it.t === "part" && !it.skin ? it.k : it.t === "buttons" || it.t === "dots" || it.t === "cord" || it.t === "teeth" ? it.k : null;
			if (k && !keys.includes(k)) keys.push(k);
		}));
		return keys;
	};
	S.propsPiece = function (p, box, hd) {
		const st = FSA.STYLE[p.style];
		hd.innerHTML = `${I("shirt")} ${esc(__(st.label))}`;
		const same = FSA.STYLES.filter((s) => s.slot === st.slot || (st.slot === "full" && s.slot === "full"));
		const parts = this.partsOf(p);
		const optsHTML = st.gens.map((g, gi) => {
			const o = Object.assign({}, FSA.OPT_DEFAULTS[g[0]] || {}, FSA.genOpts(p, gi));
			const defs = FSA.OPTIONS[g[0]] || [];
			const title = st.gens.length > 1 ? `<div class="fsa-mini" style="font-weight:700;margin:4px 0 6px">${g[0] === "top" ? __("Top part") : __("Bottom part")}</div>` : "";
			const bools = defs.filter((d) => d[2] === "bool" && (!d[3] || d[3](o)));
			return title + defs.filter((d) => d[2] !== "bool" && (!d[3] || d[3](o))).map((d) => {
				if (typeof d[2] === "string" && d[2].startsWith("range")) { const [, a, b] = d[2].split(":"); return row(__(d[1]), `<input type="range" class="fsa-range" min="${a}" max="${b}" value="${o[d[0]] || 0}" data-o="${gi}:${d[0]}" data-num><span class="fsa-mini" style="width:24px">${o[d[0]] || 0}</span>`); }
				return row(__(d[1]), `<select class="fsa-sel" data-o="${gi}:${d[0]}">${d[2].map(([v, l]) => `<option value="${v}" ${(o[d[0]] || "") === v ? "selected" : ""}>${__(l)}</option>`).join("")}</select>`);
			}).join("") + `<div class="fsa-tog">${bools.map((d) => `<label class="fsa-chk"><input type="checkbox" data-o="${gi}:${d[0]}" ${o[d[0]] ? "checked" : ""}>${__(d[1])}</label>`).join("")}</div>`;
		}).join("");
		html(box, `<div class="fsa-sec"><div class="st">${__("Style")}</div>${row(__("Garment"), `<select class="fsa-sel" data-style>${same.map((s) => `<option value="${s.id}" ${s.id === p.style ? "selected" : ""}>${esc(__(s.label))}</option>`).join("")}</select>`)}
<div style="display:flex;gap:6px"><button class="fsa-btn sm" data-hide>${I(p.hidden ? "eyeoff" : "eye")}${p.hidden ? __("Show") : __("Hide")}</button><button class="fsa-btn sm danger" data-rm>${I("trash")}${__("Remove")}</button><button class="fsa-btn sm" data-desel style="margin-left:auto">${__("Done")}</button></div></div>
<div class="fsa-sec"><div class="st">${__("Colours")}<span class="r"><a href="#" data-all>${__("One colour for all")}</a></span></div>${parts.map((k) => { const c = FSA.colorOf(p, k); return `<div class="fsa-part-row ${this.selPiece.part === k ? "on" : ""}" data-part="${k}"><div class="fsa-sw" style="${swatchBg(c)}"></div><div class="nm">${esc(__(FSA.PART_LABELS[k] || k))}</div><span class="hx">${esc(typeof c === "string" ? c.toUpperCase() : __("Pattern"))}</span></div>`; }).join("")}
<div class="fsa-part-row" data-thread><div class="fsa-sw" style="background:${FSA.threadOf(p)}"></div><div class="nm">${__("Stitching thread")}</div><span class="hx">${FSA.threadOf(p).toUpperCase()}</span></div></div>
<div class="fsa-sec"><div class="st">${__("Fabric")}</div>${row(__("Texture"), `<select class="fsa-sel" data-fab>${FSA.FABRICS.map(([k, l]) => `<option value="${k}" ${p.fabric === k ? "selected" : ""}>${__(l)}</option>`).join("")}</select>`)}</div>
<div class="fsa-sec"><div class="st">${__("Construction")}</div>${optsHTML}</div>`);
		box.querySelector("[data-style]").addEventListener("change", (e) => {
			this.push();
			const np = FSA.newPiece(e.target.value);
			np.uid = p.uid;
			if (p.colors.body) np.colors.body = p.colors.body;
			Object.assign(p, { style: np.style, opts: np.opts, colors: np.colors, fabric: np.fabric, thread: np.thread });
			this.commit(); this.renderLeft();
		});
		box.querySelector("[data-hide]").addEventListener("click", () => { this.push(); p.hidden = !p.hidden; this.commit(); });
		box.querySelector("[data-rm]").addEventListener("click", () => { this.push(); this.d.pieces = this.d.pieces.filter((x) => x !== p); this.selPiece = null; this.commit(); this.renderLeft(); });
		box.querySelector("[data-desel]").addEventListener("click", () => { this.selPiece = null; this.drawUI(); this.renderProps(); });
		box.querySelector("[data-all]").addEventListener("click", (e) => {
			e.preventDefault();
			this.openPaint(e.target, FSA.colorOf(p, "body"), (v, first) => { if (first) this.push(); ["body", "sleeves", "collar", "cuffs", "hem", "hood", "pocket", "placket", "waistband", "strap", "front", "brim", "lining"].forEach((k) => { if (k === "lining") delete p.colors[k]; else p.colors[k] = v; }); this.renderSoon(); }, () => this.commit());
		});
		box.querySelectorAll("[data-part]").forEach((r) => r.addEventListener("click", () => {
			const k = r.dataset.part;
			this.selPiece.part = k; this.drawUI();
			box.querySelectorAll("[data-part]").forEach((x) => x.classList.toggle("on", x === r));
			this.openPaint(r.querySelector(".fsa-sw"), FSA.colorOf(p, k), (v, first) => { if (first) this.push(); p.colors[k] = v; this.renderSoon(); r.querySelector(".fsa-sw").setAttribute("style", swatchBg(v)); r.querySelector(".hx").textContent = typeof v === "string" ? v.toUpperCase() : __("Pattern"); }, () => this.commit(), { patterns: !["zip", "buttons", "rivet", "drawcord"].includes(k) });
		}));
		box.querySelector("[data-thread]").addEventListener("click", (e) => this.openPaint(e.currentTarget.querySelector(".fsa-sw"), FSA.threadOf(p), (v, first) => { if (first) this.push(); p.thread = v; this.renderSoon(); }, () => this.commit(), { patterns: false }));
		box.querySelector("[data-fab]").addEventListener("change", (e) => { this.push(); p.fabric = e.target.value; this.commit(); });
		box.querySelectorAll("[data-o]").forEach((inp) => {
			const [gi, key] = inp.dataset.o.split(":");
			const set = (final) => {
				if (final !== "live") this.push();
				p.opts = p.opts || [];
				p.opts[gi] = p.opts[gi] || {};
				p.opts[gi][key] = inp.type === "checkbox" ? inp.checked : inp.dataset.num != null ? +inp.value : inp.value;
				if (final === "live") { if (inp.nextElementSibling) inp.nextElementSibling.textContent = inp.value; this.renderSoon(); }
				else this.commit();
			};
			if (inp.type === "range") { inp.addEventListener("input", () => set("live")); inp.addEventListener("change", () => { this.push(); this.commit(); }); }
			else inp.addEventListener("change", () => set());
		});
	};
	S.propsEl = function (el, box, hd) {
		const types = { text: [__("Text"), "type"], image: [__("Image"), "photo"], shape: [__("Shape"), "shape"], icon: [__("Graphic"), "star"], trim: [__("Trim"), "trim"] };
		hd.innerHTML = `${I(types[el.type][1])} ${types[el.type][0]}`;
		const b = this.bb[el.id] || { w: el.w || 0, h: el.h || 0 };
		const an = (this.geo[this.sel.view] || {}).anchors || {};
		const unit = this.unit === "inch" ? "in" : "cm";
		let spec = "";
		if (el.type === "text") {
			const fonts = FSA.FONTS.concat((FSA.customFonts || []).map((f) => [f.family, 400]));
			spec = `<div class="fsa-sec"><div class="st">${__("Text")}</div><textarea class="fsa-ta" data-f="text" rows="2">${esc(el.text)}</textarea>
${row(__("Font"), `<select class="fsa-sel" data-font>${fonts.map(([f, w]) => `<option value="${esc(f)}|${w}" ${el.font === f && (+el.weight === w || fonts.filter((x) => x[0] === f).length === 1) ? "selected" : ""} style="font-family:'${esc(f)}'">${esc(f)}${fonts.filter((x) => x[0] === f).length > 1 ? (w >= 700 ? " Bold" : " Regular") : ""}</option>`).join("")}</select>`)}
${row(__("Size"), `<input type="range" class="fsa-range" min="4" max="220" step="0.5" value="${el.size}" data-f="size" data-n><input class="fsa-in n" data-f="size" data-n value="${r1(el.size)}">`)}
${row(__("Style"), `<button class="fsa-btn sm ${+el.weight >= 700 ? "on" : ""}" data-tg="bold"><b>B</b></button><button class="fsa-btn sm ${el.italic ? "on" : ""}" data-tg="italic"><i>I</i></button><button class="fsa-btn sm ${el.uppercase ? "on" : ""}" data-tg="uppercase">AA</button><div class="fsa-seg">${["left", "center", "right"].map((a) => `<button data-al="${a}" class="${(el.align || "center") === a ? "on" : ""}">${a === "left" ? "⟸" : a === "right" ? "⟹" : "≡"}</button>`).join("")}</div>`)}
${row(__("Curve"), `<input type="range" class="fsa-range" min="-100" max="100" value="${el.curve || 0}" data-f="curve" data-n><span class="fsa-mini" style="width:28px">${el.curve || 0}</span>`)}
${row(__("Spacing"), `<input type="range" class="fsa-range" min="-5" max="30" step="0.5" value="${el.ls || 0}" data-f="ls" data-n><span class="fsa-mini" style="width:28px">${el.ls || 0}</span>`)}
${String(el.text).includes("\n") ? row(__("Line height"), `<input type="range" class="fsa-range" min="0.7" max="2" step="0.05" value="${el.lh || 1.15}" data-f="lh" data-n>`) : ""}
${row(__("Colour"), `<div class="fsa-sw big" data-paint="fill" style="${swatchBg(el.fill)}"></div><span class="fsa-mini">${esc(descFill(el.fill || "#111"))}</span>`)}
${row(__("Outline"), `<div class="fsa-sw big" data-paint="stroke" style="${swatchBg(el.stroke || "#ffffff")}"></div><input type="range" class="fsa-range" min="0" max="14" step="0.5" value="${el.sw || 0}" data-f="sw" data-n>`)}</div>`;
		} else if (el.type === "image") {
			spec = `<div class="fsa-sec"><div class="st">${__("Image")}</div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="fsa-btn sm" data-img="replace">${I("refresh")}${__("Replace")}</button><button class="fsa-btn sm" data-img="removebg">${I("eraser")}${__("Remove white background")}</button><button class="fsa-btn sm ${el.mono ? "on" : ""}" data-img="mono">${I("drop")}${__("Black & white")}</button><button class="fsa-btn sm" data-img="natural">${I("fit")}${__("Original ratio")}</button></div>
${row(__("Tint"), `<div class="fsa-sw big" data-paint="tint" style="background:${el.tint || "repeating-linear-gradient(45deg,#fff 0 4px,#eee 4px 8px)"}"></div>${el.tint ? `<button class="fsa-btn sm ghost" data-img="notint">${__("Clear")}</button>` : ""}`)}
<label class="fsa-chk"><input type="checkbox" data-ratio ${el.ratio !== false ? "checked" : ""}>${__("Keep proportions when resizing")}</label><input type="file" accept="image/*,.svg" data-replace style="display:none"></div>`;
		} else if (el.type === "shape") {
			spec = `<div class="fsa-sec"><div class="st">${__("Shape")}</div>${row(__("Shape"), `<select class="fsa-sel" data-f="shape">${FSA.SHAPES.map(([k, l]) => `<option value="${k}" ${el.shape === k ? "selected" : ""}>${__(l)}</option>`).join("")}</select>`)}${row(__("Fill"), `<div class="fsa-sw big" data-paint="fill" style="${swatchBg(el.fill)}"></div><span class="fsa-mini">${esc(descFill(el.fill || "#111"))}</span>`)}${row(__("Border"), `<div class="fsa-sw big" data-paint="stroke" style="${swatchBg(el.stroke || "#111111")}"></div><input type="range" class="fsa-range" min="0" max="16" step="0.5" value="${el.sw || 0}" data-f="sw" data-n>`)}</div>`;
		} else if (el.type === "icon") {
			const outline = (FSA_ASSETS.icons[el.icon] || {}).m === "o";
			spec = `<div class="fsa-sec"><div class="st">${__("Graphic")}</div>${row(__("Colour"), `<div class="fsa-sw big" data-paint="fill" style="${swatchBg(el.fill)}"></div><span class="fsa-mini">${esc(descFill(el.fill || "#111"))}</span>`)}${outline ? row(__("Line width"), `<input type="range" class="fsa-range" min="0.5" max="4" step="0.1" value="${el.sw || 2}" data-f="sw" data-n>`) : ""}</div>`;
		} else if (el.type === "trim") {
			const hasText = /label|patch/.test(el.trim);
			spec = `<div class="fsa-sec"><div class="st">${esc(__(FSA.TRIM[el.trim][1]))}</div>${hasText ? row(__("Text"), `<input class="fsa-in" data-f="text" value="${esc(el.text || "")}" placeholder="${__("Label text")}">`) : ""}${row(__("Main colour"), `<div class="fsa-sw big" data-paint="fill" style="${swatchBg(el.fill || "#e9e4d8")}"></div>`)}${row(__("Accent"), `<div class="fsa-sw big" data-paint="accent" style="${swatchBg(el.accent || "#1b2a4a")}"></div>`)}${row(__("Stitching"), `<div class="fsa-sw big" data-paint="thread" style="${swatchBg(el.thread || "#888888")}"></div>`)}</div>`;
		}
		html(box, `${spec}
<div class="fsa-sec"><div class="st">${__("Position & size")}</div>
${row(__("Place at"), `<select class="fsa-sel" data-place><option value="">${__("Choose placement…")}</option>${Object.keys(an).filter((k) => an[k] && PLACES_OK(k)).map((k) => `<option value="${k}">${__(FSA.PLACES[k] || k)}</option>`).join("")}</select>`)}
${row(`${__("Width")} / ${__("Height")}`, `<input class="fsa-in n" data-cm="w" value="${this.cm(b.w)}"><span class="fsa-mini">×</span><input class="fsa-in n" data-cm="h" value="${this.cm(b.h)}"><span class="fsa-mini">${unit}</span>`)}
${row(__("Rotate"), `<input type="range" class="fsa-range" min="-180" max="180" value="${r1(el.rot || 0)}" data-f="rot" data-n><span class="fsa-mini" style="width:30px">${Math.round(el.rot || 0)}°</span>`)}
<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px"><button class="fsa-btn sm" data-x="center" title="${__("Centre on garment")}">${I("center")}${__("Centre")}</button><button class="fsa-btn sm ${el.fx ? "on" : ""}" data-x="fx" title="${__("Flip horizontally")}">${I("fliph")}</button><button class="fsa-btn sm ${el.fy ? "on" : ""}" data-x="fy" title="${__("Flip vertically")}">${I("flipv")}</button><button class="fsa-btn sm" data-x="move" title="${__("Move to the other side")}">${this.sel.view === "front" ? __("→ Back") : __("→ Front")}</button><button class="fsa-btn sm" data-x="mirror" title="${__("Copy to the other side")}">${I("copy")}${__("Copy to other side")}</button></div></div>
<div class="fsa-sec"><div class="st">${__("Look")}</div>
${row(__("Opacity"), `<input type="range" class="fsa-range" min="0.05" max="1" step="0.05" value="${el.opacity == null ? 1 : el.opacity}" data-f="opacity" data-n>`)}
${row(__("Effect"), `<select class="fsa-sel" data-f="effect">${FSA.EFFECTS.map(([k, l]) => `<option value="${k}" ${(el.effect || "") === k ? "selected" : ""}>${__(l)}</option>`).join("")}</select>`)}
${row(__("Blend"), `<select class="fsa-sel" data-f="blend">${[["normal", "Normal"], ["multiply", "Multiply (ink on fabric)"], ["screen", "Screen"], ["overlay", "Overlay"], ["soft-light", "Soft light"]].map(([k, l]) => `<option value="${k}" ${(el.blend || "normal") === k ? "selected" : ""}>${__(l)}</option>`).join("")}</select>`)}
<label class="fsa-chk"><input type="checkbox" data-clip ${el.clip !== false ? "checked" : ""}>${__("Keep inside the garment (clip)")}</label></div>
<div class="fsa-sec"><div class="st">${__("Production")}</div>${row(__("Method"), `<select class="fsa-sel" data-f="method">${FSA.METHODS.map((m) => `<option ${el.method === m ? "selected" : ""}>${__(m)}</option>`).join("")}</select>`)}${row(__("Name"), `<input class="fsa-in" data-f="name" value="${esc(el.name || "")}" placeholder="${__("Layer name (optional)")}">`)}</div>
<div class="fsa-sec" style="display:flex;gap:6px;flex-wrap:wrap"><button class="fsa-btn sm" data-a="dup">${I("copy")}${__("Duplicate")}</button><button class="fsa-btn sm" data-a="front">${I("bring")}${__("To front")}</button><button class="fsa-btn sm" data-a="back">${I("send")}${__("To back")}</button><button class="fsa-btn sm ${el.locked ? "on" : ""}" data-x="lock">${I(el.locked ? "lock" : "unlock")}${el.locked ? __("Locked") : __("Lock")}</button><button class="fsa-btn sm danger" data-a="del">${I("trash")}${__("Delete")}</button></div>`);
		function PLACES_OK(k) { return !!FSA.PLACES[k]; }
		const live = (fn) => { if (!this._lp) { this.push(); this._lp = true; } fn(); this.renderSoon(); clearTimeout(this._lpt); this._lpt = setTimeout(() => { this._lp = false; this.autosave(); this.drawUI(); }, 500); };
		box.querySelectorAll("[data-f]").forEach((inp) => {
			const k = inp.dataset.f;
			const evt = inp.tagName === "SELECT" ? "change" : "input";
			inp.addEventListener(evt, () => {
				let v = inp.value;
				if (inp.dataset.n != null) { v = parseFloat(v); if (isNaN(v)) return; }
				live(() => { el[k] = v; });
				if (inp.type === "range" && inp.nextElementSibling && inp.nextElementSibling.classList.contains("fsa-mini")) inp.nextElementSibling.textContent = k === "rot" ? Math.round(v) + "°" : v;
				if (inp.type === "range") { const twin = box.querySelector(`input.fsa-in[data-f="${k}"]`); if (twin) twin.value = r1(v); }
				if (inp.classList.contains("fsa-in") && inp.dataset.n != null) { const twin = box.querySelector(`input[type=range][data-f="${k}"]`); if (twin) twin.value = v; }
				if (k === "text" && inp.tagName === "TEXTAREA") { clearTimeout(this._tx); this._tx = setTimeout(() => { if (this.tab === "layers") this.renderLeft(); }, 500); }
			});
			if (inp.tagName === "SELECT" && k !== "shape") inp.addEventListener("change", () => setTimeout(() => this.renderProps(), 0));
		});
		const fs = box.querySelector("[data-font]");
		if (fs) fs.addEventListener("change", () => { const [f, w] = fs.value.split("|"); live(() => { el.font = f; el.weight = +w; }); });
		box.querySelectorAll("[data-tg]").forEach((b2) => b2.addEventListener("click", () => {
			this.push();
			const t = b2.dataset.tg;
			if (t === "bold") el.weight = +el.weight >= 700 ? 400 : 700; else el[t] = !el[t];
			this.commit();
		}));
		box.querySelectorAll("[data-al]").forEach((b2) => b2.addEventListener("click", () => { this.push(); el.align = b2.dataset.al; this.commit(); }));
		box.querySelectorAll("[data-paint]").forEach((s) => s.addEventListener("click", () => {
			const k = s.dataset.paint, simple = k === "stroke" || k === "tint" || k === "thread" || k === "accent";
			this.openPaint(s, el[k] || (k === "stroke" ? "#ffffff" : "#111111"), (v, first) => { if (first) this.push(); el[k] = v; if (k === "stroke" && !el.sw) el.sw = 2 * this.B().k; s.setAttribute("style", swatchBg(v)); this.renderSoon(); }, () => this.commit(), { patterns: !simple && el.type !== "trim" });
		}));
		box.querySelectorAll("[data-cm]").forEach((inp) => inp.addEventListener("change", () => {
			const v = parseFloat(inp.value);
			if (!(v > 0)) return;
			this.push();
			const px = this.fromCm(v), bb = this.bb[el.id] || b;
			const s = inp.dataset.cm === "w" ? px / bb.w : px / bb.h;
			if (el.type === "text") { el.size = r1(el.size * s); if (el.sw) el.sw = r1(el.sw * s); }
			else if (el.ratio !== false && el.type !== "shape") { el.w *= s; el.h *= s; }
			else if (inp.dataset.cm === "w") el.w *= s; else el.h *= s;
			this.commit();
		}));
		const pl = box.querySelector("[data-place]");
		pl.addEventListener("change", () => {
			const a = an[pl.value];
			if (!a) return;
			this.push();
			el.x = a.x; el.y = a.y;
			const B = this.B(), cm = B.pxPerCm;
			const target = { leftChest: 9, rightChest: 9, sleeveR: 7, sleeveL: 7, cap: 8, sock: 6, backPocket: 7, yoke: 22, chest: 22, full: 26, back: 28, thighR: 9, thighL: 9, hip: 9, bib: 12 }[pl.value];
			const bb = this.bb[el.id];
			if (target && bb && bb.w) { const s = (target * cm) / Math.max(bb.w, bb.h * 0.8); if (el.type === "text") { el.size = r1(el.size * s); if (el.sw) el.sw = r1(el.sw * s); } else { el.w *= s; el.h *= s; } }
			this.commit();
		});
		box.querySelectorAll("[data-x]").forEach((b2) => b2.addEventListener("click", () => {
			const x = b2.dataset.x;
			this.push();
			if (x === "center") el.x = this.B().cx;
			if (x === "fx" || x === "fy") el[x] = !el[x];
			if (x === "lock") el.locked = !el.locked;
			if (x === "move" || x === "mirror") {
				const other = this.sel.view === "front" ? "back" : "front";
				const f = this.find(el.id);
				const copy = x === "mirror" ? Object.assign(JSON.parse(JSON.stringify(el)), { id: FSA.uid("e") }) : el;
				if (x === "move") f.arr.splice(f.idx, 1);
				const oa = (this.geo[this.sel.view] || {}).anchors || {}, na = FSA.renderView(this.d, other, { uid: "mv" }).anchors;
				const map = { leftChest: "yoke", rightChest: "yoke", chest: "back", full: "back", back: "full", yoke: "leftChest", sleeveR: "sleeveL", sleeveL: "sleeveR" };
				let best = null, bd = 1e9;
				for (const k in oa) { if (!oa[k]) continue; const dd = Math.hypot(oa[k].x - el.x, oa[k].y - el.y); if (dd < bd) { bd = dd; best = k; } }
				const tgt = best && (na[map[best]] || na[best]);
				if (tgt) { copy.x = tgt.x + (el.x - oa[best].x); copy.y = tgt.y + (el.y - oa[best].y); }
				this.els(other).push(copy);
				this.sel = { view: other, id: copy.id };
				if (this.view !== "both") this.view = other;
				this.updateTop();
			}
			this.commit();
		}));
		box.querySelectorAll("[data-a]").forEach((b2) => b2.addEventListener("click", () => this.act(b2.dataset.a)));
		box.querySelector("[data-clip]").addEventListener("change", (e) => { this.push(); el.clip = e.target.checked; this.commit(); });
		if (el.type === "image") {
			const rep = box.querySelector("[data-replace]");
			rep.addEventListener("change", async () => {
				const f = rep.files[0];
				if (!f) return;
				const p = await this.prepImage(await this.readFile(f));
				this.push();
				el.src = p.data; el.name = f.name; el.h = (el.w * p.h) / p.w;
				this.commit();
				this.uploadAndSwap(el.id, p.data, f.name, p.w, p.h);
			});
			box.querySelector("[data-ratio]").addEventListener("change", (e) => { el.ratio = e.target.checked; });
			box.querySelectorAll("[data-img]").forEach((b2) => b2.addEventListener("click", async () => {
				const a = b2.dataset.img;
				if (a === "replace") return rep.click();
				this.push();
				if (a === "mono") el.mono = !el.mono;
				if (a === "notint") delete el.tint;
				if (a === "natural") { try { const i = await this.loadImg(el.src); el.h = (el.w * i.naturalHeight) / i.naturalWidth; } catch (e) { /* ignore */ } }
				if (a === "removebg") {
					try {
						const out = await this.removeBg(el.src);
						el.src = out;
						this.commit();
						this.uploadAndSwap(el.id, out, (el.name || "artwork").replace(/\.\w+$/, "") + "-nobg.png");
						this.toast(__("Background removed"));
						return;
					} catch (e) { frappe.msgprint(__("Could not process this image.")); }
				}
				this.commit();
			}));
		}
	};
	S.removeBg = async function (src) {
		const img = await this.loadImg(src);
		const cv = document.createElement("canvas");
		cv.width = img.naturalWidth; cv.height = img.naturalHeight;
		const cx = cv.getContext("2d");
		cx.drawImage(img, 0, 0);
		const d = cx.getImageData(0, 0, cv.width, cv.height), px = d.data;
		// sample corners for the background colour
		const at = (x, y) => { const i = (y * cv.width + x) * 4; return [px[i], px[i + 1], px[i + 2]]; };
		const cs = [at(0, 0), at(cv.width - 1, 0), at(0, cv.height - 1), at(cv.width - 1, cv.height - 1)];
		const bg = [0, 1, 2].map((c) => cs.reduce((a, s) => a + s[c], 0) / 4);
		for (let i = 0; i < px.length; i += 4) {
			const dd = Math.abs(px[i] - bg[0]) + Math.abs(px[i + 1] - bg[1]) + Math.abs(px[i + 2] - bg[2]);
			if (dd < 40) px[i + 3] = 0; else if (dd < 90) px[i + 3] = Math.min(px[i + 3], Math.round(((dd - 40) / 50) * 255));
		}
		cx.putImageData(d, 0, 0);
		return cv.toDataURL("image/png");
	};

	// ---------- colour / pattern picker ----------
	S.openPaint = function (anchor, value, onChange, onDone, o) {
		o = Object.assign({ patterns: true }, o || {});
		this.closePop();
		let spec = typeof value === "string" ? { p: "solid", c1: value } : JSON.parse(JSON.stringify(value || { p: "solid", c1: "#ffffff" }));
		let first = true;
		const pop = document.createElement("div");
		pop.className = "fsa-pop";
		document.body.appendChild(pop);
		this._pop = pop;
		const emit = () => { const v = spec.p === "solid" ? spec.c1 : JSON.parse(JSON.stringify(spec)); if (v && typeof v === "object") delete v._custom; onChange(v, first); first = false; FSA._recent = [spec.c1].concat((FSA._recent || []).filter((c) => c !== spec.c1)).slice(0, 9); };
		const colorRow = (k, label) => `<div class="fsa-row"><label>${label}</label><div class="v"><input type="color" data-c="${k}" value="${spec[k] || "#ffffff"}" style="width:34px;height:28px;border:0;padding:0;background:none"><input class="fsa-in" data-h="${k}" value="${(spec[k] || "").toUpperCase()}" style="font-family:monospace"></div></div>`;
		const draw = () => {
			const pat = spec.p !== "solid";
			pop.innerHTML = `${o.patterns ? `<div class="fsa-seg" style="width:100%;margin-bottom:10px"><button data-mode="solid" class="${!pat ? "on" : ""}" style="flex:1">${__("Solid")}</button><button data-mode="pattern" class="${pat ? "on" : ""}" style="flex:1">${__("Pattern")}</button></div>` : ""}
${pat ? `<div class="fsa-row"><label>${__("Pattern")}</label><div class="v"><select class="fsa-sel" data-pt>${FSA.PATTERNS.filter((x) => x[0] !== "solid").map(([k, l]) => `<option value="${k}" ${spec.p === k ? "selected" : ""}>${__(l)}</option>`).join("")}</select></div></div>` : ""}
<div class="fsa-sws" style="margin-bottom:8px">${FSA.SWATCHES.map((c) => `<div class="fsa-sw ${spec.c1 === c ? "on" : ""}" data-s="${c}" style="background:${c}"></div>`).join("")}</div>
${(FSA._recent || []).length ? `<div class="fsa-mini" style="margin-bottom:4px">${__("Recent")}</div><div class="fsa-sws" style="margin-bottom:8px">${FSA._recent.map((c) => `<div class="fsa-sw" data-s="${c}" style="background:${c}"></div>`).join("")}</div>` : ""}
${colorRow("c1", pat ? __("Colour 1") : __("Colour"))}
${pat && spec.p !== "image" ? colorRow("c2", __("Colour 2")) : ""}${pat && ["plaid", "camo", "tiedye", "leopard", "floral"].includes(spec.p) ? colorRow("c3", __("Colour 3")) : ""}
${pat ? `<div class="fsa-row"><label>${__("Scale")}</label><div class="v"><input type="range" class="fsa-range" min="0.3" max="4" step="0.1" value="${spec.s || 1}" data-sc></div></div><div class="fsa-row"><label>${__("Angle")}</label><div class="v"><input type="range" class="fsa-range" min="0" max="180" step="5" value="${spec.a || 0}" data-an></div></div>` : ""}
${spec.p === "image" ? `<button class="fsa-btn sm" data-aop style="width:100%">${I("upload")}${spec.img ? __("Change print image") : __("Upload print image (all-over print)")}</button><input type="file" accept="image/*" data-aopf style="display:none">` : ""}
<div style="display:flex;gap:6px;margin-top:8px">${window.EyeDropper ? `<button class="fsa-btn sm" data-eye title="${__("Pick a colour from the screen")}">${I("colorpick")}</button>` : ""}<button class="fsa-btn sm pri" data-ok style="margin-left:auto">${__("Done")}</button></div>`;
			pop.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { spec.p = b.dataset.mode === "solid" ? "solid" : (spec.p !== "solid" ? spec.p : "stripes"); if (spec.p !== "solid" && !spec.c2) spec.c2 = FSA.c.lum(spec.c1 || "#fff") > 0.5 ? "#1b2a4a" : "#ffffff"; emit(); draw(); }));
			const pt = pop.querySelector("[data-pt]");
			if (pt) pt.addEventListener("change", () => {
				spec.p = pt.value;
				const pal = { tiedye: ["#f6a5c0", "#9fd3f0", "#f6e05e"], camo: ["#8a7a3d", "#556b2f", "#3d3b2a"], leopard: ["#e8c39e", "#3b2a1a", "#a0522d"], floral: ["#f5f1e8", "#e4572e", "#0f766e"], plaid: ["#8e1b2e", "#111111", "#f4b400"] }[spec.p];
				if (pal && !spec._custom) { spec.c1 = pal[0]; spec.c2 = pal[1]; spec.c3 = pal[2]; }
				if (!spec.c3) spec.c3 = "#f4b400";
				emit(); draw();
			});
			pop.querySelectorAll("[data-s]").forEach((s) => s.addEventListener("click", () => { spec.c1 = s.dataset.s; emit(); draw(); }));
			pop.querySelectorAll("[data-c]").forEach((c) => c.addEventListener("input", () => { spec[c.dataset.c] = c.value; spec._custom = 1; pop.querySelector(`[data-h="${c.dataset.c}"]`).value = c.value.toUpperCase(); emit(); }));
			pop.querySelectorAll("[data-h]").forEach((c) => c.addEventListener("change", () => { let v = c.value.trim(); if (!v.startsWith("#")) v = "#" + v; if (/^#[0-9a-f]{6}$/i.test(v)) { spec[c.dataset.h] = v.toLowerCase(); emit(); draw(); } }));
			const sc = pop.querySelector("[data-sc]"), an = pop.querySelector("[data-an]");
			if (sc) sc.addEventListener("input", () => { spec.s = +sc.value; emit(); });
			if (an) an.addEventListener("input", () => { spec.a = +an.value; emit(); });
			const aop = pop.querySelector("[data-aop]");
			if (aop) {
				const fi = pop.querySelector("[data-aopf]");
				aop.addEventListener("click", () => fi.click());
				fi.addEventListener("change", async () => {
					const f = fi.files[0]; if (!f) return;
					const p = await this.prepImage(await this.readFile(f), 1600);
					spec.img = p.data; emit(); draw();
					frappe.call("fibersoft_apparel.api.upload_asset", { data_url: p.data, filename: f.name, category: "Pattern" }).then((r) => { if (r.message && spec.img === p.data) { spec.img = r.message.file_url; emit(); } });
				});
			}
			const eye = pop.querySelector("[data-eye]");
			if (eye) eye.addEventListener("click", async () => { try { const r = await new window.EyeDropper().open(); spec.c1 = r.sRGBHex; emit(); draw(); } catch (e) { /* cancelled */ } });
			pop.querySelector("[data-ok]").addEventListener("click", () => this.closePop());
		};
		draw();
		const r = anchor.getBoundingClientRect();
		const ph = Math.min(pop.offsetHeight, window.innerHeight * 0.8);
		pop.style.left = Math.max(8, Math.min(window.innerWidth - 280, r.left - 280)) + "px";
		pop.style.top = Math.max(56, Math.min(window.innerHeight - ph - 8, r.top - 20)) + "px";
		this._popDone = onDone;
		setTimeout(() => { this._popClose = (e) => { if (!pop.contains(e.target)) this.closePop(); }; document.addEventListener("pointerdown", this._popClose, true); }, 0);
	};
	S.closePop = function () {
		if (this._pop) { this._pop.remove(); this._pop = null; document.removeEventListener("pointerdown", this._popClose, true); if (this._popDone) { const f = this._popDone; this._popDone = null; f(); } }
		if (this._menu) { this._menu.remove(); this._menu = null; document.removeEventListener("pointerdown", this._menuClose, true); }
	};
	S.menu = function (anchor, items) {
		this.closePop();
		const m = document.createElement("div");
		m.className = "fsa-menu";
		m.innerHTML = items.map((it, i) => it.sep ? '<div class="ms"></div>' : it.head ? `<div class="mh">${esc(it.head)}</div>` : `<div class="mi" data-i="${i}">${it.icon ? I(it.icon) : ""}<span>${esc(it.label)}</span>${it.k ? `<span class="k">${esc(it.k)}</span>` : ""}</div>`).join("");
		document.body.appendChild(m);
		const r = anchor.getBoundingClientRect();
		m.style.top = r.bottom + 6 + "px";
		m.style.left = Math.max(8, Math.min(window.innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + "px";
		m.querySelectorAll("[data-i]").forEach((x) => x.addEventListener("click", () => { const it = items[x.dataset.i]; this.closePop(); it.fn(); }));
		this._menu = m;
		setTimeout(() => { this._menuClose = (e) => { if (!m.contains(e.target)) this.closePop(); }; document.addEventListener("pointerdown", this._menuClose, true); }, 0);
	};
	S.importMenu = function (btn) {
		this.menu(btn, [
			{ label: __("Images / logos (PNG, JPG, SVG…)"), icon: "photo", fn: () => this.$("file").click() },
			{ label: __("Design file (.json)"), icon: "file", fn: () => this.$("fileimp").click() },
			{ label: __("Images from a document"), icon: "doc", fn: () => this.pickDocument((dt, dn) => { this.docSrc = { dt, dn }; this.setTab("uploads"); }) },
		]);
	};
	S.importFile = async function (f) {
		if (/\.(json|fsad)$/i.test(f.name)) {
			try {
				const data = JSON.parse(await f.text());
				const d = data.design || data;
				if (!d.pieces || !d.views) throw new Error("bad");
				this.push();
				this.d = d;
				if (data.meta) this.meta = Object.assign({ status: "Draft" }, data.meta);
				if (data.sizes) this.sizes = data.sizes;
				this.name = null;
				this.afterLoad();
				this.toast(__("Design imported"));
			} catch (e) { frappe.msgprint(__("This is not a valid Apparel Studio design file.")); }
		} else this.addImageFile(f);
	};
	S.moreMenu = function (btn) {
		this.menu(btn, [
			{ label: __("New design"), icon: "plus", fn: () => this.wizard() },
			{ label: __("Save as a copy"), icon: "copy", fn: () => this.save({ as: true }) },
			{ label: __("Save as template"), icon: "tpl", fn: () => { this.meta.is_template = 1; this.meta.template_category = this.meta.template_category || __("My templates"); this.save({ as: !this.name }); } },
			{ sep: true },
			{ label: __("Open the saved record"), icon: "doc", fn: () => this.name ? frappe.set_route("Form", "Apparel Design", this.name) : frappe.msgprint(__("Save the design first.")) },
			{ label: __("Tech pack (PDF)"), icon: "print", fn: () => this.techPack() },
			{ label: __("Compare colourways"), icon: "swatch", fn: () => this.compareColorways() },
			{ sep: true },
			{ label: __("Clear all artwork"), icon: "eraser", fn: () => frappe.confirm(__("Remove all text, images and graphics from both sides?"), () => { this.push(); this.d.views = { front: [], back: [] }; this.sel = null; this.commit(); }) },
			{ label: __("Restore the last unsaved draft"), icon: "refresh", fn: () => this.restoreDraft(true) },
		]);
	};

	// ---------- colourways ----------
	S.cwSnapshot = function () { const o = {}; this.d.pieces.forEach((p) => (o[p.uid] = { colors: JSON.parse(JSON.stringify(p.colors)), thread: p.thread, fabric: p.fabric })); return o; };
	S.cwApply = function (snap) { this.d.pieces.forEach((p) => { const s = snap && snap[p.uid]; if (s) { p.colors = JSON.parse(JSON.stringify(s.colors)); p.thread = s.thread; p.fabric = s.fabric; } }); };
	S.switchCW = function (i) {
		const cws = this.d.colorways;
		cws[this.d.cw || 0].pieces = this.cwSnapshot();
		this.d.cw = i;
		this.cwApply(cws[i].pieces);
	};
	S.colorwayMenu = function (btn) {
		const cws = this.d.colorways;
		this.menu(btn, [{ head: __("Colourways") }, ...cws.map((c, i) => ({ label: (i === (this.d.cw || 0) ? "● " : "○ ") + c.name, fn: () => { this.push(); this.switchCW(i); this.commit(); } })), { sep: true },
			{ label: __("Add colourway (copy of current)"), icon: "plus", fn: () => frappe.prompt({ fieldname: "n", label: __("Colourway name"), fieldtype: "Data", reqd: 1, default: __("Colourway") + " " + (cws.length + 1) }, (v) => { this.push(); cws[this.d.cw || 0].pieces = this.cwSnapshot(); cws.push({ name: v.n, pieces: this.cwSnapshot() }); this.d.cw = cws.length - 1; this.commit(); this.toast(__("Now editing") + " " + v.n); }, __("New colourway")) },
			{ label: __("Rename current"), icon: "edit", fn: () => frappe.prompt({ fieldname: "n", label: __("Name"), fieldtype: "Data", reqd: 1, default: cws[this.d.cw || 0].name }, (v) => { this.push(); cws[this.d.cw || 0].name = v.n; this.commit(false); }) },
			...(cws.length > 1 ? [{ label: __("Delete current"), icon: "trash", fn: () => { this.push(); cws.splice(this.d.cw || 0, 1); this.d.cw = 0; this.cwApply(cws[0].pieces); this.commit(); } }] : []),
			{ label: __("Compare side by side"), icon: "swatch", fn: () => this.compareColorways() }]);
	};
	S.compareColorways = function () {
		const cws = this.d.colorways, cur = this.d.cw || 0;
		cws[cur].pieces = this.cwSnapshot();
		const cards = cws.map((c, i) => {
			const d = JSON.parse(JSON.stringify(this.d));
			d.pieces.forEach((p) => { const s = c.pieces && c.pieces[p.uid]; if (s) { p.colors = s.colors; p.thread = s.thread; } p.fabric = "none"; });
			return `<div class="fsa-cw-card ${i === cur ? "on" : ""}" data-i="${i}"><img src="${svgURI(FSA.svgString(d, [this.view === "back" ? "back" : "front"], { uid: "cw" + i, box: FSA.cropBox(d) }))}"><b>${esc(c.name)}</b></div>`;
		}).join("");
		const m = this.modal(__("Colourways"), __("Click one to edit it. Add more from the colourway menu."), `<div class="fsa-cw">${cards}<div class="fsa-cw-card" data-add style="display:flex;align-items:center;justify-content:center;flex-direction:column;color:#6d28d9;min-height:280px">${I("plus", ' style="width:28px;height:28px"')}<b>${__("Add colourway")}</b></div></div>`);
		m.querySelectorAll("[data-i]").forEach((c) => c.addEventListener("click", () => { this.push(); this.switchCW(+c.dataset.i); this.commit(); m.closest(".fsa-modal-bg").remove(); }));
		m.querySelector("[data-add]").addEventListener("click", () => { m.closest(".fsa-modal-bg").remove(); this.colorwayMenu(this.root.querySelector('[data-act="colorways"]')); });
	};
	S.modal = function (title, sub, body, wide) {
		const bg = document.createElement("div");
		bg.className = "fsa-modal-bg";
		bg.innerHTML = `<div class="fsa-modal" style="${wide ? "width:min(1100px,100%)" : ""}"><div class="mh"><div><h3>${esc(title)}</h3>${sub ? `<p>${esc(sub)}</p>` : ""}</div><button class="fsa-btn ic ghost" data-x style="margin-left:auto">${I("x")}</button></div><div class="mb">${body}</div></div>`;
		document.body.appendChild(bg);
		bg.querySelector("[data-x]").addEventListener("click", () => bg.remove());
		bg.addEventListener("pointerdown", (e) => { if (e.target === bg) bg.remove(); });
		return bg.querySelector(".mb");
	};

	// ---------- new design wizard ----------
	S.wizard = function (opts) {
		opts = opts || {};
		let fig = this.d.figure.type;
		const popular = ["tshirt", "polo", "hoodie", "hoodie_zip", "sweatshirt", "shirt", "bomber", "denim_jacket", "jeans", "joggers", "shorts", "tshirt_dress", "kurta", "onesie", "cap", "socks_crew"];
		let draft = null;
		try { draft = JSON.parse(localStorage.getItem("fsa-draft") || "null"); } catch (e) { /* blocked */ }
		const body = `<div class="fsa-tabs"><button class="on" data-wt="fresh">${__("Start fresh")}</button><button data-wt="tpl">${__("From a template")}</button><button data-wt="open">${__("Open saved design")}</button></div>
<div data-w="fresh"><div class="fsa-mini" style="margin-bottom:8px;font-weight:600">1 · ${__("Who is it for?")}</div><div class="fsa-figs">${FSA.FIGURES.map((x) => `<div class="fsa-fig ${x.id === fig ? "on" : ""}" data-fig="${x.id}"><img src="${this.figThumb(x.id)}"><b>${__(x.label)}</b></div>`).join("")}</div>
<div class="fsa-mini" style="margin-bottom:8px;font-weight:600">2 · ${__("Pick a garment to start with")} <span style="font-weight:400">(${__("you can add more and combine outfits later")})</span></div><div class="fsa-grid" data-pop style="grid-template-columns:repeat(8,1fr)"></div>
${draft && draft.d && (draft.d.pieces || []).length ? `<div class="fsa-tip" style="margin-top:14px;display:flex;align-items:center;gap:10px">${I("refresh")} <span>${__("You have an unsaved design from")} ${esc(frappe.datetime.comment_when ? frappe.datetime.comment_when(new Date(draft.t).toISOString()) : "")}</span><button class="fsa-btn sm" data-restore style="margin-left:auto">${__("Restore it")}</button></div>` : ""}</div>
<div data-w="tpl" style="display:none"><div class="fsa-grid" style="grid-template-columns:repeat(6,1fr)">${FSA.TEMPLATES.map((t) => `<div class="fsa-card" data-t="${t.id}"><img loading="lazy" src="${svgURI(FSA.thumbDesign(FSA.buildTemplate(t), "w" + t.id))}"><div class="cap">${esc(__(t.name))}</div><div class="sub">${esc(__(t.cat))}</div></div>`).join("")}</div></div>
<div data-w="open" style="display:none"><div class="fsa-grid" data-saved style="grid-template-columns:repeat(6,1fr)"><div class="fsa-empty">${__("Loading…")}</div></div></div>`;
		const m = this.modal(__("New design"), __("Choose a figure and a garment — everything can be changed later."), body, true);
		const bg = m.closest(".fsa-modal-bg");
		const drawPop = () => {
			const old = this.d.figure.type;
			this.d.figure.type = fig;
			m.querySelector("[data-pop]").innerHTML = popular.map((id) => `<div class="fsa-card" data-s="${id}"><img src="${this.styleThumb(id)}"><div class="cap">${esc(__(FSA.STYLE[id].label))}</div></div>`).join("");
			this.d.figure.type = old;
			m.querySelectorAll("[data-s]").forEach((c) => c.addEventListener("click", () => {
				this.push();
				const d = FSA.newDesign(fig);
				d.figure.tone = this.d.figure.tone;
				FSA.addPiece(d, c.dataset.s);
				d.title = __(FSA.STYLE[c.dataset.s].label);
				this.d = d; this.name = null; this.meta = { status: "Draft", customer: (this.meta || {}).customer }; this.sizes = [];
				this.thumbs = {};
				bg.remove();
				this.afterLoad();
				this.setTab("garments");
			}));
		};
		drawPop();
		m.querySelectorAll("[data-fig]").forEach((c) => c.addEventListener("click", () => { fig = c.dataset.fig; m.querySelectorAll("[data-fig]").forEach((x) => x.classList.toggle("on", x === c)); drawPop(); }));
		m.querySelectorAll("[data-wt]").forEach((b) => b.addEventListener("click", () => {
			m.querySelectorAll("[data-wt]").forEach((x) => x.classList.toggle("on", x === b));
			m.querySelectorAll("[data-w]").forEach((x) => (x.style.display = x.dataset.w === b.dataset.wt ? "" : "none"));
			if (b.dataset.wt === "open") frappe.call("fibersoft_apparel.api.list_designs", {}).then((r) => {
				const l = m.querySelector("[data-saved]"), rows = r.message || [];
				l.innerHTML = rows.length ? rows.map((d) => `<div class="fsa-card" data-n="${esc(d.name)}"><img src="${esc(d.front_image || "")}"><div class="cap">${esc(d.title)}</div><div class="sub">${esc(d.name)}</div></div>`).join("") : `<div class="fsa-empty" style="grid-column:1/7">${__("No saved designs yet")}</div>`;
				l.querySelectorAll("[data-n]").forEach((c) => c.addEventListener("click", () => { bg.remove(); this.openDesign(c.dataset.n); }));
			});
		}));
		m.querySelectorAll("[data-t]").forEach((c) => c.addEventListener("click", () => { const t = FSA.TEMPLATES.find((x) => x.id === c.dataset.t); this.push(); this.d = FSA.buildTemplate(t); this.name = null; this.meta = { status: "Draft" }; bg.remove(); this.afterLoad(); }));
		const rs = m.querySelector("[data-restore]");
		if (rs) rs.addEventListener("click", () => { bg.remove(); this.restoreDraft(); });
	};
	S.restoreDraft = function (ask) {
		let dr = null;
		try { dr = JSON.parse(localStorage.getItem("fsa-draft") || "null"); } catch (e) { /* blocked */ }
		if (!dr || !dr.d) { frappe.msgprint(__("No unsaved draft found.")); return; }
		const go = () => { this.push(); this.d = dr.d; this.name = dr.name || null; this.meta = dr.meta || { status: "Draft" }; this.sizes = dr.sizes || []; this.afterLoad(); this.toast(__("Draft restored")); };
		if (ask) frappe.confirm(__("Replace the current canvas with the last unsaved draft?"), go); else go();
	};

	// ---------- details ----------
	S.detailsDialog = function () {
		const m = this.meta;
		const d = new frappe.ui.Dialog({
			title: __("Design details"), size: "large",
			fields: [
				{ fieldname: "title", label: __("Design name"), fieldtype: "Data", reqd: 1, default: this.d.title },
				{ fieldname: "status", label: __("Status"), fieldtype: "Select", options: "Draft\nIn Review\nApproved\nIn Production\nArchived", default: m.status || "Draft" },
				{ fieldname: "season", label: __("Season / collection"), fieldtype: "Data", default: m.season },
				{ fieldtype: "Column Break" },
				{ fieldname: "customer", label: __("Customer"), fieldtype: "Link", options: "Customer", default: m.customer },
				{ fieldname: "item", label: __("Item"), fieldtype: "Link", options: "Item", default: m.item },
				{ fieldname: "fabric", label: __("Fabric / composition"), fieldtype: "Data", default: m.fabric, description: __("e.g. 100% cotton single jersey") },
				{ fieldname: "gsm", label: __("GSM"), fieldtype: "Int", default: m.gsm },
				{ fieldtype: "Section Break", label: __("Size breakdown") },
				{ fieldname: "sizes", fieldtype: "Table", in_place_edit: true, data: (this.sizes || []).map((r) => Object.assign({}, r)), fields: [{ fieldname: "size", label: __("Size"), fieldtype: "Data", in_list_view: 1, reqd: 1 }, { fieldname: "qty", label: __("Qty"), fieldtype: "Int", in_list_view: 1 }, { fieldname: "chest", label: __("Chest"), fieldtype: "Float", in_list_view: 1 }, { fieldname: "length", label: __("Length"), fieldtype: "Float", in_list_view: 1 }, { fieldname: "notes", label: __("Notes"), fieldtype: "Data", in_list_view: 1 }] },
				{ fieldtype: "Section Break", label: __("Template") },
				{ fieldname: "is_template", label: __("Offer this design as a template"), fieldtype: "Check", default: m.is_template },
				{ fieldname: "template_category", label: __("Template category"), fieldtype: "Data", default: m.template_category, depends_on: "is_template" },
			],
			primary_action_label: __("Apply"),
			primary_action: (v) => {
				this.push();
				this.d.title = v.title; this.$("title").value = v.title;
				["status", "season", "customer", "item", "fabric", "gsm", "is_template", "template_category"].forEach((k) => (this.meta[k] = v[k]));
				this.sizes = (v.sizes || []).filter((r) => r.size);
				d.hide();
				this.commit(false);
				this.toast(__("Details updated — remember to save"));
			},
		});
		if (!this.sizes || !this.sizes.length) d.fields_dict.sizes.df.data = ["S", "M", "L", "XL"].map((s) => ({ size: s, qty: 0 }));
		d.fields_dict.sizes.grid.refresh();
		d.show();
	};

	// ---------- spec / save ----------
	S.buildSpec = function () {
		const B = this.B(), spec = { pieces: [], art: [], colorways: this.d.colorways.map((c) => c.name), figure: this.d.figure.type, unit: this.unit };
		const colours = new Set(), methods = new Set();
		this.d.pieces.forEach((p) => {
			const st = FSA.STYLE[p.style];
			const cols = this.partsOf(p).map((k) => { const c = FSA.colorOf(p, k); colours.add(descFill(c)); return { part: __(FSA.PART_LABELS[k] || k), value: descFill(c), hex: FSA.base(c) }; });
			spec.pieces.push({ label: __(st.label), category: __(st.cat), fabric: __((FSA.FABRICS.find((f) => f[0] === p.fabric) || [0, ""])[1]), thread: FSA.threadOf(p), colours: cols });
		});
		["front", "back"].forEach((v) => {
			const an = FSA.renderView(this.d, v, { uid: "sp" }).anchors;
			this.els(v).forEach((e) => {
				if (e.hidden) return;
				let best = "", bd = 1e9;
				for (const k in an) { if (!an[k] || !FSA.PLACES[k]) continue; const dd = Math.hypot(an[k].x - e.x, an[k].y - e.y); if (dd < bd) { bd = dd; best = k; } }
				const b = this.bb[e.id] || { w: e.w || 0, h: e.h || 0 };
				const desc = e.type === "text" ? `"${String(e.text).replace(/\n/g, " ")}"` : e.type === "image" ? (e.name || __("Artwork image")) : e.type === "icon" ? e.icon.replace(/-/g, " ") : e.type === "trim" ? __(FSA.TRIM[e.trim][1]) + (e.text ? ` "${e.text}"` : "") : __((FSA.SHAPES.find((s) => s[0] === e.shape) || [0, e.shape])[1]);
				methods.add(e.method || "Screen print");
				const fromCentre = r1((e.x - B.cx) / B.pxPerCm), fromTop = r1((e.y - B.shY) / B.pxPerCm);
				spec.art.push({ view: v === "front" ? __("Front") : __("Back"), type: e.type, desc, font: e.type === "text" ? e.font : "", colour: e.type === "image" ? (e.mono ? __("Black & white") : __("Full colour")) : descFill(e.fill || "#111111") + (e.stroke && e.sw ? ` + ${__("outline")} ${String(e.stroke).toUpperCase()}` : ""),
					w_cm: r1(b.w / B.pxPerCm), h_cm: r1(b.h / B.pxPerCm), method: e.method || "Screen print", effect: e.effect || "", placement: __(FSA.PLACES[best] || ""), pos: `${fromCentre >= 0 ? "+" : ""}${fromCentre} cm ${__("from centre")}, ${fromTop} cm ${__("below shoulder line")}`, rot: Math.round(e.rot || 0) });
			});
		});
		this.meta.garment_summary = this.d.pieces.map((p) => __(FSA.STYLE[p.style].label)).join(" + ");
		this.meta.colours = Array.from(colours).join(", ").slice(0, 1000);
		this.meta.print_methods = Array.from(methods).join(", ");
		this.meta.figure = this.d.figure.type;
		return spec;
	};
	S.renderImages = async function () {
		const footer = [this.d.title || "", [this.name, (this.d.colorways[this.d.cw || 0] || {}).name].filter(Boolean).join(" · ")];
		const front = await FSA.exportImage(this.d, ["front"], { height: 1100 });
		const back = await FSA.exportImage(this.d, ["back"], { height: 1100 });
		const sheet = await FSA.exportImage(this.d, ["front", "back"], { height: 1100, footer, labels: true });
		return { front, back, sheet };
	};
	S.save = async function (o) {
		o = o || {};
		if (this._saving) return;
		const doSave = async (title) => {
			this._saving = true;
			const btn = this.root.querySelector('[data-act="save"]');
			btn.disabled = true;
			try {
				this.d.title = title;
				this.$("title").value = title;
				this.d.colorways[this.d.cw || 0].pieces = this.cwSnapshot();
				this.d.spec = this.buildSpec();
				const images = await this.renderImages();
				const r = await frappe.call({ method: "fibersoft_apparel.api.save_design", args: { data: JSON.stringify(this.d), name: o.as ? null : this.name, title, images, meta: this.meta, sizes: this.sizes }, freeze: true, freeze_message: __("Saving design…") });
				const m = r.message;
				this.name = m.name;
				this.dirty = false;
				this.updateTop();
				try { history.replaceState(null, "", `/app/apparel-studio?design=${encodeURIComponent(m.name)}`); } catch (e) { /* ignore */ }
				this.toast(__("Saved") + " · " + m.name);
				if (this.tab === "designs") this.renderLeft();
				return m;
			} finally { this._saving = false; btn.disabled = false; }
		};
		if (!this.name || o.as) {
			return new Promise((res) => frappe.prompt({ fieldname: "t", label: __("Design name"), fieldtype: "Data", reqd: 1, default: o.as && this.name ? this.d.title + " " + __("(copy)") : this.d.title }, (v) => doSave(v.t).then(res), o.as ? __("Save as a copy") : __("Save design"), __("Save")));
		}
		return doSave(this.d.title);
	};
	S.openDesign = function (name, asTemplate) {
		frappe.call("fibersoft_apparel.api.get_design", { name }).then((r) => {
			const m = r.message;
			let d;
			try { d = JSON.parse(m.design_json || "{}"); } catch (e) { d = null; }
			if (!d || !d.pieces) { frappe.msgprint(__("This design has no studio data yet.")); return; }
			this.push();
			this.d = d;
			this.d.colorways = this.d.colorways || [{ name: "Main" }];
			if (asTemplate) { this.name = null; this.meta = { status: "Draft" }; this.d.title = m.title; }
			else { this.name = m.name; this.meta = {}; ["status", "customer", "item", "reference_doctype", "reference_name", "is_template", "template_category", "fabric", "gsm", "season"].forEach((k) => (this.meta[k] = m[k])); this.sizes = m.sizes || []; }
			this.dirty = false;
			this.thumbs = {};
			if (m.reference_doctype && m.reference_name) this.ref = { dt: m.reference_doctype, dn: m.reference_name };
			this.afterLoad();
			try { if (!asTemplate) history.replaceState(null, "", `/app/apparel-studio?design=${encodeURIComponent(m.name)}`); } catch (e) { /* ignore */ }
		});
	};

	// ---------- export ----------
	S.download = function (data, name) {
		const a = document.createElement("a");
		a.href = data; a.download = name;
		document.body.appendChild(a); a.click(); a.remove();
	};
	S.exportDialog = function () {
		const multi = this.d.colorways.length > 1;
		const d = new frappe.ui.Dialog({
			title: __("Export"),
			fields: [
				{ fieldname: "fmt", label: __("Format"), fieldtype: "Select", options: ["PNG image", "JPG image", "SVG vector", "Design file (.json)", "Tech pack (PDF)"].join("\n"), default: "PNG image" },
				{ fieldname: "views", label: __("What"), fieldtype: "Select", options: ["Front and back (presentation sheet)", "Front", "Back", "Current view"].concat(multi ? ["All colourways"] : []).join("\n"), default: "Front and back (presentation sheet)", depends_on: "eval:['PNG image','JPG image','SVG vector'].includes(doc.fmt)" },
				{ fieldname: "size", label: __("Size"), fieldtype: "Select", options: "Web (1000 px)\nHigh quality (2000 px)\nPrint (4000 px)", default: "High quality (2000 px)", depends_on: "eval:['PNG image','JPG image'].includes(doc.fmt)" },
				{ fieldname: "bg", label: __("Background"), fieldtype: "Select", options: "Design background\nTransparent", default: "Design background", depends_on: "eval:doc.fmt!='Design file (.json)' && doc.fmt!='Tech pack (PDF)' && doc.fmt!='JPG image'" },
				{ fieldname: "fig", label: __("Show mannequin"), fieldtype: "Check", default: this.d.figure.show !== false ? 1 : 0, depends_on: "eval:['PNG image','JPG image','SVG vector'].includes(doc.fmt)" },
				{ fieldname: "foot", label: __("Add name and code at the bottom"), fieldtype: "Check", default: 1, depends_on: "eval:['PNG image','JPG image'].includes(doc.fmt)" },
			],
			primary_action_label: __("Export"),
			primary_action: async (v) => {
				d.hide();
				const base = (this.d.title || "design").replace(/[^\w\- ]+/g, "").trim() || "design";
				if (v.fmt === "Design file (.json)") {
					this.d.spec = this.buildSpec();
					return this.download("data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ app: "Fibersoft Apparel Studio", v: 1, design: this.d, meta: this.meta, sizes: this.sizes }, null, 1)), base + ".json");
				}
				if (v.fmt === "Tech pack (PDF)") return this.techPack();
				const views = v.views.startsWith("Front and") ? ["front", "back"] : v.views === "Front" ? ["front"] : v.views === "Back" ? ["back"] : v.views === "All colourways" ? null : this.views();
				const h = v.size.startsWith("Web") ? 1000 : v.size.startsWith("Print") ? 4000 : 2000;
				const transparent = v.bg === "Transparent" && v.fmt !== "JPG image";
				const design = Object.assign({}, this.d, { figure: Object.assign({}, this.d.figure, { show: !!v.fig }), bg: transparent ? "" : this.d.bg });
				const footer = v.foot ? [this.d.title, [this.name, (this.d.colorways[this.d.cw || 0] || {}).name].filter(Boolean).join(" · ")] : null;
				frappe.dom.freeze(__("Rendering…"));
				try {
					if (v.fmt === "SVG vector") {
						const s = await FSA.exportSVG(design, views || ["front"], { transparent });
						return this.download("data:image/svg+xml;charset=utf-8," + encodeURIComponent(s), base + ".svg");
					}
					const type = v.fmt === "JPG image" ? "image/jpeg" : "image/png", ext = type === "image/jpeg" ? ".jpg" : ".png";
					if (!views) return this.download(await this.colorwaySheet(design, h, type), base + "-colourways" + ext);
					this.download(await FSA.exportImage(design, views, { height: h, type, transparent, footer, labels: views.length > 1 }), base + (views.length > 1 ? "-sheet" : "-" + views[0]) + ext);
				} finally { frappe.dom.unfreeze(); }
			},
		});
		d.show();
	};
	S.colorwaySheet = async function (design, h, type) {
		const cws = this.d.colorways;
		cws[this.d.cw || 0].pieces = this.cwSnapshot();
		const imgs = [];
		for (const c of cws) {
			const d = JSON.parse(JSON.stringify(design));
			d.pieces.forEach((p) => { const s = c.pieces && c.pieces[p.uid]; if (s) { p.colors = s.colors; p.thread = s.thread; p.fabric = s.fabric; } });
			imgs.push({ name: c.name, src: await FSA.exportImage(d, ["front"], { height: Math.min(h, 1600), type: "image/png" }) });
		}
		const loaded = await Promise.all(imgs.map((x) => this.loadImg(x.src)));
		const w0 = loaded[0].width, h0 = loaded[0].height, pad = 30, lab = 50;
		const cv = document.createElement("canvas");
		cv.width = loaded.length * w0 + pad * (loaded.length + 1); cv.height = h0 + pad * 2 + lab;
		const cx = cv.getContext("2d");
		cx.fillStyle = this.d.bg || "#ffffff"; cx.fillRect(0, 0, cv.width, cv.height);
		loaded.forEach((im, i) => { const x = pad + i * (w0 + pad); cx.drawImage(im, x, pad); cx.fillStyle = "#1f2937"; cx.font = `700 ${Math.round(h0 / 34)}px Montserrat, Arial`; cx.textAlign = "center"; cx.fillText(imgs[i].name, x + w0 / 2, pad + h0 + lab * 0.7); });
		return cv.toDataURL(type || "image/png", 0.92);
	};
	S.techPack = async function () {
		if (!this.name || this.dirty) { const m = await this.save(); if (!m) return; }
		window.open(`/api/method/fibersoft_apparel.api.tech_pack_pdf?name=${encodeURIComponent(this.name)}`);
	};

	// ---------- attach to any document ----------
	S.attachDialog = function () {
		const ref = this.ref || {};
		const multi = this.d.colorways.length > 1;
		const d = new frappe.ui.Dialog({
			title: __("Attach mockups to a document"),
			fields: [
				{ fieldname: "dt", label: __("Document type"), fieldtype: "Link", options: "DocType", reqd: 1, default: ref.dt || "Sales Order", get_query: () => ({ filters: { istable: 0, issingle: 0 } }) },
				{ fieldname: "dn", label: __("Document"), fieldtype: "Dynamic Link", options: "dt", reqd: 1, default: ref.dn },
				{ fieldtype: "Section Break", label: __("Images to attach") },
				{ fieldname: "sheet", label: __("Presentation sheet (front + back)"), fieldtype: "Check", default: 1 },
				{ fieldname: "front", label: __("Front"), fieldtype: "Check", default: 0 },
				{ fieldname: "back", label: __("Back"), fieldtype: "Check", default: 0 },
				...(multi ? [{ fieldname: "cw", label: __("All colourways sheet"), fieldtype: "Check", default: 0 }] : []),
				{ fieldtype: "Section Break" },
				{ fieldname: "set_image", label: __("Also use it as the document's picture (e.g. Item image)"), fieldtype: "Check", default: ref.dt === "Item" ? 1 : 0 },
				{ fieldname: "link", label: __("Link this design to the document (save first)"), fieldtype: "Check", default: 1 },
			],
			primary_action_label: __("Attach"),
			primary_action: async (v) => {
				if (!v.sheet && !v.front && !v.back && !v.cw) { frappe.msgprint(__("Pick at least one image.")); return; }
				d.hide();
				frappe.dom.freeze(__("Preparing images…"));
				try {
					if (v.link && (!this.name || this.dirty)) { frappe.dom.unfreeze(); const m = await this.save(); frappe.dom.freeze(__("Preparing images…")); if (!m) return; }
					const footer = [this.d.title, [this.name, (this.d.colorways[this.d.cw || 0] || {}).name].filter(Boolean).join(" · ")];
					const images = [];
					if (v.sheet) images.push({ label: "mockup-sheet", data: await FSA.exportImage(this.d, ["front", "back"], { height: 1600, footer, labels: true }) });
					if (v.front) images.push({ label: "mockup-front", data: await FSA.exportImage(this.d, ["front"], { height: 1600 }) });
					if (v.back) images.push({ label: "mockup-back", data: await FSA.exportImage(this.d, ["back"], { height: 1600 }) });
					if (v.cw) images.push({ label: "colourways", data: await this.colorwaySheet(this.d, 1200) });
					const r = await frappe.call({ method: "fibersoft_apparel.api.attach_to_document", args: { doctype: v.dt, name: v.dn, images, design: v.link ? this.name : null, set_image: v.set_image ? 1 : 0 } });
					this.ref = { dt: v.dt, dn: v.dn };
					const m = r.message || {};
					frappe.show_alert({ message: `${__("Attached to")} ${esc(__(v.dt))} ${esc(v.dn)} — <a href="${m.route}">${__("open")}</a>`, indicator: "green" }, 8);
				} finally { frappe.dom.unfreeze(); }
			},
		});
		d.show();
	};

	// ---------- routing ----------
	S.route = function () {
		const q = Object.assign({}, Object.fromEntries(new URLSearchParams(location.search)), frappe.route_options || {});
		frappe.route_options = null;
		const key = JSON.stringify(q);
		if (key === this._lastRoute) return;
		this._lastRoute = key;
		if (q.ref_dt && q.ref_dn) { this.ref = { dt: q.ref_dt, dn: q.ref_dn }; if (q.ref_dt === "Customer") this.meta.customer = q.ref_dn; if (q.ref_dt === "Item") this.meta.item = q.ref_dn; this.meta.reference_doctype = q.ref_dt; this.meta.reference_name = q.ref_dn; }
		if (q.customer) this.meta.customer = q.customer;
		if (q.design) return this.openDesign(q.design);
		if (q.template) { const t = FSA.TEMPLATES.find((x) => x.id === q.template); if (t) { this.d = FSA.buildTemplate(t); return this.afterLoad(); } }
		if (q.asset) frappe.db.get_value("Apparel Asset", q.asset, ["file", "asset_name", "width", "height"]).then((r) => { const a = r.message; if (a && a.file) { if (!this.d.pieces.length) { FSA.addPiece(this.d, "tshirt"); this.render(true); } this.addImageURL(a.file, a.asset_name); } });
		if (!this.d.pieces.length && !q.asset) setTimeout(() => this.wizard(), 50);
	};
})();

/* Fibersoft Apparel Studio v3 — grouped sidebar, accessories, collars & callouts, multi-select, smart guides,
   floating toolbar, size-run export, checkpoints and guided tour */
(function () {
	const FSA = window.FSA;
	const { esc, r1, clamp } = FSA.u;
	const I = FSA.I, swatchBg = FSA.swatchBg;
	const __ = window.__ || ((s) => s);
	const S = FSA.Studio.prototype;
	const html = (el, s) => { el.innerHTML = s; return el; };
	const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };

	// ---------- extra UI icons ----------
	Object.assign(FSA_ASSETS.ui, {
		bag: '<path d="M6 8h12l-1 12H7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
		alL: '<path d="M4 3v18"/><rect x="7" y="6" width="11" height="4" rx="1"/><rect x="7" y="14" width="7" height="4" rx="1"/>',
		alC: '<path d="M12 3v18"/><rect x="6" y="6" width="12" height="4" rx="1"/><rect x="8" y="14" width="8" height="4" rx="1"/>',
		alR: '<path d="M20 3v18"/><rect x="6" y="6" width="11" height="4" rx="1"/><rect x="10" y="14" width="7" height="4" rx="1"/>',
		alT: '<path d="M3 4h18"/><rect x="6" y="7" width="4" height="11" rx="1"/><rect x="14" y="7" width="4" height="7" rx="1"/>',
		alM: '<path d="M3 12h18"/><rect x="6" y="6" width="4" height="12" rx="1"/><rect x="14" y="8" width="4" height="8" rx="1"/>',
		alB: '<path d="M3 20h18"/><rect x="6" y="6" width="4" height="11" rx="1"/><rect x="14" y="10" width="4" height="7" rx="1"/>',
		dsH: '<path d="M4 4v16M20 4v16"/><rect x="9" y="7" width="6" height="10" rx="1"/>',
		dsV: '<path d="M4 4h16M4 20h16"/><rect x="7" y="9" width="10" height="6" rx="1"/>',
		hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
		chevL: '<path d="M15 6l-6 6 6 6"/>', chevR: '<path d="M9 6l6 6-6 6"/>',
		note: '<circle cx="7" cy="17" r="3"/><path d="M9 15l6-6"/><rect x="13" y="3" width="8" height="6" rx="2"/>',
		collar: '<path d="M4 6l8 4 8-4"/><path d="M4 6l2 9 6-5 6 5 2-9"/>',
		rocket: '<path d="M5 15c-1 2-1 4-1 4s2 0 4-1"/><path d="M9 15l-3-3c2-6 7-9 13-9 0 6-3 11-9 13z"/><circle cx="15" cy="9" r="1.5"/>',
		density: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
		sizes: '<path d="M4 20h16"/><path d="M6 20v-6M10 20v-9M14 20v-12M18 20v-15"/>',
	});

	const RAIL = [
		[__("Create"), [["garments", "shirt", __("Garments"), __("120+ tops, bottoms, dresses, socks and caps")], ["accessories", "bag", __("Accessories"), __("Ties, bags, shoes, aprons, belts and more")], ["templates", "tpl", __("Templates"), __("Ready designs for every figure")]]],
		[__("Design"), [["text", "type", __("Text"), __("Text styles, lockups and fonts")], ["graphics", "shape", __("Graphics"), __("Icons and shapes")], ["trims", "trim", __("Trims"), __("Collars, pockets, zips, buttons, labels, callouts")], ["colours", "palette", __("Colours"), __("Themes, patterns and fabrics")], ["uploads", "upload", __("Uploads"), __("Your logos and images")]]],
		[__("Project"), [["figure", "user", __("Figure"), __("Mannequin, display mode, background")], ["layers", "layers", __("Layers"), __("Everything on the design")], ["designs", "folder", __("Designs"), __("Saved designs and checkpoints")]]],
	];
	const TAB_INFO = {}; RAIL.forEach(([, items]) => items.forEach(([k, ic, l, sub]) => (TAB_INFO[k] = { ic, l, sub })));

	// ---------- init hook ----------
	const oldBind = S.bind;
	S.bind = function () {
		oldBind.call(this);
		this.multi = new Set();
		this.v3init();
	};
	S.v3init = function () {
		const root = this.root;
		root.classList.add("v3");
		const lw = store("fsa-lw"); if (lw) root.style.setProperty("--lw", lw + "px");
		this.density = store("fsa-density") || "m";
		this._col = new Set(store("fsa-collapsed") || []);
		// grouped rail
		const rail = root.querySelector(".fsa-rail");
		rail.innerHTML = RAIL.map(([g, items]) => `<div class="fsa-rg">${esc(g)}</div>` + items.map(([k, ic, l, sub]) => `<button data-tab="${k}" class="${k === this.tab ? "on" : ""}" data-tip="${esc(l)}" data-sub="${esc(sub)}"><span class="ri">${I(ic)}<b class="fsa-rbadge" data-badge="${k}"></b></span><span class="rl">${esc(l)}</span></button>`).join("")).join("") +
			`<div class="fsa-rgrow"></div><button class="fsa-rx" data-v3="tour" data-tip="${__("Guided tour")}" data-sub="${__("What's new and how it works")}"><span class="ri">${I("help")}</span><span class="rl">${__("Tour")}</span></button><button class="fsa-rx" data-v3="panel" data-tip="${__("Show / hide panel")}" data-sub="\\"><span class="ri">${I("chevL")}</span></button>`;
		rail.addEventListener("click", (e) => {
			const b = e.target.closest("[data-v3]");
			if (!b) return;
			if (b.dataset.v3 === "tour") this.tour(0);
			if (b.dataset.v3 === "panel") this.togglePanel();
		});
		// rail tooltip (single floating element)
		const tip = document.createElement("div"); tip.className = "fsa-rtip"; root.appendChild(tip);
		rail.addEventListener("mouseover", (e) => {
			const b = e.target.closest("button[data-tip]");
			if (!b) { tip.classList.remove("on"); return; }
			const r = b.getBoundingClientRect(), rr = root.getBoundingClientRect();
			tip.innerHTML = `<b>${b.dataset.tip}</b>${b.dataset.sub ? `<span>${b.dataset.sub}</span>` : ""}`;
			tip.style.top = r1(r.top - rr.top + r.height / 2) + "px"; tip.style.left = r1(r.right - rr.left + 10) + "px";
			tip.classList.add("on");
		});
		rail.addEventListener("mouseleave", () => tip.classList.remove("on"));
		// left header: subtitle, density, resize handle
		const hd = root.querySelector(".fsa-left .hd");
		hd.innerHTML = `<div class="tt"><span class="tic" data-k="lefticon"></span><div><span data-k="lefttitle"></span><small data-k="leftsub"></small></div></div><div class="fsa-dens" title="${__("Card size")}">${["s", "m", "l"].map((x) => `<button data-den="${x}" class="${x === this.density ? "on" : ""}">${x.toUpperCase()}</button>`).join("")}</div><button class="fsa-btn ic ghost sm x" data-act="closeleft" title="${__("Hide panel")} (\\)">${I("x")}</button>`;
		hd.querySelectorAll("[data-den]").forEach((b) => b.addEventListener("click", () => { this.density = b.dataset.den; store("fsa-density", this.density); hd.querySelectorAll("[data-den]").forEach((x) => x.classList.toggle("on", x === b)); this.applyDensity(); }));
		const left = root.querySelector(".fsa-left");
		const grip = document.createElement("div"); grip.className = "fsa-grip"; grip.title = __("Drag to resize · double-click to reset"); left.appendChild(grip);
		grip.addEventListener("pointerdown", (e) => {
			e.preventDefault();
			const x0 = e.clientX, w0 = left.getBoundingClientRect().width;
			const mv = (ev) => { const w = clamp(w0 + ev.clientX - x0, 260, 560); root.style.setProperty("--lw", w + "px"); };
			const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); store("fsa-lw", Math.round(left.getBoundingClientRect().width)); this.applyCam(); };
			window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
		});
		grip.addEventListener("dblclick", () => { root.style.removeProperty("--lw"); store("fsa-lw", null); setTimeout(() => this.applyCam(), 30); });
		// floating quick toolbar
		const qt = document.createElement("div"); qt.className = "fsa-qtb"; this.canvas.appendChild(qt); this.qtb = qt;
		qt.addEventListener("pointerdown", (e) => e.stopPropagation());
		qt.addEventListener("click", (e) => { const b = e.target.closest("[data-q]"); if (b) this.quick(b.dataset.q, b); });
		// inspector: collapsible sections
		this.$("right").addEventListener("click", (e) => {
			const st = e.target.closest(".fsa-sec > .st");
			if (!st || e.target.closest("a,button,input,select,.r")) return;
			const sec = st.parentElement, key = st.textContent.trim();
			sec.classList.toggle("col");
			if (sec.classList.contains("col")) this._col.add(key); else this._col.delete(key);
			store("fsa-collapsed", Array.from(this._col));
		});
		this.renderLeft();
		this.updateBadges();
		if (!store("fsa-tour-v3")) setTimeout(() => { if (this.root.isConnected && !document.querySelector(".fsa-tour")) this.tour(0, true); }, 1500);
	};
	S.togglePanel = function () {
		if (this.root.classList.contains("no-left")) this.setTab(this.tab || "garments");
		else this.act("closeleft");
	};
	S.applyDensity = function () {
		const l = this.$("left");
		l.classList.remove("den-s", "den-m", "den-l");
		l.classList.add("den-" + (this.density || "m"));
	};
	S.updateBadges = function () {
		if (!this.root.querySelector(".fsa-rbadge")) return;
		const n = { layers: this.els("front").length + this.els("back").length, accessories: this.d.pieces.filter((p) => (FSA.STYLE[p.style] || {}).acc).length, garments: this.d.pieces.filter((p) => !(FSA.STYLE[p.style] || {}).acc).length };
		this.root.querySelectorAll("[data-badge]").forEach((b) => { const v = n[b.dataset.badge]; b.textContent = v ? (v > 99 ? "99+" : v) : ""; });
		const all = this.els("front").concat(this.els("back"));
		const st = { trims: all.filter((e) => e.type === "trim").length, notes: all.filter((e) => e.type === "note").length };
		this.root.querySelectorAll("[data-stat]").forEach((b) => (b.textContent = st[b.dataset.stat]));
	};
	const oldRecent = S.recentList;
	S.recentList = function (kind) { const r = oldRecent.call(this, kind); return kind === "style" && this._noAcc ? r.filter((id) => FSA.STYLE[id] && !FSA.STYLE[id].acc) : r; };
	const oldUpdateTop = S.updateTop;
	S.updateTop = function () { oldUpdateTop.call(this); this.updateBadges && this.updateBadges(); };

	// ---------- left panel ----------
	const oldRenderLeft = S.renderLeft;
	S.renderLeft = function () {
		const t = this.tab, info = TAB_INFO[t] || {};
		if (t === "accessories") { this.$("lefttitle").textContent = __("Accessories"); this.left_accessories(this.$("left")); }
		else oldRenderLeft.call(this);
		if (this.$("leftsub")) {
			this.$("leftsub").textContent = info.sub || "";
			this.$("lefticon").innerHTML = info.ic ? I(info.ic) : "";
			if (t === "trims") this.$("lefttitle").textContent = __("Trims, collars & callouts");
		}
		this.applyDensity && this.applyDensity();
	};
	// garments tab without accessories
	const oldGarments = S.left_garments;
	S.left_garments = function (box) {
		const all = FSA.STYLES;
		FSA.STYLES = all.filter((s) => !s.acc);
		this._noAcc = true;
		try { oldGarments.call(this, box); } finally { FSA.STYLES = all; this._noAcc = false; }
		const i = box.querySelector("[data-q]"); if (i) i.placeholder = __("Search garments…");
	};

	// ---------- accessories ----------
	FSA.LOOKS = [
		["office", __("Office"), ["acc_tie", "acc_belt", "acc_loafers", "acc_watch"], ["#8e1b2e", "#3b2a1a", "#111111"]],
		["sport", __("Sport"), ["acc_headband", "acc_wristband", "acc_sneakers", "acc_backpack"], ["#ffffff", "#1b2a4a", "#111111"]],
		["street", __("Street"), ["acc_bandana", "acc_beltbag", "acc_sneakers"], ["#c62828", "#111111", "#ffffff"]],
		["winter", __("Winter"), ["acc_scarf", "acc_gloves", "acc_boots"], ["#c62828", "#2f3338", "#3b2a1a"]],
		["chef", __("Kitchen"), ["acc_chefapron", "acc_loafers"], ["#ffffff", "#5f3b25"]],
		["event", __("Event staff"), ["acc_lanyard", "acc_crossbody", "acc_sneakers"], ["#1b2a4a", "#7b4a2a", "#ffffff"]],
		["shop", __("Shop floor"), ["acc_apron", "acc_lanyard", "acc_slides"], ["#1b2a4a", "#c8a27a", "#111111"]],
		["formal", __("Formal"), ["acc_bowtie", "acc_belt", "acc_loafers"], ["#8e1b2e", "#3b2a1a", "#5f3b25"]],
	];
	S.applyLook = function (look) {
		this.push();
		look[2].forEach((id) => FSA.STYLE[id] && FSA.addPiece(this.d, id));
		this.selPiece = null; this.sel = null;
		this.commit(); this.renderLeft();
		this.toast(__("Look applied") + ": " + look[1]);
	};
	S.left_accessories = function (box) {
		const cat = this._acat || "All", q = (this._aq || "").toLowerCase();
		const accs = FSA.STYLES.filter((s) => s.acc);
		const worn = this.d.pieces.filter((p) => (FSA.STYLE[p.style] || {}).acc);
		const wornIds = new Set(worn.map((p) => p.style));
		const counts = { All: accs.length }; FSA.ACC_CATS.forEach((c) => (counts[c] = accs.filter((s) => s.cat === c).length));
		const list = accs.filter((s) => (cat === "All" || s.cat === cat) && (!q || (s.label + " " + s.cat).toLowerCase().includes(q)));
		const card = (s) => `<div class="fsa-card g ac ${wornIds.has(s.id) ? "on" : ""}" draggable="true" data-as="${s.id}" title="${esc(__(s.label))}"><img loading="lazy" src="${this.styleThumb(s.id)}"><div class="cap">${esc(__(s.label))}</div>${wornIds.has(s.id) ? `<span class="fsa-worn">${I("check")}</span>` : `<span class="fsa-add">${I("plus")}</span>`}</div>`;
		const looks = `<div class="fsa-lib"><div class="fsa-lib-h"><b>${__("Complete the look")}</b><span>${FSA.LOOKS.length}</span></div><div class="fsa-looks">${FSA.LOOKS.map((l, i) => `<button class="fsa-look" data-look="${i}"><i>${l[3].map((c) => `<em style="background:${c}"></em>`).join("")}</i><b>${esc(l[1])}</b><small>${l[2].length} ${__("items")}</small></button>`).join("")}</div></div>`;
		const wornH = worn.length ? `<div class="fsa-lib"><div class="fsa-lib-h"><b>${__("Wearing now")}</b><span>${worn.length}</span><a href="#" data-aclear>${__("Remove all")}</a></div><div class="fsa-wornlist">${worn.map((p) => `<div class="fsa-wi" data-wp="${p.uid}"><img src="${this.styleThumb(p.style)}"><span>${esc(__(FSA.STYLE[p.style].label))}</span><div class="fsa-sw" style="${swatchBg(FSA.colorOf(p, "body"))}"></div><button data-wrm="${p.uid}" title="${__("Remove")}">${I("x")}</button></div>`).join("")}</div></div>` : "";
		const chips = `<div class="fsa-chips">${[["All", __("All")], ...FSA.ACC_CATS.map((c) => [c, __(c)])].map(([v, l]) => `<span class="fsa-chip ${v === cat ? "on" : ""}" data-ac="${esc(v)}">${esc(l)}<i>${counts[v]}</i></span>`).join("")}</div>`;
		const body = cat === "All" && !q ? FSA.ACC_CATS.map((c) => `<div class="fsa-lib"><div class="fsa-lib-h"><b>${esc(__(c))}</b><span>${counts[c]}</span></div><div class="fsa-grid">${accs.filter((s) => s.cat === c).map(card).join("")}</div></div>`).join("") : `<div class="fsa-grid">${list.map(card).join("") || `<div class="fsa-empty" style="grid-column:1/-1">${__("Nothing found")}</div>`}</div>`;
		html(box, `<div class="fsa-search">${I("search")}<input class="fsa-in" data-aq placeholder="${__("Search accessories…")}" value="${esc(this._aq || "")}"></div>${chips}${looks}${wornH}${body}<div class="fsa-tip fsa-mini" style="margin-top:6px">${I("bulb")} ${__("Accessories sit on their own layer, so a tie, a bag and shoes can all be worn together. Click a worn item to recolour it.")}</div>`);
		this.bindSearch(box, "aq", "_aq", () => this.left_accessories(box));
		box.querySelectorAll("[data-ac]").forEach((c) => c.addEventListener("click", () => { this._acat = c.dataset.ac; this.left_accessories(box); box.scrollTop = 0; }));
		box.querySelectorAll("[data-look]").forEach((b) => b.addEventListener("click", () => this.applyLook(FSA.LOOKS[b.dataset.look])));
		box.querySelectorAll("[data-as]").forEach((c) => {
			c.addEventListener("click", () => {
				const p = this.d.pieces.find((x) => x.style === c.dataset.as);
				if (p) { this.sel = null; this.selPiece = { uid: p.uid }; this.drawUI(); this.renderProps(); return; }
				this.addStyle(c.dataset.as);
			});
			c.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/fsa", JSON.stringify({ kind: "style", id: c.dataset.as })));
		});
		box.querySelectorAll("[data-wp]").forEach((r) => r.addEventListener("click", (e) => {
			if (e.target.closest("[data-wrm]")) { this.push(); this.d.pieces = this.d.pieces.filter((x) => x.uid !== r.dataset.wp); this.selPiece = null; this.commit(); this.renderLeft(); return; }
			this.sel = null; this.selPiece = { uid: r.dataset.wp }; this.drawUI(); this.renderProps();
		}));
		const cl = box.querySelector("[data-aclear]");
		if (cl) cl.addEventListener("click", (e) => { e.preventDefault(); this.push(); this.d.pieces = this.d.pieces.filter((p) => !(FSA.STYLE[p.style] || {}).acc); this.selPiece = null; this.commit(); this.renderLeft(); });
	};
	const oldAddStyle = S.addStyle;
	S.addStyle = function (id) {
		oldAddStyle.call(this, id);
		if (this.tab === "accessories" && FSA.STYLE[id] && FSA.STYLE[id].acc) this.renderLeft();
	};

	// ---------- trims (search, collars first, callouts) ----------
	S.left_trims = function (box) {
		const fam = this._tfam || "all", q = (this._trq || "").toLowerCase();
		const fams = [["all", __("All")], ...FSA.TRIM_FAMILIES.map(([id, l]) => [id, __(l)])];
		const counts = { all: FSA.TRIMS.length };
		FSA.TRIM_FAMILIES.forEach(([id, , items]) => (counts[id] = items.length));
		const card = (t) => `<div class="fsa-card tr" draggable="true" data-tr="${t[0]}" title="${esc(__(t[1]))}"><span class="fsa-fav ${this.isFav("trim", t[0]) ? "on" : ""}" data-fav="trim:${esc(t[0])}" title="${__("Favourite")}">${I("star")}</span><div class="tpv">${this.trimPreview(t[0], 58)}</div><div class="cap">${esc(__(t[1]))}</div><span class="fsa-add">${I("plus")}</span></div>`;
		const placed = ["front", "back"].reduce((a, v) => a + this.els(v).filter((e) => e.type === "trim").length, 0);
		const notes = ["front", "back"].reduce((a, v) => a + this.els(v).filter((e) => e.type === "note").length, 0);
		const favs = FSA.TRIMS.filter((t) => this.isFav("trim", t[0]));
		const hit = (t) => !q || (t[1] + " " + FSA.TRIM_FAMILY[t[0]]).toLowerCase().includes(q);
		const stats = `<div class="fsa-stats"><div><b>${FSA.TRIMS.length}</b><span>${__("trims")}</span></div><div><b>${counts.collar || 0}</b><span>${__("collars")}</span></div><div><b data-stat="trims">${placed}</b><span>${__("on design")}</span></div><div><b data-stat="notes">${notes}</b><span>${__("callouts")}</span></div></div>`;
		const callout = `<div class="fsa-lib"><div class="fsa-lib-h"><b>${__("Production callouts")}</b><span>${notes}</span></div><div class="fsa-callout"><div class="cv">${I("note")}</div><div><b>${__("Numbered callout")}</b><small>${__("Point at a detail and write the instruction — listed in the tech pack.")}</small></div><button class="fsa-btn pri sm" data-note>${I("plus")}${__("Add")}</button></div><div class="fsa-chips">${[__("Bartack"), __("Coverstitch 6 mm"), __("YKK #5 zip"), __("Woven label"), __("Double needle"), __("Contrast thread"), __("Reinforced seam"), __("Heat transfer")].map((t) => `<span class="fsa-chip" data-nt="${esc(t)}">+ ${esc(t)}</span>`).join("")}</div></div>`;
		let body = "";
		if (q) { const l = FSA.TRIMS.filter(hit); body = `<div class="fsa-grid">${l.map(card).join("") || `<div class="fsa-empty" style="grid-column:1/-1">${__("Nothing found")}</div>`}</div>`; }
		else body = (favs.length && fam === "all" ? `<div class="fsa-lib"><div class="fsa-lib-h"><b>★ ${__("Favourites")}</b><span>${favs.length}</span></div><div class="fsa-grid">${favs.map(card).join("")}</div></div>` : "") +
			(fam === "all" ? callout : "") +
			FSA.TRIM_FAMILIES.filter(([id]) => fam === "all" || fam === id).map(([id, l, items]) => `<div class="fsa-lib"><div class="fsa-lib-h"><b>${esc(__(l))}</b><span>${items.length}</span>${fam === "all" ? `<a href="#" data-fm="${id}">${__("See all")}</a>` : ""}</div><div class="fsa-grid">${items.map(card).join("")}</div></div>`).join("");
		html(box, `<div class="fsa-search">${I("search")}<input class="fsa-in" data-trq placeholder="${__("Search collars, pockets, zips, labels…")}" value="${esc(this._trq || "")}"></div>${stats}<div class="fsa-chips">${fams.map(([v, l]) => `<span class="fsa-chip ${v === fam ? "on" : ""}" data-fm="${v}">${esc(l)}<i>${counts[v]}</i></span>`).join("")}</div>${body}`);
		this.bindSearch(box, "trq", "_trq", () => this.left_trims(box));
		box.querySelectorAll("[data-fm]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); this._tfam = b.dataset.fm; this.left_trims(box); box.scrollTop = 0; }));
		box.querySelectorAll("[data-tr]").forEach((c) => { c.addEventListener("click", () => this.addEl(this.makeItem({ kind: "trim", id: c.dataset.tr }))); c.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/fsa", JSON.stringify({ kind: "trim", id: c.dataset.tr }))); });
		const nb = box.querySelector("[data-note]"); if (nb) nb.addEventListener("click", () => this.addNote());
		box.querySelectorAll("[data-nt]").forEach((c) => c.addEventListener("click", () => this.addNote(c.dataset.nt)));
		this.bindFav(box, () => this.left_trims(box));
	};
	const oldMake = S.makeItem;
	S.makeItem = function (item) {
		const el = oldMake.call(this, item);
		if (el && item.kind === "trim" && /^collar/.test(item.id)) { const top = this.d.pieces.filter((p) => ["top", "outer", "full", "overall"].includes(FSA.STYLE[p.style].slot)).pop(); el.fill = top ? FSA.base(FSA.colorOf(top, "collar")) : "#ffffff"; el.accent = "#ffffff"; }
		return el;
	};
	const oldAddEl = S.addEl;
	S.addEl = function (el, view, at) {
		if (el && el.type === "note" && ["front", "back"].some((v) => this.els(v).some((e) => e.type === "note" && e.id !== el.id && String(e.n) === String(el.n)))) { el.n = String(this.nextNoteNo()); el.name = __("Callout") + " " + el.n; }
		return oldAddEl.call(this, el, view, at);
	};
	S.nextNoteNo = function () { return ["front", "back"].reduce((a, v) => a.concat(this.els(v).filter((e) => e.type === "note").map((e) => +e.n || 0)), [0]).reduce((a, b) => Math.max(a, b), 0) + 1; };
	S.addNote = function (text, at) {
		const n = this.nextNoteNo(), v = this.curView(), B = this.B();
		const p = at || { x: B.cx - 40 * B.k + (n % 4) * 18 * B.k, y: B.apY + (n % 5) * 30 * B.k };
		return this.addEl({ type: "note", n: String(n), text: text || __("Callout") + " " + n, name: __("Callout") + " " + n, w: 120, h: 40, lx: 70, ly: -40, fill: "#e11d48", method: "Callout", x: p.x, y: p.y }, v, p);
	};

	// ---------- inspector for callouts / multi selection ----------
	const oldRenderProps = S.renderProps;
	S.renderProps = function () {
		const box = this.$("right"), hd = this.$("righttitle");
		if (this.multi && this.multi.size > 1) this.propsMulti(box, hd);
		else oldRenderProps.call(this);
		box.querySelectorAll(".fsa-sec > .st").forEach((st) => { if (this._col && this._col.has(st.textContent.trim())) st.parentElement.classList.add("col"); });
		this.drawQtb && this.drawQtb();
	};
	const oldPropsEl = S.propsEl;
	S.propsEl = function (el, box, hd) {
		if (el.type !== "note") return oldPropsEl.call(this, el, box, hd);
		hd.innerHTML = `${I("note")} ${__("Callout")} <span class="fsa-hdchip">#${esc(el.n || "")}</span>`;
		const cols = ["#e11d48", "#ea580c", "#ca8a04", "#16a34a", "#2563eb", "#7c3aed", "#1e2a44", "#111827"];
		const dirs = [["↖", -70, -40], ["↗", 70, -40], ["↙", -70, 40], ["↘", 70, 40], ["←", -90, 0], ["→", 90, 0]];
		html(box, `<div class="fsa-sec"><div class="st">${__("Instruction")}</div><textarea class="fsa-ta" data-nf="text" rows="2">${esc(el.text || "")}</textarea>
<div class="fsa-row"><label>${__("Number")}</label><div class="v"><input class="fsa-in n" data-nf="n" value="${esc(el.n || "")}"><button class="fsa-btn sm" data-renum>${I("refresh")}${__("Renumber all")}</button></div></div></div>
<div class="fsa-sec"><div class="st">${__("Look")}</div><div class="fsa-row"><label>${__("Colour")}</label><div class="v fsa-ncols">${cols.map((c) => `<i data-nc="${c}" class="${el.fill === c ? "on" : ""}" style="background:${c}"></i>`).join("")}</div></div>
<div class="fsa-row"><label>${__("Leader")}</label><div class="v"><div class="fsa-seg">${dirs.map(([s, x, y]) => `<button data-dir="${x},${y}" class="${el.lx === x && el.ly === y ? "on" : ""}">${s}</button>`).join("")}</div></div></div>
<div class="fsa-row"><label>${__("Size")}</label><div class="v"><input type="range" class="fsa-range" min="60" max="260" value="${el.w || 120}" data-nsz></div></div></div>
<div class="fsa-sec"><div class="fsa-tools"><button data-na="dup">${I("copy")}${__("Duplicate")}</button><button data-na="del">${I("trash")}${__("Delete")}</button></div><div class="fsa-tip fsa-mini" style="margin-top:8px">${I("bulb")} ${__("Callouts are listed with their number in the tech pack. Hide them from the Layers tab before sharing a customer mockup.")}</div></div>`);
		const f = () => this.find(el.id);
		box.querySelectorAll("[data-nf]").forEach((i) => {
			i.addEventListener("focus", () => this.push(), { once: true });
			i.addEventListener("input", () => { el[i.dataset.nf] = i.value; if (i.dataset.nf === "n") el.name = __("Callout") + " " + i.value; this.renderSoon(); });
			i.addEventListener("change", () => this.commit());
		});
		box.querySelectorAll("[data-nc]").forEach((c) => c.addEventListener("click", () => { this.push(); el.fill = c.dataset.nc; this.commit(); }));
		box.querySelectorAll("[data-dir]").forEach((c) => c.addEventListener("click", () => { this.push(); const [x, y] = c.dataset.dir.split(",").map(Number); el.lx = x; el.ly = y; this.commit(); }));
		const sz = box.querySelector("[data-nsz]");
		sz.addEventListener("pointerdown", () => this.push(), { once: true });
		sz.addEventListener("input", () => { el.w = +sz.value; el.h = el.w / 3; this.renderSoon(); });
		sz.addEventListener("change", () => this.commit());
		box.querySelector("[data-renum]").addEventListener("click", () => { this.push(); let i = 1; ["front", "back"].forEach((v) => this.els(v).filter((e) => e.type === "note").forEach((e) => { e.n = String(i); e.name = __("Callout") + " " + i; i++; })); this.commit(); });
		box.querySelectorAll("[data-na]").forEach((b) => b.addEventListener("click", () => { if (!f()) return; if (b.dataset.na === "del") this.act("del"); else this.addEl(Object.assign(JSON.parse(JSON.stringify(el)), { id: FSA.uid("e"), n: String(this.nextNoteNo()), x: el.x + 14, y: el.y + 24 }), f().view); }));
	};

	// ---------- multi-select ----------
	S.multiEls = function () { const ids = this.multi ? Array.from(this.multi) : []; return ids.map((id) => this.find(id)).filter(Boolean); };
	S.boxOf = function (el) {
		const b = this.bb[el.id] || { x: -(el.w || 10) / 2, y: -(el.h || 10) / 2, w: el.w || 10, h: el.h || 10 };
		const a = ((el.rot || 0) * Math.PI) / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
		const cx = el.x + (b.x + b.w / 2) * (el.fx ? -1 : 1), cy = el.y + (b.y + b.h / 2) * (el.fy ? -1 : 1);
		const w = b.w * c + b.h * s, h = b.w * s + b.h * c;
		return { l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2, cx, cy, w, h };
	};
	S.clearMulti = function () { if (this.multi) this.multi.clear(); };
	S.setMulti = function (view, ids) {
		this.multi = new Set(ids);
		const last = ids[ids.length - 1];
		this.sel = last ? { view, id: last } : null;
		this.selPiece = null;
		this.drawUI(); this.renderProps(); this.renderInfo();
		if (this.tab === "layers") this.renderLeft();
	};
	const oldDown = S.down;
	S.down = function (e) {
		if (e.button === 2) return;
		const t = e.target, n = t.closest(".fsa-el");
		if (this.space || e.button === 1 || t.closest("[data-h]")) return oldDown.call(this, e);
		const v = (t.closest(".fsa-view") && t.closest(".fsa-view").dataset.view) || this.viewAtEvent(e);
		if (e.shiftKey && n) {
			const f = this.find(n.dataset.id);
			if (!f) return;
			const cur = this.sel && this.sel.view === f.view ? (this.multi.size ? Array.from(this.multi) : [this.sel.id]) : [];
			const i = cur.indexOf(f.el.id);
			if (i >= 0) cur.splice(i, 1); else cur.push(f.el.id);
			this.setMulti(f.view, cur);
			return;
		}
		if (e.shiftKey && !n) {
			const p = this.loc(e, v);
			this.drag = { type: "marquee", view: v, p0: p, p1: p, moved: false };
			this.svg.setPointerCapture(e.pointerId);
			return;
		}
		if (n && this.multi.size > 1 && this.multi.has(n.dataset.id)) {
			const p = this.loc(e, v), starts = {};
			this.multiEls().forEach((f) => { if (!f.el.locked) starts[f.el.id] = { x: f.el.x, y: f.el.y }; });
			this.sel = { view: v, id: n.dataset.id };
			this.drag = { type: "gmove", view: v, starts, p0: p, moved: false };
			this.svg.setPointerCapture(e.pointerId);
			return;
		}
		if (this.multi.size) this.clearMulti();
		return oldDown.call(this, e);
	};
	// smart guides: snap edges and centres to other artwork, the garment centre and print anchors
	S.snapMove = function (el, nx, ny, view, alt, skip) {
		const lines = [];
		if (alt) return { x: nx, y: ny, lines };
		const tol = 6 * (this.px || 1), B = this.B();
		const me = this.boxOf(Object.assign({}, el, { x: nx, y: ny }));
		const xs = [[B.cx, "c"]], ys = [];
		this.els(view).forEach((o) => {
			if (o.id === el.id || o.hidden || (skip && skip.has(o.id))) return;
			const b = this.boxOf(o);
			xs.push([b.l], [b.cx], [b.r]); ys.push([b.t], [b.cy], [b.b]);
		});
		const an = (this.geo[view] || {}).anchors || {};
		for (const k in an) if (an[k] && FSA.PLACES[k]) { ys.push([an[k].y, "a"]); }
		let bx = null, by = null;
		for (const [x] of xs) for (const [off, val] of [[me.l - nx, me.l], [me.cx - nx, me.cx], [me.r - nx, me.r]]) { const dd = x - val; if (Math.abs(dd) < tol && (!bx || Math.abs(dd) < Math.abs(bx.d))) bx = { d: dd, x, off }; }
		for (const [y] of ys) for (const val of [me.t, me.cy, me.b]) { const dd = y - val; if (Math.abs(dd) < tol && (!by || Math.abs(dd) < Math.abs(by.d))) by = { d: dd, y }; }
		if (bx) { nx += bx.d; lines.push([bx.x, B.top - 40, bx.x, B.flY + 10]); }
		if (by) { ny += by.d; lines.push([B.cx - 200 * B.k, by.y, B.cx + 200 * B.k, by.y]); }
		return { x: nx, y: ny, lines };
	};
	const oldMove = S.move;
	S.move = function (e) {
		const D = this.drag;
		if (!D) return;
		if (D.type === "marquee") {
			D.p1 = this.loc(e, D.view); D.moved = true;
			const g = this.viewG(D.view); if (!g) return;
			const x = Math.min(D.p0.x, D.p1.x), y = Math.min(D.p0.y, D.p1.y), w = Math.abs(D.p1.x - D.p0.x), h = Math.abs(D.p1.y - D.p0.y);
			this.drawUI();
			g.querySelector(".fsa-ui").innerHTML += `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="rgba(201,162,74,.08)" stroke="#c9a24a" stroke-dasharray="4 3" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
			return;
		}
		if (D.type === "gmove") {
			const p = this.loc(e, D.view);
			if (!D.moved) { if (Math.hypot(p.x - D.p0.x, p.y - D.p0.y) < 2 * this.px) return; this.push(); D.moved = true; }
			const dx = p.x - D.p0.x, dy = p.y - D.p0.y;
			for (const id in D.starts) { const f = this.find(id); if (f) { f.el.x = D.starts[id].x + dx; f.el.y = D.starts[id].y + dy; this.quickTransform(f.el); } }
			this.drawUI();
			return;
		}
		if (D.type === "move") {
			const el = this.selEl();
			if (!el) return;
			const p = this.loc(e, D.view);
			if (!D.moved) { if (Math.hypot(p.x - D.p0.x, p.y - D.p0.y) < 2 * this.px) return; this.push(); D.moved = true; }
			const s = this.snapMove(el, D.el0.x + p.x - D.p0.x, D.el0.y + p.y - D.p0.y, D.view, e.altKey);
			el.x = s.x; el.y = s.y;
			this.quickTransform(el);
			this.drawUI({ view: D.view, lines: s.lines });
			return;
		}
		return oldMove.call(this, e);
	};
	const oldUp = S.up;
	S.up = function (e) {
		const D = this.drag;
		if (D && D.type === "marquee") {
			this.drag = null;
			try { this.svg.releasePointerCapture(e.pointerId); } catch (x) { /* not captured */ }
			const x0 = Math.min(D.p0.x, D.p1.x), x1 = Math.max(D.p0.x, D.p1.x), y0 = Math.min(D.p0.y, D.p1.y), y1 = Math.max(D.p0.y, D.p1.y);
			const ids = this.els(D.view).filter((el) => { if (el.hidden) return false; const b = this.boxOf(el); return b.r >= x0 && b.l <= x1 && b.b >= y0 && b.t <= y1; }).map((el) => el.id);
			this.setMulti(D.view, ids);
			if (ids.length) this.toast(ids.length + " " + __("selected"));
			return;
		}
		if (D && D.type === "gmove") { this.drag = null; try { this.svg.releasePointerCapture(e.pointerId); } catch (x) { /* ok */ } if (D.moved) this.commit(); return; }
		return oldUp.call(this, e);
	};
	const oldKey = S.key;
	S.key = function (e) {
		if (!this.active() || this.isTyping(e)) return oldKey.call(this, e);
		const c = e.ctrlKey || e.metaKey, k = e.key;
		if (c && k.toLowerCase() === "a") { e.preventDefault(); const v = this.curView(); this.setMulti(v, this.els(v).filter((x) => !x.hidden).map((x) => x.id)); return; }
		if (!c && k === "\\") { e.preventDefault(); this.togglePanel(); return; }
		if (e.altKey && !c && /^[1-9]$/.test(k)) { const tabs = []; RAIL.forEach(([, it]) => it.forEach((x) => tabs.push(x[0]))); if (tabs[+k - 1]) { e.preventDefault(); this.setTab(tabs[+k - 1]); } return; }
		if (e.altKey && !c && k.toLowerCase() === "n") { e.preventDefault(); this.addNote(); return; }
		if (e.altKey && !c && k.toLowerCase() === "s") { e.preventDefault(); this.checkpoint(); return; }
		if (this.multi && this.multi.size > 1) {
			const list = this.multiEls();
			if (k === "Delete" || k === "Backspace") { e.preventDefault(); this.groupAct("del"); return; }
			if (c && k.toLowerCase() === "d") { e.preventDefault(); this.groupAct("dup"); return; }
			if (k === "Escape") { this.clearMulti(); this.sel = null; this.drawUI(); this.renderProps(); return; }
			if (k.startsWith("Arrow")) {
				e.preventDefault();
				if (!this._nudging) { this.push(); this._nudging = true; }
				const s = (e.shiftKey ? 10 : 1) * (this.px || 1);
				list.forEach(({ el }) => { if (el.locked) return; if (k === "ArrowLeft") el.x -= s; if (k === "ArrowRight") el.x += s; if (k === "ArrowUp") el.y -= s; if (k === "ArrowDown") el.y += s; this.quickTransform(el); });
				this.drawUI();
				clearTimeout(this._nt); this._nt = setTimeout(() => { this._nudging = false; this.commit(); }, 400);
				return;
			}
		}
		if (k === "Escape" && this.multi) this.clearMulti();
		return oldKey.call(this, e);
	};
	S.groupAct = function (a, arg) {
		const list = this.multiEls();
		if (!list.length) return;
		const view = list[0].view;
		this.push();
		if (a === "del") { list.forEach((f) => { const g = this.find(f.el.id); if (g) g.arr.splice(g.idx, 1); }); this.clearMulti(); this.sel = null; return this.commit(); }
		if (a === "dup") { const ids = list.map((f) => { const n = Object.assign(JSON.parse(JSON.stringify(f.el)), { id: FSA.uid("e"), x: f.el.x + 12, y: f.el.y + 12 }); if (n.type === "note") { n.n = String(this.nextNoteNo()); n.name = __("Callout") + " " + n.n; } this.els(view).push(n); return n.id; }); this.commit(); return this.setMulti(view, ids); }
		if (a === "lock") { const on = !list.every((f) => f.el.locked); list.forEach((f) => (f.el.locked = on)); return this.commit(); }
		if (a === "hide") { list.forEach((f) => (f.el.hidden = true)); this.clearMulti(); this.sel = null; return this.commit(); }
		if (a === "fill") { list.forEach((f) => { if (["text", "shape", "icon", "trim", "note"].includes(f.el.type)) f.el.fill = arg; }); return this.commit(); }
		const bs = list.map((f) => ({ el: f.el, b: this.boxOf(f.el) })), B = this.B();
		const L = Math.min(...bs.map((x) => x.b.l)), R = Math.max(...bs.map((x) => x.b.r)), T = Math.min(...bs.map((x) => x.b.t)), Bo = Math.max(...bs.map((x) => x.b.b));
		const toGarment = this.alignTo === "garment";
		const cx = toGarment ? B.cx : (L + R) / 2, cy = (T + Bo) / 2;
		bs.forEach(({ el, b }) => {
			if (el.locked) return;
			if (a === "alL") el.x += L - b.l; if (a === "alR") el.x += R - b.r; if (a === "alC") el.x += cx - b.cx;
			if (a === "alT") el.y += T - b.t; if (a === "alB") el.y += Bo - b.b; if (a === "alM") el.y += cy - b.cy;
		});
		if ((a === "dsH" || a === "dsV") && bs.length > 2) {
			const H = a === "dsH", s = bs.slice().sort((p, q) => (H ? p.b.cx - q.b.cx : p.b.cy - q.b.cy));
			const sum = s.reduce((t, x) => t + (H ? x.b.w : x.b.h), 0), span = H ? R - L : Bo - T, gap = (span - sum) / (s.length - 1);
			let pos = H ? L : T;
			s.forEach(({ el, b }) => { if (!el.locked) { if (H) el.x += pos - b.l; else el.y += pos - b.t; } pos += (H ? b.w : b.h) + gap; });
		}
		if (a === "size") { const ref = this.selEl(); if (ref) list.forEach((f) => { if (f.el === ref || f.el.locked) return; if (f.el.type === "text") f.el.size = ref.size || f.el.size; else if (ref.w && f.el.w) { const sc = this.boxOf(ref).w / Math.max(1, this.boxOf(f.el).w); f.el.w *= sc; f.el.h *= sc; } }); }
		this.commit();
	};
	const ALIGN = [["alL", __("Align left")], ["alC", __("Align centre")], ["alR", __("Align right")], ["alT", __("Align top")], ["alM", __("Align middle")], ["alB", __("Align bottom")]];
	S.propsMulti = function (box, hd) {
		const list = this.multiEls();
		hd.innerHTML = `${I("layers")} ${list.length} ${__("items selected")}`;
		html(box, `<div class="fsa-sec"><div class="st">${__("Align")}<span class="r"><span class="fsa-seg sm"><button data-at="sel" class="${this.alignTo !== "garment" ? "on" : ""}">${__("Selection")}</button><button data-at="garment" class="${this.alignTo === "garment" ? "on" : ""}">${__("Garment")}</button></span></span></div>
<div class="fsa-algrid">${ALIGN.map(([a, t]) => `<button data-g="${a}" title="${t}">${I(a)}</button>`).join("")}</div>
<div class="fsa-algrid two"><button data-g="dsH" ${list.length < 3 ? "disabled" : ""}>${I("dsH")}<span>${__("Distribute horizontally")}</span></button><button data-g="dsV" ${list.length < 3 ? "disabled" : ""}>${I("dsV")}<span>${__("Distribute vertically")}</span></button></div></div>
<div class="fsa-sec"><div class="st">${__("Selection")}</div><div class="fsa-msel">${list.map((f) => `<span class="fsa-chip" data-ms="${esc(f.el.id)}">${esc(this.elName(f.el))}<i>×</i></span>`).join("")}</div></div>
<div class="fsa-sec"><div class="st">${__("Actions")}</div><div class="fsa-tools"><button data-g="dup">${I("copy")}${__("Duplicate all")}</button><button data-g="size">${I("fit")}${__("Match size")}</button><button data-g="lock">${I("lock")}${__("Lock / unlock")}</button><button data-g="hide">${I("eyeoff")}${__("Hide all")}</button><button data-gfill>${I("palette")}${__("Recolour all")}</button><button data-g="del">${I("trash")}${__("Delete all")}</button></div>
<div class="fsa-tip fsa-mini" style="margin-top:8px">${I("bulb")} ${__("Shift-click adds or removes items. Shift-drag on empty space draws a selection box. Ctrl+A selects everything on this side.")}</div></div>`);
		box.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => this.groupAct(b.dataset.g)));
		box.querySelectorAll("[data-at]").forEach((b) => b.addEventListener("click", () => { this.alignTo = b.dataset.at; this.renderProps(); }));
		box.querySelectorAll("[data-ms]").forEach((c) => c.addEventListener("click", () => { const ids = Array.from(this.multi).filter((x) => x !== c.dataset.ms); this.setMulti(list[0].view, ids); }));
		const gf = box.querySelector("[data-gfill]");
		gf.addEventListener("click", () => this.openPaint(gf, (list[0].el.fill || "#111111"), (v, first) => { if (first) this.push(); list.forEach((f) => { if (["text", "shape", "icon", "trim", "note"].includes(f.el.type)) f.el.fill = v; }); this.renderSoon(); }, () => this.commit(), { patterns: true }));
	};
	S.elName = function (e) {
		return e.name && e.type !== "image" ? e.name : e.type === "text" ? String(e.text).split("\n")[0] : e.type === "image" ? e.name || __("Image") : e.type === "icon" ? e.icon.replace(/-/g, " ") : e.type === "trim" ? __((FSA.TRIM[e.trim] || [0, e.trim])[1]) : e.type === "note" ? __("Callout") + " " + (e.n || "") : __((FSA.SHAPES.find((s) => s[0] === e.shape) || [0, e.shape || e.type])[1]);
	};
	const oldDrawUI = S.drawUI;
	S.drawUI = function (guide) {
		oldDrawUI.call(this, guide);
		if (this.multi && this.multi.size > 1) {
			const list = this.multiEls();
			const v = list.length && list[0].view, g = v && this.viewG(v);
			if (g) {
				let s = "", L = 1e9, R = -1e9, T = 1e9, Bo = -1e9;
				list.forEach(({ el }) => { const b = this.boxOf(el); L = Math.min(L, b.l); R = Math.max(R, b.r); T = Math.min(T, b.t); Bo = Math.max(Bo, b.b); s += `<rect x="${r1(b.l)}" y="${r1(b.t)}" width="${r1(b.w)}" height="${r1(b.h)}" fill="none" stroke="#c9a24a" stroke-width="1.4" vector-effect="non-scaling-stroke" pointer-events="none"/>`; });
				const p = 6 * (this.px || 1);
				s += `<rect x="${r1(L - p)}" y="${r1(T - p)}" width="${r1(R - L + 2 * p)}" height="${r1(Bo - T + 2 * p)}" fill="none" stroke="#1e2a44" stroke-dasharray="5 4" stroke-width="1.2" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
				g.querySelector(".fsa-ui").innerHTML += s;
			}
		}
		this.drawQtb && this.drawQtb();
	};

	// ---------- floating quick toolbar ----------
	S.drawQtb = function () {
		const qt = this.qtb;
		if (!qt) return;
		const D = this.drag;
		if (D && D.moved && D.type !== "pan") { qt.classList.remove("on"); return; }
		let nodes = [], btns = "";
		const B = (q, ic, t, on) => `<button data-q="${q}" title="${esc(t)}" class="${on ? "on" : ""}">${I(ic)}</button>`;
		const sep = "<i></i>";
		if (this.multi && this.multi.size > 1) {
			nodes = this.multiEls().map((f) => this.svg.querySelector(`.fsa-el[data-id="${CSS.escape(f.el.id)}"]`));
			btns = `<span class="lb">${this.multi.size}</span>` + ALIGN.slice(0, 3).map(([a, t]) => B("g:" + a, a, t)).join("") + sep + B("g:dsH", "dsH", __("Distribute")) + B("g:dup", "copy", __("Duplicate")) + B("g:del", "trash", __("Delete"));
		} else {
			const el = this.selEl();
			if (el) {
				nodes = [this.svg.querySelector(`.fsa-el[data-id="${CSS.escape(el.id)}"]`)];
				btns = `<span class="lb">${esc(this.elName(el)).slice(0, 18)}</span>` + B("dup", "copy", __("Duplicate") + " (Ctrl+D)") + B("fliph", "fliph", __("Flip")) + B("centre", "center", __("Centre on garment")) + B("bring", "bring", __("Bring forward")) + B("send", "send", __("Send backward")) + sep + B("lock", el.locked ? "lock" : "unlock", __("Lock"), el.locked) + B("del", "trash", __("Delete"));
			} else if (this.selPiece && this.piece(this.selPiece.uid)) {
				const p = this.piece(this.selPiece.uid);
				nodes = Array.from(this.svg.querySelectorAll(`.fsa-part[data-piece="${CSS.escape(p.uid)}"]`));
				btns = `<span class="lb">${esc(__(FSA.STYLE[p.style].label)).slice(0, 22)}</span>` + B("prev", "chevL", __("Previous style")) + B("next", "chevR", __("Next style")) + sep + B("pcol", "palette", __("Colour")) + B("phide", p.hidden ? "eyeoff" : "eye", __("Show / hide")) + B("prm", "trash", __("Remove"));
			}
		}
		nodes = nodes.filter(Boolean);
		if (!nodes.length) { qt.classList.remove("on"); return; }
		const cr = this.canvas.getBoundingClientRect();
		let L = 1e9, R = -1e9, T = 1e9, Bo = -1e9;
		nodes.forEach((n) => { const r = n.getBoundingClientRect(); if (!r.width && !r.height) return; L = Math.min(L, r.left); R = Math.max(R, r.right); T = Math.min(T, r.top); Bo = Math.max(Bo, r.bottom); });
		if (L > R) { qt.classList.remove("on"); return; }
		if (qt._html !== btns) { qt.innerHTML = btns; qt._html = btns; }
		qt.classList.add("on");
		const w = qt.offsetWidth || 260, h = qt.offsetHeight || 40;
		let x = (L + R) / 2 - cr.left - w / 2, y = T - cr.top - h - (this.selPiece && !this.sel ? 10 : 46);
		if (y < 8) y = Bo - cr.top + 14;
		x = clamp(x, 8, cr.width - w - 8); y = clamp(y, 8, cr.height - h - 60);
		qt.style.transform = `translate(${r1(x)}px,${r1(y)}px)`;
	};
	S.quick = function (q, btn) {
		if (q.startsWith("g:")) return this.groupAct(q.slice(2));
		const el = this.selEl(), f = el && this.find(el.id);
		if (el && f) {
			if (q === "fliph") { this.push(); el.fx = !el.fx; return this.commit(); }
			if (q === "centre") { this.push(); const b = this.boxOf(el); el.x += this.B().cx - b.cx; return this.commit(); }
			if (q === "lock") { this.push(); el.locked = !el.locked; return this.commit(); }
			return this.act(q);
		}
		const p = this.selPiece && this.piece(this.selPiece.uid);
		if (!p) return;
		if (q === "prev" || q === "next") {
			const st = FSA.STYLE[p.style];
			const same = FSA.STYLES.filter((s) => s.slot === st.slot && !!s.acc === !!st.acc);
			const i = same.findIndex((s) => s.id === p.style), nx = same[(i + (q === "next" ? 1 : -1) + same.length) % same.length];
			return this.swapStyle(p, nx.id);
		}
		if (q === "pcol") return this.openPaint(btn, FSA.colorOf(p, "body"), (v, first) => { if (first) this.push(); p.colors.body = v; this.renderSoon(); }, () => this.commit());
		if (q === "phide") { this.push(); p.hidden = !p.hidden; return this.commit(); }
		if (q === "prm") { this.push(); this.d.pieces = this.d.pieces.filter((x) => x !== p); this.selPiece = null; this.commit(); return this.renderLeft(); }
	};
	S.swapStyle = function (p, id) {
		if (!FSA.STYLE[id] || id === p.style) return;
		this.push();
		const np = FSA.newPiece(id);
		np.uid = p.uid;
		if (p.colors.body) np.colors.body = p.colors.body;
		Object.assign(p, { style: np.style, opts: np.opts, colors: np.colors, fabric: np.fabric, thread: np.thread });
		this.commit(); this.renderLeft();
		this.toast(__(FSA.STYLE[id].label));
	};
	const oldApply = S.applyCam;
	S.applyCam = function () { oldApply.call(this); if (!this._camInit) return; this.drawQtb && this.drawQtb(); };

	// ---------- spec + tech pack: callouts ----------
	const oldSpec = S.buildSpec;
	S.buildSpec = function () {
		const notes = [], hidden = [];
		["front", "back"].forEach((v) => this.els(v).forEach((e) => { if (e.type === "note") { if (!e.hidden) notes.push({ n: e.n, text: e.text, view: v === "front" ? __("Front") : __("Back") }); if (!e.hidden) { e.hidden = true; hidden.push(e); } } }));
		let spec;
		try { spec = oldSpec.call(this); } finally { hidden.forEach((e) => delete e.hidden); }
		spec.notes = notes.sort((a, b) => (parseFloat(a.n) || 0) - (parseFloat(b.n) || 0));
		spec.accessories = this.d.pieces.filter((p) => (FSA.STYLE[p.style] || {}).acc).map((p) => __(FSA.STYLE[p.style].label));
		return spec;
	};

	// ---------- size run ----------
	FSA.SIZE_RUN = [["S", 0.85], ["M", 0.95], ["L", 1.05], ["XL", 1.18], ["XXL", 1.3]];
	// refit a design to another body build: artwork follows the body landmarks
	FSA.refit = function (design, build) {
		const d = JSON.parse(JSON.stringify(design));
		const B1 = FSA.body(design.figure.type, design.figure.build), B2 = FSA.body(design.figure.type, build);
		d.figure.build = B2.build;
		const ky = ["top", "shY", "apY", "waY", "crY", "knY", "flY"];
		const mapY = (y) => {
			for (let i = 0; i < ky.length - 1; i++) {
				const a = B1[ky[i]], b = B1[ky[i + 1]];
				if (y <= b || i === ky.length - 2) { const t = (y - a) / ((b - a) || 1); return B2[ky[i]] + t * (B2[ky[i + 1]] - B2[ky[i]]); }
			}
			return y;
		};
		const sx = B2.chW / B1.chW, sy = (B2.flY - B2.top) / (B1.flY - B1.top), ss = Math.sqrt(sx * sy);
		["front", "back"].forEach((v) => (d.views[v] || []).forEach((e) => {
			e.x = B2.cx + (e.x - B1.cx) * sx; e.y = mapY(e.y);
			if (e.type === "text") { e.size = e.size * ss; if (e.sw) e.sw *= ss; } else if (e.w) { e.w *= ss; e.h *= ss; }
		}));
		return d;
	};
	S.sizeRun = async function (h, type) {
		const run = FSA.SIZE_RUN, d0 = JSON.parse(JSON.stringify(this.d));
		["front", "back"].forEach((v) => (d0.views[v] = (d0.views[v] || []).filter((e) => e.type !== "note")));
		const big = FSA.refit(d0, run[run.length - 1][1]);
		const box = FSA.cropBox(big);
		const imgs = [];
		for (const [, b] of run) imgs.push(await this.loadImg(await FSA.exportImage(FSA.refit(d0, b), ["front"], { height: h, type: "image/png", transparent: true, box })));
		const cw = imgs.reduce((a, i) => a + i.naturalWidth, 0), pad = Math.round(h * 0.06);
		const W = cw + pad * 2, H = h + pad * 4.4;
		const [cv, cx] = await this.canvasFrom(W, H, this.solidBg());
		cx.fillStyle = "#1e2a44"; cx.font = `800 ${Math.round(pad * 0.55)}px Montserrat, Arial`; cx.fillText(this.fitText(cx, this.d.title || "", W * 0.6), pad, pad * 0.95);
		cx.fillStyle = "#c9a24a"; cx.font = `700 ${Math.round(pad * 0.3)}px Montserrat, Arial`; cx.fillText(__("SIZE RUN") + " · " + run.map((r) => r[0]).join(" / "), pad, pad * 1.45);
		let x = pad;
		imgs.forEach((im, i) => {
			cx.drawImage(im, x, pad * 1.8);
			cx.fillStyle = i === 2 ? "#1e2a44" : "#ffffff"; cx.strokeStyle = "#1e2a44"; cx.lineWidth = Math.max(1, pad * 0.04);
			const bw = pad * 1.3, bh = pad * 0.62, bx = x + im.naturalWidth / 2 - bw / 2, by = pad * 1.9 + h + pad * 0.35;
			cx.beginPath(); cx.roundRect ? cx.roundRect(bx, by, bw, bh, bh / 2) : cx.rect(bx, by, bw, bh); cx.fill(); cx.stroke();
			cx.fillStyle = i === 2 ? "#e9c977" : "#1e2a44"; cx.font = `800 ${Math.round(pad * 0.34)}px Montserrat, Arial`; cx.textAlign = "center"; cx.textBaseline = "middle";
			cx.fillText(run[i][0], bx + bw / 2, by + bh / 2); cx.textAlign = "left"; cx.textBaseline = "alphabetic";
			x += im.naturalWidth;
		});
		return this.stampLogo(cv.toDataURL(type, 0.92), type);
	};
	void 0;
	const oldExport = S.exportDialog;
	S.exportDialog = function () {
		const D0 = frappe.ui.Dialog;
		let dlg = null;
		frappe.ui.Dialog = class extends D0 { constructor(o) { super(o); dlg = this; } };
		try { oldExport.call(this); } finally { frappe.ui.Dialog = D0; }
		if (!dlg || !dlg.fields_dict || !dlg.fields_dict.layout) return;
		const opts = String(dlg.fields_dict.layout.df.options).split("\n");
		opts.splice(4, 0, "Size run (S–XXL)");
		dlg.set_df_property("layout", "options", opts.join("\n"));
		const ly = dlg.fields_dict.html_help && dlg.fields_dict.html_help.$wrapper.find(".fsa-layouts");
		if (ly && ly.length) ly.append(`<div class="ly"><b>${__("Size run (S–XXL)")}</b><span>${__("The design graded across five sizes, artwork follows the body")}</span></div><div class="ly"><b>${__("Tech pack (PDF)")}</b><span>${__("Specs, artwork table, callouts and sizes")}</span></div>`);
		const old = dlg.primary_action;
		dlg.get_primary_btn().off("click");
		dlg.set_primary_action(__("Export"), async (v) => {
			if (v.layout !== "Size run (S–XXL)") return old(v);
			dlg.hide();
			const h = (v.size || "").startsWith("Web") ? 800 : (v.size || "").startsWith("Print") ? 2400 : 1400;
			const type = v.format === "JPG" ? "image/jpeg" : "image/png";
			frappe.dom.freeze(__("Rendering…"));
			try { const base = (this.d.title || "design").replace(/[^\w\- ]+/g, "").trim() || "design"; this.download(await this.sizeRun(h, type), base + "-size-run" + (type === "image/jpeg" ? ".jpg" : ".png")); }
			finally { frappe.dom.unfreeze(); }
		});
	};

	// ---------- checkpoints (version history) ----------
	S.ckKey = function () { return this.name || "draft"; };
	S.checkpoints = function () { const all = store("fsa-ckpt") || {}; return all[this.ckKey()] || []; };
	S.checkpoint = function (label) {
		const all = store("fsa-ckpt") || {}, k = this.ckKey();
		const list = all[k] || [];
		list.unshift({ t: Date.now(), label: label || __("Checkpoint") + " " + (list.length + 1), d: JSON.stringify(this.d), sum: this.d.pieces.map((p) => __(FSA.STYLE[p.style].label)).slice(0, 4).join(" + ") });
		all[k] = list.slice(0, 15);
		if (store("fsa-ckpt", all) === null) { all[k] = list.slice(0, 3); if (store("fsa-ckpt", all) === null) return this.toast(__("Browser storage is full — checkpoint not saved"), 3000); }
		this.toast(__("Checkpoint saved"));
		if (this.tab === "designs") this.renderLeft();
	};
	S.restoreCheckpoint = function (i) {
		const c = this.checkpoints()[i];
		if (!c) return;
		this.push();
		this.d = JSON.parse(c.d);
		this.clearMulti(); this.sel = null; this.selPiece = null;
		this.afterLoad(false);
		this.toast(__("Restored") + ": " + c.label);
	};
	const oldDesigns = S.left_designs;
	S.left_designs = function (box) {
		oldDesigns.call(this, box);
		const list = this.checkpoints();
		const ago = (t) => { const s = (Date.now() - t) / 1000; return s < 60 ? __("just now") : s < 3600 ? Math.round(s / 60) + " " + __("min ago") : s < 86400 ? Math.round(s / 3600) + " " + __("h ago") : new Date(t).toLocaleDateString(); };
		const sec = document.createElement("div");
		sec.className = "fsa-lib fsa-ckpts";
		sec.innerHTML = `<div class="fsa-lib-h"><b>${I("hist")} ${__("Checkpoints")}</b><span>${list.length}</span><a href="#" data-ck-new>+ ${__("Save checkpoint")}</a></div>${list.length ? `<div class="fsa-tl">${list.map((c, i) => `<div class="fsa-tli"><i></i><div class="tx"><b>${esc(c.label)}</b><small>${esc(ago(c.t))}${c.sum ? " · " + esc(c.sum) : ""}</small></div><button class="fsa-btn sm" data-ck-r="${i}">${__("Restore")}</button><button class="fsa-btn ic ghost sm" data-ck-d="${i}" title="${__("Delete")}">${I("trash")}</button></div>`).join("")}</div>` : `<div class="fsa-empty">${__("Save checkpoints while you work and jump back any time (Alt+S).")}</div>`}`;
		box.insertBefore(sec, box.querySelector(".fsa-search"));
		sec.querySelector("[data-ck-new]").addEventListener("click", (e) => { e.preventDefault(); frappe.prompt({ fieldname: "label", fieldtype: "Data", label: __("Name"), default: __("Checkpoint") + " " + (list.length + 1) }, (v) => this.checkpoint(v.label), __("Save checkpoint"), __("Save")); });
		sec.querySelectorAll("[data-ck-r]").forEach((b) => b.addEventListener("click", () => this.restoreCheckpoint(+b.dataset.ckR)));
		sec.querySelectorAll("[data-ck-d]").forEach((b) => b.addEventListener("click", () => { const all = store("fsa-ckpt") || {}; (all[this.ckKey()] || []).splice(+b.dataset.ckD, 1); store("fsa-ckpt", all); this.renderLeft(); }));
	};

	// ---------- more menu + command palette additions ----------
	const oldMenu = S.menu;
	S.menu = function (anchor, items) {
		if (anchor && anchor.dataset && anchor.dataset.act === "more" && !items._v3) {
			items = items.concat([{ sep: true }, { label: __("Save checkpoint"), icon: "hist", k: "Alt+S", fn: () => this.checkpoint() }, { label: __("Add callout"), icon: "note", k: "Alt+N", fn: () => this.addNote() }, { label: __("Size run export"), icon: "sizes", fn: () => { this.exportDialog(); setTimeout(() => window.cur_dialog && cur_dialog.set_value("layout", "Size run (S–XXL)"), 50); } }, { label: __("Take the tour"), icon: "help", fn: () => this.tour(0) }]);
			items._v3 = true;
		}
		return oldMenu.call(this, anchor, items);
	};
	const oldShortcuts = S.shortcuts;
	S.shortcuts = function () {
		oldShortcuts.call(this);
		const m = document.querySelector(".fsa-keys");
		if (!m) return;
		const rows = [["Shift + click", __("Add to selection")], ["Shift + drag", __("Box select")], ["Ctrl + A", __("Select all on this side")], ["Alt + 1…9", __("Switch sidebar tab")], ["\\", __("Show / hide sidebar panel")], ["Alt + N", __("Add callout")], ["Alt + S", __("Save checkpoint")], ["Alt + drag", __("Move without snapping")]];
		m.insertAdjacentHTML("beforeend", `<div><h4>${__("New in v3")}</h4>${rows.map(([k, l]) => `<div class="kr"><span>${l}</span><kbd>${k}</kbd></div>`).join("")}</div>`);
	};

	// ---------- guided tour ----------
	const TOUR = [
		[".fsa-brand", __("Welcome to Apparel Studio v3"), __("A quick 60-second tour of the new sidebar, accessories, collars, multi-select and size runs. You can reopen it from the Tour button at the bottom of the sidebar.")],
		[".fsa-rail", __("A grouped sidebar"), __("Create, Design and Project tools are grouped. Hover for a description, badges show what is on your design, and Alt+1…9 jumps between tabs.")],
		['[data-tab="accessories"]', __("Accessories"), __("Ties, scarves, bags, sneakers, boots, aprons, gloves, belts and masks — worn together with the outfit. Try a ready look like Office or Sport.")],
		['[data-tab="trims"]', __("Trims, collars & callouts"), __("15 collar styles join pockets, zips, buttons and labels. Numbered callouts mark production instructions and flow into the tech pack.")],
		[".fsa-left .hd", __("Your panel, your way"), __("Drag the panel edge to resize it, choose S/M/L card size, or hide it with the \\ key.")],
		[".fsa-canvas", __("Faster editing"), __("Shift-click or shift-drag to select several items, then align and distribute. Smart guides snap to other artwork, and a floating toolbar follows your selection.")],
		['[data-act="export"]', __("Size runs and more"), __("Export a graded S–XXL size run, lookbook, tech flat or tech pack. Save checkpoints from the Designs tab to go back in time.")],
	];
	S.tour = function (i, auto) {
		document.querySelectorAll(".fsa-tour").forEach((x) => x.remove());
		this.root.querySelectorAll(".fsa-tour-hl").forEach((x) => x.classList.remove("fsa-tour-hl"));
		if (i >= TOUR.length || i < 0) { store("fsa-tour-v3", 1); return; }
		const [sel, title, text] = TOUR[i];
		if (sel.includes("fsa-left") && this.root.classList.contains("no-left")) this.setTab(this.tab || "garments");
		const tg = this.root.querySelector(sel);
		if (tg) tg.classList.add("fsa-tour-hl");
		const c = document.createElement("div");
		c.className = "fsa-tour";
		c.innerHTML = `<div class="tp"><span>${I("rocket")}</span><b>${esc(title)}</b><small>${i + 1} / ${TOUR.length}</small></div><p>${esc(text)}</p><div class="dots">${TOUR.map((_, j) => `<i class="${j === i ? "on" : ""}"></i>`).join("")}</div><div class="ac"><button class="fsa-btn ghost sm" data-t="skip">${__("Skip")}</button>${i ? `<button class="fsa-btn sm" data-t="prev">${__("Back")}</button>` : ""}<button class="fsa-btn pri sm" data-t="next">${i === TOUR.length - 1 ? __("Done") : __("Next")}</button></div>`;
		this.root.appendChild(c);
		const rr = this.root.getBoundingClientRect(), r = tg ? tg.getBoundingClientRect() : rr;
		let x = r.right - rr.left + 14, y = r.top - rr.top;
		if (x + 340 > rr.width) x = Math.max(12, r.left - rr.left - 340);
		if (r.width > rr.width * 0.4) { x = r.left - rr.left + r.width / 2 - 160; y = r.top - rr.top + 70; }
		c.style.left = clamp(x, 12, rr.width - 340) + "px"; c.style.top = clamp(y, 60, rr.height - 220) + "px";
		c.addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (!b) return; const a = b.dataset.t; this.tour(a === "next" ? i + 1 : a === "prev" ? i - 1 : 99); });
		void auto;
	};
})();

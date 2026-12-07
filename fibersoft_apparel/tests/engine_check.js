// Engine stress test: every style x figure x build x view x option value renders without NaN/undefined.
// Run: node fibersoft_apparel/tests/engine_check.js
global.window = global;
const path = require("path"), fs = require("fs");
const J = path.join(__dirname, "..", "public", "js");
["apparel_assets.js", "fsa_core.js", "fsa_garments.js", "fsa_render.js", "fsa_accessories.js", "fsa_templates.js"].forEach((f) => eval(fs.readFileSync(path.join(J, f), "utf8")));
let n = 0, bad = [];
const check = (svg, tag) => { n++; if (/NaN|undefined|Infinity/.test(svg)) bad.push(tag + " :: " + (svg.match(/.{40}(NaN|undefined|Infinity).{20}/) || [""])[0]); };
for (const fig of ["men", "women", "boys", "girls", "baby"]) for (const build of [0.85, 1, 1.4]) for (const st of FSA.STYLES) {
	const d = FSA.newDesign(fig); d.figure.build = build; FSA.addPiece(d, st.id);
	for (const v of ["front", "back"]) check(FSA.renderView(d, v, { uid: "t" }).body, `${fig}/${build}/${st.id}/${v}`);
}
// every option value of every generator on a representative style
const rep = { top: "tshirt", bottom: "chinos", skirt: "skirt_aline", socks: "socks_crew", headwear: "cap", acc: "acc_tie" };
for (const gen in FSA.OPTIONS) for (const o of FSA.OPTIONS[gen]) {
	const vals = Array.isArray(o[2]) ? o[2].map((x) => x[0]) : o[2] === "bool" ? [true, false] : [0, 20, 80];
	for (const val of vals) for (const fig of ["men", "baby"]) {
		const d = FSA.newDesign(fig); const p = FSA.addPiece(d, rep[gen]); p.opts[0] = { [o[0]]: val };
		if (gen === "top" && o[0] === "hood") p.opts[0].neck = "hood";
		for (const v of ["front", "back"]) check(FSA.renderView(d, v, { uid: "o" }).body, `${gen}.${o[0]}=${val}/${fig}/${v}`);
	}
}
// every template on every figure, artwork resolves to numbers
for (const t of FSA.TEMPLATES) for (const fig of ["men", "women", "boys", "girls", "baby"]) {
	const d = FSA.buildTemplate(t, fig);
	["front", "back"].forEach((v) => { d.views[v].forEach((e) => { if (!isFinite(e.x) || !isFinite(e.y)) bad.push(`tpl ${t.id}/${fig} element pos`); }); check(FSA.renderView(d, v, { uid: "p" }).body, `tpl ${t.id}/${fig}/${v}`); });
}
for (const m of ["mannequin", "ghost", "flat", "sketch"]) for (const t of FSA.TEMPLATES.slice(0, 6)) { const d = FSA.buildTemplate(t); d.mode = m; ["front", "back"].forEach((v) => check(FSA.renderView(d, v, { uid: "m" }).body, `mode ${m}/${t.id}/${v}`)); }
// patterns, fabrics, shapes, trims, effects
for (const [pt] of FSA.PATTERNS) { const r = FSA.paint({ p: pt, c1: "#ffffff", c2: "#000000", s: 1, a: 30 }, "q"); check(r.def + r.fill, "pattern " + pt); }
for (const [fb] of FSA.FABRICS) check(FSA.fabricOverlay(fb, "q", { x: 0, y: 0, w: 600, h: 800 }), "fabric " + fb);
for (const [sh] of FSA.SHAPES) check(FSA.elMarkup({ id: "a", type: "shape", shape: sh, w: 80, h: 60, x: 300, y: 300, fill: "#111" }, "q", []), "shape " + sh);
for (const t of FSA.TRIMS) check(FSA.elMarkup({ id: "a", type: "trim", trim: t[0], w: t[2], h: t[3], x: 300, y: 300 }, "q", []), "trim " + t[0]);
for (const [fx] of FSA.EFFECTS) check(FSA.elMarkup({ id: "a", type: "text", text: "Hi\nthere", curve: 30, x: 1, y: 1, size: 20, effect: fx, fill: { p: "gradient", c1: "#fff", c2: "#000" } }, "q", []), "effect " + fx);
for (const ic in FSA_ASSETS.icons) check(FSA.elMarkup({ id: "a", type: "icon", icon: ic, w: 50, h: 50, x: 1, y: 1 }, "q", []), "icon " + ic);
// full svg + crop boxes
const d = FSA.buildTemplate(FSA.TEMPLATES[1]); check(FSA.svgString(d, ["front", "back"], { labels: true, footer: ["a", "b"] }), "svgString");
for (const st of FSA.STYLES.filter((x) => x.acc)) for (const fig of ["men", "baby"]) { const dd = FSA.newDesign(fig); FSA.addPiece(dd, "tshirt"); FSA.addPiece(dd, "chinos"); FSA.addPiece(dd, st.id); if (dd.pieces.length !== 3) bad.push("acc kills " + st.id); ["front", "back"].forEach((v) => check(FSA.renderView(dd, v, { uid: "x" }).body, `outfit+${st.id}/${fig}/${v}`)); }
for (const m of ["mannequin", "ghost", "flat", "sketch"]) check(FSA.renderView(Object.assign(FSA.newDesign("women"), { mode: m }), "front", { uid: "z" }).body, "m " + m);
check(FSA.elMarkup({ id: "n", type: "note", text: "Bartack <x>", n: 3, x: 10, y: 10 }, "q", []), "note el");
for (const s of ["head", "socks", "bottom", "top", "feet", "neck", "bag", null]) { const b = FSA.cropBox(d, s); if (![b.x, b.y, b.w, b.h].every(isFinite)) bad.push("crop " + s); }
console.log(`renders checked: ${n}, styles: ${FSA.STYLES.length}, templates: ${FSA.TEMPLATES.length}, problems: ${bad.length}`);
bad.slice(0, 15).forEach((b) => console.log("  BAD", b));
process.exit(bad.length ? 1 : 0);

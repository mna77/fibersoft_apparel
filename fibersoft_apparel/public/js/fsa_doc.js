// Fibersoft Apparel Studio — "Apparel mockup" on documents
(function () {
	const doctypes = () => ((frappe.boot.fsa || {}).attach_doctypes || []);
	const open = (frm) => frappe.set_route("apparel-studio", { ref_dt: frm.doctype, ref_dn: frm.doc.name, customer: frm.doc.customer || frm.doc.party_name || "" });
	const strip = (frm) => {
		$(frm.layout.wrapper).find(".fsa-mock").remove();
		frappe.call({ method: "fibersoft_apparel.api.designs_for", args: { doctype: frm.doctype, name: frm.doc.name }, async: true }).then((r) => {
			const rows = r.message || [];
			if (!rows.length) return;
			const cards = rows.map((d) => `<a class="fsa-mock-card" href="/app/apparel-studio?design=${encodeURIComponent(d.name)}" title="${frappe.utils.escape_html(d.title)}">
				${d.front_image ? `<img src="${d.front_image}">` : `<div class="ph"></div>`}<span>${frappe.utils.escape_html(d.title)}</span><small>${frappe.utils.escape_html(__(d.status || ""))}</small></a>`).join("");
			const html = `<div class="fsa-mock"><div class="fsa-mock-h">${__("Apparel mockups")}<a href="#" class="fsa-mock-new">+ ${__("New mockup")}</a></div><div class="fsa-mock-row">${cards}</div></div>`;
			$(frm.layout.wrapper).find(".fsa-mock").remove();
			const $h = $(html).prependTo(frm.layout.wrapper);
			$h.find(".fsa-mock-new").on("click", (e) => { e.preventDefault(); open(frm); });
		});
	};
	$(document).on("form-refresh", (e, frm) => {
		if (!frm || frm.is_new() || !doctypes().includes(frm.doctype)) return;
		if (!frappe.model.can_read("Apparel Design")) return;
		frm.add_custom_button(__("Apparel mockup"), () => open(frm), __("Create"));
		strip(frm);
	});
})();

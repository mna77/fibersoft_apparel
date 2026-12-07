frappe.ui.form.on("Apparel Design", {
	refresh(frm) {
		const open = () => frappe.set_route("apparel-studio", { design: frm.doc.name });
		if (!frm.is_new()) {
			frm.add_custom_button(__("Open in Studio"), open).addClass("btn-primary");
			frm.add_custom_button(__("Tech pack PDF"), () => window.open(`/api/method/fibersoft_apparel.api.tech_pack_pdf?name=${encodeURIComponent(frm.doc.name)}`), __("Download"));
			if (frm.doc.front_image) frm.add_custom_button(__("Front image"), () => window.open(frm.doc.front_image), __("Download"));
			if (frm.doc.sheet_image) frm.add_custom_button(__("Presentation sheet"), () => window.open(frm.doc.sheet_image), __("Download"));
			frm.add_custom_button(__("Duplicate"), () => frappe.call("fibersoft_apparel.api.duplicate_design", { name: frm.doc.name }).then((r) => frappe.set_route("Form", "Apparel Design", r.message)), __("Actions"));
		} else {
			frm.add_custom_button(__("Design in Studio"), () => frappe.set_route("apparel-studio", { new: 1 }));
		}
		frm.set_df_property("design_json", "hidden", 1);
	},
	open_studio(frm) {
		if (frm.is_new()) frappe.set_route("apparel-studio", { new: 1 });
		else frappe.set_route("apparel-studio", { design: frm.doc.name });
	},
});

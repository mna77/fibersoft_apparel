frappe.ui.form.on("Apparel Asset", {
	refresh(frm) {
		if (!frm.is_new() && frm.doc.file) frm.add_custom_button(__("Use in a new design"), () => frappe.set_route("apparel-studio", { new: 1, asset: frm.doc.name }));
	},
});

const FSA_FILES = [
	"/assets/fibersoft_apparel/css/fsa_studio.css",
	"/assets/fibersoft_apparel/js/apparel_assets.js",
	"/assets/fibersoft_apparel/js/fsa_core.js",
	"/assets/fibersoft_apparel/js/fsa_garments.js",
	"/assets/fibersoft_apparel/js/fsa_render.js",
	"/assets/fibersoft_apparel/js/fsa_accessories.js",
	"/assets/fibersoft_apparel/js/fsa_templates.js",
	"/assets/fibersoft_apparel/js/fsa_studio.js",
	"/assets/fibersoft_apparel/js/fsa_studio_panels.js",
	"/assets/fibersoft_apparel/js/fsa_studio_v2.js",
	"/assets/fibersoft_apparel/js/fsa_studio_v3.js",
];

frappe.pages["apparel-studio"].on_page_load = function (wrapper) {
	frappe.ui.make_app_page({ parent: wrapper, title: __("Apparel Studio"), single_column: true });
	const host = $(wrapper).find(".layout-main-section").empty().get(0);
	frappe.require(FSA_FILES, () => {
		wrapper.studio = new FSA.Studio(host);
		wrapper.studio.route();
	});
};

frappe.pages["apparel-studio"].on_page_show = function (wrapper) {
	if (wrapper.studio) {
		wrapper.studio.route();
		setTimeout(() => wrapper.studio.applyCam(), 50);
	}
};

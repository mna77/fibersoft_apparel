import frappe

ROLE = "Apparel Designer"


def after_install():
	after_migrate()


def after_migrate():
	if not frappe.db.exists("Role", ROLE):
		frappe.get_doc({"doctype": "Role", "role_name": ROLE, "desk_access": 1}).insert(ignore_permissions=True)
	s = frappe.get_single("Apparel Studio Settings")
	changed = False
	defaults = {
		"default_figure": "Men",
		"default_tone": "white",
		"measure_unit": "cm",
		"attach_doctypes": "Sales Order\nQuotation\nItem\nCustomer\nLead\nOpportunity\nSales Invoice\nWork Order\nBOM\nProject",
	}
	for k, v in defaults.items():
		if not s.get(k):
			s.set(k, v)
			changed = True
	if not s.company_name:
		s.company_name = frappe.db.get_default("company") or "Fibersoft"
		changed = True
	if changed:
		s.flags.ignore_permissions = True
		s.save()
	frappe.db.commit()

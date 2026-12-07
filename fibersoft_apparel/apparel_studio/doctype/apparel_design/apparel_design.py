import frappe
from frappe.model.document import Document
from frappe.utils import cint


class ApparelDesign(Document):
	def validate(self):
		self.total_qty = sum(cint(r.qty) for r in self.sizes)
		if self.reference_doctype and not self.reference_name:
			self.reference_doctype = None

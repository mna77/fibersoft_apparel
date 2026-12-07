"""Apparel Studio server API: designs, assets, attachments and tech packs."""

import base64
import json
import re

import frappe
from frappe import _
from frappe.utils import cint, cstr

IMG_EXT = (".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".bmp")
DESIGN_FIELDS = ("customer", "item", "reference_doctype", "reference_name", "is_template", "template_category", "status", "fabric", "gsm", "season",
	"garment_summary", "colours", "print_methods", "figure")
MAX_IMAGE = 12 * 1024 * 1024


def boot(bootinfo):
	if frappe.session.user == "Guest":
		return
	try:
		s = frappe.get_cached_doc("Apparel Studio Settings")
		bootinfo.fsa = {
			"attach_doctypes": [x.strip() for x in cstr(s.attach_doctypes).splitlines() if x.strip()],
			"default_figure": (s.default_figure or "Men").lower(),
			"default_tone": s.default_tone or "white",
			"unit": s.measure_unit or "cm",
			"watermark": s.watermark_text or "",
			"company": s.company_name or "",
		}
	except Exception:
		bootinfo.fsa = {"attach_doctypes": []}


def _json(v, default=None):
	if v is None or v == "":
		return default
	if isinstance(v, (dict, list)):
		return v
	return json.loads(v)


def _decode(data_url):
	m = re.match(r"^data:([\w/+.-]+);base64,(.*)$", cstr(data_url), re.S)
	if not m:
		frappe.throw(_("The image could not be read."))
	raw = base64.b64decode(m.group(2))
	if len(raw) > MAX_IMAGE:
		frappe.throw(_("The image is larger than 12 MB."))
	ext = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/svg+xml": "svg", "image/bmp": "bmp"}.get(m.group(1))
	if not ext:
		frappe.throw(_("Only PNG, JPG, WEBP, GIF, SVG and BMP images are allowed."))
	return raw, ext


def _save_file(raw, fname, doctype, name, field=None, private=1):
	f = frappe.get_doc({
		"doctype": "File", "file_name": fname, "content": raw, "attached_to_doctype": doctype, "attached_to_name": name,
		"attached_to_field": field, "is_private": private,
	})
	f.flags.ignore_permissions = True
	f.insert()
	return f.file_url


def _drop_old(doctype, name, field, url):
	if not url:
		return
	for f in frappe.get_all("File", filters={"attached_to_doctype": doctype, "attached_to_name": name, "attached_to_field": field, "file_url": url}, pluck="name"):
		frappe.delete_doc("File", f, ignore_permissions=True, force=True)


def _design_dict(doc):
	d = {k: doc.get(k) for k in ("name", "title", "design_json", "front_image", "back_image", "sheet_image", "revision", "modified") + DESIGN_FIELDS}
	d["sizes"] = [{"size": r.size, "qty": r.qty, "chest": r.chest, "length": r.length, "notes": r.notes} for r in doc.sizes]
	return d


@frappe.whitelist()
def get_design(name):
	doc = frappe.get_doc("Apparel Design", name)
	doc.check_permission("read")
	return _design_dict(doc)


@frappe.whitelist()
def save_design(data, name=None, title=None, images=None, meta=None, sizes=None):
	"""Create or update a design. data = design JSON (string), images = {front|back|sheet: dataURL}."""
	_json(data)  # validate
	meta = _json(meta, {}) or {}
	if name and frappe.db.exists("Apparel Design", name):
		doc = frappe.get_doc("Apparel Design", name)
		doc.check_permission("write")
	else:
		doc = frappe.new_doc("Apparel Design")
	doc.title = (title or doc.title or _("Untitled design"))[:140]
	doc.design_json = data if isinstance(data, str) else json.dumps(data)
	for k in DESIGN_FIELDS:
		if k in meta:
			v = meta.get(k)
			if k == "figure" and v:
				v = cstr(v).title()
			if k in ("is_template", "gsm"):
				v = cint(v)
			doc.set(k, v or (0 if k in ("is_template", "gsm") else None))
	if sizes is not None:
		doc.set("sizes", [])
		for r in _json(sizes, []) or []:
			if cstr(r.get("size")).strip():
				doc.append("sizes", {k: r.get(k) for k in ("size", "qty", "chest", "length", "notes")})
	doc.revision = cint(doc.revision) + 1
	doc.save()
	imgs = _json(images, {}) or {}
	changed = False
	for key in ("front", "back", "sheet"):
		if imgs.get(key):
			raw, ext = _decode(imgs[key])
			field = key + "_image"
			old = doc.get(field)
			_drop_old("Apparel Design", doc.name, field, old)
			url = _save_file(raw, f"{doc.name}-{key}-r{doc.revision}.{ext}", "Apparel Design", doc.name, field)
			doc.db_set(field, url, update_modified=False)
			changed = True
	if changed:
		doc.reload()
	return _design_dict(doc)


@frappe.whitelist()
def list_designs(search=None, templates=0, limit=60, customer=None):
	filters = {"is_template": 1} if cint(templates) else {"status": ["!=", "Archived"]}
	if customer:
		filters["customer"] = customer
	or_filters = None
	if search:
		s = f"%{search}%"
		or_filters = {"title": ["like", s], "name": ["like", s], "garment_summary": ["like", s], "customer": ["like", s], "template_category": ["like", s]}
	return frappe.get_list("Apparel Design", filters=filters, or_filters=or_filters,
		fields=["name", "title", "front_image", "back_image", "garment_summary", "figure", "status", "customer", "template_category", "modified", "is_template"],
		order_by="modified desc", limit_page_length=cint(limit) or 60)


@frappe.whitelist()
def duplicate_design(name, title=None):
	src = frappe.get_doc("Apparel Design", name)
	src.check_permission("read")
	new = frappe.copy_doc(src)
	new.title = title or _("{0} (copy)").format(src.title)
	new.is_template = 0
	new.status = "Draft"
	new.revision = 0
	for f in ("front_image", "back_image", "sheet_image"):
		new.set(f, None)
	new.insert()
	return new.name


@frappe.whitelist()
def upload_asset(data_url, filename=None, category="Logo", customer=None, width=None, height=None):
	if not frappe.has_permission("Apparel Asset", "create"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)
	raw, ext = _decode(data_url)
	base = re.sub(r"[^\w\- ]+", "", cstr(filename).rsplit(".", 1)[0]).strip() or "artwork"
	a = frappe.get_doc({"doctype": "Apparel Asset", "asset_name": base[:120], "category": category if category in ("Logo", "Graphic", "Pattern", "Label", "Font", "Other") else "Other",
		"customer": customer or None, "width": cint(width), "height": cint(height), "file": "/placeholder"})
	a.flags.ignore_mandatory = True
	a.file = None
	a.insert()
	url = _save_file(raw, f"{base[:60]}.{ext}", "Apparel Asset", a.name, "file")
	a.db_set("file", url)
	return {"name": a.name, "asset_name": a.asset_name, "file_url": url, "category": a.category}


@frappe.whitelist()
def list_assets(search=None, category=None, customer=None, limit=80):
	filters = {}
	if category:
		filters["category"] = category
	if customer:
		filters["customer"] = customer
	if search:
		filters["asset_name"] = ["like", f"%{search}%"]
	return frappe.get_list("Apparel Asset", filters=filters, fields=["name", "asset_name", "file", "category", "customer", "width", "height"],
		order_by="modified desc", limit_page_length=cint(limit) or 80)


@frappe.whitelist()
def doc_images(doctype, name):
	"""Image attachments of any document the user can read (to place them into a design)."""
	if not frappe.has_permission(doctype, "read", name):
		frappe.throw(_("Not permitted"), frappe.PermissionError)
	files = frappe.get_all("File", filters={"attached_to_doctype": doctype, "attached_to_name": name, "is_folder": 0},
		fields=["name", "file_name", "file_url", "creation"], order_by="creation desc", limit_page_length=100)
	return [f for f in files if cstr(f.file_url).lower().endswith(IMG_EXT)]


@frappe.whitelist()
def attach_to_document(doctype, name, images, design=None, set_image=0):
	"""Attach rendered mockups to any document; optionally set them as the document image."""
	if not frappe.db.exists(doctype, name):
		frappe.throw(_("{0} {1} was not found").format(_(doctype), name))
	if not frappe.has_permission(doctype, "write", name):
		frappe.throw(_("You need edit rights on {0} {1} to attach files").format(_(doctype), name), frappe.PermissionError)
	urls = []
	safe = re.sub(r"[^\w\-]+", "-", cstr(name))[:60]
	for i, im in enumerate(_json(images, []) or []):
		raw, ext = _decode(im.get("data"))
		label = re.sub(r"[^\w\-]+", "-", cstr(im.get("label") or f"mockup-{i + 1}"))[:40]
		urls.append(_save_file(raw, f"{safe}-{label}.{ext}", doctype, name))
	meta = frappe.get_meta(doctype)
	if cint(set_image) and urls and meta.image_field:
		frappe.db.set_value(doctype, name, meta.image_field, urls[0])
	if design and frappe.db.exists("Apparel Design", design):
		d = frappe.get_doc("Apparel Design", design)
		if d.has_permission("write") and not d.reference_name:
			d.db_set({"reference_doctype": doctype, "reference_name": name})
			if doctype == "Item" and not d.item:
				d.db_set("item", name)
			if doctype == "Customer" and not d.customer:
				d.db_set("customer", name)
	try:
		frappe.get_doc(doctype, name).add_comment("Comment", _("{0} mockup image(s) attached from Apparel Studio{1}").format(len(urls), f" ({design})" if design else ""))
	except Exception:
		pass
	return {"urls": urls, "route": f"/app/{frappe.scrub(doctype).replace('_', '-')}/{name}", "image_set": bool(cint(set_image) and meta.image_field)}


@frappe.whitelist()
def designs_for(doctype, name):
	if not frappe.has_permission("Apparel Design", "read"):
		return []
	or_filters = {"reference_name": name}
	if doctype == "Customer":
		or_filters["customer"] = name
	if doctype == "Item":
		or_filters["item"] = name
	rows = frappe.get_list("Apparel Design", or_filters=or_filters, fields=["name", "title", "front_image", "status", "reference_doctype", "reference_name", "customer", "item"],
		order_by="modified desc", limit_page_length=12)
	return [r for r in rows if r.reference_doctype == doctype or doctype in ("Customer", "Item")]


@frappe.whitelist()
def tech_pack_pdf(name):
	doc = frappe.get_doc("Apparel Design", name)
	doc.check_permission("read")
	from frappe.utils.pdf import get_pdf
	html = frappe.get_print("Apparel Design", name, "Apparel Tech Pack", doc=doc)
	frappe.local.response.filename = f"{name} tech pack.pdf"
	frappe.local.response.filecontent = get_pdf(html, {"page-size": "A4", "margin-top": "8mm", "margin-bottom": "8mm", "margin-left": "8mm", "margin-right": "8mm"})
	frappe.local.response.type = "pdf"

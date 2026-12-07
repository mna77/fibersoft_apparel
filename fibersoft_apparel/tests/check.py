"""Server checks for Apparel Studio.

Run on a TEST site only:  bench --site <test-site> execute fibersoft_apparel.tests.check.run
"""

import base64
import io
import json
import uuid

import frappe

R = []


def ok(name, cond, info=""):
	R.append((name, bool(cond)))
	print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  [{info}]"))


def png(w=40, h=20, color=(109, 40, 217)):
	from PIL import Image
	b = io.BytesIO()
	Image.new("RGB", (w, h), color).save(b, "PNG")
	return "data:image/png;base64," + base64.b64encode(b.getvalue()).decode()


def raises(fn, exc=Exception):
	try:
		fn()
	except exc:
		return True
	except Exception:
		return False
	return False


def run():
	if not frappe.conf.get("allow_tests"):
		print("Refusing: set allow_tests in site_config.json (test sites only).")
		return
	from fibersoft_apparel import api, jinja
	frappe.set_user("Administrator")
	uid = uuid.uuid4().hex[:6]
	design = {"v": 1, "title": "T", "figure": {"type": "men", "build": 1}, "pieces": [{"uid": "p1", "style": "tshirt", "opts": [{}], "colors": {"body": "#ffffff"}}],
		"views": {"front": [{"id": "e1", "type": "text", "text": "HELLO", "x": 300, "y": 300, "size": 30}], "back": []}, "colorways": [{"name": "Main"}], "cw": 0,
		"spec": {"pieces": [{"label": "Crew-neck T-shirt", "fabric": "Cotton jersey", "thread": "#999999", "colours": [{"part": "Body", "value": "#FFFFFF", "hex": "#ffffff"}]}],
			"art": [{"view": "Front", "desc": '"HELLO"', "w_cm": 20, "h_cm": 5, "method": "Screen print", "placement": "Full front", "colour": "#111111", "pos": "", "rot": 0}], "colorways": ["Main"]}}

	# --- save / update ---
	r = api.save_design(json.dumps(design), title=f"Check {uid}", images=json.dumps({"front": png(), "back": png(color=(20, 120, 90)), "sheet": png(80, 40)}),
		meta=json.dumps({"customer": None, "garment_summary": "Crew-neck T-shirt", "figure": "men", "status": "Draft", "gsm": "180"}),
		sizes=json.dumps([{"size": "M", "qty": 10}, {"size": "L", "qty": 15}, {"size": "", "qty": 3}]))
	name = r["name"]
	ok("save creates design", frappe.db.exists("Apparel Design", name))
	doc = frappe.get_doc("Apparel Design", name)
	ok("images stored on the record", all(doc.get(f) for f in ("front_image", "back_image", "sheet_image")), doc.as_dict())
	ok("images are private files attached to the design", frappe.db.count("File", {"attached_to_doctype": "Apparel Design", "attached_to_name": name, "is_private": 1}) == 3)
	ok("size rows saved, blanks skipped, total computed", len(doc.sizes) == 2 and doc.total_qty == 25, (len(doc.sizes), doc.total_qty))
	ok("figure and gsm normalised", doc.figure == "Men" and doc.gsm == 180, (doc.figure, doc.gsm))
	ok("revision starts at 1", doc.revision == 1)
	old_front = doc.front_image
	r2 = api.save_design(json.dumps(design), name=name, title=f"Check {uid} v2", images=json.dumps({"front": png(50, 50)}))
	doc.reload()
	ok("update bumps revision and title", doc.revision == 2 and doc.title.endswith("v2"))
	_fl = frappe.get_all("File", filters={"attached_to_doctype": "Apparel Design", "attached_to_name": name}, fields=["file_url", "attached_to_field"])
	ok("re-saving replaces the old image file", doc.front_image != old_front and not frappe.db.exists("File", {"attached_to_name": name, "attached_to_field": "front_image", "file_url": old_front}) and len(_fl) == 3, (old_front, doc.front_image, _fl))
	ok("get_design returns studio data", json.loads(api.get_design(name)["design_json"])["pieces"][0]["style"] == "tshirt")

	# --- bad input ---
	ok("non-image data is refused", raises(lambda: api.save_design(json.dumps(design), title=f"Bad {uid}", images=json.dumps({"front": "data:text/plain;base64,aGVsbG8="}))))
	ok("garbage image string is refused", raises(lambda: api.upload_asset("not-a-data-url", "x.png")))
	ok("invalid design JSON is refused", raises(lambda: api.save_design("{not json")))
	big = api.MAX_IMAGE
	api.MAX_IMAGE = 50
	ok("oversized image is refused", raises(lambda: api.upload_asset(png(200, 200), "big.png")))
	api.MAX_IMAGE = big

	# --- list / duplicate / templates ---
	ok("list_designs finds it", any(x.name == name for x in api.list_designs(search=uid)))
	api.save_design(json.dumps(design), title=f"Tpl {uid}", meta=json.dumps({"is_template": 1, "template_category": "Checks"}))
	tl = api.list_designs(templates=1, search=uid)
	ok("templates list only templates", tl and all(x.is_template for x in tl))
	dup = api.duplicate_design(name, title=f"Copy {uid}")
	dd = frappe.get_doc("Apparel Design", dup)
	ok("duplicate copies data but not images", dd.design_json == doc.design_json and not dd.front_image and dd.status == "Draft" and dd.title == f"Copy {uid}")

	# --- assets ---
	a = api.upload_asset(png(), "My Logo!!.png", category="Logo", width=40, height=20)
	ok("asset upload creates asset with file", frappe.db.get_value("Apparel Asset", a["name"], "file") == a["file_url"] and a["asset_name"] == "My Logo")
	ok("asset list returns it", any(x.name == a["name"] for x in api.list_assets(search="My Logo")))
	ok("unknown category falls back to Other", api.upload_asset(png(), "x.png", category="Weird")["category"] == "Other")

	# --- attach to documents ---
	item = frappe.get_all("Item", limit=1, pluck="name")
	cust = frappe.get_all("Customer", limit=1, pluck="name")
	if item:
		before = frappe.db.count("File", {"attached_to_doctype": "Item", "attached_to_name": item[0]})
		res = api.attach_to_document("Item", item[0], json.dumps([{"label": "mockup-front", "data": png()}, {"label": "sheet", "data": png(80, 40)}]), design=dup, set_image=1)
		ok("attach adds files to the document", frappe.db.count("File", {"attached_to_doctype": "Item", "attached_to_name": item[0]}) == before + 2)
		ok("attach sets Item image", frappe.db.get_value("Item", item[0], "image") == res["urls"][0] and res["image_set"])
		ok("attach links design to item", frappe.db.get_value("Apparel Design", dup, ["reference_doctype", "item"]) == ("Item", item[0]))
		ok("designs_for finds the linked design", any(x.name == dup for x in api.designs_for("Item", item[0])))
		imgs = api.doc_images("Item", item[0])
		ok("doc_images lists only images", imgs and all(x.file_url.lower().endswith((".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".bmp")) for x in imgs))
		ok("comment added on the document", frappe.db.exists("Comment", {"reference_doctype": "Item", "reference_name": item[0], "content": ["like", "%Apparel Studio%"]}))
	ok("attach to a missing document is refused", raises(lambda: api.attach_to_document("Customer", "No Such Customer " + uid, json.dumps([{"data": png()}]))))
	if cust:
		ok("customer designs_for works", isinstance(api.designs_for("Customer", cust[0]), list))

	# --- PDF + jinja ---
	api.tech_pack_pdf(name)
	pdf = frappe.local.response.filecontent
	ok("tech pack PDF is produced", isinstance(pdf, (bytes, bytearray)) and pdf[:4] == b"%PDF" and len(pdf) > 5000, len(pdf or b""))
	html = frappe.get_print("Apparel Design", name, "Apparel Tech Pack")
	ok("tech pack shows artwork and garment spec", "HELLO" in html and "Crew-neck T-shirt" in html and "Size breakdown" in html)
	ok("tech pack embeds private images", "data:image/png;base64" in html)
	import re
	visible = re.sub(r"<[^>]+>", " ", re.sub(r"<(script|style|head)[\s\S]*?</\1>", " ", html, flags=re.I)).lower()
	ok("tech pack visible text has no system branding", "frappe" not in visible and ("erp" + "next") not in visible)
	ok("apparel_img makes data URI from private file", jinja.apparel_img(doc.front_image).startswith("data:image/png;base64"))
	ok("apparel_spec tolerates empty data", jinja.apparel_spec(frappe._dict(design_json=None)) == {"pieces": [], "art": [], "colorways": [], "notes": [], "accessories": []})

	# --- boot ---
	b = frappe._dict()
	api.boot(b)
	ok("boot exposes settings and button doctypes", "Sales Order" in b.fsa["attach_doctypes"] and b.fsa["default_figure"] == "men")

	# --- permissions ---
	email = f"fsa-noperm-{uid}@example.com"
	u = frappe.get_doc({"doctype": "User", "email": email, "first_name": "NoPerm", "send_welcome_email": 0, "user_type": "System User"}).insert(ignore_permissions=True)
	u.add_roles("Blogger") if frappe.db.exists("Role", "Blogger") else None
	frappe.set_user(email)
	ok("user without rights cannot read designs", raises(lambda: api.get_design(name), frappe.PermissionError))
	ok("user without rights cannot upload assets", raises(lambda: api.upload_asset(png(), "x.png"), frappe.PermissionError))
	if item:
		ok("user without rights cannot attach to documents", raises(lambda: api.attach_to_document("Item", item[0], json.dumps([{"data": png()}])), frappe.PermissionError))
		ok("user without rights cannot read document images", raises(lambda: api.doc_images("Item", item[0]), frappe.PermissionError))
	ok("designs_for is empty without rights", api.designs_for("Customer", cust[0] if cust else "x") == [])
	frappe.set_user("Administrator")
	# remove what this run created
	for n in frappe.get_all("Apparel Design", filters={"title": ["like", f"%{uid}%"]}, pluck="name"):
		frappe.delete_doc("Apparel Design", n, force=True, ignore_permissions=True)
	for n in [a["name"]] + frappe.get_all("Apparel Asset", filters={"asset_name": "x"}, pluck="name"):
		if frappe.db.exists("Apparel Asset", n):
			frappe.delete_doc("Apparel Asset", n, force=True, ignore_permissions=True)
	frappe.delete_doc("User", email, force=True, ignore_permissions=True)
	frappe.db.commit()
	print(f"RESULT {sum(1 for r in R if r[1])}/{len(R)}")

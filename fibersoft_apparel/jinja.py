import base64
import json
import mimetypes
import os

import frappe
from frappe.utils import cstr


def apparel_img(url):
	"""Return an image as a data URI so PDFs can show private files."""
	url = cstr(url)
	if not url or url.startswith("data:"):
		return url
	try:
		if url.startswith("/assets/fibersoft_apparel/"):
			path = frappe.get_app_path("fibersoft_apparel", "public", url.split("/assets/fibersoft_apparel/", 1)[1])
		elif url.startswith("/private/files/") or url.startswith("/files/"):
			path = frappe.get_site_path(url.lstrip("/") if url.startswith("/private") else "public" + url)
		else:
			path = ""
		if path:
			if os.path.exists(path):
				mime = mimetypes.guess_type(path)[0] or "image/png"
				with open(path, "rb") as f:
					return f"data:{mime};base64,{base64.b64encode(f.read()).decode()}"
	except Exception:
		pass
	return url


def apparel_spec(doc):
	"""Specification saved by the studio (pieces, colours, artwork list)."""
	try:
		d = json.loads(doc.design_json or "{}")
	except Exception:
		d = {}
	spec = d.get("spec") or {}
	spec.setdefault("pieces", [])
	spec.setdefault("art", [])
	spec.setdefault("colorways", [])
	spec.setdefault("notes", [])
	spec.setdefault("accessories", [])
	return spec

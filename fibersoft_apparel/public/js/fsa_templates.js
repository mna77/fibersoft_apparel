/* Fibersoft Apparel Studio — built-in templates (adapt to any figure) */
(function () {
	const FSA = window.FSA;
	// element helpers: "at" = anchor name, dx/dy offsets and sizes are in men-scale units (scaled by figure)
	const tx = (text, at, o) => Object.assign({ type: "text", text, at, font: "Montserrat", weight: 800, size: 30, fill: "#111111" }, o || {});
	const ic = (icon, at, o) => Object.assign({ type: "icon", icon, at, w: 60, h: 60, fill: "#111111" }, o || {});
	const tr = (trim, at, o) => Object.assign({ type: "trim", trim, at, w: FSA.TRIM[trim][2], h: FSA.TRIM[trim][3] }, o || {});
	const sh = (shape, at, o) => Object.assign({ type: "shape", shape, at, w: 80, h: 80, fill: "#111111" }, o || {});
	const T = (id, name, cat, fig, pieces, front, back, extra) => Object.assign({ id, name, cat, fig, pieces, front: front || [], back: back || [] }, extra || {});
	const gold = "#f4b400", navy = "#1b2a4a", red = "#c62828", white = "#ffffff", black = "#111111";

	FSA.TEMPLATES = [
		T("logo_tee", "Classic logo tee", "Merch", "men", [["tshirt", { body: white }]],
			[tx("FIBERSOFT", "leftChest", { size: 12, ls: 1.5, weight: 800 }), ic("bolt", "leftChest", { w: 16, h: 16, dy: -14, fill: "#6d28d9" })],
			[tx("FIBERSOFT", "back", { size: 46, font: "Anton", weight: 400, dy: 10, ls: 2 }), tx("ERP · APPAREL · PACKAGING", "back", { size: 11, dy: 44, ls: 3, weight: 700, fill: "#6d28d9" })]),
		T("college_hoodie", "College hoodie", "Varsity", "men", [["hoodie", { body: navy, drawcord: gold }], ["joggers", { body: "#9aa1aa" }]],
			[tx("UNIVERSITY", "chest", { font: "Graduate", weight: 400, size: 30, curve: 38, fill: gold, stroke: white, sw: 1.5, dy: -10 }), tx("EST. 2026", "chest", { font: "Graduate", weight: 400, size: 13, dy: 26, fill: white, ls: 2 })],
			[tx("23", "back", { font: "Graduate", weight: 400, size: 120, fill: gold, stroke: white, sw: 3, dy: 30 }), tx("CARTER", "back", { font: "Graduate", weight: 400, size: 28, fill: white, dy: -40, ls: 3 })]),
		T("football_kit", "Football kit", "Sportswear", "men", [["jersey", { body: red, sleeves: white, collar: white }], ["sport_shorts", { body: white, stripe: red }], ["socks_knee", { body: red, stripe: white, toe: red, heel: red }]],
			[tr("patch_shield", "leftChest", { fill: white, accent: red, text: "FC", w: 30, h: 36, dy: -6 }), tx("10", "chest", { font: "Bebas Neue", weight: 400, size: 64, fill: white, dy: 40 }), tx("SPONSOR", "chest", { font: "Orbitron", weight: 700, size: 18, fill: white, dy: -2, ls: 2 })],
			[tx("RONALDO", "back", { font: "Bebas Neue", weight: 400, size: 34, fill: white, dy: -16, curve: 18, ls: 2 }), tx("10", "back", { font: "Bebas Neue", weight: 400, size: 130, fill: white, dy: 58 })]),
		T("street_os", "Streetwear oversized tee", "Streetwear", "men", [["tshirt_os", { body: black }], ["cargo", { body: "#556b2f" }]],
			[tx("NO\nLIMITS", "full", { font: "Anton", weight: 400, size: 58, fill: "#f6e05e", effect: "distressed", lh: 0.95, dy: -24 }), ic("star", "full", { w: 22, h: 22, fill: "#f6e05e", dx: -70, dy: -78 }), ic("star", "full", { w: 16, h: 16, fill: "#f6e05e", dx: 70, dy: 34 })],
			[ic("flame", "back", { w: 130, h: 130, fill: { p: "gradient", c1: "#f6e05e", c2: "#e4572e", a: 0 }, dy: 6 }), tx("BURN BRIGHT", "back", { font: "Permanent Marker", weight: 400, size: 24, fill: white, dy: 96 })], { method: "Screen print" }),
		T("corp_polo", "Corporate polo", "Uniforms", "men", [["polo", { body: navy }], ["chinos", { body: "#c8a27a" }]],
			[tx("FIBERSOFT", "leftChest", { size: 13, ls: 1, fill: white, effect: "embroidery", method: "Embroidery" }), ic("bolt", "leftChest", { w: 16, h: 16, dy: -16, fill: gold, effect: "embroidery", method: "Embroidery" })],
			[tx("SUPPORT TEAM", "yoke", { size: 14, ls: 3, fill: white, dy: 6 })]),
		T("denim_patches", "Denim jacket with patches", "Streetwear", "men", [["denim_jacket", {}], ["tshirt", { body: white }], ["jeans", { body: "#2f3338" }]],
			[tr("patch_round", "rightChest", { fill: "#f6e05e", accent: "#c62828", text: "SUN", w: 34, h: 34, dy: 30 }), tr("patch_rect", "leftChest", { fill: white, accent: navy, text: "Ali", w: 46, h: 18, dy: 34 }), ic("heart", "full", { w: 26, h: 26, fill: red, dx: 34, dy: 42, effect: "embroidery" })],
			[tr("patch_shield", "back", { fill: navy, accent: gold, text: "RIDE", w: 120, h: 140, dy: 30 })]),
		T("varsity", "Varsity jacket", "Varsity", "men", [["varsity", {}], ["jeans", {}]],
			[tx("F", "leftChest", { font: "Graduate", weight: 400, size: 60, fill: "#f5f1e8", stroke: "#c62828", sw: 4, effect: "puff", method: "Chenille patch", dy: 10 })],
			[tx("WILDCATS", "back", { font: "Graduate", weight: 400, size: 40, curve: 45, fill: "#f5f1e8", stroke: "#c62828", sw: 2.5, dy: -30 }), ic("paw", "back", { w: 90, h: 90, fill: "#f5f1e8", dy: 50, effect: "puff" })]),
		T("summer_set", "Tie-dye summer set", "Casual", "men", [["tshirt", { body: { p: "tiedye", c1: "#f6a5c0", c2: "#9fd3f0", c3: "#f6e05e", s: 1.2 } }], ["swim_shorts", {}]],
			[tx("good vibes", "chest", { font: "Pacifico", weight: 400, size: 38, fill: white, stroke: "#6a3fa0", sw: 3, dy: 16 })]),
		T("tracksuit", "Tracksuit", "Sportswear", "men", [["track_jacket", { body: navy, stripe: white }], ["trackpants", { body: navy, stripe: white }]],
			[ic("bolt", "leftChest", { w: 22, h: 22, fill: white }), tx("ATHLETICS", "leftChest", { size: 9, ls: 2, fill: white, dy: 18 })],
			[tx("ATHLETICS", "yoke", { font: "Orbitron", weight: 700, size: 22, fill: white, dy: 14, ls: 3 })]),
		T("athleisure", "Athleisure set", "Sportswear", "women", [["crop", { body: "#b39ddb" }], ["leggings", { body: "#2f3338" }]],
			[tx("MOVE", "chest", { font: "Bebas Neue", weight: 400, size: 46, fill: white, ls: 8, dy: -4 })]),
		T("floral_dress", "Floral A-line dress", "Womenswear", "women", [["aline_dress", { body: { p: "floral", c1: "#1b2a4a", c2: "#f6a5c0", c3: "#ffffff", s: 0.9 }, belt: "#f6a5c0" }]], []),
		T("kurta_set", "Kurta & shalwar", "Eastern Wear", "men", [["kurta", { body: "#f5f1e8" }], ["shalwar", { body: "#f5f1e8" }]],
			[ic("flower", "rightChest", { w: 22, h: 22, fill: "#c8a27a", dx: 10, dy: -8, effect: "embroidery", method: "Embroidery" }), ic("flower", "leftChest", { w: 22, h: 22, fill: "#c8a27a", dx: -10, dy: -8, effect: "embroidery", method: "Embroidery" })]),
		T("kameez", "Printed kameez", "Eastern Wear", "women", [["kameez", {}], ["straight_trouser", { body: "#ffffff" }]], []),
		T("kids_roar", "Kids 'ROAR' tee", "Kids", "boys", [["tshirt", { body: "#f6e05e" }], ["denim_shorts", {}]],
			[tx("ROAR!", "chest", { font: "Bangers", weight: 400, size: 46, fill: "#1f8a5b", stroke: black, sw: 2, dy: 2, rot: -6 }), ic("paw", "chest", { w: 26, h: 26, fill: "#1f8a5b", dx: 50, dy: 32 })]),
		T("baby_star", "Baby bodysuit", "Baby", "baby", [["onesie", { body: "#ffffff", collar: "#9fd3f0", hem: "#9fd3f0" }]],
			[tx("little\nstar", "chest", { font: "Caveat", weight: 700, size: 28, fill: "#24477d", dy: 12, lh: 0.9 }), ic("star", "chest", { w: 20, h: 20, fill: gold, dx: 30, dy: -10 })]),
		T("girls_dress", "Girls tee dress", "Kids", "girls", [["tshirt_dress", { body: "#f6a5c0" }]],
			[tx("sweet", "chest", { font: "Great Vibes", weight: 400, size: 40, fill: white, dy: 14 }), ic("heart", "chest", { w: 20, h: 20, fill: red, dx: 38, dy: -4 })]),
		T("work_uniform", "Work uniform", "Uniforms", "men", [["work_shirt", { body: "#2f6fbd" }], ["cargo", { body: "#2f3338" }]],
			[tr("patch_rect", "rightChest", { fill: white, accent: navy, text: "Usman", w: 46, h: 18, dy: 4 }), tr("label_woven", "leftChest", { fill: navy, accent: white, text: "FIBERSOFT", w: 40, h: 14, dy: 4 }), tr("reflective", "full", { w: 150, h: 8, dy: 30 })],
			[tx("MAINTENANCE", "back", { size: 26, fill: white, ls: 2, dy: -10 }), tr("reflective", "back", { w: 150, h: 8, dy: 30 })]),
		T("winter", "Winter puffer look", "Outerwear", "men", [["puffer", { body: "#c62828" }], ["cargo", { body: "#2f3338" }], ["beanie", { body: "#2f3338", pompom: "#e9e4d8" }]],
			[tr("label_woven", "leftChest", { fill: white, accent: black, text: "ALPINE", w: 32, h: 12, dy: 6 })]),
		T("cap_merch", "Cap merch", "Merch", "men", [["cap", { body: black, brim: black, front: black }], ["hoodie", { body: "#e9e4d8" }]],
			[tx("FS", "cap", { font: "Alfa Slab One", weight: 400, size: 18, fill: white, dy: 2, effect: "embroidery", method: "Embroidery" }), tx("fibersoft", "chest", { font: "Dancing Script", weight: 700, size: 34, fill: black, dy: 0 })]),
		T("suit", "Blazer & trousers", "Formal", "men", [["blazer", { body: "#2f3338", tie: "#8e1b2e" }], ["trousers", { body: "#2f3338" }]], [], [], { opts: { blazer: [{ tie: true }] } }),
		T("camo", "Camo hoodie & cargos", "Streetwear", "men", [["hoodie", { body: { p: "camo", c1: "#8a7a3d", c2: "#556b2f", c3: "#3d3b2a", s: 1 } }], ["cargo", { body: "#3d3b2a" }]],
			[tx("SQUAD", "chest", { font: "Black Ops One", weight: 400, size: 40, fill: "#f5f1e8", dy: 0, effect: "distressed" })]),
		T("baseball_raglan", "Baseball raglan", "Casual", "women", [["raglan", { body: white, sleeves: red, collar: red }], ["jeans_wide", {}]],
			[tx("Baseball", "chest", { font: "Lobster", weight: 400, size: 40, fill: red, stroke: navy, sw: 1.5, rot: -8, dy: -4 }), tx("07", "chest", { font: "Graduate", weight: 400, size: 30, fill: navy, dy: 40 })]),
	];
	const maroon = "#7b1e2b", pink = "#e91e63", sky = "#9fd3f0", green = "#1f8a5b";
	FSA.TEMPLATES.push(
		// ---- Men
		T("gym_men", "Gym performance", "Sportswear", "men", [["muscle", { body: "#2f3338" }], ["running_shorts", { body: "#111111" }], ["socks_quarter", {}]], [tx("TRAIN\nHARD", "chest", { font: "Teko", weight: 600, size: 46, fill: "#d4ff00", lh: 0.85 })], [tx("NO PAIN NO GAIN", "yoke", { font: "Kanit", weight: 800, size: 14, fill: "#d4ff00", ls: 2 })]),
		T("biker_denim", "Biker denim", "Streetwear", "men", [["denim_jacket", { body: "#2f3338" }], ["tshirt", { body: white }], ["skinny_jeans", { body: black }]], [tr("patch_round", "rightChest", { fill: black, accent: "#c62828", text: "MOTO", w: 30, h: 30, dy: 30 })], [tx("RIDE OR DIE", "back", { font: "UnifrakturMaguntia", weight: 400, size: 36, fill: white, dy: -30, curve: 25 }), ic("skull", "back", { w: 70, h: 70, fill: white, dy: 30 })]),
		T("smart_casual", "Smart casual", "Formal", "men", [["oxford", {}], ["chinos", { body: "#556b2f" }], ["dad_cap", { body: "#1b2a4a", brim: "#1b2a4a" }]], [ic("anchor", "leftChest", { w: 16, h: 16, fill: navy, effect: "embroidery", method: "Embroidery" })]),
		T("rugby_club", "Rugby club", "Sportswear", "men", [["rugby", {}], ["chino_shorts", { body: "#e9e4d8" }], ["socks_sport", {}]], [tr("patch_shield", "leftChest", { fill: navy, accent: gold, text: "RC", w: 26, h: 32 })], [tx("08", "back", { font: "Graduate", weight: 400, size: 100, fill: white, stroke: navy, sw: 3, dy: 10 })]),
		T("hiphop", "Hip-hop street", "Streetwear", "men", [["hoodie_os", { body: "#c62828" }], ["cargo", { body: black }], ["fitted_cap", { body: black, brim: black, sandwich: "#c62828" }]], [tx("CITY\nBEATS", "chest", { font: "Bungee", weight: 400, size: 36, fill: white, lh: 0.95, dy: -6 })], [tx("NOT FOR SALE", "back", { font: "Archivo Black", weight: 400, size: 30, fill: white, rot: -6 })]),
		T("eid_men", "Eid kurta & waistcoat", "Eastern Wear", "men", [["kurta", { body: "#f5f1e8" }], ["shalwar", { body: "#f5f1e8" }], ["waistcoat_e", { body: maroon, buttons: "#d4a94f" }]], []),
		T("sherwani_groom", "Groom sherwani", "Eastern Wear", "men", [["sherwani", { body: "#f5e6c8", buttons: "#d4a94f" }], ["straight_trouser", { body: "#f5e6c8" }]], [ic("flower", "rightChest", { w: 20, h: 20, fill: "#d4a94f", effect: "embroidery", dy: -4 }), ic("flower", "leftChest", { w: 20, h: 20, fill: "#d4a94f", effect: "embroidery", dy: -4 })]),
		T("chef_men", "Chef uniform", "Uniforms", "men", [["work_shirt", { body: white, buttons: black }], ["chef_pants", {}]], [tx("Chef Ali", "leftChest", { font: "Dancing Script", weight: 700, size: 16, fill: navy, effect: "embroidery", method: "Embroidery", dy: 4 })]),
		T("security", "Security uniform", "Uniforms", "men", [["work_shirt", { body: "#1b2a4a" }], ["trousers", { body: black }], ["cap", { body: black, brim: black, front: black }]], [tr("patch_shield", "rightChest", { fill: "#1b2a4a", accent: gold, text: "SG", w: 26, h: 32 }), tx("SECURITY", "cap", { size: 9, fill: gold, ls: 1.5 })], [tx("SECURITY", "back", { font: "Russo One", weight: 400, size: 34, fill: gold, dy: -20 })]),
		T("basketball_men", "Basketball kit", "Sportswear", "men", [["tank", { body: "#24477d" }], ["basketball_shorts", {}], ["socks_sport", {}]], [tx("LAKERS", "chest", { font: "Bungee", weight: 400, size: 28, fill: white, curve: 22, dy: -10 }), tx("24", "chest", { font: "Bebas Neue", weight: 400, size: 70, fill: gold, stroke: white, sw: 2, dy: 44 })], [tx("24", "back", { font: "Bebas Neue", weight: 400, size: 110, fill: gold, stroke: white, sw: 2, dy: 20 })]),
		T("coach_street", "Coach jacket look", "Streetwear", "men", [["coach_jacket", {}], ["tshirt", { body: white }], ["cargo", { body: "#556b2f" }]], [tx("CREW", "leftChest", { font: "Russo One", weight: 400, size: 12, fill: white })], [tx("WORLDWIDE", "back", { font: "Archivo Black", weight: 400, size: 30, fill: white, curve: 35, dy: -20 }), ic("world", "back", { w: 60, h: 60, fill: white, dy: 40 })]),
		T("camp_summer", "Summer camp shirt", "Casual", "men", [["camp_shirt", {}], ["pleated_shorts", {}], ["bucket", { body: "#e9e4d8" }]], []),
		// ---- Women
		T("yoga_set", "Yoga set", "Sportswear", "women", [["crop", { body: "#c0e8d5" }], ["leggings", { body: "#0f766e" }]], [tx("breathe", "chest", { font: "Sacramento", weight: 400, size: 40, fill: "#0f766e", dy: 4 })]),
		T("tennis_w", "Tennis whites", "Sportswear", "women", [["polo", { body: white, collar: "#1f8a5b" }], ["tennis_skirt", {}], ["visor", { body: white, brim: green }], ["socks_noshow", {}]], [ic("ball-tennis", "leftChest", { w: 16, h: 16, fill: green })]),
		T("denim_day", "Denim day", "Casual", "women", [["tshirt", { body: white }], ["ripped_jeans", {}], ["bucket", { body: black }]], [tx("good\ndays", "chest", { font: "Yellowtail", weight: 400, size: 40, fill: "#e4572e", lh: 0.9, dy: 4 })]),
		T("office_w", "Office chic", "Formal", "women", [["shirt", { body: "#fff1e6" }], ["pleated_trousers", { body: "#2f3338", belt: black }]], []),
		T("boho_maxi", "Boho maxi", "Womenswear", "women", [["maxi_dress", { body: { p: "paisley", c1: "#f5e6c8", c2: "#c8553d", c3: "#0f5e63", s: 0.8 } }], ["sunhat", {}]], []),
		T("cardigan_skirt", "Cardigan & skirt", "Womenswear", "women", [["tshirt", { body: white }], ["cardigan", { body: "#c0e8d5" }], ["skirt_pleated", { body: { p: "gingham", c1: "#ffffff", c2: "#0f766e", s: 0.8 } }]], []),
		T("kameez_palazzo", "Kameez & palazzo", "Eastern Wear", "women", [["kameez", { body: { p: "paisley", c1: "#0f5e63", c2: "#d4a94f", c3: "#f5e6c8", s: 0.9 } }], ["palazzo", { body: "#0f5e63" }]], []),
		T("runner_w", "Runner", "Sportswear", "women", [["tank", { body: "#ff2d95" }], ["running_shorts", { body: "#111111" }], ["socks_quarter", { body: "#ffffff", band: "#ff2d95" }], ["visor", { body: "#111111", brim: "#111111" }]], [tx("RUN", "chest", { font: "Kanit", weight: 800, size: 40, fill: white, rot: -6, dy: 10 })]),
		T("winter_w", "Winter long puffer", "Outerwear", "women", [["puffer_long", { body: "#f5f1e8" }], ["leggings", { body: black }], ["beanie", { body: "#c62828", pompom: "#f5f1e8" }]], []),
		T("retro_flare", "Retro 70s", "Casual", "women", [["crop", { body: { p: "stripes", c1: "#f4b400", c2: "#e4572e", s: 1.2 } }], ["flare_jeans", {}]], [tx("groovy", "chest", { font: "Monoton", weight: 400, size: 24, fill: "#7b4a2a", dy: 14 })]),
		T("varsity_w", "Varsity girl", "Varsity", "women", [["hoodie", { body: "#8e1b2e", drawcord: white }], ["bike_shorts", {}], ["socks_otk", { body: white, stripe: "#8e1b2e" }]], [tx("CAMPUS", "chest", { font: "Graduate", weight: 400, size: 28, curve: 36, fill: white, dy: -8 })]),
		// ---- Boys
		T("school_boy", "School uniform", "Uniforms", "boys", [["polo", { body: white }], ["chinos", { body: navy }], ["socks_crew", { body: navy, stripe: navy, toe: navy, heel: navy }]], [tr("patch_shield", "leftChest", { fill: navy, accent: gold, text: "GS", w: 26, h: 30 })]),
		T("footballer_boy", "Little footballer", "Sportswear", "boys", [["jersey", { body: "#24477d", sleeves: white, collar: white }], ["sport_shorts", { body: white, stripe: "#24477d" }], ["socks_knee", { body: "#24477d", stripe: white }]], [tx("7", "chest", { font: "Bebas Neue", weight: 400, size: 60, fill: white, dy: 20 })], [tx("ALI", "back", { font: "Bebas Neue", weight: 400, size: 34, fill: white, dy: -30, ls: 3 }), tx("7", "back", { font: "Bebas Neue", weight: 400, size: 110, fill: white, dy: 34 })]),
		T("dino_hoodie", "Dino hoodie", "Kids", "boys", [["kids_hoodie", { body: "#7ac943" }], ["joggers", { body: "#2f3338" }]], [tx("RAWR", "chest", { font: "Lilita One", weight: 400, size: 40, fill: "#2f3338", dy: -6 }), ic("paw", "chest", { w: 22, h: 22, fill: "#2f3338", dx: 46, dy: -22, rot: 20 })]),
		T("hero_boy", "Super hero", "Kids", "boys", [["tshirt", { body: "#c62828" }], ["shorts", { body: "#24477d" }]], [sh("shield", "chest", { w: 80, h: 90, fill: gold, stroke: "#24477d", sw: 4, dy: 10 }), tx("H", "chest", { font: "Bungee", weight: 400, size: 54, fill: "#c62828", dy: 6 })]),
		T("skater_boy", "Skater", "Streetwear", "boys", [["tshirt_os", { body: "#f6e05e" }], ["cargo_shorts", { body: black }], ["snapback", { body: black, brim: "#f6e05e" }]], [tx("SKATE\nOR DIE", "chest", { font: "Permanent Marker", weight: 400, size: 30, fill: black, lh: 0.95 })]),
		T("eid_boy", "Eid kurta (boys)", "Eastern Wear", "boys", [["kurta", { body: "#c0e8d5" }], ["shalwar", { body: "#ffffff" }], ["waistcoat_e", { body: "#0f5e63" }]], []),
		T("basket_boy", "Kids basketball", "Sportswear", "boys", [["tank", { body: "#e4572e" }], ["basketball_shorts", { body: "#e4572e", panel: "#111111" }]], [tx("23", "chest", { font: "Bungee", weight: 400, size: 56, fill: white, stroke: black, sw: 2, dy: 20 })]),
		T("explorer_boy", "Camp explorer", "Casual", "boys", [["camp_shirt", { body: "#8a7a3d" }], ["cargo_shorts", { body: "#c3b091" }], ["bucket", { body: "#556b2f" }]], [ic("compass", "leftChest", { w: 18, h: 18, fill: "#f5f1e8" })]),
		// ---- Girls
		T("rainbow_girl", "Rainbow tee & skirt", "Kids", "girls", [["tshirt", { body: white }], ["skirt_aline", { body: { p: "stripes", c1: "#ff6fb5", c2: "#fff35c", s: 1 } }]], [ic("rainbow", "chest", { w: 70, h: 70, fill: { p: "gradient", c1: "#ff6fb5", c2: "#6fd3ff", a: 0 }, dy: -4 }), tx("be happy", "chest", { font: "Caveat", weight: 700, size: 24, fill: "#7c5cff", dy: 42 })]),
		T("school_girl", "School uniform (girls)", "Uniforms", "girls", [["polo", { body: white }], ["skirt_pleated", { body: { p: "plaid", c1: navy, c2: "#24477d", c3: "#c62828" } }], ["socks_knee", { body: white, stripe: navy }]], [tr("patch_shield", "leftChest", { fill: navy, accent: gold, text: "GS", w: 24, h: 28 })]),
		T("sporty_girl", "Sporty girl", "Sportswear", "girls", [["crop_hoodie", { body: "#b39ddb" }], ["leggings", { body: { p: "stars", c1: "#2f3338", c2: "#b39ddb", s: 0.6 } }]], [tx("DREAM", "chest", { font: "Fredoka", weight: 700, size: 24, fill: white, dy: 0 })]),
		T("dungaree_girl", "Denim dungarees", "Kids", "girls", [["tshirt", { body: { p: "stripes", c1: white, c2: "#e4572e", s: 0.7 } }], ["dungarees", { body: "#6f8fb8", strap: "#6f8fb8" }]], [ic("heart", "bib", { w: 22, h: 22, fill: "#e4572e", effect: "embroidery" })]),
		T("eid_girl", "Eid frock (girls)", "Eastern Wear", "girls", [["kameez", { body: { p: "floral", c1: "#ffd1dc", c2: "#e91e63", c3: "#d4a94f", s: 0.7 } }], ["shalwar", { body: "#ffd1dc" }]], []),
		T("unicorn_girl", "Unicorn hoodie", "Kids", "girls", [["kids_hoodie", { body: "#ffd1dc", zip: "#b39ddb" }], ["leggings", { body: "#b39ddb" }]], [ic("sparkles", "chest", { w: 50, h: 50, fill: { p: "gradient", c1: "#b39ddb", c2: pink, a: 30 }, dy: -10 }), tx("magic", "chest", { font: "Pacifico", weight: 400, size: 22, fill: pink, dy: 32 })]),
		T("princess_girl", "Princess tee dress", "Kids", "girls", [["tshirt_dress", { body: "#b39ddb" }]], [ic("crown", "chest", { w: 40, h: 40, fill: gold, dy: -12 }), tx("Princess", "chest", { font: "Great Vibes", weight: 400, size: 30, fill: white, dy: 24 })]),
		T("summer_girl", "Summer sun", "Kids", "girls", [["tank", { body: "#fff35c" }], ["denim_shorts", {}], ["sunhat", { body: "#f8c8b0", brim: "#f8c8b0", band: pink }]], [ic("sun", "chest", { w: 50, h: 50, fill: "#e4572e", dy: 0 })]),
		// ---- Baby
		T("baby_prince", "Little prince", "Baby", "baby", [["onesie", { body: sky }]], [ic("crown", "chest", { w: 30, h: 30, fill: gold, dy: -14 }), tx("little prince", "chest", { font: "Caveat", weight: 700, size: 20, fill: navy, dy: 14 })]),
		T("baby_hello", "Hello world", "Baby", "baby", [["onesie_long", { body: "#fff3b0" }]], [tx("HELLO\nWORLD", "chest", { font: "Lilita One", weight: 400, size: 22, fill: "#e4572e", lh: 0.95, dy: 6 })]),
		T("baby_sleep", "Star sleepsuit", "Baby", "baby", [["sleepsuit", { body: { p: "stars", c1: "#1b2a4a", c2: "#f6e05e", s: 0.5 } }]], []),
		T("baby_romper", "Sunshine romper", "Baby", "baby", [["romper", { body: "#f6e05e" }]], [ic("sun", "chest", { w: 34, h: 34, fill: "#e4572e", dy: 0 })]),
		T("baby_bear", "Hooded bear suit", "Baby", "baby", [["hoodie_baby", { body: "#c8a27a" }]], [ic("paw", "chest", { w: 28, h: 28, fill: "#7b4a2a", dy: 10 })]),
		T("baby_hearts", "Hearts baby dress", "Baby", "baby", [["baby_dress", { body: { p: "hearts", c1: "#ffd1dc", c2: pink, s: 0.5 } }]], []),
		T("baby_dungaree", "Baby dungarees", "Baby", "baby", [["tshirt_long", { body: { p: "stripes", c1: white, c2: navy, s: 0.5 } }], ["dungaree_shorts", { body: "#e4572e", strap: "#e4572e" }]], [ic("star", "bib", { w: 18, h: 18, fill: white })]),
		T("baby_eid", "Mini Eid kurta", "Baby", "baby", [["kurta", { body: "#f5e6c8", buttons: "#d4a94f" }], ["shalwar", { body: "#f5e6c8" }]], []),
		T("baby_beanie", "Cosy beanie set", "Baby", "baby", [["onesie_long", { body: "#c0e8d5" }], ["beanie", { body: "#c0e8d5", pompom: white }], ["socks_crew", { body: white, stripe: "#0f766e" }]], [tx("cutie", "chest", { font: "Pacifico", weight: 400, size: 22, fill: "#0f766e", dy: 6 })]),
	);
	FSA.TPL_CATS = Array.from(new Set(FSA.TEMPLATES.map((t) => t.cat)));

	// ---------- text styles ----------
	const TS = (n, g, el) => ({ n, g, el });
	FSA.TEXT_STYLES = [
		TS("Heading", "Headlines", { text: "HEADLINE", font: "Anton", weight: 400, size: 48, fill: "#111111", ls: 1 }),
		TS("Subheading", "Headlines", { text: "Subheading", font: "Montserrat", weight: 800, size: 24, fill: "#111111" }),
		TS("Body text", "Headlines", { text: "Your text here", font: "Poppins", weight: 400, size: 16, fill: "#111111" }),
		TS("Condensed caps", "Headlines", { text: "CONDENSED", font: "Bebas Neue", weight: 400, size: 52, fill: "#111111", ls: 3 }),
		TS("Heavy block", "Headlines", { text: "BLOCK", font: "Archivo Black", weight: 400, size: 48, fill: "#111111" }),
		TS("Elegant serif", "Headlines", { text: "Elegance", font: "Playfair Display", weight: 700, size: 42, fill: "#111111" }),
		TS("College arch", "Sports & varsity", { text: "UNIVERSITY", font: "Graduate", weight: 400, size: 32, curve: 40, fill: "#f4b400", stroke: "#1b2a4a", sw: 2 }),
		TS("Team number", "Sports & varsity", { text: "23", font: "Graduate", weight: 400, size: 110, fill: "#ffffff", stroke: "#c62828", sw: 4 }),
		TS("Jersey name", "Sports & varsity", { text: "PLAYER", font: "Bebas Neue", weight: 400, size: 40, fill: "#ffffff", ls: 4, curve: 18 }),
		TS("Athletic", "Sports & varsity", { text: "ATHLETICS", font: "Teko", weight: 600, size: 48, fill: "#111111", ls: 2 }),
		TS("Racing", "Sports & varsity", { text: "RACING", font: "Russo One", weight: 400, size: 40, fill: "#c62828", italic: true }),
		TS("Script signature", "Script", { text: "Signature", font: "Great Vibes", weight: 400, size: 46, fill: "#111111" }),
		TS("Brush script", "Script", { text: "Weekend", font: "Yellowtail", weight: 400, size: 46, fill: "#e4572e" }),
		TS("Handwritten", "Script", { text: "hello there", font: "Shadows Into Light", weight: 400, size: 36, fill: "#111111" }),
		TS("Fine script", "Script", { text: "Lovely", font: "Sacramento", weight: 400, size: 54, fill: "#8e1b2e" }),
		TS("Bold script", "Script", { text: "Classic", font: "Lobster", weight: 400, size: 44, fill: "#1b2a4a" }),
		TS("Retro outline", "Retro & vintage", { text: "RETRO", font: "Righteous", weight: 400, size: 50, fill: "#f6e05e", stroke: "#e4572e", sw: 4 }),
		TS("Distressed stamp", "Retro & vintage", { text: "VINTAGE", font: "Black Ops One", weight: 400, size: 46, fill: "#2f3338", effect: "distressed" }),
		TS("70s groovy", "Retro & vintage", { text: "groovy", font: "Monoton", weight: 400, size: 40, fill: "#e4572e" }),
		TS("Typewriter", "Retro & vintage", { text: "since 1998", font: "Special Elite", weight: 400, size: 30, fill: "#3b2a1a" }),
		TS("Slab vintage", "Retro & vintage", { text: "GOODS CO.", font: "Alfa Slab One", weight: 400, size: 36, fill: "#7b4a2a", effect: "distressed" }),
		TS("Fat display", "Retro & vintage", { text: "Bold", font: "Abril Fatface", weight: 400, size: 54, fill: "#111111" }),
		TS("Gothic", "Streetwear", { text: "Street", font: "UnifrakturMaguntia", weight: 400, size: 50, fill: "#111111" }),
		TS("Marker hand", "Streetwear", { text: "stay wild", font: "Permanent Marker", weight: 400, size: 36, fill: "#111111" }),
		TS("Bungee sign", "Streetwear", { text: "CITY", font: "Bungee", weight: 400, size: 48, fill: "#111111" }),
		TS("Wide spaced", "Streetwear", { text: "M I N I M A L", font: "Montserrat", weight: 400, size: 18, fill: "#111111", ls: 4 }),
		TS("Gradient bold", "Streetwear", { text: "SUNSET", font: "Montserrat", weight: 800, size: 46, fill: { p: "gradient", c1: "#f6e05e", c2: "#e91e63", a: 0 } }),
		TS("Glitch tech", "Streetwear", { text: "CYBER", font: "Orbitron", weight: 700, size: 40, fill: "#22d3ee", effect: "glow" }),
		TS("Comic pop", "Kids & fun", { text: "WOW!", font: "Bangers", weight: 400, size: 54, fill: "#f6e05e", stroke: "#111111", sw: 3, rot: -8 }),
		TS("Bubbly", "Kids & fun", { text: "Hello!", font: "Lilita One", weight: 400, size: 46, fill: "#ff6fb5", stroke: "#ffffff", sw: 3 }),
		TS("Rounded", "Kids & fun", { text: "little one", font: "Fredoka", weight: 700, size: 34, fill: "#2f6fbd" }),
		TS("Pixel game", "Kids & fun", { text: "GAME ON", font: "Press Start 2P", weight: 400, size: 20, fill: "#1f8a5b" }),
		TS("Cute script", "Kids & fun", { text: "sweetie", font: "Pacifico", weight: 400, size: 36, fill: "#e91e63" }),
		TS("Embroidered name", "Effects", { text: "Ayesha", font: "Pacifico", weight: 400, size: 28, fill: "#c62828", effect: "embroidery", method: "Embroidery" }),
		TS("Puff 3D", "Effects", { text: "PUFF", font: "Bebas Neue", weight: 400, size: 60, fill: "#ffffff", effect: "puff", method: "Puff print" }),
		TS("Emboss", "Effects", { text: "PREMIUM", font: "Kanit", weight: 800, size: 40, fill: "#9aa1aa", effect: "emboss" }),
		TS("Shadow pop", "Effects", { text: "SHADOW", font: "Archivo Black", weight: 400, size: 40, fill: "#f6e05e", effect: "shadow" }),
		TS("Corporate", "Corporate", { text: "COMPANY", font: "Montserrat", weight: 800, size: 22, fill: "#1b2a4a", ls: 2 }),
		TS("Staff name", "Corporate", { text: "Staff Name", font: "Poppins", weight: 700, size: 16, fill: "#1b2a4a", effect: "embroidery", method: "Embroidery" }),
		TS("Department", "Corporate", { text: "OPERATIONS", font: "Kanit", weight: 800, size: 24, fill: "#1b2a4a", ls: 3 }),
	];
	FSA.TEXT_GROUPS = Array.from(new Set(FSA.TEXT_STYLES.map((t) => t.g)));
	// multi-element lockups; offsets in men-scale units around the drop point
	const L = (n, items) => ({ n, items });
	FSA.LOCKUPS = [
		L("Circle badge", [sh("ring", null, { w: 120, h: 120, fill: "#1b2a4a" }), tx("ADVENTURE CLUB", null, { font: "Montserrat", weight: 800, size: 13, curve: 62, fill: "#1b2a4a", dy: -46, ls: 2 }), tx("EST. 2026", null, { font: "Montserrat", weight: 800, size: 11, curve: -62, fill: "#1b2a4a", dy: 48, ls: 2 }), ic("mountain", null, { w: 50, h: 50, fill: "#1b2a4a" })]),
		L("EST. lockup", [tx("BRAND", null, { font: "Anton", weight: 400, size: 52, fill: "#111111", dy: -8, ls: 3 }), sh("line", null, { w: 40, h: 2, fill: "#111111", dx: -46, dy: 28, sw: 2 }), tx("EST. 2026", null, { font: "Montserrat", weight: 800, size: 11, fill: "#111111", dy: 28, ls: 2 }), sh("line", null, { w: 40, h: 2, fill: "#111111", dx: 46, dy: 28, sw: 2 })]),
		L("Team crest", [sh("shield", null, { w: 90, h: 104, fill: "#1b2a4a", stroke: "#f4b400", sw: 4 }), tx("FC", null, { font: "Graduate", weight: 400, size: 22, fill: "#f4b400", dy: -22 }), tx("10", null, { font: "Graduate", weight: 400, size: 44, fill: "#ffffff", dy: 14 })]),
		L("Brand + tagline", [tx("fibersoft", null, { font: "Montserrat", weight: 800, size: 40, fill: "#111111", dy: -6 }), tx("WEAR · WORK · WIN", null, { font: "Montserrat", weight: 400, size: 10, fill: "#6d28d9", ls: 4, dy: 22 })]),
		L("Stacked words", [tx("DREAM", null, { font: "Anton", weight: 400, size: 44, fill: "#111111", dy: -40 }), tx("believe", null, { font: "Yellowtail", weight: 400, size: 40, fill: "#e4572e", dy: 0 }), tx("ACHIEVE", null, { font: "Anton", weight: 400, size: 44, fill: "#111111", dy: 40 })]),
		L("Award ribbon", [sh("banner", null, { w: 170, h: 46, fill: "#c62828" }), tx("CHAMPIONS", null, { font: "Alfa Slab One", weight: 400, size: 20, fill: "#ffffff", dy: -2 }), ic("trophy", null, { w: 40, h: 40, fill: "#f4b400", dy: -50 })]),
		L("Retro sunset", [sh("circle", null, { w: 110, h: 110, fill: { p: "gradient", c1: "#f6e05e", c2: "#e4572e", a: 0 } }), sh("rect", null, { w: 120, h: 5, fill: "#ffffff", dy: 18 }), sh("rect", null, { w: 120, h: 5, fill: "#ffffff", dy: 30 }), sh("rect", null, { w: 120, h: 5, fill: "#ffffff", dy: 42 }), tx("Sunset", null, { font: "Yellowtail", weight: 400, size: 44, fill: "#1b2a4a", dy: 64 })]),
		L("Varsity stack", [tx("STATE", null, { font: "Graduate", weight: 400, size: 30, curve: 40, fill: "#c62828", stroke: "#ffffff", sw: 2, dy: -40 }), tx("23", null, { font: "Graduate", weight: 400, size: 70, fill: "#1b2a4a", stroke: "#ffffff", sw: 2, dy: 18 }), tx("ATHLETIC DEPT", null, { font: "Montserrat", weight: 800, size: 10, fill: "#1b2a4a", ls: 2, dy: 66 })]),
		L("Mountain adventure", [ic("mountain", null, { w: 90, h: 90, fill: "#1f8a5b", dy: -24 }), tx("EXPLORE", null, { font: "Bebas Neue", weight: 400, size: 40, fill: "#1f8a5b", dy: 36, ls: 4 }), tx("N 32.18° E 74.19°", null, { font: "Special Elite", weight: 400, size: 11, fill: "#1f8a5b", dy: 62 })]),
		L("Love heart", [sh("heart", null, { w: 90, h: 80, fill: "#e91e63" }), tx("love", null, { font: "Pacifico", weight: 400, size: 28, fill: "#ffffff", dy: -6 })]),
		L("Dream big kids", [ic("cloud", null, { w: 110, h: 110, fill: "#9fd3f0" }), tx("dream big", null, { font: "Fredoka", weight: 700, size: 22, fill: "#2f6fbd", dy: 4 }), ic("star", null, { w: 20, h: 20, fill: "#f6e05e", dx: 52, dy: -40 }), ic("star", null, { w: 14, h: 14, fill: "#f6e05e", dx: -56, dy: -30 })]),
		L("Name & number (back)", [tx("PLAYER", null, { font: "Bebas Neue", weight: 400, size: 36, fill: "#111111", curve: 20, ls: 3, dy: -60 }), tx("10", null, { font: "Bebas Neue", weight: 400, size: 120, fill: "#111111", dy: 14 })]),
	];

	// build a design from a template (optionally for another figure)
	FSA.buildTemplate = function (tpl, fig) {
		const d = FSA.newDesign(fig || tpl.fig);
		d.title = tpl.name;
		tpl.pieces.forEach(([sid, colors]) => {
			const p = FSA.addPiece(d, sid);
			Object.assign(p.colors, colors || {});
			if (tpl.opts && tpl.opts[sid]) p.opts = tpl.opts[sid].map((o, i) => Object.assign({}, p.opts[i] || {}, o));
		});
		const B = FSA.body(d.figure.type, d.figure.build);
		const sc = B.k;
		["front", "back"].forEach((v) => {
			const anchors = FSA.renderView(d, v, { uid: "tb" }).anchors;
			d.views[v] = (tpl[v] || []).map((e) => {
				const a = anchors[e.at] || anchors.chest || anchors.full || anchors.hip || anchors.cap || anchors.sock || { x: 300, y: 300 };
				const el = Object.assign({}, e, { id: FSA.uid("e"), x: a.x + (e.dx || 0) * sc, y: a.y + (e.dy || 0) * sc });
				delete el.at; delete el.dx; delete el.dy;
				if (el.size) el.size = Math.round(el.size * sc * 10) / 10;
				if (el.w) { el.w *= sc; el.h *= sc; }
				if (el.sw && el.type === "text") el.sw = Math.round(el.sw * sc * 10) / 10;
				if (!el.method) el.method = tpl.method || (el.effect === "embroidery" ? "Embroidery" : el.type === "trim" ? "Sewn trim" : "Screen print");
				return el;
			});
		});
		return d;
	};
	FSA.thumbDesign = function (d, uid) {
		const dd = JSON.parse(JSON.stringify(d));
		dd.bg = "";
		dd.pieces.forEach((p) => (p.fabric = "none"));
		return FSA.svgString(dd, ["front"], { uid: "td" + (uid || ""), box: FSA.cropBox(dd), transparent: true });
	};
})();

app_name = "fibersoft_apparel"
app_title = "Fibersoft Apparel Studio"
app_publisher = "Fibersoft"
app_description = "Apparel Studio: live garment mockups, templates and tech packs"
app_email = "info@fibersoft.online"
app_license = "mit"
app_icon = "octicon octicon-paintcan"
app_color = "#1e2a44"
app_logo_url = "/assets/fibersoft_apparel/images/fibersoft-erp.png"
add_to_apps_screen = [{"name": "fibersoft_apparel", "logo": "/assets/fibersoft_apparel/images/fibersoft-erp.png", "title": "Apparel Studio", "route": "/app/apparel-studio"}]

required_apps = ["frappe"]

app_include_js = "/assets/fibersoft_apparel/js/fsa_doc.js"
app_include_css = "/assets/fibersoft_apparel/css/fsa_doc.css"

extend_bootinfo = "fibersoft_apparel.api.boot"

jinja = {"methods": ["fibersoft_apparel.jinja.apparel_img", "fibersoft_apparel.jinja.apparel_spec"]}

after_install = "fibersoft_apparel.install.after_install"
after_migrate = "fibersoft_apparel.install.after_migrate"

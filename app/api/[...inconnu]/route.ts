// Sans cette route, une API absente (ex. /api/auth/session) serait prise pour
// une adresse de produit /[category]/[subcategory]/[productname].
const missing = () => Response.json({ error: "Not found" }, { status: 404 });

export { missing as GET, missing as POST, missing as PUT, missing as PATCH, missing as DELETE };

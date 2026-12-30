// Vercel serverless belépési pont.
// Ugyanazt a kezelőt futtatja, mint az otthoni `node server.js`,
// így minden végpont (manifest, stream, catalog, meta, configure,
// health) ugyanúgy működik. A TMDB kulcsot a Vercel projekt
// környezeti változói között kell megadni: TMDB_API_KEY.
module.exports = require('../server');

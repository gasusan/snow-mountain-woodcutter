const express = require("express");
const path = require("path");
const app = express();
const PORT = process.env.PORT || 3000;
app.use((req, res, next) => {
  if (req.path === "/" || /\.(?:html?|js|css|txt)$/i.test(req.path)) {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
  }
  next();
});
app.use(express.static(path.join(__dirname, "public"), { etag: false, lastModified: false, maxAge: 0 }));
app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, () => console.log(`Snow Mountain Woodcutter running at http://localhost:${PORT}`));

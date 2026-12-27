/* Zero-dependency static preview server compatible with Node 6+ */
var http = require("http");
var fs = require("fs");
var path = require("path");
var url = require("url");

var PORT = Number(process.env.PORT) || 4173;
var ROOT = __dirname;

var MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8"
};

var server = http.createServer(function (req, res) {
  var parsed = url.parse(req.url);
  var pathname = decodeURIComponent(parsed.pathname || "/");
  if (pathname === "/") pathname = "/index.html";
  var safePath = path.normalize(path.join(ROOT, pathname));
  if (safePath.indexOf(ROOT) !== 0) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  fs.readFile(safePath, function (err, data) {
    if (err) {
      fs.readFile(path.join(ROOT, "404.html"), function (e404, d404) {
        res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
        res.end(e404 ? "Not Found" : d404);
      });
      return;
    }
    var ext = path.extname(safePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(data);
  });
});

server.listen(PORT, "127.0.0.1", function () {
  console.log("Alfa K Developer Group preview server running at http://127.0.0.1:" + PORT);
});

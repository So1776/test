const http = require("http");
const fs = require("fs");
const path = require("path");

const port = process.env.PORT || 3000;

http.createServer((request, response) => {
  let pathname;
  try {
    pathname = new URL(request.url, "http://localhost").pathname;
  } catch {
    response.writeHead(400);
    return response.end("Bad request");
  }

  const relativePath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const file = path.resolve(relativePath);
  const root = path.resolve(".");

  if (file !== root && !file.startsWith(`${root}${path.sep}`)) {
    response.writeHead(403);
    return response.end("Forbidden");
  }

  fs.readFile(file, (error, content) => {
    if (!error) {
      return serveFile(file, content, response);
    }

  });
}).listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

function serveFile(file, content, response) {
  const contentTypes = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml"
  };
  const type = contentTypes[path.extname(file).toLowerCase()] || "application/octet-stream";
  response.writeHead(200, { "Content-Type": type });
  response.end(content);
}
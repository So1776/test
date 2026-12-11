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

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    response.writeHead(400);
    return response.end("Bad request");
  }

  const relativePath = decodedPath === "/" ? "index.html" : decodedPath.replace(/^\/+/, "");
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

    resolveCaseInsensitive(root, relativePath, (matchError, matchedFile) => {
      if (matchError) {
        response.writeHead(404);
        return response.end("Not found");
      }

      fs.readFile(matchedFile, (matchedError, matchedContent) => {
        if (matchedError) {
          response.writeHead(404);
          return response.end("Not found");
        }
        serveFile(matchedFile, matchedContent, response);
      });
    });
  });
}).listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

function resolveCaseInsensitive(root, relativePath, callback) {
  const segments = relativePath.split(path.sep).filter(Boolean);
  let current = root;

  function resolveAt(index) {
    if (index === segments.length) {
      return callback(null, current);
    }

    fs.readdir(current, (error, entries) => {
      if (error) {
        return callback(error);
      }

      const match = entries.find((entry) => entry.toLowerCase() === segments[index].toLowerCase());
      if (!match) {
        return callback(new Error("Not found"));
      }

      current = path.join(current, match);
      resolveAt(index + 1);
    });
  }

  resolveAt(0);
}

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
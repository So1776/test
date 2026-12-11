const http = require("http");
const fs = require("fs");

const port = process.env.PORT || 3000;

http.createServer((request, response) => {
  const pathname = new URL(request.url, "http://localhost").pathname;
  const file = pathname === "/" ? "index.html" : pathname.slice(1);

  fs.readFile(file, (error, content) => {
    if (error) {
      response.writeHead(404);
      return response.end("Not found");
    }

    response.writeHead(200);
    response.end(content);
  });
}).listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
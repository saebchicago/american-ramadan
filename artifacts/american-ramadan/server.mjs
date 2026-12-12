import { createReadStream, promises as fs } from "node:fs";
import http from "node:http";
import path from "node:path";
import { pipeline } from "node:stream";
import { fileURLToPath } from "node:url";
import { renderRequestHtml } from "./server/og-html.mjs";
import { parseRange } from "./server/range.mjs";

const projectDir = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(projectDir, "dist", "public");
const indexPath = path.join(publicDir, "index.html");
const port = Number(process.env.PORT || 20868);
const legacyPaths = new Set([
  "/find",
  "/map",
  "/create",
  "/host",
  "/plan",
  "/guides",
  "/history",
  "/roots",
  "/atlas",
  "/field-guide",
  "/methods",
  "/privacy",
  "/limitations",
  "/data-sources",
  "/developers",
]);

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

// Sent on every response. Pages may be framed only by this site and the Replit workspace preview;
// the embed route is the one page other sites are meant to frame.
const baseHeaders = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};
const FRAME_SELF = "frame-ancestors 'self' https://replit.com https://*.replit.com https://*.replit.dev";
function pageHeaders(pathname) {
  return pathname.startsWith("/ramadan/embed/")
    ? baseHeaders
    : { ...baseHeaders, "Content-Security-Policy": FRAME_SELF };
}

function sendText(res, statusCode, body) {
  res.writeHead(statusCode, {
    ...baseHeaders,
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

async function sendPage(req, res, pathname) {
  const template = await fs.readFile(indexPath, "utf8");
  const html = await renderRequestHtml({
    html: template,
    pathname,
    headers: req.headers,
  });
  res.writeHead(200, {
    ...pageHeaders(pathname),
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(req.method === "HEAD" ? undefined : html);
}

async function sendStatic(req, res, filePath) {
  const stat = await fs.stat(filePath);
  if (!stat.isFile()) return false;
  const headers = {
    ...baseHeaders,
    "Content-Type": contentTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream",
    "Accept-Ranges": "bytes",
    "Cache-Control": filePath.includes(`${path.sep}assets${path.sep}`)
      ? "public, max-age=31536000, immutable"
      : "public, max-age=3600",
  };
  // Safari and iOS only play a video when the server answers byte-range requests.
  const range = parseRange(req.headers.range, stat.size);
  if (range === "invalid") {
    res.writeHead(416, { "Content-Range": `bytes */${stat.size}`, "Accept-Ranges": "bytes" });
    res.end();
    return true;
  }
  if (range) {
    res.writeHead(206, {
      ...headers,
      "Content-Range": `bytes ${range.start}-${range.end}/${stat.size}`,
      "Content-Length": range.end - range.start + 1,
    });
    if (req.method === "HEAD") res.end();
    else pipeline(createReadStream(filePath, range), res, () => {});
    return true;
  }
  res.writeHead(200, { ...headers, "Content-Length": stat.size });
  if (req.method === "HEAD") res.end();
  else pipeline(createReadStream(filePath), res, () => {});
  return true;
}

const server = http.createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    sendText(res, 405, "Method not allowed");
    return;
  }

  let requestUrl;
  try {
    requestUrl = new URL(req.url || "/", "http://localhost");
  } catch {
    sendText(res, 400, "Bad request");
    return;
  }

  if (requestUrl.pathname.startsWith("/api/")) {
    sendText(res, 404, "Not found");
    return;
  }

  if (legacyPaths.has(requestUrl.pathname)) {
    res.writeHead(301, {
      Location: `/ramadan${requestUrl.pathname}${requestUrl.search}`,
      "Cache-Control": "no-store",
    });
    res.end();
    return;
  }

  try {
    const decodedPath = decodeURIComponent(requestUrl.pathname);
    const requestedPath = path.resolve(publicDir, `.${decodedPath}`);
    if (requestedPath.startsWith(`${publicDir}${path.sep}`)) {
      try {
        if (await sendStatic(req, res, requestedPath)) return;
      } catch (error) {
        if (error?.code !== "ENOENT" && error?.code !== "ENOTDIR") throw error;
      }
    }
    // A missing hashed asset is a stale tab after a deploy: say 404 so the app can reload, not the page HTML.
    if (requestUrl.pathname.startsWith("/assets/") || requestUrl.pathname.startsWith("/demo/")) {
      sendText(res, 404, "Not found");
      return;
    }
    await sendPage(req, res, requestUrl.pathname);
  } catch (error) {
    console.error("Web request failed", error);
    sendText(res, 500, "The page could not be loaded.");
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Ramadan Map web server listening on ${port}`);
});

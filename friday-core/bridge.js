import http from "node:http";
import { runRemediationPipeline } from "./pipeline.js";

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(data || "{}"));
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    return sendJson(res, 204, {});
  }

  if (req.method === "GET" && req.url === "/health") {
    return sendJson(res, 200, { status: "online", engine: "friday-core" });
  }

  if (req.method === "POST" && req.url === "/remediate") {
    try {
      const { incident, options } = await readJsonBody(req);
      const result = await runRemediationPipeline(incident, options || {});
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 500, { status: "ERROR", error: err.message });
    }
  }

  return sendJson(res, 404, { error: "Not found" });
});

server.listen(4200, () => {
  console.log("[F.R.I.D.A.Y. Bridge] Listening on http://localhost:4200");
});

import http from "node:http";
import { parseCrashPayload } from "./parser.js";

const incidentStore = new Map();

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
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

export function startHelenServer(port = 4100, onIncident = null) {
  const server = http.createServer(async (req, res) => {
    if (req.method === "GET" && req.url === "/health") {
      return sendJson(res, 200, {
        protocol: "H.E.L.E.N.",
        status: "online",
        incidentsTracked: incidentStore.size
      });
    }

    if (req.method === "POST" && req.url === "/ingest") {
      try {
        const rawPayload = await readJsonBody(req);
        const incident = parseCrashPayload(rawPayload);

        const existing = incidentStore.get(incident.fingerprint);
        if (existing) {
          existing.occurrences += 1;
          existing.lastSeen = incident.timestamp;
          return sendJson(res, 200, { status: "deduplicated", incident: existing });
        }

        const record = { ...incident, occurrences: 1, lastSeen: incident.timestamp };
        incidentStore.set(incident.fingerprint, record);

        if (typeof onIncident === "function") {
          onIncident(record);
        }

        return sendJson(res, 201, { status: "ingested", incident: record });
      } catch {
        return sendJson(res, 400, { error: "Invalid JSON crash payload" });
      }
    }

    return sendJson(res, 404, { error: "Not found" });
  });

  server.listen(port, () => {
    console.log(`[H.E.L.E.N.] Ingestion server listening on http://localhost:${port}`);
  });

  return server;
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  startHelenServer(4100, (incident) => {
    console.log(`[H.E.L.E.N.] New incident ${incident.id} in ${incident.location.filePath}:${incident.location.line}`);
  });
}

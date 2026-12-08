import fs from "node:fs";
import path from "node:path";

function detectProjectName() {
  try {
    const pkgPath = path.join(process.cwd(), "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    if (pkg?.name) return pkg.name; 
  } catch {}
  return path.basename(process.cwd()) || "unknown-project";
}

const breadcrumbs = [];
const MAX_BREADCRUMBS = 10;

let config = {
  endpoint: "http://localhost:4100/ingest",
  project: detectProjectName(),
  enabled: true
};

export function addBreadcrumb(message, category = "log", data = {}) {
  breadcrumbs.push({
    timestamp: new Date().toISOString(),
    category,
    message,
    data
  });
  if (breadcrumbs.length > MAX_BREADCRUMBS) {
    breadcrumbs.shift();
  }
}

export async function captureError(error, context = {}) {
  if (!config.enabled) return null;

  const payload = {
    project: config.project,
    timestamp: new Date().toISOString(),
    error: {
      name: error?.name || "Error",
      message: error?.message || String(error),
      stack: error?.stack || ""
    },
    breadcrumbs: [...breadcrumbs],
    telemetry: {
      nodeVersion: process.version,
      platform: process.platform,
      memoryUsage: process.memoryUsage().rss
    },
    context
  };

  try {
    const res = await fetch(config.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch {
    return null;
  }
}

export function initFridayReporter(options = {}) {
  config = { ...config, ...options };

  process.on("uncaughtException", async (err) => {
    await captureError(err, { trigger: "uncaughtException" });
  });

  process.on("unhandledRejection", async (reason) => {
    const err = reason instanceof Error ? reason : new Error(String(reason));
    await captureError(err, { trigger: "unhandledRejection" });
  });
}

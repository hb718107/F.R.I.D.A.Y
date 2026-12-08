import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

function normalizeFilePath(rawPath) {
  if (!rawPath) return null;
  if (rawPath.startsWith("file:///")) {
    try {
      return fileURLToPath(rawPath);
    } catch {}
  }
  return rawPath.startsWith("[") || rawPath.startsWith("node:")
    ? rawPath
    : path.normalize(rawPath);
}

export function extractFrames(stack = "") {
  const frames = [];
  const lines = stack.split("\n").slice(1);

  for (const raw of lines) {
    const line = raw.trim();
    const matchWithFn = line.match(/^at\s+(.+?)\s+\((.+):(\d+):(\d+)\)$/);
    if (matchWithFn) {
      const filePath = normalizeFilePath(matchWithFn[2]);
      frames.push({
        functionName: matchWithFn[1],
        filePath,
        line: Number(matchWithFn[3]),
        column: Number(matchWithFn[4]),
        inApp: Boolean(filePath && !filePath.includes("node_modules") && !filePath.startsWith("node:"))
      });
      continue;
    }

    const matchAnon = line.match(/^at\s+(.+):(\d+):(\d+)$/);
    if (matchAnon) {
      const filePath = normalizeFilePath(matchAnon[1]);
      frames.push({
        functionName: "<anonymous>",
        filePath,
        line: Number(matchAnon[2]),
        column: Number(matchAnon[3]),
        inApp: Boolean(filePath && !filePath.includes("node_modules") && !filePath.startsWith("node:"))
      });
    }
  }

  return frames;
}

export function extractTopFrame(stack = "") {
  const frames = extractFrames(stack);
  const inAppFrame = frames.find((f) => f.inApp);
  return inAppFrame || frames[0] || { functionName: null, filePath: null, line: null, column: null, inApp: false };
}

export function createFingerprint(errorName, filePath, line) {
  const raw = `${errorName}:${filePath || "unknown"}:${line || 0}`;
  return crypto.createHash("sha256").update(raw).digest("hex").slice(0, 12);
}

export function parseCrashPayload(payload) {
  const errorName = payload?.error?.name || "Error";
  const errorMessage = payload?.error?.message || "Unknown error";
  const stack = payload?.error?.stack || "";
  const frames = extractFrames(stack);
  const topFrame = frames.find((f) => f.inApp) || frames[0] || {
    functionName: null,
    filePath: null,
    line: null,
    column: null,
    inApp: false
  };
  const fingerprint = createFingerprint(errorName, topFrame.filePath, topFrame.line);

  return {
    id: `inc_${fingerprint}`,
    fingerprint,
    project: payload?.project || "unknown-project",
    timestamp: payload?.timestamp || new Date().toISOString(),
    error: {
      name: errorName,
      message: errorMessage,
      stack
    },
    location: topFrame,
    frames,
    breadcrumbs: payload?.breadcrumbs || [],
    telemetry: payload?.telemetry || {},
    context: payload?.context || {}
  };
}

import fs from "node:fs";

const SENSITIVE_PATTERNS = [
  "auth",
  "login",
  "session",
  "token",
  "password",
  "db",
  "database",
  "migration",
  "payment",
  "billing",
  "stripe",
  "config",
  ".env"
];

function extractImports(lines) {
  return lines
    .filter((line) => /^\s*(import\s+|const\s+.+=\s+require\(|export\s+.+\s+from\s+)/.test(line))
    .slice(0, 20);
}

function extractFunctionScope(lines, targetLine) {
  const idx = Math.max(0, Math.min(lines.length - 1, targetLine - 1));
  let start = idx;
  let braceBalance = 0;
  let foundOpen = false;

  if (lines[idx]?.includes("{")) {
    start = idx;
    foundOpen = true;
  }

  for (let i = idx; i >= 0 && !foundOpen; i--) {
    const line = lines[i];
    for (let c = line.length - 1; c >= 0; c--) {
      if (line[c] === "}") braceBalance++;
      if (line[c] === "{") braceBalance--;
      if (braceBalance < 0) {
        start = i;
        foundOpen = true;
        break;
      }
    }
    if (foundOpen) break;
  }

  if (!foundOpen) {
    const fallbackStart = Math.max(0, idx - 10);
    const fallbackEnd = Math.min(lines.length - 1, idx + 10);
    return {
      startLine: fallbackStart + 1,
      endLine: fallbackEnd + 1,
      snippet: lines.slice(fallbackStart, fallbackEnd + 1).join("\n")
    };
  }

  let end = start;
  let depth = 0;
  let entered = false;

  for (let i = start; i < lines.length; i++) {
    const line = lines[i];
    for (const ch of line) {
      if (ch === "{") {
        depth++;
        entered = true;
      } else if (ch === "}") {
        depth--;
      }
    }
    if (entered && depth <= 0) {
      end = i;
      break;
    }
  }

  return {
    startLine: start + 1,
    endLine: end + 1,
    snippet: lines.slice(start, end + 1).join("\n")
  };
}

function assessBlastRadius(frames = [], primaryFile = "") {
  const inAppFiles = [...new Set(frames.filter((f) => f.inApp && f.filePath).map((f) => f.filePath))];
  const lowerFiles = inAppFiles.concat(primaryFile || "").join(" ").toLowerCase();
  const sensitiveHit = SENSITIVE_PATTERNS.find((pat) => lowerFiles.includes(pat)) || null;

  if (sensitiveHit) {
    return {
      mode: "ADVISORY_ONLY",
      reason: `Sensitive module detected (${sensitiveHit})`,
      uniqueFiles: inAppFiles.length,
      canOverride: true
    };
  }

  if (inAppFiles.length >= 3) {
    return {
      mode: "ADVISORY_ONLY",
      reason: `Deep multi-file call chain (${inAppFiles.length} in-app files)`,
      uniqueFiles: inAppFiles.length,
      canOverride: true
    };
  }

  return {
    mode: "AUTO_FIX",
    reason: "Localized single/dual-file scope",
    uniqueFiles: inAppFiles.length || 1,
    canOverride: true
  };
}

export function analyzeIncident(incident, options = {}) {
  const { forceAutoFix = false } = options;
  const loc = incident?.location || {};
  const filePath = loc.filePath;
  const line = loc.line || 1;

  if (!filePath || filePath.startsWith("[") || !fs.existsSync(filePath)) {
    return {
      incidentId: incident?.id,
      status: "UNLOCATED",
      mode: "ADVISORY_ONLY",
      reason: "Target file not found on local disk",
      canOverride: false,
      context: null
    };
  }

  const raw = fs.readFileSync(filePath, "utf8");
  const lines = raw.split(/\r?\n/);
  const imports = extractImports(lines);
  const scope = extractFunctionScope(lines, line);
  const blast = assessBlastRadius(incident?.frames || [], filePath);
  const finalMode = forceAutoFix ? "AUTO_FIX" : blast.mode;

  return {
    incidentId: incident?.id,
    status: "LOCATED",
    mode: finalMode,
    recommendedMode: blast.mode,
    reason: forceAutoFix && blast.mode === "ADVISORY_ONLY"
      ? `Developer override enabled (${blast.reason})`
      : blast.reason,
    canOverride: blast.canOverride,
    context: {
      filePath,
      functionName: loc.functionName || "<anonymous>",
      failingLine: line,
      imports,
      startLine: scope.startLine,
      endLine: scope.endLine,
      codeSnippet: scope.snippet
    }
  };
}

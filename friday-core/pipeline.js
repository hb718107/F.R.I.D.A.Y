import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startHelenServer } from "./helen/server.js";
import { analyzeIncident } from "./vision/locator.js";
import { generatePatch, applyPatch } from "./forge/patcher.js";
import { runTests, dispatchPR } from "./aegis/verifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, ".friday-data");

function saveIncidentReport(incident, report) {
  const projectDir = path.join(DATA_DIR, incident.project || "unknown-project");
  fs.mkdirSync(projectDir, { recursive: true });
  const filePath = path.join(projectDir, `${incident.id}.json`);
  fs.writeFileSync(filePath, JSON.stringify({ incident, report }, null, 2), "utf8");
  return filePath;
}

export async function runRemediationPipeline(incident, options = {}) {
  const {
    projectDir = process.cwd(),
    testCommand = "npm test",
    forceAutoFix = false,
    maxRetries = 3,
    apiKey = process.env.FRIDAY_API_KEY || "",
    model = process.env.FRIDAY_MODEL || "",
    provider = process.env.FRIDAY_PROVIDER || "",
    githubToken = process.env.GITHUB_TOKEN || ""
  } = options;

  const vision = analyzeIncident(incident, { forceAutoFix });

  if (vision.mode !== "AUTO_FIX") {
    const report = {
      stage: "V.I.S.I.O.N.",
      status: "ADVISORY_ONLY",
      vision,
      patch: null,
      verification: null,
      pr: null
    };
    saveIncidentReport(incident, report);
    return report;
  }

  let previousTestError = "";
  let lastPatch = null;
  let lastTestResult = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    lastPatch = await generatePatch(incident, vision, {
      apiKey,
      model,
      provider,
      previousTestError
    });

    const applied = applyPatch(lastPatch);
    lastTestResult = await runTests(projectDir, testCommand);

    if (lastTestResult.passed) {
      const pr = await dispatchPR({
        projectDir,
        incidentId: incident.id,
        explanation: lastPatch.explanation,
        githubToken
      });

      const report = {
        stage: "A.E.G.I.S.",
        status: "RESOLVED",
        attempt,
        vision,
        patch: lastPatch,
        verification: lastTestResult,
        pr
      };
      saveIncidentReport(incident, report);
      return report;
    }

    applied.rollback();
    previousTestError = lastTestResult.output;
  }

  const report = {
    stage: "A.E.G.I.S.",
    status: "FAILED_MAX_RETRIES",
    attempts: maxRetries,
    vision,
    patch: lastPatch,
    verification: lastTestResult,
    pr: null
  };
  saveIncidentReport(incident, report);
  return report;
}

export function startPipelineServer(port = 4100, options = {}) {
  return startHelenServer(port, async (incident) => {
    console.log(`[PIPELINE] Starting remediation for ${incident.id}...`);
    try {
      const result = await runRemediationPipeline(incident, options);
      console.log(`[PIPELINE] ${incident.id} finished -> ${result.status}`);
    } catch (err) {
      console.error(`[PIPELINE] ${incident.id} error:`, err.message);
    }
  });
}

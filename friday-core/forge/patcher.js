import fs from "node:fs";
import { callModel } from "./gateway.js";

function stripJsonFences(raw = "") {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export function buildForgePrompt(incident, visionResult, previousTestError = "") {
  const ctx = visionResult?.context || {};
  const retryBlock = previousTestError
    ? `\nPREVIOUS PATCH FAILED TESTS WITH:\n${previousTestError}\nFix the issue without breaking existing tests.\n`
    : "";

  return `You are F.O.R.G.E., an autonomous surgical code-repair engine.
Fix the bug in the provided function with the minimal possible change.
Do NOT rewrite unrelated code. Preserve exports and signatures.
${retryBlock}
ERROR:
${incident?.error?.name}: ${incident?.error?.message}
Failing line: ${ctx.failingLine} in ${ctx.filePath} (${ctx.functionName})

IMPORTS IN FILE:
${(ctx.imports || []).join("\n") || "(none)"}

TARGET FUNCTION (lines ${ctx.startLine}-${ctx.endLine}):
${ctx.codeSnippet}

Respond ONLY with valid JSON in this exact shape:
{
  "fixedCode": "the complete replacement for lines ${ctx.startLine}-${ctx.endLine}",
  "explanation": "1-sentence summary of the fix"
}`;
}

export async function generatePatch(incident, visionResult, options = {}) {
  const {
    apiKey = process.env.FRIDAY_API_KEY || "",
    model = process.env.FRIDAY_MODEL || "",
    provider = process.env.FRIDAY_PROVIDER || "",
    previousTestError = ""
  } = options;

  const prompt = buildForgePrompt(incident, visionResult, previousTestError);
  const rawResponse = await callModel({ prompt, apiKey, model, provider });
  const parsed = JSON.parse(stripJsonFences(rawResponse));

  if (!parsed?.fixedCode) {
    throw new Error("F.O.R.G.E. model response missing fixedCode");
  }

  return {
    incidentId: incident?.id,
    filePath: visionResult.context.filePath,
    startLine: visionResult.context.startLine,
    endLine: visionResult.context.endLine,
    fixedCode: parsed.fixedCode,
    explanation: parsed.explanation || "Minimal bug fix applied"
  };
}

export function applyPatch(patch) {
  const originalContent = fs.readFileSync(patch.filePath, "utf8");
  const lines = originalContent.split(/\r?\n/);
  const before = lines.slice(0, patch.startLine - 1);
  const after = lines.slice(patch.endLine);
  const replacementLines = patch.fixedCode.split(/\r?\n/);
  const updatedContent = [...before, ...replacementLines, ...after].join("\n");

  fs.writeFileSync(patch.filePath, updatedContent, "utf8");

  return {
    filePath: patch.filePath,
    rollback: () => fs.writeFileSync(patch.filePath, originalContent, "utf8")
  };
}

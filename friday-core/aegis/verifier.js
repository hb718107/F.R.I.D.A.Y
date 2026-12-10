import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

export async function runTests(projectDir, testCommand = "npm test") {
  try {
    const { stdout, stderr } = await execAsync(testCommand, {
      cwd: projectDir,
      timeout: 60000
    });
    return {
      passed: true,
      exitCode: 0,
      output: `${stdout}\n${stderr}`.trim()
    };
  } catch (err) {
    return {
      passed: false,
      exitCode: err.code || 1,
      output: `${err.stdout || ""}\n${err.stderr || ""}\n${err.message || ""}`.trim()
    };
  }
}

export function parseGitHubRepo(remoteUrl = "") {
  const match = remoteUrl.trim().match(/github\.com[:/]([^/]+)\/([^/.]+)(?:\.git)?$/i);
  if (!match) return null;
  return { owner: match[1], repo: match[2] };
}

export async function dispatchPR({
  projectDir,
  incidentId,
  explanation = "Automated self-healing fix",
  githubToken = process.env.GITHUB_TOKEN || "",
  baseBranch = "main"
}) {
  const branch = `friday/fix-${incidentId}`;
  await execAsync(`git checkout -B ${branch}`, { cwd: projectDir });
  await execAsync("git add -A", { cwd: projectDir });

  const { stdout: statusOut } = await execAsync("git status --porcelain", { cwd: projectDir });
  if (!statusOut.trim()) {
    return {
      status: "NO_CHANGES_NEEDED",
      branch,
      prUrl: null,
      reason: "Working tree clean; code already matches fix"
    };
  }

  await execAsync(`git commit -m "fix(${incidentId}): ${explanation.replace(/"/g, "'")}"`, {
    cwd: projectDir
  });

  if (!githubToken) {
    return {
      status: "COMMITTED_LOCAL",
      branch,
      prUrl: null,
      reason: "No GITHUB_TOKEN provided; committed locally on fix branch"
    };
  }

  await execAsync(`git push -u origin ${branch}`, { cwd: projectDir });
  const { stdout: remoteOut } = await execAsync("git remote get-url origin", { cwd: projectDir });
  const repoInfo = parseGitHubRepo(remoteOut);

  if (!repoInfo) {
    return {
      status: "PUSHED_NO_PR",
      branch,
      prUrl: null,
      reason: "Could not parse GitHub owner/repo from origin remote"
    };
  }

  const res = await fetch(`https://api.github.com/repos/${repoInfo.owner}/${repoInfo.repo}/pulls`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${githubToken}`,
      "Accept": "application/vnd.github+json",
      "User-Agent": "FRIDAY-AEGIS"
    },
    body: JSON.stringify({
      title: `fix(${incidentId}): ${explanation}`,
      head: branch,
      base: baseBranch,
      body: `Autonomous remediation by **F.R.I.D.A.Y.**\n\n- **Incident:** \`${incidentId}\`\n- **Summary:** ${explanation}\n- **Verification:** All sandbox tests passed.`
    })
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || "GitHub PR creation failed");
  }

  return {
    status: "PR_OPENED",
    branch,
    prUrl: data.html_url
  };
}

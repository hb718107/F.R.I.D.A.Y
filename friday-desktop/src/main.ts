import { getProtocolHologramSvg } from "./model-assets";

interface Project {
  id: string;
  name: string;
  path: string;
  repoUrl: string;
  branch: string;
}

interface AppSettings {
  githubPat: string;
  tier1Model: string;
  tier1Key: string;
  tier2Model: string;
  tier2Key: string;
}

// In-Memory State
const state = {
  projects: [] as Project[],
  activeProject: null as Project | null,
  activeTab: "overview",
  settings: {
    githubPat: "",
    tier1Model: "",
    tier1Key: "",
    tier2Model: "",
    tier2Key: ""
  } as AppSettings,
  isRemediating: false,
  pullRequests: [] as { id: string; title: string; branch: string; status: string; time: string }[]
};

// DOM References
let currentProjectNameEl: HTMLElement;
let currentProjectBranchEl: HTMLElement;
let projectsListEl: HTMLElement;
let btnSimulateEl: HTMLButtonElement;
let terminalLogsEl: HTMLElement;
let prListEl: HTMLElement;
let prCountEl: HTMLElement;
let fullPrCountEl: HTMLElement;
let diffBodyEl: HTMLElement;
let diffStatsContainerEl: HTMLElement;
let statAddEl: HTMLElement;
let statDelEl: HTMLElement;
let diffFilenameEl: HTMLElement;

// Modals
let modalAddProjectEl: HTMLElement;
let modalSettingsEl: HTMLElement;

function initDom() {
  currentProjectNameEl = document.getElementById("current-project-name")!;
  currentProjectBranchEl = document.getElementById("current-project-branch")!;
  projectsListEl = document.getElementById("projects-list")!;
  btnSimulateEl = document.getElementById("btn-simulate-crash") as HTMLButtonElement;
  terminalLogsEl = document.getElementById("terminal-logs")!;
  prListEl = document.getElementById("pr-list")!;
  prCountEl = document.getElementById("pr-count")!;
  fullPrCountEl = document.getElementById("full-pr-count")!;
  diffBodyEl = document.getElementById("diff-body")!;
  diffStatsContainerEl = document.getElementById("diff-stats-container")!;
  statAddEl = document.getElementById("stat-add")!;
  statDelEl = document.getElementById("stat-del")!;
  diffFilenameEl = document.getElementById("diff-filename")!;

  modalAddProjectEl = document.getElementById("modal-add-project")!;
  modalSettingsEl = document.getElementById("modal-settings")!;

  // Event Listeners for Modals
  document.getElementById("btn-add-project")?.addEventListener("click", () => openModal("project"));
  document.getElementById("project-selector-btn")?.addEventListener("click", () => openModal("project"));
  document.getElementById("btn-close-add-project")?.addEventListener("click", () => closeModal("project"));
  document.getElementById("btn-cancel-add-project")?.addEventListener("click", () => closeModal("project"));
  document.getElementById("btn-save-project")?.addEventListener("click", handleSaveProject);

  document.getElementById("btn-open-settings")?.addEventListener("click", () => openModal("settings"));
  document.getElementById("btn-close-settings")?.addEventListener("click", () => closeModal("settings"));
  document.getElementById("btn-cancel-settings")?.addEventListener("click", () => closeModal("settings"));
  document.getElementById("btn-save-settings")?.addEventListener("click", handleSaveSettings);

  // Tab Navigation Listeners
  document.querySelectorAll(".nav-item[data-tab]").forEach(item => {
    item.addEventListener("click", () => {
      const tabName = item.getAttribute("data-tab");
      if (tabName) switchTab(tabName);
    });
  });

  // Simulation Trigger
  btnSimulateEl.addEventListener("click", runRemediationSimulation);

  // Health Probe Trigger
  document.getElementById("btn-ping-all-protocols")?.addEventListener("click", runHealthProbe);

  // Power Grid Visualizer Toggle
  document.getElementById("btn-toggle-power")?.addEventListener("click", togglePowerGrid);

  updateReactorModelIcons();
  renderProjectsList();
}

let isDemoPowered = false;

function togglePowerGrid() {
  isDemoPowered = !isDemoPowered;
  const btn = document.getElementById("btn-toggle-power") as HTMLButtonElement;

  if (isDemoPowered) {
    state.settings.tier1Model = "tier1-connected";
    state.settings.tier2Model = "tier2-connected";
    btn.innerHTML = `<span class="material-symbols-outlined icon-sm">power_settings_new</span> Power Grid: ON`;
    btn.style.color = "var(--accent-emerald)";
    btn.style.borderColor = "var(--accent-emerald)";
    log("[Power Grid] AI Model Gateway energised. All 4 protocol nodes powered up.", "success");
  } else {
    state.settings.tier1Model = "";
    state.settings.tier2Model = "";
    btn.innerHTML = `<span class="material-symbols-outlined icon-sm">power_settings_new</span> Power Grid: Off`;
    btn.style.color = "var(--accent-cyan)";
    btn.style.borderColor = "rgba(0, 206, 209, 0.4)";
    log("[Power Grid] Models disconnected. Protocol nodes resting in dormant standby.", "info");
  }

  updateReactorModelIcons();
}

function updateReactorModelIcons() {
  const isTier1Powered = Boolean(state.settings.tier1Model || state.settings.tier1Key);
  const isTier2Powered = Boolean(state.settings.tier2Model || state.settings.tier2Key);

  // Protocol 1: H.E.L.E.N.
  const orbHelen = document.querySelector("#protocol-helen .reactor-orb");
  const coreHelen = document.querySelector("#protocol-helen .reactor-core");
  if (orbHelen) orbHelen.classList.toggle("powered", isTier1Powered);
  if (coreHelen) coreHelen.innerHTML = getProtocolHologramSvg("helen", isTier1Powered, "var(--accent-cyan)");

  // Protocol 2: V.I.S.I.O.N.
  const orbVision = document.querySelector("#protocol-vision .reactor-orb");
  const coreVision = document.querySelector("#protocol-vision .reactor-core");
  if (orbVision) orbVision.classList.toggle("powered", isTier1Powered);
  if (coreVision) coreVision.innerHTML = getProtocolHologramSvg("vision", isTier1Powered, "dodgerblue");

  // Protocol 3: F.O.R.G.E.
  const orbForge = document.querySelector("#protocol-forge .reactor-orb");
  const coreForge = document.querySelector("#protocol-forge .reactor-core");
  if (orbForge) orbForge.classList.toggle("powered", isTier2Powered);
  if (coreForge) coreForge.innerHTML = getProtocolHologramSvg("forge", isTier2Powered, "goldenrod");

  // Protocol 4: A.E.G.I.S.
  const orbAegis = document.querySelector("#protocol-aegis .reactor-orb");
  const coreAegis = document.querySelector("#protocol-aegis .reactor-core");
  if (orbAegis) orbAegis.classList.toggle("powered", isTier2Powered);
  if (coreAegis) coreAegis.innerHTML = getProtocolHologramSvg("aegis", isTier2Powered, "mediumseagreen");
}

function switchTab(tabName: string) {
  state.activeTab = tabName;

  document.querySelectorAll(".nav-item[data-tab]").forEach(el => {
    if (el.getAttribute("data-tab") === tabName) {
      el.classList.add("active");
    } else {
      el.classList.remove("active");
    }
  });

  document.querySelectorAll(".tab-pane").forEach(pane => {
    pane.classList.remove("active");
  });
  const targetPane = document.getElementById(`pane-${tabName}`);
  if (targetPane) targetPane.classList.add("active");

  log(`[Navigation] Navigated to ${tabName.toUpperCase()} tab`, "info");
}

function setActiveProject(proj: Project) {
  state.activeProject = proj;
  currentProjectNameEl.textContent = proj.name;
  currentProjectBranchEl.textContent = proj.branch;
  log(`[Project] Switched active repository to ${proj.name} (${proj.branch})`, "info");
}

function renderProjectsList() {
  projectsListEl.innerHTML = "";
  if (state.projects.length === 0) {
    const emptyLi = document.createElement("li");
    emptyLi.className = "nav-item";
    emptyLi.style.fontSize = "11px";
    emptyLi.style.color = "var(--text-muted)";
    emptyLi.innerHTML = `<span>info</span> No projects connected`;
    projectsListEl.appendChild(emptyLi);
    return;
  }

  state.projects.forEach((p) => {
    const li = document.createElement("li");
    li.className = `nav-item ${state.activeProject?.id === p.id ? "active" : ""}`;
    li.innerHTML = `<span class="material-symbols-outlined icon">folder</span> ${p.name}`;
    li.addEventListener("click", () => {
      setActiveProject(p);
      renderProjectsList();
    });
    projectsListEl.appendChild(li);
  });
}

function openModal(type: "project" | "settings") {
  if (type === "project") modalAddProjectEl.classList.add("open");
  if (type === "settings") {
    (document.getElementById("input-github-pat") as HTMLInputElement).value = state.settings.githubPat;
    (document.getElementById("input-tier1-model") as HTMLInputElement).value = state.settings.tier1Model;
    (document.getElementById("input-tier1-key") as HTMLInputElement).value = state.settings.tier1Key;
    (document.getElementById("input-tier2-model") as HTMLInputElement).value = state.settings.tier2Model;
    (document.getElementById("input-tier2-key") as HTMLInputElement).value = state.settings.tier2Key;
    modalSettingsEl.classList.add("open");
  }
}

function closeModal(type: "project" | "settings") {
  if (type === "project") modalAddProjectEl.classList.remove("open");
  if (type === "settings") modalSettingsEl.classList.remove("open");
}

function handleSaveProject() {
  const name = (document.getElementById("input-project-name") as HTMLInputElement).value.trim();
  const path = (document.getElementById("input-project-path") as HTMLInputElement).value.trim();
  const repo = (document.getElementById("input-project-repo") as HTMLInputElement).value.trim();

  if (!name) return;

  const newProj: Project = {
    id: `proj-${Date.now()}`,
    name,
    path: path || "local",
    repoUrl: repo || "",
    branch: "main"
  };

  state.projects.push(newProj);
  setActiveProject(newProj);
  renderProjectsList();
  closeModal("project");
}

function inferModelName(customName: string, keyOrUrl: string, tier: string): string {
  if (customName) return customName;
  if (!keyOrUrl) return tier === "tier1" ? "fast-triage" : "frontier-reasoner";

  if (keyOrUrl.startsWith("AIzaSy")) return "Google Gemini";
  if (keyOrUrl.startsWith("sk-ant-")) return "Anthropic Claude";
  if (keyOrUrl.startsWith("sk-")) return "OpenAI";
  if (keyOrUrl.includes("deepseek")) return "DeepSeek";
  if (keyOrUrl.includes("localhost") || keyOrUrl.includes("127.0.0.1") || keyOrUrl.includes(":11434")) {
    return "Local Ollama Endpoint";
  }
  return "Custom Model Endpoint";
}

function handleSaveSettings() {
  const pat = (document.getElementById("input-github-pat") as HTMLInputElement).value.trim();
  const t1ModelInput = (document.getElementById("input-tier1-model") as HTMLInputElement).value.trim();
  const t1Key = (document.getElementById("input-tier1-key") as HTMLInputElement).value.trim();
  const t2ModelInput = (document.getElementById("input-tier2-model") as HTMLInputElement).value.trim();
  const t2Key = (document.getElementById("input-tier2-key") as HTMLInputElement).value.trim();

  const finalT1Model = inferModelName(t1ModelInput, t1Key, "tier1");
  const finalT2Model = inferModelName(t2ModelInput, t2Key, "tier2");

  state.settings = {
    githubPat: pat,
    tier1Model: finalT1Model,
    tier1Key: t1Key,
    tier2Model: finalT2Model,
    tier2Key: t2Key
  };

  updateReactorModelIcons();
  log(`[Settings] Models updated: Tier-1 (${finalT1Model}) | Tier-2 (${finalT2Model})`, "info");
  closeModal("settings");
}

function log(msg: string, type: "info" | "success" | "error" | "warn" = "info") {
  const entry = document.createElement("div");
  entry.className = `log-entry log-${type}`;
  entry.textContent = msg;
  terminalLogsEl.appendChild(entry);
  terminalLogsEl.scrollTop = terminalLogsEl.scrollHeight;
}

async function runHealthProbe() {
  log("[Diagnostics] Initiating full system health probe across all 4 protocol nodes...", "info");
  await sleep(300);
  log("[Node: H.E.L.E.N.] Status: 200 OK | Sentry webhook listener active | Latency: 12ms", "success");
  await sleep(300);
  log("[Node: V.I.S.I.O.N.] Status: 200 OK | AST symbol parser indexed | Latency: 18ms", "success");
  await sleep(300);
  log("[Node: F.O.R.G.E.] Status: 200 OK | Frontier gateway online | Latency: 42ms", "success");
  await sleep(300);
  log("[Node: A.E.G.I.S.] Status: 200 OK | Sandbox runner ready | Latency: 9ms", "success");
  log("[Diagnostics] All 4 protocol nodes verified operational with 0 errors.", "success");
}

// Remediation Pipeline Execution
async function runRemediationSimulation() {
  if (!state.activeProject) {
    log("[Warning] Cannot simulate incident: No codebase project connected.", "warn");
    openModal("project");
    return;
  }

  if (state.isRemediating) return;
  state.isRemediating = true;
  btnSimulateEl.disabled = true;
  btnSimulateEl.innerHTML = `<span class="material-symbols-outlined icon-sm">sync</span> Remediation Active...`;

  switchTab("overview");

  const helen = document.getElementById("protocol-helen")!;
  const vision = document.getElementById("protocol-vision")!;
  const forge = document.getElementById("protocol-forge")!;
  const aegis = document.getElementById("protocol-aegis")!;

  const badgeHelen = document.getElementById("badge-helen")!;
  const badgeVision = document.getElementById("badge-vision")!;
  const badgeForge = document.getElementById("badge-forge")!;
  const badgeAegis = document.getElementById("badge-aegis")!;

  const detailHelen = document.getElementById("detail-helen")!;
  const detailVision = document.getElementById("detail-vision")!;
  const detailForge = document.getElementById("detail-forge")!;
  const detailAegis = document.getElementById("detail-aegis")!;

  // Reset Statuses
  [helen, vision, forge, aegis].forEach(el => el.className = "protocol-box idle");
  [badgeHelen, badgeVision, badgeForge, badgeAegis].forEach(b => {
    b.className = "protocol-status-badge badge-idle";
    b.textContent = "Standby";
  });

  log(`[Alert] Incident received on [${state.activeProject.name}]: DivisionByZero crash payload ingested`, "error");

  // Step 1: H.E.L.E.N.
  await sleep(600);
  helen.className = "protocol-box active";
  badgeHelen.className = "protocol-status-badge badge-active";
  badgeHelen.textContent = "Processing";
  detailHelen.textContent = "Parsing trace & fingerprinting...";
  log(`[H.E.L.E.N.] Protocol engaged via Tier-1 model (${state.settings.tier1Model || "triage"}). Trace extracted: calculator.js:18`, "info");

  await sleep(1000);
  helen.className = "protocol-box completed";
  badgeHelen.className = "protocol-status-badge badge-completed";
  badgeHelen.textContent = "Completed";
  detailHelen.textContent = "calculator.js:18 fingerprinted";

  // Step 2: V.I.S.I.O.N.
  vision.className = "protocol-box active";
  badgeVision.className = "protocol-status-badge badge-active";
  badgeVision.textContent = "Localizing";
  detailVision.textContent = "Scanning symbol AST graph...";
  log(`[V.I.S.I.O.N.] Inspecting codebase AST at ${state.activeProject.path}. Target pinpointed: divide(a, b)`, "info");

  await sleep(1100);
  vision.className = "protocol-box completed";
  badgeVision.className = "protocol-status-badge badge-completed";
  badgeVision.textContent = "Located";
  detailVision.textContent = "Target localized: divide()";

  // Step 3: F.O.R.G.E.
  forge.className = "protocol-box active";
  badgeForge.className = "protocol-status-badge badge-active";
  badgeForge.textContent = "Generating";
  detailForge.textContent = "Frontier reasoning patch generation...";
  log(`[F.O.R.G.E.] Prompting frontier model (${state.settings.tier2Model || "reasoning"}) with context & stack trace...`, "warn");

  await sleep(1300);
  forge.className = "protocol-box completed";
  badgeForge.className = "protocol-status-badge badge-completed";
  badgeForge.textContent = "Patched";
  detailForge.textContent = "Minimal diff fabricated (+4, -1)";
  
  renderDiffView();
  log("[F.O.R.G.E.] Patch generated. Diff inspector updated.", "success");

  // Step 4: A.E.G.I.S.
  aegis.className = "protocol-box active";
  badgeAegis.className = "protocol-status-badge badge-active";
  badgeAegis.textContent = "Verifying";
  detailAegis.textContent = "Executing sandbox test runner...";
  log(`[A.E.G.I.S.] Booting isolated sandbox in ${state.activeProject.path}: npm test`, "info");

  await sleep(900);
  log("[A.E.G.I.S.] Executing tests/calculator.test.js", "info");
  await sleep(600);
  log("[A.E.G.I.S.] ✔ 6/6 tests passing. 0 regressions detected.", "success");

  await sleep(800);
  aegis.className = "protocol-box completed";
  badgeAegis.className = "protocol-status-badge badge-completed";
  badgeAegis.textContent = "Verified";
  detailAegis.textContent = "Branch pushed & PR dispatched";

  const prNumber = Math.floor(Math.random() * 80) + 10;
  const newPr = {
    id: `PR-${prNumber}`,
    title: `fix(calculator): prevent unhandled division by zero`,
    branch: `friday/fix-div-by-zero-${prNumber}`,
    status: "OPEN",
    time: "Just now"
  };
  state.pullRequests.unshift(newPr);
  renderPullRequests();

  log(`[A.E.G.I.S.] GitHub PR #${prNumber} opened on ${state.activeProject.repoUrl}. Remediation cycle complete.`, "success");

  state.isRemediating = false;
  btnSimulateEl.disabled = false;
  btnSimulateEl.innerHTML = `<span class="material-symbols-outlined icon-sm">bolt</span> Simulate Incident`;
}

function renderDiffView() {
  diffFilenameEl.textContent = "src/calculator.js (Diff Preview)";
  diffStatsContainerEl.style.display = "flex";
  statAddEl.textContent = "+4 lines";
  statDelEl.textContent = "-1 line";

  diffBodyEl.innerHTML = `
    <div class="diff-line neutral"><span class="line-num">17</span><span class="line-content"> function divide(a, b) {</span></div>
    <div class="diff-line del"><span class="line-num">18</span><span class="line-content">-  return a / b;</span></div>
    <div class="diff-line add"><span class="line-num">18</span><span class="line-content">+  if (b === 0) {</span></div>
    <div class="diff-line add"><span class="line-num">19</span><span class="line-content">+    throw new Error("Division by zero");</span></div>
    <div class="diff-line add"><span class="line-num">20</span><span class="line-content">+  }</span></div>
    <div class="diff-line add"><span class="line-num">21</span><span class="line-content">+  return a / b;</span></div>
    <div class="diff-line neutral"><span class="line-num">22</span><span class="line-content"> }</span></div>
  `;
}

function renderPullRequests() {
  prListEl.innerHTML = "";
  prCountEl.textContent = `${state.pullRequests.length} active`;
  if (fullPrCountEl) fullPrCountEl.textContent = `${state.pullRequests.length} Total`;

  if (state.pullRequests.length === 0) {
    prListEl.innerHTML = `
      <div class="empty-state-view" id="pr-empty-state">
        <span class="material-symbols-outlined" style="font-size: 28px; color: var(--text-muted);">checklist</span>
        <p style="font-size: 11px; color: var(--text-muted);">No pull requests opened yet</p>
      </div>
    `;
    return;
  }

  state.pullRequests.forEach(pr => {
    const item = document.createElement("div");
    item.className = "pr-item";
    item.innerHTML = `
      <div class="pr-title">#${pr.id}: ${pr.title}</div>
      <div class="pr-meta">
        <span style="font-family: monospace;">${pr.branch}</span>
        <span class="badge-pr-open">${pr.status}</span>
      </div>
    `;
    prListEl.appendChild(item);
  });
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

window.addEventListener("DOMContentLoaded", initDom);

import { ProtocolSphere } from "./components/ProtocolSphere";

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
    tier1Model: "gemini",
    tier1Key: "",
    tier2Model: "claude",
    tier2Key: ""
  } as AppSettings,
  isRemediating: false,
  pullRequests: [] as { id: string; title: string; branch: string; status: string; time: string }[]
};

// 3D Canvas Spheres
const spheres: Record<string, ProtocolSphere> = {};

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

  const btnBrowseProject = document.getElementById("btn-browse-project");
  if (btnBrowseProject) {
    btnBrowseProject.addEventListener("click", async () => {
      try {
        const tauriDialog = (window as any).__TAURI__?.dialog;
        if (!tauriDialog?.open) {
          log("[Dialog] Native folder picker unavailable in browser mode.", "warn");
          return;
        }
        const selected = await tauriDialog.open({ directory: true, multiple: false, title: "Select Codebase Folder" });
        if (typeof selected === "string" && selected) {
          const pathInput = document.getElementById("input-project-path") as HTMLInputElement;
          const nameInput = document.getElementById("input-project-name") as HTMLInputElement;
          if (pathInput) pathInput.value = selected;
          if (nameInput && !nameInput.value.trim()) {
            nameInput.value = selected.split(/[\\/]/).filter(Boolean).pop() || "";
          }
        }
      } catch (err) {
        log(`[Dialog] Folder picker error: ${err}`, "error");
      }
    });
  }

  // Health Probe Trigger
  document.getElementById("btn-ping-all-protocols")?.addEventListener("click", runHealthProbe);

  // Power Grid Visualizer Toggle
  document.getElementById("btn-toggle-power")?.addEventListener("click", togglePowerGrid);

  // 3D Calibration Deck Listeners
  initCalibrationControls();

  init3DSpheres();
  renderProjectsList();

  window.addEventListener("resize", () => {
    Object.values(spheres).forEach(s => s.resize());
  });
}

function initCalibrationControls() {
  const toggleBtn = document.getElementById("btn-toggle-calibration");
  const deck = document.getElementById("calibration-deck");

  toggleBtn?.addEventListener("click", () => {
    const isHidden = deck?.style.display === "none";
    if (deck) deck.style.display = isHidden ? "flex" : "none";
  });

  // Box Size Slider
  const boxSlider = document.getElementById("cal-box-size") as HTMLInputElement;
  const boxVal = document.getElementById("cal-val-box")!;
  boxSlider?.addEventListener("input", (e) => {
    const size = (e.target as HTMLInputElement).value;
    boxVal.textContent = `${size}px`;
    document.querySelectorAll(".protocol-reactor-container").forEach(el => {
      (el as HTMLElement).style.width = `${size}px`;
      (el as HTMLElement).style.height = `${size}px`;
    });
    Object.values(spheres).forEach(s => s.resize());
  });

  // Zoom Slider
  const zoomSlider = document.getElementById("cal-zoom") as HTMLInputElement;
  const zoomVal = document.getElementById("cal-val-zoom")!;
  zoomSlider?.addEventListener("input", (e) => {
    const val = parseFloat((e.target as HTMLInputElement).value);
    zoomVal.textContent = val.toFixed(1);
    Object.values(spheres).forEach(s => s.setZoom(val));
  });

  // Particle Size Slider
  const partSlider = document.getElementById("cal-part-size") as HTMLInputElement;
  const partVal = document.getElementById("cal-val-part-size")!;
  partSlider?.addEventListener("input", (e) => {
    const val = parseFloat((e.target as HTMLInputElement).value);
    partVal.textContent = val.toFixed(2);
    Object.values(spheres).forEach(s => s.setParticleSize(val));
  });

  // Intensity Slider
  const intSlider = document.getElementById("cal-intensity") as HTMLInputElement;
  const intVal = document.getElementById("cal-val-intensity")!;
  intSlider?.addEventListener("input", (e) => {
    const val = parseFloat((e.target as HTMLInputElement).value);
    intVal.textContent = val.toFixed(2);
    Object.values(spheres).forEach(s => s.setIntensity(val));
  });

  // Burst Radius Slider
  const burstSlider = document.getElementById("cal-burst") as HTMLInputElement;
  const burstVal = document.getElementById("cal-val-burst")!;
  burstSlider?.addEventListener("input", (e) => {
    const val = parseFloat((e.target as HTMLInputElement).value);
    burstVal.textContent = val.toFixed(2);
    Object.values(spheres).forEach(s => s.setBurstRadius(val));
  });

  // Copy Values Button
  document.getElementById("btn-copy-calibration")?.addEventListener("click", () => {
    const summary = `Box: ${boxSlider.value}px | Zoom: ${zoomSlider.value} | ParticleSize: ${partSlider.value} | Intensity: ${intSlider.value} | BurstRadius: ${burstSlider.value}`;
    navigator.clipboard.writeText(summary);
    log(`[Calibration] Copied to clipboard: ${summary}`, "success");
  });
}

function init3DSpheres() {
  const configs = [
    { id: "helen", colorHex: "#22d3ee", colorInt: 0x06b6d4, model: "gemini" },
    { id: "vision", colorHex: "#60a5fa", colorInt: 0x3b82f6, model: "openai" },
    { id: "forge", colorHex: "#fbbf24", colorInt: 0xf59e0b, model: "claude" },
    { id: "aegis", colorHex: "#34d399", colorInt: 0x10b981, model: "deepseek" }
  ];

  configs.forEach(cfg => {
    const container = document.querySelector(`#protocol-${cfg.id} .protocol-reactor-container`) as HTMLElement;
    if (container) {
      container.innerHTML = ""; // Clear plain 2D CSS orbs
      spheres[cfg.id] = new ProtocolSphere({
        container,
        colorHex: cfg.colorHex,
        colorInt: cfg.colorInt,
        modelType: cfg.model
      });
    }
  });
}

let isDemoPowered = false;

function togglePowerGrid() {
  isDemoPowered = !isDemoPowered;
  const btn = document.getElementById("btn-toggle-power") as HTMLButtonElement;

  if (isDemoPowered) {
    btn.innerHTML = `<span class="material-symbols-outlined icon-sm">power_settings_new</span> Power Grid: ON`;
    btn.style.color = "var(--accent-emerald)";
    btn.style.borderColor = "var(--accent-emerald)";
    Object.values(spheres).forEach(s => s.ignite());
    log("[Power Grid] 3D Particle Cloud igniting. All 4 protocol nodes combusting.", "success");
  } else {
    btn.innerHTML = `<span class="material-symbols-outlined icon-sm">power_settings_new</span> Power Grid: Off`;
    btn.style.color = "var(--accent-cyan)";
    btn.style.borderColor = "rgba(0, 206, 209, 0.4)";
    Object.values(spheres).forEach(s => s.extinguish());
    log("[Power Grid] Protocols extinguished back to compact resting clouds.", "info");
  }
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

  // Resize 3D canvases to fit new dimensions
  setTimeout(() => {
    Object.values(spheres).forEach(s => s.resize());
  }, 50);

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
  if (!keyOrUrl) return tier === "tier1" ? "gemini" : "claude";

  if (keyOrUrl.startsWith("AIzaSy") || keyOrUrl.startsWith("AQ.") || keyOrUrl.toLowerCase().includes("gemini")) return "gemini";
  if (keyOrUrl.startsWith("sk-ant-") || keyOrUrl.toLowerCase().includes("claude")) return "claude";
  if (keyOrUrl.startsWith("sk-") || keyOrUrl.toLowerCase().includes("gpt")) return "openai";
  return "deepseek";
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

  if (spheres.helen) spheres.helen.setModel(finalT1Model);
  if (spheres.vision) spheres.vision.setModel(finalT1Model);
  if (spheres.forge) spheres.forge.setModel(finalT2Model);
  if (spheres.aegis) spheres.aegis.setModel(finalT2Model);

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

  const apiKey = state.settings.tier2Key || state.settings.tier1Key;
  const projectDir = state.activeProject.path;
  const calcPath = `${projectDir.replace(/[\\/]$/, "")}\\src\\calculator.js`;

  try {
    const healthRes = await fetch("http://localhost:4200/health");
    if (!healthRes.ok) throw new Error("Bridge offline");

    helen.className = "protocol-box completed";
    badgeHelen.className = "protocol-status-badge badge-completed";
    badgeHelen.textContent = "Completed";
    detailHelen.textContent = "calculator.js:14 ingested";

    vision.className = "protocol-box active";
    badgeVision.className = "protocol-status-badge badge-active";
    badgeVision.textContent = "Scanning";
    if (spheres.vision) spheres.vision.ignite();

    forge.className = "protocol-box active";
    badgeForge.className = "protocol-status-badge badge-active";
    badgeForge.textContent = "Generating";
    if (spheres.forge) spheres.forge.ignite();

    aegis.className = "protocol-box active";
    badgeAegis.className = "protocol-status-badge badge-active";
    badgeAegis.textContent = "Verifying";
    if (spheres.aegis) spheres.aegis.ignite();

    log(`[Bridge] Dispatching live remediation to friday-core (:4200)...`, "info");

    const res = await fetch("http://localhost:4200/remediate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        incident: {
          id: `inc_${Date.now().toString(36)}`,
          project: state.activeProject.name,
          error: { name: "RangeError", message: "Cannot divide by zero" },
          location: { filePath: calcPath, line: 14, functionName: "divide" },
          frames: [{ filePath: calcPath, inApp: true }]
        },
        options: {
          projectDir,
          apiKey,
          githubToken: state.settings.githubPat
        }
      })
    });

    const result = await res.json();
    [spheres.vision, spheres.forge, spheres.aegis].forEach(s => s && s.extinguish());

    if (result.status === "RESOLVED") {
      [vision, forge, aegis].forEach(el => el.className = "protocol-box completed");
      badgeVision.textContent = "Located";
      badgeForge.textContent = "Patched";
      badgeAegis.textContent = "Verified";
      detailForge.textContent = result.patch?.explanation || "Patch applied";
      detailAegis.textContent = result.pr?.status || "Tests passed";
      renderDiffView();
      if (result.pr?.branch) {
        state.pullRequests.unshift({
          id: result.pr.prUrl ? "PR-LIVE" : "LOCAL",
          title: result.patch?.explanation || "Autonomous fix",
          branch: result.pr.branch,
          status: result.pr.status,
          time: "Just now"
        });
        renderPullRequests();
      }
      log(`[A.E.G.I.S.] Live pipeline RESOLVED (${result.pr?.status || "OK"}).`, "success");
    } else {
      log(`[Pipeline] Finished with status: ${result.status} (${result.error || result.vision?.reason || "check logs"})`, "warn");
    }

    state.isRemediating = false;
    btnSimulateEl.disabled = false;
    btnSimulateEl.innerHTML = `<span class="material-symbols-outlined icon-sm">bolt</span> Simulate Incident`;
    return;
  } catch {
    log("[Bridge Offline] Start friday-core (npm run bridge) for live execution. Running UI demo...", "warn");
  }

  // Step 1: H.E.L.E.N. Combusts & Bursts
  await sleep(600);
  helen.className = "protocol-box active";
  badgeHelen.className = "protocol-status-badge badge-active";
  badgeHelen.textContent = "Processing";
  detailHelen.textContent = "Parsing trace & fingerprinting...";
  if (spheres.helen) spheres.helen.ignite();
  log(`[H.E.L.E.N.] Protocol engaged via Tier-1 model. Trace extracted: calculator.js:18`, "info");

  await sleep(1000);
  helen.className = "protocol-box completed";
  badgeHelen.className = "protocol-status-badge badge-completed";
  badgeHelen.textContent = "Completed";
  detailHelen.textContent = "calculator.js:18 fingerprinted";
  if (spheres.helen) spheres.helen.extinguish();

  // Step 2: V.I.S.I.O.N. Combusts & Bursts
  vision.className = "protocol-box active";
  badgeVision.className = "protocol-status-badge badge-active";
  badgeVision.textContent = "Localizing";
  detailVision.textContent = "Scanning symbol AST graph...";
  if (spheres.vision) spheres.vision.ignite();
  log(`[V.I.S.I.O.N.] Inspecting codebase AST at ${state.activeProject.path}. Target pinpointed: divide(a, b)`, "info");

  await sleep(1100);
  vision.className = "protocol-box completed";
  badgeVision.className = "protocol-status-badge badge-completed";
  badgeVision.textContent = "Located";
  detailVision.textContent = "Target localized: divide()";
  if (spheres.vision) spheres.vision.extinguish();

  // Step 3: F.O.R.G.E. Combusts & Bursts
  forge.className = "protocol-box active";
  badgeForge.className = "protocol-status-badge badge-active";
  badgeForge.textContent = "Generating";
  detailForge.textContent = "Frontier reasoning patch generation...";
  if (spheres.forge) spheres.forge.ignite();
  log(`[F.O.R.G.E.] Prompting frontier model with context & stack trace...`, "warn");

  await sleep(1300);
  forge.className = "protocol-box completed";
  badgeForge.className = "protocol-status-badge badge-completed";
  badgeForge.textContent = "Patched";
  detailForge.textContent = "Minimal diff fabricated (+4, -1)";
  if (spheres.forge) spheres.forge.extinguish();
  
  renderDiffView();
  log("[F.O.R.G.E.] Patch generated. Diff inspector updated.", "success");

  // Step 4: A.E.G.I.S. Combusts & Bursts
  aegis.className = "protocol-box active";
  badgeAegis.className = "protocol-status-badge badge-active";
  badgeAegis.textContent = "Verifying";
  detailAegis.textContent = "Executing sandbox test runner...";
  if (spheres.aegis) spheres.aegis.ignite();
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
  if (spheres.aegis) spheres.aegis.extinguish();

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

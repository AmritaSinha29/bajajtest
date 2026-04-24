// ═══════════════════════════════════════════
// BFHL Frontend — App Logic
// ═══════════════════════════════════════════

const API_URL = window.location.origin + "/bfhl";

const EXAMPLE_DATA = [
  "A->B", "A->C", "B->D", "C->E", "E->F",
  "X->Y", "Y->Z", "Z->X",
  "P->Q", "Q->R",
  "G->H", "G->H", "G->I",
  "hello", "1->2", "A->"
];

// DOM Elements
const inputEl = document.getElementById("data-input");
const submitBtn = document.getElementById("submit-btn");
const exampleBtn = document.getElementById("example-btn");
const clearBtn = document.getElementById("clear-btn");
const errorBox = document.getElementById("error-box");
const errorText = document.getElementById("error-text");
const loader = document.getElementById("loader");
const results = document.getElementById("results");
const copyBtn = document.getElementById("copy-btn");

let lastResponse = null;

// ── Event Listeners ──
exampleBtn.addEventListener("click", () => {
  inputEl.value = JSON.stringify(EXAMPLE_DATA, null, 2);
  hideError();
});

clearBtn.addEventListener("click", () => {
  inputEl.value = "";
  results.classList.add("hidden");
  hideError();
});

submitBtn.addEventListener("click", handleSubmit);

inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleSubmit();
});

copyBtn.addEventListener("click", () => {
  if (lastResponse) {
    navigator.clipboard.writeText(JSON.stringify(lastResponse, null, 2));
    copyBtn.textContent = "Copied!";
    setTimeout(() => (copyBtn.textContent = "Copy"), 1500);
  }
});

// ── Submit Handler ──
async function handleSubmit() {
  hideError();
  results.classList.add("hidden");

  const raw = inputEl.value.trim();
  if (!raw) {
    showError("Please enter some data.");
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    showError("Invalid JSON. Please enter a valid JSON array.");
    return;
  }

  if (!Array.isArray(parsed)) {
    showError("Input must be a JSON array of strings.");
    return;
  }

  // Show loader
  loader.classList.remove("hidden");
  submitBtn.disabled = true;

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: parsed }),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error || `Server responded with ${res.status}`);
    }

    lastResponse = await res.json();
    renderResults(lastResponse);
  } catch (err) {
    showError(err.message || "Failed to connect to API.");
  } finally {
    loader.classList.add("hidden");
    submitBtn.disabled = false;
  }
}

// ── Render Results ──
function renderResults(data) {
  // User Info
  document.getElementById("user-info").innerHTML = `
    ${infoItem("User ID", data.user_id)}
    ${infoItem("Email", data.email_id)}
    ${infoItem("Roll Number", data.college_roll_number)}
  `;

  // Summary
  const s = data.summary;
  document.getElementById("summary-stats").innerHTML = `
    <div class="stat-card">
      <div class="stat-value color-green">${s.total_trees}</div>
      <div class="stat-label">Valid Trees</div>
    </div>
    <div class="stat-card">
      <div class="stat-value color-red">${s.total_cycles}</div>
      <div class="stat-label">Cycles</div>
    </div>
    <div class="stat-card">
      <div class="stat-value color-blue">${s.largest_tree_root || "—"}</div>
      <div class="stat-label">Largest Root</div>
    </div>
  `;

  // Hierarchies
  const hContainer = document.getElementById("hierarchies-container");
  hContainer.innerHTML = data.hierarchies.map((h, i) => {
    const isCycle = h.has_cycle === true;
    const typeClass = isCycle ? "cycle" : "tree";
    const pills = [
      `<span class="pill pill-root">Root: ${h.root}</span>`,
      isCycle
        ? `<span class="pill pill-cycle">⟳ Cycle</span>`
        : `<span class="pill pill-depth">Depth: ${h.depth}</span>`,
    ].join("");

    const treeView = isCycle
      ? `<div class="tree-view"><span style="color:var(--red)">Cycle detected — no tree structure</span></div>`
      : `<div class="tree-view">${renderTree(h.tree, 0)}</div>`;

    return `
      <div class="hierarchy-item ${typeClass}" style="animation-delay:${i * 0.08}s">
        <div class="hierarchy-meta">${pills}</div>
        ${treeView}
      </div>`;
  }).join("");

  // Invalid Entries
  const invalidList = document.getElementById("invalid-list");
  invalidList.innerHTML = data.invalid_entries.length
    ? data.invalid_entries.map(e => `<span class="tag tag-red">${esc(e || '""')}</span>`).join("")
    : `<span class="tag-dim">None</span>`;

  // Duplicate Edges
  const dupList = document.getElementById("duplicates-list");
  dupList.innerHTML = data.duplicate_edges.length
    ? data.duplicate_edges.map(e => `<span class="tag tag-amber">${esc(e)}</span>`).join("")
    : `<span class="tag-dim">None</span>`;

  // Raw JSON
  document.getElementById("raw-json").textContent = JSON.stringify(data, null, 2);

  results.classList.remove("hidden");

  // Scroll to results
  results.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ── Tree Renderer (ASCII-style) ──
function renderTree(obj, depth) {
  const keys = Object.keys(obj);
  if (keys.length === 0) return "";

  let html = "";
  keys.forEach((key, i) => {
    const isLast = i === keys.length - 1;
    const prefix = depth === 0 ? "" : repeat("│   ", depth - 1) + (isLast ? "└── " : "├── ");
    html += `<div>${spanBranch(prefix)}<span class="node">${esc(key)}</span></div>`;

    const children = obj[key];
    const childKeys = Object.keys(children);
    if (childKeys.length > 0) {
      const childObj = children;
      const childHtml = renderTreeInner(childObj, depth + 1, depth === 0 ? "" : repeat("│   ", depth - 1) + (isLast ? "    " : "│   "));
      html += childHtml;
    }
  });
  return html;
}

function renderTreeInner(obj, depth, parentPrefix) {
  const keys = Object.keys(obj);
  let html = "";
  keys.forEach((key, i) => {
    const isLast = i === keys.length - 1;
    const connector = isLast ? "└── " : "├── ";
    const line = parentPrefix + connector;
    html += `<div>${spanBranch(line)}<span class="node">${esc(key)}</span></div>`;

    const children = obj[key];
    if (Object.keys(children).length > 0) {
      const nextPrefix = parentPrefix + (isLast ? "    " : "│   ");
      html += renderTreeInner(children, depth + 1, nextPrefix);
    }
  });
  return html;
}

// ── Helpers ──
function infoItem(label, value) {
  return `<div class="info-item"><div class="label">${label}</div><div class="value">${esc(value)}</div></div>`;
}

function showError(msg) {
  errorText.textContent = msg;
  errorBox.classList.remove("hidden");
}

function hideError() { errorBox.classList.add("hidden"); }

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

function repeat(str, n) {
  return str.repeat(Math.max(0, n));
}

function spanBranch(str) {
  return str ? `<span class="branch">${esc(str)}</span>` : "";
}

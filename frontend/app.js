const API_URL = window.location.origin + "/bfhl";

const EXAMPLE_DATA = [
  "A->B", "A->C", "B->D", "C->E", "E->F",
  "X->Y", "Y->Z", "Z->X",
  "P->Q", "Q->R",
  "G->H", "G->H", "G->I",
  "hello", "1->2", "A->"
];

const inputEl = document.getElementById("data-input");
const submitBtn = document.getElementById("submit-btn");
const exampleBtn = document.getElementById("example-btn");
const clearBtn = document.getElementById("clear-btn");
const errorMsg = document.getElementById("error-msg");
const results = document.getElementById("results");

exampleBtn.addEventListener("click", () => {
  inputEl.value = JSON.stringify(EXAMPLE_DATA, null, 2);
  hideError();
});

clearBtn.addEventListener("click", () => {
  inputEl.value = "";
  results.hidden = true;
  hideError();
});

submitBtn.addEventListener("click", handleSubmit);

async function handleSubmit() {
  hideError();
  results.hidden = true;

  const raw = inputEl.value.trim();
  if (!raw) return showError("Please enter some data.");

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return showError("Invalid JSON. Please enter a valid JSON array.");
  }

  if (!Array.isArray(parsed)) {
    return showError("Input must be a JSON array of strings.");
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Processing...";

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

    const data = await res.json();
    renderResults(data);
  } catch (err) {
    showError(err.message || "Failed to connect to API.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit";
  }
}

function renderResults(data) {
  // User Info Table
  document.getElementById("user-info").innerHTML = `
    <tr><th>User ID</th><td>${esc(data.user_id)}</td></tr>
    <tr><th>Email</th><td>${esc(data.email_id)}</td></tr>
    <tr><th>Roll Number</th><td>${esc(data.college_roll_number)}</td></tr>
  `;

  // Summary Table
  const s = data.summary;
  document.getElementById("summary-table").innerHTML = `
    <tr><th>Total Trees</th><td>${s.total_trees}</td></tr>
    <tr><th>Total Cycles</th><td>${s.total_cycles}</td></tr>
    <tr><th>Largest Tree Root</th><td>${esc(s.largest_tree_root || "None")}</td></tr>
  `;

  // Hierarchies
  document.getElementById("hierarchies").innerHTML = data.hierarchies.map((h, i) => {
    let details = h.has_cycle ? "Has Cycle: True" : `Depth: ${h.depth}`;
    let treeView = h.has_cycle ? "Cycle detected - no tree structure" : renderTree(h.tree, 0);
    return `
      <div class="hierarchy-box">
        <h3>Root: ${esc(h.root)} | ${details}</h3>
        <pre>${treeView}</pre>
      </div>
    `;
  }).join("");

  // Invalid
  document.getElementById("invalid-list").innerHTML = data.invalid_entries.length > 0 
    ? data.invalid_entries.map(e => `<span class="tag">${esc(e || '""')}</span>`).join("")
    : "None";

  // Duplicates
  document.getElementById("duplicates-list").innerHTML = data.duplicate_edges.length > 0
    ? data.duplicate_edges.map(e => `<span class="tag">${esc(e)}</span>`).join("")
    : "None";

  // Raw JSON
  document.getElementById("raw-json").textContent = JSON.stringify(data, null, 2);

  results.hidden = false;
}

// ASCII Tree Rendering
function renderTree(obj, depth) {
  const keys = Object.keys(obj);
  if (keys.length === 0) return "";

  let str = "";
  keys.forEach((key, i) => {
    const isLast = i === keys.length - 1;
    const prefix = depth === 0 ? "" : repeat("│   ", depth - 1) + (isLast ? "└── " : "├── ");
    str += prefix + key + "\n";
    
    if (Object.keys(obj[key]).length > 0) {
      str += renderTreeInner(obj[key], depth + 1, depth === 0 ? "" : repeat("│   ", depth - 1) + (isLast ? "    " : "│   "));
    }
  });
  return str;
}

function renderTreeInner(obj, depth, parentPrefix) {
  const keys = Object.keys(obj);
  let str = "";
  keys.forEach((key, i) => {
    const isLast = i === keys.length - 1;
    str += parentPrefix + (isLast ? "└── " : "├── ") + key + "\n";
    if (Object.keys(obj[key]).length > 0) {
      str += renderTreeInner(obj[key], depth + 1, parentPrefix + (isLast ? "    " : "│   "));
    }
  });
  return str;
}

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.hidden = false;
}

function hideError() {
  errorMsg.hidden = true;
}

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

function repeat(str, n) {
  return str.repeat(Math.max(0, n));
}

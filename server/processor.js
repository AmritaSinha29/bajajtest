/**
 * SRM Full Stack Challenge - Hierarchical Node Processor
 * 
 * Optimized O(V+E) graph processing with:
 *  - Input validation via regex
 *  - Duplicate edge detection
 *  - Union-Find for connected components
 *  - DFS-based cycle detection
 *  - Nested tree construction with depth calculation
 */

// ──────────────────────────────────────────────
// Configuration — replace with your actual details
// ──────────────────────────────────────────────
const USER_ID = "amritasinha_29012004";
const EMAIL_ID = "as3477@srmist.edu.in";
const COLLEGE_ROLL_NUMBER = "RA2211003010600";

// ──────────────────────────────────────────────
// Validation
// ──────────────────────────────────────────────
const EDGE_REGEX = /^([A-Z])->([A-Z])$/;

function validateEntry(raw) {
  if (typeof raw !== "string") return { valid: false, reason: "not a string" };
  const trimmed = raw.trim();
  if (trimmed.length === 0) return { valid: false, original: raw };
  const match = trimmed.match(EDGE_REGEX);
  if (!match) return { valid: false, original: raw };
  const [, parent, child] = match;
  if (parent === child) return { valid: false, original: raw }; // self-loop
  return { valid: true, parent, child, original: raw };
}

// ──────────────────────────────────────────────
// Union-Find (Disjoint Set) for grouping components
// ──────────────────────────────────────────────
class UnionFind {
  constructor() {
    this.parent = new Map();
    this.rank = new Map();
  }

  find(x) {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
      this.rank.set(x, 0);
    }
    if (this.parent.get(x) !== x) {
      this.parent.set(x, this.find(this.parent.get(x))); // path compression
    }
    return this.parent.get(x);
  }

  union(a, b) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return;
    // union by rank
    const rankA = this.rank.get(ra);
    const rankB = this.rank.get(rb);
    if (rankA < rankB) {
      this.parent.set(ra, rb);
    } else if (rankA > rankB) {
      this.parent.set(rb, ra);
    } else {
      this.parent.set(rb, ra);
      this.rank.set(ra, rankA + 1);
    }
  }
}

// ──────────────────────────────────────────────
// Main Processor
// ──────────────────────────────────────────────
function processData(data) {
  const invalidEntries = [];
  const duplicateEdgesSet = new Set();
  const seenEdges = new Set();
  const edges = []; // valid, deduplicated edges { parent, child }

  // ── Step 1: Validate & Deduplicate ──
  for (const entry of data) {
    const result = validateEntry(entry);
    if (!result.valid) {
      invalidEntries.push(typeof entry === "string" ? entry : String(entry));
      continue;
    }

    const edgeKey = `${result.parent}->${result.child}`;
    if (seenEdges.has(edgeKey)) {
      duplicateEdgesSet.add(edgeKey);
      continue;
    }
    seenEdges.add(edgeKey);
    edges.push({ parent: result.parent, child: result.child });
  }

  // ── Step 2: Multi-parent resolution (first parent wins) ──
  const childParentMap = new Map(); // child -> first parent
  const activeEdges = [];

  for (const edge of edges) {
    if (childParentMap.has(edge.child)) {
      // This child already has a parent; silently discard
      continue;
    }
    childParentMap.set(edge.child, edge.parent);
    activeEdges.push(edge);
  }

  // ── Step 3: Group nodes into connected components via Union-Find ──
  const uf = new UnionFind();
  const allNodes = new Set();

  for (const { parent, child } of activeEdges) {
    uf.union(parent, child);
    allNodes.add(parent);
    allNodes.add(child);
  }

  // Group edges by component
  const componentEdges = new Map(); // root -> edges[]
  const componentNodes = new Map(); // root -> Set<node>

  for (const node of allNodes) {
    const root = uf.find(node);
    if (!componentNodes.has(root)) componentNodes.set(root, new Set());
    componentNodes.get(root).add(node);
  }

  for (const edge of activeEdges) {
    const root = uf.find(edge.parent);
    if (!componentEdges.has(root)) componentEdges.set(root, []);
    componentEdges.get(root).push(edge);
  }

  // ── Step 4: Process each component ──
  const hierarchies = [];

  for (const [compRoot, nodes] of componentNodes.entries()) {
    const compEdgeList = componentEdges.get(compRoot) || [];

    // Build adjacency list
    const adj = new Map();
    const childrenSet = new Set();

    for (const node of nodes) {
      adj.set(node, []);
    }

    for (const { parent, child } of compEdgeList) {
      adj.get(parent).push(child);
      childrenSet.add(child);
    }

    // Find root: node that never appears as a child
    let root = null;
    for (const node of nodes) {
      if (!childrenSet.has(node)) {
        if (root === null || node < root) root = node;
      }
    }

    // If no root found (pure cycle), use lexicographically smallest
    if (root === null) {
      root = [...nodes].sort()[0];
    }

    // Cycle detection via DFS
    const hasCycle = detectCycle(adj, nodes);

    if (hasCycle) {
      hierarchies.push({ root, tree: {}, has_cycle: true });
    } else {
      // Build nested tree via DFS from root
      const tree = buildTree(root, adj);
      const depth = computeDepth(tree);
      hierarchies.push({ root, tree, depth });
    }
  }

  // Sort hierarchies: stable order by first appearance in input
  // (We'll sort by the order roots first appear in the original edges)
  const rootOrder = new Map();
  let orderIdx = 0;
  for (const { parent, child } of activeEdges) {
    const r = uf.find(parent);
    const actualRoot = hierarchies.find((h) => {
      // find the hierarchy whose component matches
      const compNodes = componentNodes.get(r);
      return compNodes && compNodes.has(h.root);
    });
    if (actualRoot && !rootOrder.has(actualRoot.root)) {
      rootOrder.set(actualRoot.root, orderIdx++);
    }
  }

  hierarchies.sort((a, b) => {
    const oa = rootOrder.has(a.root) ? rootOrder.get(a.root) : 9999;
    const ob = rootOrder.has(b.root) ? rootOrder.get(b.root) : 9999;
    return oa - ob;
  });

  // ── Step 5: Build Summary ──
  const validTrees = hierarchies.filter((h) => !h.has_cycle);
  const totalTrees = validTrees.length;
  const totalCycles = hierarchies.filter((h) => h.has_cycle).length;

  let largestTreeRoot = "";
  let maxDepth = 0;
  for (const tree of validTrees) {
    if (
      tree.depth > maxDepth ||
      (tree.depth === maxDepth && tree.root < largestTreeRoot)
    ) {
      maxDepth = tree.depth;
      largestTreeRoot = tree.root;
    }
  }

  return {
    user_id: USER_ID,
    email_id: EMAIL_ID,
    college_roll_number: COLLEGE_ROLL_NUMBER,
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: [...duplicateEdgesSet],
    summary: {
      total_trees: totalTrees,
      total_cycles: totalCycles,
      largest_tree_root: largestTreeRoot,
    },
  };
}

// ──────────────────────────────────────────────
// Graph Utilities
// ──────────────────────────────────────────────

/**
 * DFS-based cycle detection.
 * Uses 3-color marking: 0=white, 1=gray, 2=black
 */
function detectCycle(adj, nodes) {
  const color = new Map();
  for (const node of nodes) color.set(node, 0);

  function dfs(u) {
    color.set(u, 1); // gray - in progress
    for (const v of adj.get(u) || []) {
      if (color.get(v) === 1) return true; // back edge = cycle
      if (color.get(v) === 0 && dfs(v)) return true;
    }
    color.set(u, 2); // black - done
    return false;
  }

  for (const node of nodes) {
    if (color.get(node) === 0) {
      if (dfs(node)) return true;
    }
  }
  return false;
}

/**
 * Build nested tree object via DFS
 */
function buildTree(root, adj) {
  const result = {};
  const children = adj.get(root) || [];
  const childObj = {};
  for (const child of children) {
    const subtree = buildTree(child, adj);
    Object.assign(childObj, subtree);
  }
  result[root] = childObj;
  return result;
}

/**
 * Compute depth (number of nodes on longest root-to-leaf path)
 */
function computeDepth(tree) {
  function dfs(obj) {
    const keys = Object.keys(obj);
    if (keys.length === 0) return 0;
    let maxChildDepth = 0;
    for (const key of keys) {
      maxChildDepth = Math.max(maxChildDepth, dfs(obj[key]));
    }
    return 1 + maxChildDepth;
  }
  return dfs(tree);
}

module.exports = { processData };

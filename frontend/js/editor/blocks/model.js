/**
 * Block document model: the AST is the single source of truth for the block view.
 * Every node has an `id`; an index maps id -> { node, parent, key, index } so operations can
 * insert, move, replace and delete anywhere in the tree. Undo/redo keep JSON snapshots.
 */
import { newNodeId } from "../lang/parser.js";

export const TOP_LEVEL_TYPES = ["include", "define", "using", "func", "decl", "comment", "raw"];
export const NOT_IN_FUNCTIONS = ["include", "using", "func"];
export const EXPRESSION_TYPES = ["slot", "num", "str", "char", "bool", "var", "bin", "un", "incdec", "cast", "call", "mcall", "index", "ternary", "list", "prop"];

/** Child slots of each node type: lists of statements and expression fields. */
const STATEMENT_LISTS = {
  program: ["body"],
  func: ["body"],
  branch: ["body"],
  if: ["orelse"],
  while: ["body"],
  dowhile: ["body"],
  for: ["body"],
  foreach: ["body"],
  forrange: ["body"],
};

export const isExpression = (node) => EXPRESSION_TYPES.includes(node?.type);

/** Deep copy with fresh ids (used when duplicating or dropping palette templates). */
export function cloneWithIds(node) {
  if (Array.isArray(node)) return node.map(cloneWithIds);
  if (!node || typeof node !== "object") return node;
  const copy = {};
  Object.entries(node).forEach(([k, v]) => {
    copy[k] = k === "id" ? newNodeId() : cloneWithIds(v);
  });
  if (copy.type && !copy.id) copy.id = newNodeId();
  return copy;
}

/** Make sure every object with a type has an id (trees coming from storage or the server). */
export function ensureIds(node) {
  if (Array.isArray(node)) {
    node.forEach(ensureIds);
  } else if (node && typeof node === "object") {
    if (node.type && !node.id) node.id = newNodeId();
    Object.values(node).forEach(ensureIds);
  }
  return node;
}

export const slot = () => ({ type: "slot", id: newNodeId() });

export class BlockDocument {
  constructor(program) {
    this.program = ensureIds(program);
    this.undoStack = [];
    this.redoStack = [];
    this.listeners = new Set();
    this.reindex();
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(kind) {
    this.listeners.forEach((fn) => fn(kind));
  }

  reindex() {
    this.index = new Map();
    const visit = (node, parent, key, idx) => {
      if (Array.isArray(node)) {
        node.forEach((child, i) => visit(child, parent, key, i));
        return;
      }
      if (!node || typeof node !== "object" || !node.type) return;
      this.index.set(node.id, { node, parent, key, index: idx });
      Object.entries(node).forEach(([k, v]) => {
        if (k !== "id" && v && typeof v === "object") visit(v, node, k, null);
      });
    };
    visit(this.program, null, null, null);
  }

  get(id) {
    return this.index.get(id)?.node ?? null;
  }

  entry(id) {
    return this.index.get(id) ?? null;
  }

  /** Is `id` the node `ancestorId` or inside it? */
  isInside(id, ancestorId) {
    let current = this.index.get(id);
    while (current) {
      if (current.node.id === ancestorId) return true;
      current = current.parent ? this.index.get(current.parent.id) : null;
    }
    return false;
  }

  /** Function / loop context of a statement list owner (for drop validation and the tutor). */
  ancestors(id) {
    const list = [];
    let current = this.index.get(id);
    while (current?.parent) {
      list.push(current.parent);
      current = this.index.get(current.parent.id);
    }
    return list;
  }

  snapshot() {
    this.undoStack.push(JSON.stringify(this.program));
    if (this.undoStack.length > 100) this.undoStack.shift();
    this.redoStack = [];
  }

  /** Apply a change: snapshot (unless coalescing), mutate, reindex and notify. */
  change(mutator, { record = true, kind = "structure" } = {}) {
    if (record) this.snapshot();
    mutator(this.program);
    this.reindex();
    this.emit(kind);
  }

  replaceProgram(program, { record = true } = {}) {
    if (record) this.snapshot();
    this.program = ensureIds(program);
    this.reindex();
    this.emit("structure");
  }

  undo() {
    if (!this.undoStack.length) return false;
    this.redoStack.push(JSON.stringify(this.program));
    this.program = JSON.parse(this.undoStack.pop());
    this.reindex();
    this.emit("structure");
    return true;
  }

  redo() {
    if (!this.redoStack.length) return false;
    this.undoStack.push(JSON.stringify(this.program));
    this.program = JSON.parse(this.redoStack.pop());
    this.reindex();
    this.emit("structure");
    return true;
  }

  // ── statement lists ──
  list(ownerId, key) {
    const owner = this.get(ownerId);
    if (!owner) return null;
    if (owner[key] == null && key === "orelse") owner[key] = [];
    return Array.isArray(owner[key]) ? owner[key] : null;
  }

  /** Can a statement of this type live in this list? */
  canHold(ownerId, key, type) {
    const owner = this.get(ownerId);
    if (!owner) return false;
    // Python / JavaScript scripts: any statement can go at the top level (no main function)
    if (owner.type === "program") return this.dynamic ? !isExpressionType(type) : TOP_LEVEL_TYPES.includes(type);
    if (isExpressionType(type)) return false;
    return !NOT_IN_FUNCTIONS.includes(type) && type !== "define";
  }

  insertStatements(ownerId, key, index, nodes, opts) {
    this.change(() => {
      const list = this.list(ownerId, key);
      if (!list) return;
      list.splice(Math.max(0, Math.min(index, list.length)), 0, ...nodes);
    }, opts);
  }

  /** Move an existing statement to another list position. */
  moveStatement(id, ownerId, key, index) {
    const from = this.entry(id);
    if (!from || this.isInside(ownerId, id)) return false;
    this.change(() => {
      const source = from.parent[from.key];
      const target = this.list(ownerId, key);
      let at = index;
      if (source === target && from.index < index) at -= 1;
      source.splice(from.index, 1);
      target.splice(Math.max(0, Math.min(at, target.length)), 0, from.node);
    });
    return true;
  }

  // ── removal ──
  /** Detach a node: statements are spliced out, expressions leave an empty slot behind. */
  detach(id) {
    const e = this.entry(id);
    if (!e || !e.parent) return null;
    const container = e.parent[e.key];
    if (Array.isArray(container)) {
      if (isExpression(e.node)) container.splice(e.index, 1, slot());
      else container.splice(e.index, 1);
    } else if (isExpression(e.node)) {
      e.parent[e.key] = slot();
    } else {
      e.parent[e.key] = null;
    }
    return e.node;
  }

  remove(id) {
    if (!this.entry(id)?.parent) return;
    this.change(() => this.detach(id));
  }

  // ── expressions ──
  /** Put an expression in a slot (or replace the expression that was there). */
  setExpression(targetId, expr, { moveFrom = null } = {}) {
    const target = this.entry(targetId);
    if (!target || !target.parent) return false;
    if (moveFrom && (moveFrom === targetId || this.isInside(targetId, moveFrom))) return false;
    this.change(() => {
      const node = moveFrom ? this.detach(moveFrom) : expr;
      this.reindex();
      const fresh = this.entry(targetId);
      const container = fresh.parent[fresh.key];
      if (Array.isArray(container)) container[fresh.index] = node;
      else fresh.parent[fresh.key] = node;
    });
    return true;
  }

  setField(id, field, value, { record = true } = {}) {
    const node = this.get(id);
    if (!node || node[field] === value) return;
    this.change(() => {
      node[field] = value;
    }, { record, kind: "field" });
  }

  /** Coalesced text edits (typing): one undo step per focus session. */
  editField(id, field, value) {
    const node = this.get(id);
    if (!node) return;
    node[field] = value;
    this.emit("field");
  }
}

function isExpressionType(type) {
  return EXPRESSION_TYPES.includes(type);
}

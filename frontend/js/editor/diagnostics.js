/** Human messages for compiler diagnostics and runtime errors (codes come from the engine). */
import { t } from "../i18n/index.js";

function translate(namespace, code, params) {
  const key = `${namespace}.${code}`;
  const text = t(key, params ?? {});
  return text === key ? code : text;
}

export function describeDiagnostic(d) {
  return translate("diag", d.code, d.params);
}

export function describeRuntime(error) {
  return translate("runtime", error.code, error.params);
}

/** Key of the MichiCode explanation for a node (block). */
export function explanationKey(node) {
  switch (node.type) {
    case "decl":
      if (node.array) return "declArray";
      if (String(node.vtype).includes("vector")) return "declVector";
      return node.const ? "declConst" : "decl";
    case "func":
      return node.name === "main" ? "funcMain" : "func";
    case "bin":
      if (node.op === "/") return "binDiv";
      if (node.op === "%") return "binMod";
      return "bin";
    case "branch":
      return "if";
    default:
      return node.type;
  }
}

export function explainNode(node) {
  const key = `explain.${explanationKey(node)}`;
  const text = t(key);
  return text === key ? "" : text;
}

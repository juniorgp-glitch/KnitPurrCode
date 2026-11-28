// Prints the AST the browser parser builds for each file given (JSON, without node ids).
// Used by tests/backend/test_parser_parity.py to check both parsers agree.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const { parseProgram } = await import(pathToFileURL(resolve(here, "../../frontend/js/editor/lang/parser.js")).href);
const { generate } = await import(pathToFileURL(resolve(here, "../../frontend/js/editor/lang/codegen.js")).href);

const out = {};
for (const file of process.argv.slice(2)) {
  const source = readFileSync(file, "utf8");
  try {
    const ast = parseProgram(source, { withIds: false });
    out[file] = { ast, regenerated: generate(ast).code };
  } catch (error) {
    out[file] = { error: { code: error.code, line: error.line, col: error.col } };
  }
}
process.stdout.write(JSON.stringify(out));

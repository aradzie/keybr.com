import { createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { threadId } from "node:worker_threads";
import ts from "typescript";

/**
 * @param {string} fileName
 * @return {boolean}
 */
export function isTs(fileName) {
  return fileName.endsWith(".ts");
}

/**
 * @param {string} fileName
 * @return {boolean}
 */
export function isTsx(fileName) {
  return fileName.endsWith(".tsx");
}

/**
 * @param {string} source
 * @param {string} fileName
 * @return {Promise<string>}
 */
export async function transpile(source, fileName) {
  const options = getTranspileOptions(fileName);
  const slug = fileName.replace(/[./\\:]/g, "_");
  const hash = createHash("md5")
    .update(fileName)
    .update(source)
    .update(JSON.stringify(options))
    .update(ts.version)
    .digest("hex");
  const cachedFilename = join(tmpdir(), `tsl`, `${slug}_${hash}.js`);
  try {
    return await readFile(cachedFilename, "utf-8");
  } catch (err) {
    if (err.code !== "ENOENT") {
      throw err;
    }
  }
  const { outputText, diagnostics } = ts.transpileModule(source, options);
  if (diagnostics.length > 0) {
    for (const diagnostic of diagnostics) {
      console.error(diagnostic);
    }
    throw new Error(`Error transpiling file [${fileName}]`);
  }
  await writeCache(cachedFilename, outputText);
  return outputText;
}

/**
 * @param {string} cachedFilename
 * @param {string} outputText
 * @return {Promise<void>}
 */
async function writeCache(cachedFilename, outputText) {
  await mkdir(dirname(cachedFilename), { recursive: true });
  // Tests run in parallel, so other processes may be caching the same file.
  const tempFilename = `${cachedFilename}.${process.pid}.${threadId}.tmp`;
  try {
    await writeFile(tempFilename, outputText, "utf-8");
    await rename(tempFilename, cachedFilename);
  } catch (err) {
    await rm(tempFilename, { force: true });
    // Windows refuses to replace a file which another process has open.
    // It has the same content, so there is nothing left to do.
    if (!["EPERM", "EACCES", "EBUSY"].includes(err.code)) {
      throw err;
    }
  }
}

/**
 * @param {string} fileName
 * @return {ts.TranspileOptions}
 */
function getTranspileOptions(fileName) {
  const compilerOptions = {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    importHelpers: true,
    experimentalDecorators: true,
    emitDecoratorMetadata: true,
    inlineSourceMap: true,
    inlineSources: true,
  };
  if (isTsx(fileName)) {
    compilerOptions.jsx = ts.JsxEmit.ReactJSX;
  }
  return {
    fileName,
    compilerOptions,
  };
}

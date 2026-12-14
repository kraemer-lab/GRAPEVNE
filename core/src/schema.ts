import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { Ajv2020 } from "ajv/dist/2020.js";
import type { ErrorObject } from "ajv";

import { SchemaValidationError } from "./errors.js";

export const SCHEMA_VERSION = 2;

const SCHEMA_FILES = {
  module: "module.schema.json",
  scene: "scene.schema.json",
  repo: "repo.schema.json",
  lock: "lock.schema.json",
} as const;

export type SchemaName = keyof typeof SCHEMA_FILES;

export function schemaDir(): string {
  const override = process.env.GRAPEVNE_SCHEMA_DIR;
  if (override) return override;
  const packaged = fileURLToPath(new URL("../schema/", import.meta.url));
  if (existsSync(join(packaged, SCHEMA_FILES.scene))) return packaged;
  return fileURLToPath(new URL("../../schema/", import.meta.url));
}

const schemaCache = new Map<SchemaName, object>();

export function loadSchema(name: SchemaName): object {
  const cached = schemaCache.get(name);
  if (cached) return cached;

  const path = join(schemaDir(), SCHEMA_FILES[name]);
  try {
    const schema = JSON.parse(readFileSync(path, "utf8")) as object;
    schemaCache.set(name, schema);
    return schema;
  } catch (error) {
    throw new SchemaValidationError(`Unable to load schema: ${path}`, { detail: String(error) });
  }
}

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validators = new Map<SchemaName, ReturnType<typeof ajv.compile>>();

function validator(name: SchemaName) {
  const cached = validators.get(name);
  if (cached) return cached;
  const compiled = ajv.compile(loadSchema(name));
  validators.set(name, compiled);
  return compiled;
}

function formatError(error: ErrorObject): string {
  const path = error.instancePath || "$";
  return `${path}: ${error.message ?? "invalid"}`;
}

export function validateDocument(document: unknown, name: SchemaName, source?: string): void {
  const validate = validator(name);
  if (validate(document)) return;

  const errors = (validate.errors ?? []).map(formatError);
  const prefix = source ? `${source}: ` : "";
  throw new SchemaValidationError(`${prefix}${errors.length} schema validation error(s)`, {
    detail: errors,
  });
}

const documentValidators = new Map<string, ReturnType<typeof ajv.compile>>();

export function validateAgainstSchema(
  document: unknown,
  schema: object,
  source?: string,
): void {
  const key = JSON.stringify(schema);
  let validate = documentValidators.get(key);
  if (!validate) {
    validate = ajv.compile(schema);
    documentValidators.set(key, validate);
  }
  if (validate(document)) return;

  const errors = (validate.errors ?? []).map(formatError);
  const prefix = source ? `${source}: ` : "";
  throw new SchemaValidationError(`${prefix}${errors.length} schema validation error(s)`, {
    detail: errors,
  });
}

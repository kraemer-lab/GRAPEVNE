export class GrapevneError extends Error {
  readonly code: string;
  readonly exitCode: number;
  readonly detail: unknown;

  constructor(message: string, options: { code?: string; exitCode?: number; detail?: unknown } = {}) {
    super(message);
    this.name = new.target.name;
    this.code = options.code ?? "GRAPEVNE_ERROR";
    this.exitCode = options.exitCode ?? 3;
    this.detail = options.detail;
  }
}

export class SchemaValidationError extends GrapevneError {
  constructor(message: string, options: { detail?: unknown } = {}) {
    super(message, { code: "SCHEMA_INVALID", exitCode: 2, detail: options.detail });
  }
}

export class NotFoundError extends GrapevneError {
  constructor(message: string) {
    super(message, { code: "MODULE_NOT_FOUND", exitCode: 2 });
  }
}

export class UnsupportedFeature extends GrapevneError {
  constructor(message: string) {
    super(message, { code: "UNSUPPORTED_FEATURE", exitCode: 4 });
  }
}

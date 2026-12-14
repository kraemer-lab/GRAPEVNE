export type ParameterType = Record<string, unknown>;

export type ModulePort = {
  ref: string;
  label: string;
  optional?: boolean;
  multiple?: boolean;
  description?: string;
  mapping?: {
    node?: string;
    module?: string;
    port?: string;
  };
};

export type ModuleOutput = {
  ref: string;
  namespace: string;
  label?: string;
  mapping?: {
    node?: string;
  };
};

export type ModuleSource = {
  type: 'local' | 'github';
  repo: string;
  manifest_version: number;
  path: string;
  ref: {
    kind: 'branch' | 'tag' | 'commit';
    value: string;
  };
};

export type ModuleRepository = {
  type: 'local' | 'github';
  listing_type: string;
  url: string;
};

// v2 module descriptor plus presentation metadata. `config.config` contains
// module parameter values only; ports and outputs are first-class fields.
export type ModuleType = {
  name: string;
  title?: string;
  type: string;
  org?: string;
  version?: string;
  description?: string;
  docstring?: string | null;
  source?: ModuleSource;
  repo?: ModuleRepository;
  ports?: ModulePort[];
  outputs?: ModuleOutput[];
  composite?: boolean;
  scene?: string;
  params_schema?: Record<string, unknown>;
  config: {
    snakefile?: string | Record<string, unknown>;
    docstring?: string | null;
    config: ParameterType;
  };
};

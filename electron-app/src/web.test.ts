import axios from 'axios';
import path from 'path';

import { GetLocalModules, GetRemoteModulesGithubV2 } from './web';

test('GetLocalModules loads a v2 repository', () => {
  const root = path.join(__dirname, '..', '..', 'examples', 'v2-repo');
  const modules = GetLocalModules(root);
  expect(modules.map((module) => module.name).sort()).toEqual(['copy_run', 'pipeline', 'touch']);
  const copyRun = modules.find((module) => module.name === 'copy_run') as Record<string, unknown>;
  expect(copyRun.source).toMatchObject({
    type: 'local',
    manifest_version: 2,
    path: 'modules/Tutorial/copy_run',
  });
  expect(Array.isArray(copyRun.ports)).toBe(true);
});

test('GetLocalModules ignores a non-v2 repository', () => {
  const root = path.join(__dirname, 'tests', 'test_files');
  expect(GetLocalModules(root)).toEqual([]);
});

test('GetRemoteModulesGithubV2 loads a v2 repository', async () => {
  const base = 'https://raw.githubusercontent.com/kraemer-lab/grapevne-modules/main';
  const responses: Record<string, string> = {
    [`${base}/grapevne.repo.yaml`]: `schema_version: 2
name: grapevne-modules
title: GRAPEVNE v2 modules
modules:
  - path: modules/Tutorial/copy_run
    version: 1.0.0
`,
    [`${base}/modules/Tutorial/copy_run/module.yaml`]: `schema_version: 2
kind: module
name: copy_run
title: Copy run
version: 1.0.0
ports:
  - ref: in
    label: Input
outputs:
  - ref: out
    namespace: out
params:
  defaults: config/config.yaml
entrypoint: workflow/Snakefile
`,
    [`${base}/modules/Tutorial/copy_run/config/config.yaml`]: `input: results/in/data.csv
output: results/out/data.csv
`,
  };
  const spy = jest.spyOn(axios, 'get').mockImplementation((async (url: string) => {
    if (!responses[url]) throw new Error(`unexpected URL: ${url}`);
    return { data: responses[url] };
  }) as never);

  try {
    const modules = await GetRemoteModulesGithubV2('kraemer-lab/grapevne-modules');
    expect(modules).toHaveLength(1);
    expect(modules?.[0]).toMatchObject({
      name: 'copy_run',
      type: 'module',
      source: {
        type: 'github',
        repo: 'kraemer-lab/grapevne-modules',
        path: 'modules/Tutorial/copy_run',
      },
      config: {
        config: {
          input: 'results/in/data.csv',
          output: 'results/out/data.csv',
        },
      },
    });
  } finally {
    spy.mockRestore();
  }
});

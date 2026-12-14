import * as fs from 'fs';
import * as path from 'path';
import { Build, LoadModule } from './newmodule';
import {
  INewModuleStateConfig,
  INewModuleStateConfigFile,
  INewModuleStateConfigInputFilesRow,
  INewModuleStateConfigOutputFilesRow,
} from './types';

// Resource folder (electron || test) environment
const resource_path = process.resourcesPath || 'resources';

test('Build', async () => {
  // Create a new module
  const test_folder = path.join('src', 'tests');
  const test_files_folder = path.join(test_folder, 'test_files');
  // Check that tests folder exists (contains test files)
  expect(fs.existsSync(test_folder)).toBe(true);
  // Create a test repo folder
  const repo_folder = path.join(test_folder, 'test-repo');
  if (fs.existsSync(repo_folder)) fs.rmSync(repo_folder, { recursive: true, force: true });
  fs.mkdirSync(path.join(repo_folder, 'modules'), { recursive: true });
  fs.writeFileSync(
    path.join(repo_folder, 'grapevne.repo.yaml'),
    `schema_version: 2
name: test-repo
title: Test repository
modules: []
`,
  );
  expect(fs.existsSync(path.join(repo_folder, 'modules'))).toBe(true);
  // New module configuration
  const moduleConfig: INewModuleStateConfig = {
    name: 'test_name',
    foldername: 'test_module',
    repo: repo_folder, // Destination folder for the new module
    project: 'test_project',
    docstring: 'test_docstring',
    ports: ['test_port1', 'test_port2'], // type: 'module' ('source' if no input ports)
    params: 'test_param: test_value',
    input_files: [
      {
        id: 0,
        port: 'test_port1',
        label: 'in1_label',
        filename: 'in1_filename',
      },
      {
        id: 0,
        port: 'test_port2',
        label: 'in2_label',
        filename: 'in2_filename',
      },
    ] as INewModuleStateConfigInputFilesRow[],
    output_files: [
      {
        id: 0,
        label: 'out_label',
        filename: 'out_filename',
      },
    ] as INewModuleStateConfigOutputFilesRow[],
    env: 'test_env',
    scripts: [
      {
        id: 'id0',
        label: 'script_label',
        filename: path.join(test_files_folder, 'test_script_file'), // Local file
        isfolder: false,
      },
    ] as INewModuleStateConfigFile[],
    resources: [
      {
        id: 'id0',
        label: 'resource_label',
        filename: path.join(test_files_folder, 'test_resource_file'), // Local file
        isfolder: false,
      },
    ] as INewModuleStateConfigFile[],
    command_directive: 'test_directive',
    command: 'test_command',
  };
  // New module build settings
  const moduleBuildSettings = {
    overwrite_existing_module_folder: true,
    as_zip: false,
  };
  // Create the new module
  await Build({ config: moduleConfig, build_settings: moduleBuildSettings });
  // Check that the module was created
  const module_folder = path.join(
    repo_folder,
    'modules',
    moduleConfig.project,
    moduleConfig.foldername,
  );
  expect(fs.existsSync(module_folder)).toBe(true);
  const checkFile = (filename: string, expected_contents: string) => {
    expect(fs.existsSync(filename)).toBe(true);
    const contents = fs.readFileSync(filename, 'utf8');
    expect(contents.trim()).toBe(expected_contents.trim());
  };
  checkFile(
    path.join(module_folder, 'config', 'config.yaml'),
    `test_param: test_value
`,
  );
  checkFile(
    path.join(module_folder, 'resources', 'test_resource_file'),
    `test_resource_file_contents`,
  );
  checkFile(path.join(module_folder, 'workflow', 'envs', 'env.yaml'), `test_env`);
  checkFile(
    path.join(module_folder, 'workflow', 'scripts', 'test_script_file'),
    `test_script_file_contents`,
  );

  const module_yaml = fs.readFileSync(path.join(module_folder, 'module.yaml'), 'utf8');
  expect(module_yaml).toContain('schema_version: 2');
  const manifest = fs.readFileSync(path.join(repo_folder, 'grapevne.repo.yaml'), 'utf8');
  expect(manifest).toContain('path: modules/test_project/test_module');

  const snakefile = fs.readFileSync(path.join(module_folder, 'workflow', 'Snakefile'), 'utf8');
  expect(snakefile).toContain('from grapevne_helper import Grapevne');
  expect(snakefile).toContain('gv.input("test_port1", "in1_filename")');
  expect(snakefile).toContain('gv.output("out", "out_filename")');
  expect(snakefile).toContain('gv.param("test_param")');
  expect(snakefile).toContain('conda:');
  expect(snakefile).toContain('"envs/env.yaml"');
  expect(snakefile).toContain('test_command');
  // Remove the new module
  fs.rmSync(repo_folder, { recursive: true, force: true });
});

test('LoadModule restores a v2 module for editing', async () => {
  const folder = path.resolve(
    __dirname,
    '..',
    '..',
    'examples',
    'v2-repo',
    'modules',
    'Tutorial',
    'copy_run',
  );
  const result = (await LoadModule({} as never, { data: { folder } })) as {
    returncode: number;
    body: Record<string, any>;
  };
  expect(result.returncode).toEqual(0);
  const config = result.body.config as Record<string, any>;
  expect(config.name).toEqual('copy_run');
  expect(config.project).toEqual('Tutorial');
  expect(config.ports).toEqual(['in']);
  expect(config.input_files[0]).toMatchObject({ port: 'in', filename: 'data.csv' });
  expect(config.output_files[0]).toMatchObject({ filename: 'data.csv' });
  expect(config.command_directive).toEqual('shell');
  expect(config.command).toContain('cp {input} {output}');
  expect(config.params).toContain('input:');
  expect(config.env).toContain('dependencies');
});

test('CondaSearch', async () => {
  //await CondaSearch({} as Event, {} as Query);
});

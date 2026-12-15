import JSZip from 'jszip';
import { By, until } from 'selenium-webdriver';

import * as fs from 'fs';
import * as path from 'path';

import * as webdriver from 'selenium-webdriver';
import * as chrome from 'selenium-webdriver/chrome';

import { RedirectConsoleLog } from './utils';

const ONE_MINUTE = 60 * 1000;

const remoteSource = (module: string) => ({
  type: 'github',
  repo: 'kraemer-lab/grapevne-modules',
  manifest_version: 2,
  path: `modules/Tutorial/${module}`,
  ref: { kind: 'commit', value: '750a28facc66c485b125cbbc8bff711cbb845133' },
});

const localSource = (module: string) => ({
  type: 'local',
  repo: 'test-repo',
  manifest_version: 2,
  path: `modules/Tutorial/${module}`,
  ref: { kind: 'branch', value: 'main' },
});

const localRepoPath = () =>
  path.join(
    process.env.GRAPEVNE_REPO_ROOT ?? path.resolve(__dirname, '..', '..'),
    'examples',
    'v2-repo',
  );

/*
 * Minimal packaged-app smoke test for the v2-only application.
 * The older modules.test.ts suite targets the removed v1 module layout.
 */
describe('v2 smoke', () => {
  let driver: webdriver.ThenableWebDriver;
  jest.retryTimes(3);

  beforeAll(async () => {
    const options = new chrome.Options();
    options.debuggerAddress('localhost:9515');
    driver = new webdriver.Builder().forBrowser('chrome', '156').setChromeOptions(options).build();
    await driver.manage().setTimeouts({
      implicit: 0,
      pageLoad: ONE_MINUTE,
      script: 5 * ONE_MINUTE,
    });
    await RedirectConsoleLog(driver);
  }, ONE_MINUTE);

  afterAll(async () => {
    try {
      await Promise.race([
        (async () => {
          await driver.close();
          await driver.quit();
        })(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('quit timeout')), 5000)),
      ]);
    } catch (err) {
      console.error('Error closing driver:', err);
    }
  });

  test(
    'loads the default remote v2 module repository',
    async () => {
      await driver.findElement(By.xpath('//div[@id="btnSidenavBuilder"]')).click();
      await driver.wait(until.elementLocated(By.id('modulelist-touch')), ONE_MINUTE);
      expect(await driver.findElement(By.id('modulelist-copy_run'))).toBeDefined();
      expect(await driver.findElement(By.id('modulelist-pipeline'))).toBeDefined();
    },
    ONE_MINUTE,
  );

  test(
    'resolves a remote module source to a commit',
    async () => {
      const source = remoteSource('touch');
      const result = (await driver.executeScript(
        'return window.builderAPI.ResolveModuleSource(arguments[0]).then((r) => ({ returncode: r.returncode, body: r.body }));',
        {
          query: 'builder/resolve-module-source',
          data: { source, target: source.ref },
        },
      )) as { returncode: number; body?: { commit?: string; ref?: { kind?: string } } };
      expect(result.returncode).toEqual(0);
      expect(result.body?.commit).toEqual(source.ref.value);
      expect(result.body?.ref?.kind).toEqual('commit');
    },
    ONE_MINUTE,
  );

  test(
    'persists repository settings through the packaged store',
    async () => {
      const saved = (await driver.executeScript(
        `const repoPath = arguments[0];
         return (async () => {
           const api = window.settingsAPI;
           const original = await api.StoreReadConfig();
           const config = original && typeof original === 'object' ? original : {};
           const repositories = Array.isArray(config.repositories) ? config.repositories : [];
           const local = {
             active: true,
             type: 'local',
             label: 'Smoke local',
             listing_type: 'DirectoryListing',
             repo: repoPath,
           };
           await api.StoreWriteConfig({
             ...config,
             repositories: [
               ...repositories.filter((repository) => repository.label !== 'Smoke local'),
               local,
             ],
           });
           const saved = await api.StoreReadConfig();
           await api.StoreWriteConfig(config);
           return saved;
         })();`,
        localRepoPath(),
      )) as { repositories?: { label?: string; repo?: string }[] };
      expect(saved.repositories?.some((repository) => repository.label === 'Smoke local')).toBe(
        true,
      );
    },
    ONE_MINUTE,
  );

  test(
    'builds a v2 source workflow through packaged IPC',
    async () => {
      const scene = {
        schema_version: 2,
        nodes: [
          {
            id: 'touch',
            type: 'source',
            name: 'Touch',
            source: remoteSource('touch'),
            config: {},
          },
        ],
        edges: [],
        groups: [],
      };
      const query = {
        query: 'builder/build-as-workflow',
        data: {
          format: 'Snakefile',
          content: scene,
          localRepositories: [],
          targets: ['touch'],
          args: '',
          backend: 'builtin',
          conda_backend: 'builtin',
          environment_variables: '',
          package_modules: false,
          workflow_alerts: {},
        },
      };
      const result = (await driver.executeScript(
        'return window.builderAPI.BuildAsWorkflow(arguments[0]).then((r) => ({ returncode: r.returncode }));',
        query,
      )) as { returncode: number };
      expect(result.returncode).toEqual(0);
    },
    ONE_MINUTE,
  );

  test(
    'returns a runnable workflow archive',
    async () => {
      const scene = {
        schema_version: 2,
        'x-title': 'Smoke workflow',
        nodes: [
          {
            id: 'touch',
            type: 'source',
            name: 'Touch',
            source: remoteSource('touch'),
            config: {},
          },
        ],
        edges: [],
        groups: [],
      };
      const result = (await driver.executeScript(
        'return window.builderAPI.BuildAsWorkflow(arguments[0]).then((r) => ({ returncode: r.returncode, zip: r.zip, body: r.body }));',
        {
          query: 'builder/build-as-workflow',
          data: {
            format: 'Snakefile',
            content: scene,
            localRepositories: [],
            targets: ['touch'],
            args: '',
            backend: 'builtin',
            conda_backend: 'builtin',
            environment_variables: '',
            package_modules: true,
            workflow_alerts: {},
          },
        },
      )) as { returncode: number; zip?: string; body?: { filename?: string } };
      expect(result.returncode).toEqual(0);
      expect(result.body?.filename).toEqual('gvne-smoke-workflow.zip');
      const archive = await JSZip.loadAsync(Buffer.from(String(result.zip), 'base64'));
      for (const file of [
        'README.md',
        'run.sh',
        'run.ps1',
        'run.cmd',
        'environment.yaml',
        'grapevne.json',
        'scene.json',
        'grapevne.lock.json',
        'workflow/Snakefile',
        'workflow/grapevne_helper.py',
      ]) {
        expect(archive.file(file)).toBeTruthy();
      }
      expect(archive.file('workflow/gvne_helper.py')).toBeNull();
    },
    ONE_MINUTE,
  );

  test(
    'builds a local v2 workflow through packaged IPC',
    async () => {
      const scene = {
        schema_version: 2,
        nodes: [
          {
            id: 'touch',
            type: 'source',
            name: 'Touch',
            source: localSource('touch'),
            config: {},
          },
          {
            id: 'copy_run',
            type: 'module',
            name: 'Copy run',
            source: localSource('copy_run'),
            config: {},
          },
        ],
        edges: [
          {
            id: 'e0',
            source: 'touch',
            target: 'copy_run',
            sourceHandle: 'Out',
            targetHandle: 'in',
          },
        ],
        groups: [],
      };
      const result = (await driver.executeScript(
        'return window.builderAPI.BuildAsWorkflow(arguments[0]).then((r) => ({ returncode: r.returncode, data: r.data }));',
        {
          query: 'builder/build-as-workflow',
          data: {
            format: 'Snakefile',
            content: scene,
            localRepositories: [localRepoPath()],
            targets: ['copy_run'],
            args: '',
            backend: 'builtin',
            conda_backend: 'builtin',
            environment_variables: '',
            package_modules: false,
            workflow_alerts: {},
          },
        },
      )) as { returncode: number; data?: Record<string, unknown> };
      if (result.returncode !== 0) console.error('local build failure', JSON.stringify(result));
      expect(result.returncode).toEqual(0);
    },
    ONE_MINUTE,
  );

  test(
    'builds a mixed local and remote v2 workflow through packaged IPC',
    async () => {
      const scene = {
        schema_version: 2,
        nodes: [
          {
            id: 'touch',
            type: 'source',
            name: 'Touch',
            source: remoteSource('touch'),
            config: {},
          },
          {
            id: 'copy_run',
            type: 'module',
            name: 'Copy run',
            source: localSource('copy_run'),
            config: {},
          },
        ],
        edges: [
          {
            id: 'e0',
            source: 'touch',
            target: 'copy_run',
            sourceHandle: 'Out',
            targetHandle: 'in',
          },
        ],
        groups: [],
      };
      const result = (await driver.executeScript(
        'return window.builderAPI.BuildAsWorkflow(arguments[0]).then((r) => ({ returncode: r.returncode, data: r.data }));',
        {
          query: 'builder/build-as-workflow',
          data: {
            format: 'Snakefile',
            content: scene,
            localRepositories: [localRepoPath()],
            targets: ['copy_run'],
            args: '',
            backend: 'builtin',
            conda_backend: 'builtin',
            environment_variables: '',
            package_modules: false,
            workflow_alerts: {},
          },
        },
      )) as { returncode: number; data?: Record<string, unknown> };
      if (result.returncode !== 0) console.error('mixed build failure', JSON.stringify(result));
      expect(result.returncode).toEqual(0);
    },
    ONE_MINUTE,
  );

  test(
    'rejects publishing a workflow with a local module',
    async () => {
      const scene = {
        schema_version: 2,
        nodes: [
          {
            id: 'touch',
            type: 'source',
            name: 'Touch',
            source: localSource('touch'),
            config: {},
          },
        ],
        edges: [],
        groups: [],
      };
      const result = (await driver.executeScript(
        'return window.builderAPI.BuildAsWorkflow(arguments[0]).then((r) => ({ returncode: r.returncode, data: r.data }));',
        {
          query: 'builder/build-as-workflow',
          data: {
            format: 'Snakefile',
            content: scene,
            localRepositories: [],
            publish: true,
            targets: ['touch'],
            args: '',
            backend: 'builtin',
            conda_backend: 'builtin',
            environment_variables: '',
            package_modules: true,
            workflow_alerts: {},
          },
        },
      )) as { returncode: number; data?: Record<string, unknown> };
      expect(result.returncode).toEqual(1);
      expect(String(result.data?.stderr ?? '')).toContain(
        'Published workflows require online modules',
      );
    },
    ONE_MINUTE,
  );

  test(
    'publishes a remote v2 workflow through packaged IPC',
    async () => {
      const scene = {
        schema_version: 2,
        nodes: [
          {
            id: 'touch',
            type: 'source',
            name: 'Touch',
            source: remoteSource('touch'),
            config: {},
          },
          {
            id: 'copy_run',
            type: 'module',
            name: 'Copy run',
            source: remoteSource('copy_run'),
            config: {},
          },
        ],
        edges: [
          {
            id: 'e0',
            source: 'touch',
            target: 'copy_run',
            sourceHandle: 'Out',
            targetHandle: 'in',
          },
        ],
        groups: [],
      };
      const result = (await driver.executeScript(
        'return window.builderAPI.BuildAsWorkflow(arguments[0]).then((r) => ({ returncode: r.returncode, data: r.data }));',
        {
          query: 'builder/build-as-workflow',
          data: {
            format: 'Snakefile',
            content: scene,
            localRepositories: [],
            publish: true,
            targets: ['copy_run'],
            args: '',
            backend: 'builtin',
            conda_backend: 'builtin',
            environment_variables: '',
            package_modules: true,
            workflow_alerts: {},
          },
        },
      )) as { returncode: number; data?: Record<string, unknown> };
      if (result.returncode !== 0) console.error('publish failure', JSON.stringify(result));
      expect(result.returncode).toEqual(0);
    },
    ONE_MINUTE,
  );

  test(
    'builds and runs a multi-module v2 workflow',
    async () => {
      const scene = {
        schema_version: 2,
        nodes: [
          {
            id: 'touch',
            type: 'source',
            name: 'Touch',
            source: remoteSource('touch'),
            config: {},
          },
          {
            id: 'copy_run',
            type: 'module',
            name: 'Copy run',
            source: remoteSource('copy_run'),
            config: {},
          },
        ],
        edges: [
          {
            id: 'e0',
            source: 'touch',
            target: 'copy_run',
            sourceHandle: 'Out',
            targetHandle: 'in',
          },
        ],
        groups: [],
      };
      const query = {
        query: 'builder/build-and-run',
        data: {
          format: 'Snakefile',
          content: scene,
          localRepositories: [],
          targets: ['copy_run'],
          args: '--cores 1 --use-conda',
          backend: 'builtin',
          conda_backend: 'builtin',
          environment_variables: '',
          package_modules: false,
          workflow_alerts: {},
        },
      };
      const result = (await driver.executeScript(
        'return window.builderAPI.BuildAndRun(arguments[0]).then((r) => ({ returncode: r.returncode, body: r.body, data: r.data }));',
        query,
      )) as { returncode: number; body: { workdir?: string }; data?: Record<string, unknown> };
      if (result.returncode !== 0) {
        const logs = (await driver.executeScript('return document.body.innerText')) as string;
        console.error('BuildAndRun failure', JSON.stringify(result));
        console.error('BuildAndRun logs', logs.slice(-4000));
      }
      expect(result.returncode).toEqual(0);
      expect(result.body.workdir).toBeTruthy();
      expect(
        fs.existsSync(path.join(result.body.workdir as string, 'results/copy_run/data.csv')),
      ).toBe(true);
    },
    5 * ONE_MINUTE,
  );

  test(
    'reports the prepared workflow runtime',
    async () => {
      const result = (await driver.executeScript(
        'return window.runtimeAPI.Status().then((r) => ({ returncode: r.returncode, body: r.body }));',
      )) as { returncode: number; body: { ready: boolean; version?: string } };
      expect(result.returncode).toEqual(0);
      expect(result.body.ready).toBe(true);
      expect(String(result.body.version)).toMatch(/^9\./);
    },
    ONE_MINUTE,
  );

  test(
    'loads a v2 composite module scene from a local repository',
    async () => {
      const repoRoot = process.env.GRAPEVNE_REPO_ROOT ?? path.resolve(__dirname, '..', '..');
      const repoPath = path.join(repoRoot, 'examples', 'v2-repo');
      const source = {
        type: 'local',
        repo: 'test-repo',
        manifest_version: 2,
        path: 'modules/Tutorial/pipeline',
        ref: { kind: 'branch', value: 'main' },
      };
      const result = (await driver.executeScript(
        'return window.builderAPI.GetModuleScene(arguments[0]).then((r) => ({ returncode: r.returncode, body: r.body }));',
        { query: 'builder/get-module-scene', data: { source, repoRoot: repoPath } },
      )) as { returncode: number; body: Record<string, any> };
      expect(result.returncode).toEqual(0);
      expect(result.body.scene.schema_version).toEqual(2);
      expect(result.body.module.scene).toEqual('scene.json');
      expect(result.body.scene.nodes).toHaveLength(1);
    },
    ONE_MINUTE,
  );

  test(
    'shows the prepared runtime in settings',
    async () => {
      await driver.findElement(By.id('btnSidenavSettings')).click();
      await driver.findElement(By.id('settings-tab-execution')).click();
      const prepare = await driver.wait(
        until.elementLocated(By.id('btnRuntimePrepare')),
        ONE_MINUTE,
      );
      expect((await prepare.getText()).toLowerCase()).toContain('verify runtime');
      await driver.wait(
        async () => (await driver.getPageSource()).includes('Ready (9.'),
        ONE_MINUTE,
      );
    },
    ONE_MINUTE,
  );

  test(
    'saves and reloads a v2 scene',
    async () => {
      const downloads = path.join(__dirname, 'downloads');
      fs.mkdirSync(downloads, { recursive: true });
      const scene_path = path.join(downloads, 'scene.json');
      if (fs.existsSync(scene_path)) fs.rmSync(scene_path);

      const scene = {
        schema_version: 2,
        nodes: [
          {
            id: 'n0',
            type: 'source',
            name: 'Touch',
            source: remoteSource('touch'),
            config: {},
            position: { x: 0, y: 0 },
          },
        ],
        edges: [],
        groups: [],
      };
      const scene_text = JSON.stringify(scene);

      const installFileInputOverride = async () =>
        driver.executeScript(
          `
          window.__gvneSceneText = arguments[0];
          window.__gvneOrigFileClick = HTMLInputElement.prototype.click;
          HTMLInputElement.prototype.click = function() {
            if (this.type === 'file') {
              window.__gvneFileInput = this;
              return;
            }
            return window.__gvneOrigFileClick.call(this);
          };
        `,
          scene_text,
        );

      const clickSceneMenuItem = async (id: string) => {
        await driver.executeScript("document.getElementById('btnGraphDropdown').click()");
        await driver.wait(until.elementLocated(By.id(id)), ONE_MINUTE);
        await driver.executeScript(`document.getElementById('${id}').click()`);
      };

      const dispatchFile = async () =>
        driver.executeScript(`
          const input = window.__gvneFileInput;
          const file = new File([window.__gvneSceneText], 'scene.json', { type: 'application/json' });
          input.onchange({ target: { files: [file] } });
          HTMLInputElement.prototype.click = window.__gvneOrigFileClick;
        `);

      const hasNode = async () =>
        (await driver.executeScript(
          'return !!document.querySelector(\'.react-flow__node[data-id="n0"]\')',
        )) as boolean;
      const waitForNode = async (present: boolean) => {
        await driver.wait(async () => (await hasNode()) === present, ONE_MINUTE);
      };

      await driver.findElement(By.xpath('//div[@id="btnSidenavBuilder"]')).click();

      // Load an initial v2 scene so the round-trip test does not depend on
      // Selenium HTML5 drag/drop behaviour.
      await installFileInputOverride();
      await clickSceneMenuItem('btnBuilderLoadScene');
      await dispatchFile();
      await waitForNode(true);

      await clickSceneMenuItem('btnBuilderSaveScene');
      for (let i = 0; i < 60 && !fs.existsSync(scene_path); i += 1) {
        await driver.sleep(250);
      }
      expect(fs.existsSync(scene_path)).toBe(true);
      const saved = JSON.parse(fs.readFileSync(scene_path, 'utf8')) as Record<string, unknown>;
      expect(saved.schema_version).toEqual(2);
      expect((saved.nodes as Array<Record<string, unknown>>).length).toBe(1);

      await clickSceneMenuItem('btnBuilderClearScene');
      await waitForNode(false);
      expect(await hasNode()).toBe(false);

      await installFileInputOverride();
      await clickSceneMenuItem('btnBuilderLoadScene');
      await dispatchFile();
      await waitForNode(true);
      expect(await driver.findElements(By.css('.react-flow__node[data-id="n0"]'))).toHaveLength(1);
    },
    5 * ONE_MINUTE,
  );
});

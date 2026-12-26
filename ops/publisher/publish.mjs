// This runs from a trusted local installation, never from the GitHub checkout.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  renameSync,
  statSync,
} from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { connect } from './site-client.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
process.chdir(root);
const config = JSON.parse(readFileSync('settings.json', 'utf8'));
const { project_id, repository, repositoryId, origin } = config;
const checkout = join(root, 'site');
const statePath = join(root, 'state.json');
const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : {};
const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' };
function save(fields) {
  if (fields.status && fields.status !== 'Error') {
    delete state.error;
    delete state.errorAt;
  }
  Object.assign(state, fields, { checkedAt: new Date().toISOString() });
  writeFileSync(statePath + '.tmp', JSON.stringify(state, null, 2) + '\n');
  renameSync(statePath + '.tmp', statePath);
}
function run(program, args, options = {}) {
  const r = spawnSync(program, args, {
    windowsHide: true,
    env,
    encoding: 'utf8',
    timeout: 120000,
    maxBuffer: 24 * 1024 * 1024,
    ...options,
  });
  if (r.status !== 0)
    throw Error(
      'Command failed: ' + program.split(/[\\/]/).at(-1) + ' ' + (r.status ?? r.error?.code ?? 'timeout'),
    );
  return r.stdout;
}

function github() {
  const username = repository.split('/')[0];
  const answer = run('git', ['credential', 'fill'], {
    input: 'protocol=https\nhost=github.com\nusername=' + username + '\n\n',
  });
  const key = answer.match(/^password=(.+)$/m)?.[1]?.trim();
  if (!key) throw Error('Sign in with Git Credential Manager');
  return async (path, artifact = false) => {
    const response = await fetch('https://api.github.com/repos/' + repository + path, {
      headers: {
        Authorization: 'Bearer ' + key,
        'User-Agent': 'ChargePath-publisher',
        Accept: 'application/vnd.github+json',
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(25000),
    });
    if (artifact && response.status === 302) {
      const url = new URL(response.headers.get('location'));
      if (
        url.protocol !== 'https:' ||
        (!url.hostname.endsWith('.githubusercontent.com') &&
          !url.hostname.endsWith('.blob.core.windows.net') &&
          !url.hostname.endsWith('.actions.githubusercontent.com'))
      )
        throw Error('Unexpected artifact host');
      // This short-lived URL is already signed. Never forward GitHub credentials.
      const download = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(60000) });
      if (!download.ok) throw Error('Artifact download failed');
      return Buffer.from(await download.arrayBuffer());
    }
    if (!response.ok) throw Error('GitHub returned HTTP ' + response.status);
    return response.json();
  };
}

async function release(api, sha) {
  const runs = await api(
    '/actions/workflows/production.yml/runs?branch=main&head_sha=' + sha + '&per_page=10',
  );
  const runInfo = runs.workflow_runs.find(
    (r) =>
      r.head_sha === sha &&
      r.repository.id === repositoryId &&
      r.head_repository?.id === repositoryId &&
      r.head_branch === 'main' &&
      ['push', 'workflow_dispatch'].includes(r.event),
  );
  if (!runInfo || runInfo.status !== 'completed' || runInfo.conclusion !== 'success') {
    save({ status: runInfo?.conclusion || 'Waiting for GitHub Actions', target: sha });
    return;
  }
  const { artifacts } = await api('/actions/runs/' + runInfo.id + '/artifacts');
  const artifact = artifacts.find((a) => a.name === 'chargepath-worker' && !a.expired);
  if (!artifact || !artifact.digest || artifact.size_in_bytes > 16000000)
    throw Error('Missing or expired release artifact');
  const zip = await api('/actions/artifacts/' + artifact.id + '/zip', true);
  if ('sha256:' + createHash('sha256').update(zip).digest('hex') !== artifact.digest)
    throw Error('Artifact digest mismatch');
  writeFileSync('release.zip', zip);
  const tar = join(process.env.SystemRoot, 'System32', 'tar.exe');
  if (run(tar, ['-tf', 'release.zip']).trim() !== 'index.js') throw Error('Unexpected artifact contents');
  // Never run downloaded code locally. Copy only the tested entrypoint as data.
  const bytes = run(tar, ['-xOf', 'release.zip', 'index.js'], { encoding: null });
  if (!bytes.length || !bytes.includes('export default')) throw Error('Missing Worker entrypoint');
  return { bytes, runId: runInfo.id, digest: artifact.digest };
}

function helperPath() {
  const base = join(homedir(), '.codex', 'plugins', 'cache', 'openai-curated-remote', 'sites');
  const paths = readdirSync(base)
    .filter((x) => /^\d+\.\d+\.\d+$/.test(x))
    .map((v) => join(base, v, 'scripts', 'site-workflow.mjs'))
    .filter(existsSync);
  const helper = paths.sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))[0];
  if (!helper) throw Error('Install the Sites plugin');
  return helper;
}
function workflow(input) {
  const data = run(process.execPath, [helperPath(), '--project-id', project_id], {
    cwd: checkout,
    input: JSON.stringify(input) + '\n',
  });
  return JSON.parse(data.trim().split(/\r?\n/).at(-1));
}
async function publish(client, api, sha, artifact) {
  const site = await client.call('get_site', { project_id });
  const access = site.access_policy;
  if (
    site.id !== project_id ||
    site.current_user_role !== 'owner' ||
    site.current_live_url !== origin ||
    site.access_mode !== 'custom' ||
    access?.allowed_account_user_ids?.length !== 1 ||
    access?.external_visitor_count !== 0 ||
    access.allowed_groups?.length ||
    access.allowed_workspace_group_ids?.length ||
    access.allowed_tenant_group_ids?.length ||
    access.allowed_editors?.length
  )
    throw Error('Owner-only site check failed');
  let deployment = state.pending;
  if (!deployment) {
    console.log('Preparing verified release', sha);
    const credential = await client.call('create_source_repository_write_credential', { project_id });
    mkdirSync(checkout, { recursive: true });
    if (!existsSync(join(checkout, '.git'))) run('git', ['init', '-b', credential.branch], { cwd: checkout });
    const source = workflow({ credential });
    const folder = source.checkout_path;
    if (folder !== checkout || source.project_id !== project_id) throw Error('Unexpected Site checkout');
    const server = join(folder, 'dist', 'server');
    mkdirSync(server, { recursive: true });
    if (!statSync(server).isDirectory()) throw Error('Missing server directory');
    writeFileSync(join(server, 'index.js'), artifact.bytes);
    // The remote builder expects an npm project. The tested bundle is already complete.
    const pkg = {
      name: 'chargepath-release',
      version: '1.0.0',
      private: true,
      type: 'module',
      scripts: { build: 'node --check dist/server/index.js' },
    };
    const lock = {
      name: pkg.name,
      version: pkg.version,
      lockfileVersion: 3,
      requires: true,
      packages: { '': { name: pkg.name, version: pkg.version } },
    };
    writeFileSync(join(folder, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
    writeFileSync(join(folder, 'package-lock.json'), JSON.stringify(lock, null, 2) + '\n');
    writeFileSync(
      join(folder, 'github-release.json'),
      JSON.stringify({ repository, sha, runId: artifact.runId, digest: artifact.digest }, null, 2) + '\n',
    );
    run('git', ['add', '--force', '--', 'dist/server/index.js', 'github-release.json'], { cwd: folder });
    const built = workflow({ credential, source, commands: [], archivePath: join(root, 'site.tar.gz') });
    if (built.project_id !== project_id) throw Error('Unexpected package');
    if ((await api('/git/ref/heads/main')).object.sha !== sha)
      throw Error('Newer push detected, skipping superseded release');
    console.log('Submitting private Site version');
    // The app-server cannot transfer archive paths. Sites builds from the exact Git commit.
    const recent = await client.call('list_site_versions', { project_id, limit: 5 });
    const matching = recent.items.find(
      (item) => item.source?.commit_sha === built.commit_sha && item.deployment_id,
    );
    deployment = matching
      ? await client.call('get_deployment_status', { project_id, deployment_id: matching.deployment_id })
      : await client.call('save_version_and_deploy_private', { project_id, commit_sha: built.commit_sha });
    save({ pending: { id: deployment.id, sha }, target: sha, status: 'Publishing' });
  } else {
    sha = deployment.sha;
    deployment = await client.call('get_deployment_status', { project_id, deployment_id: deployment.id });
  }
  for (let i = 0; i < 12 && ['pending', 'building', 'publishing'].includes(deployment.status); i++) {
    await wait(4000);
    deployment = await client.call('get_deployment_status', { project_id, deployment_id: deployment.id });
  }
  if (deployment.status === 'failed') {
    save({ pending: null });
    throw Error('Private deployment failed ' + deployment.id);
  }
  if (deployment.status !== 'succeeded' || deployment.url !== origin)
    throw Error('Deployment awaiting confirmation');
  save({
    deployed: sha,
    pending: null,
    status: 'Published',
    deploymentId: deployment.id,
    publishedAt: new Date().toISOString(),
  });
  console.log('Published', sha, origin);
}

async function main() {
  save({ status: 'Checking GitHub' });
  const api = github();
  const sha = (await api('/git/ref/heads/main')).object.sha;
  if (!/^[0-9a-f]{40}$/.test(sha)) throw Error('Invalid commit');
  if (!state.pending && state.deployed === sha) {
    save({ target: sha, status: 'Current' });
    console.log('Current', sha);
    return;
  }
  const artifact = state.pending ? null : await release(api, sha);
  if (!artifact && !state.pending) {
    console.log(state.status);
    return;
  }
  console.log('Connecting to Sites');
  save({ status: 'Connecting to Sites', target: sha });
  const client = await connect();
  try {
    await publish(client, api, sha, artifact);
  } finally {
    client.close();
  }
}
main().catch((error) => {
  const message = error.message.replace(/https?:\/\/\S+/g, '[URL]').slice(0, 155);
  save({ status: 'Error', error: message, errorAt: new Date().toISOString() });
  console.error(message);
  process.exitCode = 1;
});

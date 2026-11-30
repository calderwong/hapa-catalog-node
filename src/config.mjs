import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { homedir } from 'node:os';
import { HAPA_CATALOG_BOARD_LOG_PATH } from './path-defaults.mjs';

export const NODE_ID = 'hapa-catalog-node';
export const DISPLAY_NAME = '.hapaCatalog';
export const API_VERSION = '1.0.0';
export const CONTRACT_VERSION = 'hapa-catalog-node/0.1.0';
export const DEFAULT_BOARD_LOG_PATH = HAPA_CATALOG_BOARD_LOG_PATH;
export const DEFAULT_PORT = 8770;

export function resolveConfig(overrides = {}) {
  const root = resolve(overrides.root || process.env.HAPA_CATALOG_ROOT || process.cwd());
  const defaultStateRoot = process.platform === 'darwin'
    ? join(homedir(), 'Library', 'Application Support', 'HapaCatalog')
    : join(homedir(), '.hapa-catalog');
  const stateRoot = resolve(overrides.stateRoot || process.env.HAPA_CATALOG_STATE_ROOT || defaultStateRoot);
  const dataDir = resolve(overrides.dataDir || process.env.HAPA_CATALOG_DATA_DIR || join(stateRoot, 'data'));
  const artifactDir = resolve(overrides.artifactDir || process.env.HAPA_CATALOG_ARTIFACT_DIR || join(stateRoot, 'artifacts'));
  const runtimeDir = resolve(overrides.runtimeDir || process.env.HAPA_CATALOG_RUNTIME_DIR || join(artifactDir, 'runtime'));
  mkdirSync(dataDir, { recursive: true });
  mkdirSync(artifactDir, { recursive: true });
  mkdirSync(runtimeDir, { recursive: true });

  const tokenFile = resolve(overrides.tokenFile || process.env.HAPA_CATALOG_TOKEN_FILE || join(stateRoot, '.node_token'));
  const token = overrides.token || process.env.HAPA_CATALOG_TOKEN || loadOrCreateToken(tokenFile);
  const identityId = String(overrides.identityId || process.env.HAPA_CATALOG_IDENTITY_ID || 'local_operator').trim() || 'local_operator';
  const authCredentials = resolveAuthCredentials(
    overrides.authCredentials ?? process.env.HAPA_CATALOG_AUTH_CREDENTIALS_JSON,
    token,
    identityId
  );
  const host = overrides.host || process.env.HAPA_CATALOG_HOST || '127.0.0.1';
  const port = Number(overrides.port ?? process.env.HAPA_CATALOG_PORT ?? DEFAULT_PORT);
  const enableLegacyDrain = overrides.enableLegacyDrain ?? process.env.HAPA_CATALOG_ENABLE_LEGACY_DRAIN === '1';

  return {
    root,
    stateRoot,
    dataDir,
    artifactDir,
    runtimeDir,
    tokenFile,
    token,
    identityId,
    authCredentials,
    host,
    port,
    enableLegacyDrain,
    dbPath: resolve(overrides.dbPath || process.env.HAPA_CATALOG_DB_PATH || join(dataDir, 'hapa-catalog.db')),
    runtimeFile: resolve(overrides.runtimeFile || process.env.HAPA_CATALOG_RUNTIME_FILE || join(runtimeDir, 'hapa_catalog_runtime.json')),
    boardLogPath: resolve(overrides.boardLogPath || process.env.HAPA_CATALOG_BOARD_LOG_PATH || DEFAULT_BOARD_LOG_PATH)
  };
}

function resolveAuthCredentials(input, primaryToken, primaryIdentityId) {
  let value = input;
  if (typeof value === 'string' && value.trim()) {
    try {
      value = JSON.parse(value);
    } catch {
      throw new Error('HAPA_CATALOG_AUTH_CREDENTIALS_JSON must be valid JSON.');
    }
  }

  const credentials = [];
  if (Array.isArray(value)) {
    for (const entry of value) {
      if (!entry || typeof entry !== 'object') continue;
      const token = String(entry.token || '').trim();
      const identityId = String(entry.identityId || entry.identity_id || '').trim();
      if (token && identityId) credentials.push({ token, identityId });
    }
  } else if (value && typeof value === 'object') {
    for (const [token, identity] of Object.entries(value)) {
      const identityId = String(identity?.identityId || identity?.identity_id || identity || '').trim();
      if (String(token).trim() && identityId) credentials.push({ token: String(token).trim(), identityId });
    }
  }

  if (!credentials.some(entry => entry.token === primaryToken)) {
    credentials.unshift({ token: primaryToken, identityId: primaryIdentityId });
  }
  return credentials;
}

function loadOrCreateToken(tokenFile) {
  if (existsSync(tokenFile)) {
    return readFileSync(tokenFile, 'utf8').trim();
  }
  mkdirSync(dirname(tokenFile), { recursive: true });
  const token = `hcat_${randomBytes(24).toString('hex')}`;
  writeFileSync(tokenFile, `${token}\n`, { mode: 0o600 });
  return token;
}

export function publicServiceIdentity() {
  return {
    node_id: NODE_ID,
    display_name: DISPLAY_NAME,
    api_version: API_VERSION,
    contract_version: CONTRACT_VERSION
  };
}

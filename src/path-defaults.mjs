import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const home = homedir();

export const HAPA_DESKTOP_ROOT = resolve(process.env.HAPA_DESKTOP_ROOT || join(home, 'Desktop'));
export const HAPA_DOCUMENTS_ROOT = resolve(process.env.HAPA_DOCUMENTS_ROOT || join(home, 'Documents'));
export const HAPA_PINOKIO_ROOT = resolve(process.env.HAPA_PINOKIO_ROOT || join(home, 'pinokio'));
export const HAPA_APPLICATION_SUPPORT_ROOT = resolve(process.env.HAPA_APPLICATION_SUPPORT_ROOT || join(home, 'Library', 'Application Support'));

export const HAPA_WIKI_ROOT = resolve(process.env.HAPA_WIKI_ROOT || join(HAPA_DESKTOP_ROOT, 'Hapa_Worldbuilding_Wiki'));
export const HAPA_AVATAR_BUILDER_ROOT = resolve(process.env.HAPA_AVATAR_BUILDER_ROOT || join(HAPA_DESKTOP_ROOT, 'hapa-avatar-builder'));
export const HAPA_DESIGN_SYSTEM_ROOT = resolve(process.env.HAPA_DESIGN_SYSTEM_ROOT || join(HAPA_DESKTOP_ROOT, 'hapa-design-system'));
export const HAPA_OVERWIND_ROOT = resolve(process.env.HAPA_OVERWIND_ROOT || join(HAPA_DESKTOP_ROOT, 'hapa-overwind-node'));
export const HAPA_OVERWATCH_KANBAN_ROOT = resolve(process.env.HAPA_OVERWATCH_KANBAN_ROOT || process.env.HAPA_OVERWATCH_ROOT || join(HAPA_DOCUMENTS_ROOT, 'Codex', '2026-05-27', 'can-you-generate-me-some-concept', 'hapa-overwatch-kanban'));

export const HAPA_CATALOG_BOARD_LOG_PATH = resolve(process.env.HAPA_CATALOG_BOARD_LOG_PATH || join(HAPA_OVERWATCH_KANBAN_ROOT, 'data', 'hapa-app-hapa-catalog-node', 'events.ndjson'));

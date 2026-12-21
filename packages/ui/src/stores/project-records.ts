import type { ProjectEntry } from '@/lib/api/types';
import { createProjectIdFromPath } from '@/lib/projectId';
import { parseNonEmptyTrimmedString } from '@/lib/settings/parsers';

const HEX_COLOR_PATTERN = /^#(?:[\da-fA-F]{3}|[\da-fA-F]{6})$/;

export const normalizeDefaultModel = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  const separatorIndex = trimmed.indexOf('/');
  if (separatorIndex <= 0 || separatorIndex >= trimmed.length - 1) return undefined;
  return trimmed;
};

export const normalizeIconBackground = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return HEX_COLOR_PATTERN.test(trimmed) ? trimmed.toLowerCase() : null;
};

export const sanitizeProjectIconImage = (value: unknown): ProjectEntry['iconImage'] | undefined => {
  if (!value || typeof value !== 'object') return undefined;
  const candidate = value as Record<string, unknown>;
  const mime = typeof candidate.mime === 'string' ? candidate.mime.trim() : '';
  const updatedAt = typeof candidate.updatedAt === 'number' && Number.isFinite(candidate.updatedAt)
    ? Math.max(0, Math.round(candidate.updatedAt))
    : 0;
  const source = candidate.source === 'custom' || candidate.source === 'auto' ? candidate.source : null;
  if (!mime || !updatedAt || !source) return undefined;
  return { mime, updatedAt, source };
};

export const sanitizeProjectRecords = (
  value: unknown,
  normalizePath: (path: string) => string,
  deriveLabel: (path: string) => string,
): ProjectEntry[] => {
  if (!Array.isArray(value)) return [];

  const result: ProjectEntry[] = [];
  const seenIds = new Set<string>();
  const seenPaths = new Set<string>();
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue;
    const candidate = entry as Record<string, unknown>;
    const rawPath = typeof candidate.path === 'string' ? candidate.path.trim() : '';
    if (!rawPath) continue;
    const path = normalizePath(rawPath);
    if (!path) continue;
    const id = createProjectIdFromPath(path);
    if (!id || seenIds.has(id) || seenPaths.has(path)) continue;
    seenIds.add(id);
    seenPaths.add(path);

    const project: ProjectEntry = { id, path };
    if (typeof candidate.membershipVersion === 'number' && Number.isSafeInteger(candidate.membershipVersion) && candidate.membershipVersion > 0) {
      project.membershipVersion = candidate.membershipVersion;
    }
    if (typeof candidate.label === 'string' && candidate.label.trim().length > 0) {
      const storedLabel = candidate.label.trim();
      const provenance = candidate.labelSource === 'manual' || candidate.labelSource === 'auto'
        ? candidate.labelSource
        : null;
      const derivedLabel = deriveLabel(path);
      const oldLabel = derivedLabel.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      const legacyAuto = provenance !== 'manual' && storedLabel === oldLabel;
      project.label = legacyAuto ? derivedLabel : storedLabel;
      const labelSource = legacyAuto ? 'auto' : provenance;
      if (labelSource) project.labelSource = labelSource;
    }
    if (typeof candidate.icon === 'string' && candidate.icon.trim().length > 0) {
      project.icon = candidate.icon.trim();
    }
    const iconImage = candidate.iconImage === null ? null : sanitizeProjectIconImage(candidate.iconImage);
    if (iconImage !== undefined) project.iconImage = iconImage;
    if (typeof candidate.color === 'string' && candidate.color.trim().length > 0) {
      project.color = candidate.color.trim();
    }
    const defaultAgent = parseNonEmptyTrimmedString(candidate.defaultAgent, {});
    if (defaultAgent) project.defaultAgent = defaultAgent;
    const defaultModel = normalizeDefaultModel(candidate.defaultModel);
    if (defaultModel) {
      project.defaultModel = defaultModel;
      if (typeof candidate.defaultVariant === 'string' && candidate.defaultVariant.trim().length > 0) {
        project.defaultVariant = candidate.defaultVariant.trim();
      }
    }
    const btwDefaultAgent = parseNonEmptyTrimmedString(candidate.btwDefaultAgent, {});
    if (btwDefaultAgent) project.btwDefaultAgent = btwDefaultAgent;
    const btwDefaultModel = normalizeDefaultModel(candidate.btwDefaultModel);
    if (btwDefaultModel) {
      project.btwDefaultModel = btwDefaultModel;
      if (typeof candidate.btwDefaultVariant === 'string' && candidate.btwDefaultVariant.trim().length > 0) {
        project.btwDefaultVariant = candidate.btwDefaultVariant.trim();
      }
    }
    const iconBackground = normalizeIconBackground(candidate.iconBackground);
    if (candidate.iconBackground === null || iconBackground) project.iconBackground = iconBackground;
    if (typeof candidate.addedAt === 'number' && Number.isFinite(candidate.addedAt) && candidate.addedAt >= 0) {
      project.addedAt = candidate.addedAt;
    }
    if (typeof candidate.lastOpenedAt === 'number' && Number.isFinite(candidate.lastOpenedAt) && candidate.lastOpenedAt >= 0) {
      project.lastOpenedAt = candidate.lastOpenedAt;
    }
    if (typeof candidate.sidebarCollapsed === 'boolean') project.sidebarCollapsed = candidate.sidebarCollapsed;
    result.push(project);
  }
  return result;
};

export type ProjectMetaUpdate = {
  label?: string;
  icon?: string | null;
  color?: string | null;
  iconBackground?: string | null;
  defaultAgent?: string | null;
  defaultModel?: string | null;
  defaultVariant?: string | null;
  btwDefaultAgent?: string | null;
  btwDefaultModel?: string | null;
  btwDefaultVariant?: string | null;
};

export const applyProjectMeta = (project: ProjectEntry, meta: ProjectMetaUpdate): ProjectEntry => {
  const updated = { ...project };
  if (meta.label !== undefined) {
    const trimmed = meta.label.trim();
    if (trimmed) {
      updated.label = trimmed;
      updated.labelSource = 'manual';
    }
  }
  if (meta.icon !== undefined) updated.icon = meta.icon;
  if (meta.color !== undefined) updated.color = meta.color;
  if (meta.iconBackground !== undefined) {
    updated.iconBackground = normalizeIconBackground(meta.iconBackground);
  }
  if (meta.defaultAgent !== undefined) {
    const normalized = parseNonEmptyTrimmedString(meta.defaultAgent, {});
    if (normalized) {
      updated.defaultAgent = normalized;
    } else {
      delete updated.defaultAgent;
    }
  }
  if (meta.defaultModel !== undefined) {
    const normalized = normalizeDefaultModel(meta.defaultModel);
    if (normalized) {
      updated.defaultModel = normalized;
    } else {
      delete updated.defaultModel;
    }
  }
  if (meta.defaultVariant !== undefined) {
    const trimmed = meta.defaultVariant?.trim();
    if (trimmed) {
      updated.defaultVariant = trimmed;
    } else {
      delete updated.defaultVariant;
    }
  }
  if (!updated.defaultModel) {
    delete updated.defaultVariant;
  }
  if (meta.btwDefaultAgent !== undefined) {
    const normalized = parseNonEmptyTrimmedString(meta.btwDefaultAgent, {});
    if (normalized) {
      updated.btwDefaultAgent = normalized;
    } else {
      delete updated.btwDefaultAgent;
    }
  }
  if (meta.btwDefaultModel !== undefined) {
    const normalized = normalizeDefaultModel(meta.btwDefaultModel);
    if (normalized) {
      updated.btwDefaultModel = normalized;
    } else {
      delete updated.btwDefaultModel;
    }
  }
  if (meta.btwDefaultVariant !== undefined) {
    const trimmed = meta.btwDefaultVariant?.trim();
    if (trimmed) {
      updated.btwDefaultVariant = trimmed;
    } else {
      delete updated.btwDefaultVariant;
    }
  }
  if (!updated.btwDefaultModel) {
    delete updated.btwDefaultVariant;
  }
  return updated;
};

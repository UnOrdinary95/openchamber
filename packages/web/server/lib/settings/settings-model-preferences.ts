import type { SettingsDocument } from './settings-helpers.js';

const MODEL_PREFERENCE_KEYS = [
  'favoriteModels', 'hiddenModels', 'collapsedModelProviders', 'customProviderIcons', 'recentModels',
  'recentAgents', 'favoriteAgents', 'recentEfforts', 'lastUsedEfforts',
];
const CURATED_MODEL_KEYS = ['favoriteModels', 'hiddenModels'];

export const withoutUnreadModelLists = (current: SettingsDocument, changes: SettingsDocument): SettingsDocument => {
  if (!MODEL_PREFERENCE_KEYS.every((key) => Object.hasOwn(changes, key))) return changes;
  const kept = { ...changes };
  for (const key of CURATED_MODEL_KEYS) {
    const stored = current[key];
    if (Array.isArray(stored) && stored.length > 0) Reflect.deleteProperty(kept, key);
  }
  return kept;
};

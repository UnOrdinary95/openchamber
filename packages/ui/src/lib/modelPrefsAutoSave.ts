import { useUIStore } from '@/stores/useUIStore';
import { isApplyingServerSettings, updateDesktopSettings } from '@/lib/persistence';
import { isSameSettingValue } from '@/lib/settings/registry';
import { subscribeRuntimeEndpointWillChange } from '@/lib/runtime-switch';
import type { DesktopSettings } from '@/lib/desktop';

const MODEL_PREFERENCE_KEYS = [
  'favoriteModels',
  'hiddenModels',
  'collapsedModelProviders',
  'recentModels',
  'recentAgents',
  'favoriteAgents',
  'recentEfforts',
  'lastUsedEfforts',
  'customProviderIcons',
] as const;
type ModelPreferenceKey = (typeof MODEL_PREFERENCE_KEYS)[number];

export const startModelPrefsAutoSave = () => {
  if (typeof window === 'undefined') {
    return () => {};
  }

  // Lists whose save failed go out again with the next change, unless the server's value replaced them.
  let unsaved = new Set<ModelPreferenceKey>();
  const unsubscribeRuntime = subscribeRuntimeEndpointWillChange(() => {
    unsaved = new Set();
  });

  const unsubscribe = useUIStore.subscribe((state, prevState) => {
    const changed = MODEL_PREFERENCE_KEYS.filter((key) => !isSameSettingValue(state[key], prevState[key]));
    if (changed.length === 0) return;
    const failed = unsaved;
    if (isApplyingServerSettings()) {
      changed.forEach((key) => failed.delete(key));
      return;
    }
    const keys = [...new Set([...failed, ...changed])];
    const changes: Partial<DesktopSettings> = Object.fromEntries(keys.map((key) => [key, state[key]]));
    void updateDesktopSettings(changes).then(({ ok }) => {
      keys.forEach((key) => { if (ok) failed.delete(key); else failed.add(key); });
    });
  });

  return () => {
    unsubscribe();
    unsubscribeRuntime();
  };
};

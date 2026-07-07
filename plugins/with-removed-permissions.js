const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * Expo's Android prebuild template adds a few permissions we don't use. Strip
 * them from the merged manifest so they never ship in the release AAB (and so a
 * fresh `expo prebuild` can't silently re-add them). Currently:
 *   - SYSTEM_ALERT_WINDOW (draw-over-other-apps): never used; Play-flagged.
 */
const REMOVE = new Set(['android.permission.SYSTEM_ALERT_WINDOW']);

module.exports = function withRemovedPermissions(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    if (Array.isArray(manifest['uses-permission'])) {
      manifest['uses-permission'] = manifest['uses-permission'].filter(
        (perm) => !REMOVE.has(perm.$?.['android:name']),
      );
    }
    return cfg;
  });
};

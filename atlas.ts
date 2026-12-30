import type { App, Plugin } from 'obsidian';
import type { ApiVersion, AtlasApi } from './atlas-api';

/** Obsidian's plugin registry, which is missing from its public typings. */
type AppWithPlugins = App & { plugins: { plugins: Record<string, { api?: AtlasApi } | undefined> } };

/** The oldest API version that provides everything your plugin uses. */
export const NEEDS_API: ApiVersion = { major: 0, minor: 4 };

/** The last major version that is compatible with `NEEDS_API`. */
const LAST_MAJOR = 1;

/** Returns whether your plugin can use `api`. Accepts later versions, because they only add to the API. */
export function isSupported(api: AtlasApi): boolean {
    const { major, minor } = api.currentApi ?? api.apiVersion; // `currentApi` is missing before API 0.4
    if (major === NEEDS_API.major) return minor >= NEEDS_API.minor;
    return major > NEEDS_API.major && major <= LAST_MAJOR;
}

/** Invokes `onReady` once per API instance, for as long as `plugin` is loaded. */
export function onAtlasReady(plugin: Plugin, onReady: (api: AtlasApi) => void | Promise<void>): void {
    let current: AtlasApi | undefined;
    let unloaded = false;
    const resolve = (): void => {
        const api = (plugin.app as AppWithPlugins).plugins.plugins['atlas-vtt']?.api;
        if (unloaded || !api || api === current) return;
        current = api;
        void onReady(api);
    };
    plugin.register(() => { unloaded = true; });
    plugin.registerEvent(plugin.app.workspace.on('atlas-vtt:api-ready', resolve));
    plugin.app.workspace.onLayoutReady(resolve);
}
import {App, Plugin, PluginSettingTab, Setting, SettingDefinitionGroup } from "obsidian";
import {DnDBeyondImporterSettings} from "./types";

export type PluginWithSettings = InstanceType<typeof Plugin> & {
    pluginSettings: DnDBeyondImporterSettings;
    saveSettings: () => Promise<void>;
};

export const SETTING_DEFINITIONS: Record<keyof DnDBeyondImporterSettings, {name: string; desc: string} > = {
    includeDescriptions: {
        name: "Include detailed descriptions",
        desc: "Include detailed descriptions of features, traits, and spells in the character note, linked in the statblock. The descriptions can be viewed by hovering over the links in the statblock.",
    },
    embedDndBeyond: {
        name: "Embed D&D Beyond page",
        desc: "Embed the D&D Beyond character sheet page in the note. This allows you to view the full character sheet in Obsidian without leaving the app.",
    },
    importOnStartup: {
        name: "Automatically sync when Obsidian opens",
        desc: "Automatically sync all character sheets in the vault when Obsidian starts.",
    },
    importWhenOpening: {
        name: "Automatically sync when opening sheet",
        desc: "Automatically sync character sheet when opening & viewing the note in Obsidian. This will not sync the sheet when viewing the statblock in Atlas.",
    },
    importSkillValues: {
        name: "Don't import skill modifiers",
        desc: "Don't import skill modifiers when syncing character sheets, use Atlas' automatically calculated modifiers instead. This might cause Atlas' skill modifiers to differ from D&D Beyond's if you have items, feats, homebrew rules or other modifiers applied.",
    },
    outputFolder: {
        name: "Output folder",
        desc: "Vault folder where character notes are saved (leave blank for vault root).",
    },
    imageOutputFolder: {
        name: "Image output folder",
        desc: "Vault folder where character images are saved. Start with ~ to specify relative to imported sheet location.",
    },
    atlasResources: {
        name: "Track resources in Atlas",
        desc: "Track hit dice, heroic inspiration, death saves, spell slots, and action/ability uses in Atlas, rather than D&D Beyond. When syncing a character, these fields will be skipped and not overwritten by D&D Beyond values.",
    },
    registerToken: {
        name: "[BETA] Automatically register token in Atlas",
        desc: "Automatically register the imported character's token in the Atlas asset manager. This will create a token in Atlas' default collection with the character's name and image. After import, the token can be moved to any collection.",
    }
}

export default class DnDBeyondSettingTab extends PluginSettingTab {
    plugin: PluginWithSettings;

    constructor(app: App, plugin: PluginWithSettings) {
        super(app, plugin);
        this.plugin = plugin;
    }
    
    getSettingDefinitions() {
        return [
            {
                name: SETTING_DEFINITIONS.outputFolder.name,
                desc: SETTING_DEFINITIONS.outputFolder.desc,
                render: (setting: Setting) => {
                    void setting.addText((text) =>
                        text
                            .setPlaceholder("Characters")
                            .setValue(this.plugin.pluginSettings.outputFolder)
                            .onChange((value) => {
                                this.plugin.pluginSettings.outputFolder = value;
                                void this.plugin.saveSettings();
                            })
                    );
                },
            },
            {
                name: SETTING_DEFINITIONS.imageOutputFolder.name,
                desc: SETTING_DEFINITIONS.imageOutputFolder.desc,
                render: (setting: Setting) => {
                    void setting.addText((text) =>
                        text
                            .setPlaceholder("~/Images/")
                            .setValue(this.plugin.pluginSettings.imageOutputFolder)
                            .onChange((value) => {
                                this.plugin.pluginSettings.imageOutputFolder = value;
                                void this.plugin.saveSettings();
                            })
                    );
                },
            },
            {
                name: SETTING_DEFINITIONS.includeDescriptions.name,
                desc: SETTING_DEFINITIONS.includeDescriptions.desc,
                render: (setting: Setting) => {
                    void setting.addToggle((toggle) =>
                        toggle
                            .setValue(this.plugin.pluginSettings.includeDescriptions ?? true)
                            .onChange((value) => {
                                this.plugin.pluginSettings.includeDescriptions = value;
                                void this.plugin.saveSettings();
                            })
                    );
                }
            },
            {
                name: SETTING_DEFINITIONS.embedDndBeyond.name,
                desc: SETTING_DEFINITIONS.embedDndBeyond.desc,
                render: (setting: Setting) => {
                    void setting.addToggle((toggle) =>
                        toggle
                            .setValue(this.plugin.pluginSettings.embedDndBeyond ?? true)
                            .onChange((value) => {
                                this.plugin.pluginSettings.embedDndBeyond = value;
                                void this.plugin.saveSettings();
                            })
                    );
                }
            },
            {
                name: SETTING_DEFINITIONS.atlasResources.name,
                desc: SETTING_DEFINITIONS.atlasResources.desc,
                render: (setting: Setting) => {
                    void setting.addToggle((toggle) =>
                        toggle
                            .setValue(this.plugin.pluginSettings.atlasResources)
                            .onChange((value) => {
                                this.plugin.pluginSettings.atlasResources = value;
                                void this.plugin.saveSettings();
                            })
                    );
                }
            },
            {
                name: SETTING_DEFINITIONS.registerToken.name,
                desc: SETTING_DEFINITIONS.registerToken.desc,
                render: (setting: Setting) => {
                    void setting.addToggle((toggle) =>
                        toggle
                            .setValue(this.plugin.pluginSettings.registerToken)
                            .onChange((value) => {
                                this.plugin.pluginSettings.registerToken = value;
                                void this.plugin.saveSettings();
                            })
                    );
                }
            },
            {
                type: 'group',
                heading: 'Automatically Sync...',
                items: [
                    {
                        name: SETTING_DEFINITIONS.importOnStartup.name,
                        desc: SETTING_DEFINITIONS.importOnStartup.desc,
                        render: (setting: Setting) => {
                            void setting.addToggle((toggle) =>
                                toggle
                                    .setValue(this.plugin.pluginSettings.importOnStartup ?? true)
                                    .onChange((value) => {
                                        this.plugin.pluginSettings.importOnStartup = value;
                                        void this.plugin.saveSettings();
                                    })
                            );
                        }
                    },
                    {
                        name: SETTING_DEFINITIONS.importWhenOpening.name,
                        desc: SETTING_DEFINITIONS.importWhenOpening.desc,
                        render: (setting: Setting) => {
                            void setting.addToggle((toggle) =>
                                toggle
                                    .setValue(this.plugin.pluginSettings.importWhenOpening ?? true)
                                    .onChange((value) => {
                                        this.plugin.pluginSettings.importWhenOpening = value;
                                        void this.plugin.saveSettings();
                                    })
                            );
                        }
                    }
                ]
            }  as SettingDefinitionGroup,
            {
                type: 'group',
                heading: 'Advanced Settings',
                items: [
                    {
                        name: SETTING_DEFINITIONS.importSkillValues.name,
                        desc: SETTING_DEFINITIONS.importSkillValues.desc,
                        render: (setting: Setting) => {
                            void setting.addToggle((toggle) =>
                                toggle
                                    .setValue(!this.plugin.pluginSettings.importSkillValues)
                                    .onChange((value) => {
                                        this.plugin.pluginSettings.importSkillValues = !value;
                                        void this.plugin.saveSettings();
                                    })
                            );
                        }
                    },
                ]
            } as SettingDefinitionGroup
        ];
    }
}

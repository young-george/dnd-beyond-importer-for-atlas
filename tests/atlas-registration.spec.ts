import {beforeEach, expect, it, describe, vi, afterAll} from "vitest";
import {DdbApiResponse, DdbCampaign, DdbCharacter} from "../src/types";
import {App} from "obsidian";
import AtlasRegistrator from "../src/atlas-registrator";
import fs from "fs";
import {TokenMadeByGm} from "../atlas-api";

const appMock = {
    vault: {
        adapter: {
            readBinary: async () => Buffer.from('')
        },
        getFiles: () => [],
    },
    plugins: {
        plugins: {
            'atlas-vtt': {
                api: {
                    collections: {
                        list: () => [{id: 'collection-1'}],
                        defaultId: () => 'collection-1'
                    },
                    libraryTokens: {
                        list: async (collectionId: string) => {
                            return [{name: 'Existing Token 1', playerCharacter: true}];
                        }
                    },
                    assetManager: {
                        createTokens: async (tokens: any[]) => {
                            return tokens.map(t => ({...t, id: `token-${t.name}`}));
                        }
                    }
                }
            }
        }
    },
    workspace: {
        on: () => {},
        onLayoutReady: (r: any) => {r()}
    }
} as unknown as App;

const pluginMock = {
    app: appMock,
    register: () => {},
    registerEvent: () => {},
}

describe('AtlasRegistrator', () => {

    beforeEach(() => {
        vi.useFakeTimers()
    });
    
    afterAll(() => {
        vi.useRealTimers()
    });
    
    it.each(fs.readdirSync('tests/ddb-characters'))('%s', async (fileName) => {

        const date = new Date(2026, 1, 1, 13)
        vi.setSystemTime(date)
        
        const file = fs.readFileSync(`tests/ddb-characters/${fileName}`, 'utf-8');

        const character = (JSON.parse(file) as DdbApiResponse).data!;

        let tokenJson = null;
        
        const newToken = await AtlasRegistrator.getNewToken(character, "Images", "Characters/Test Campaign", appMock);
        const result = await AtlasRegistrator.registerTokens({registerToken: true}, undefined, undefined, [newToken], pluginMock);

        await expect(result).toMatchFileSnapshot(`snapshots/atlas-tokens/${fileName}`);

    });

    it.each([
        {pluginSetting: true, settingOverride: undefined, campaignSetting: undefined},
        {pluginSetting: undefined, settingOverride: true, campaignSetting: undefined},
        {pluginSetting: true, settingOverride: true, campaignSetting: undefined},
        {pluginSetting: false, settingOverride: true, campaignSetting: undefined},
        {pluginSetting: false, settingOverride: false, campaignSetting: true},
        {pluginSetting: false, settingOverride: undefined, campaignSetting: true},
    ])('should create Atlas token', async (s) => {
        const settingsToUse = {
            registerToken: s.pluginSetting,
        };

        const settingsOverrides = {
            registerToken: s.settingOverride,
        };

        const campaignSettings = {
            createEncounter: s.campaignSetting,
            campaignName: "Test Campaign",
        };

        const character = {
            id: 123456,
            name: "Test Character",
        } as DdbCharacter;
        
        const newToken = await AtlasRegistrator.getNewToken(character, "Images", "Characters/Test Campaign", appMock);
        const result = await AtlasRegistrator.registerTokens(settingsToUse, settingsOverrides, campaignSettings, [newToken], pluginMock);
        await expect(result).toMatchFileSnapshot(`snapshots/atlas-tokens/should-create.json`);
    });

    it.each([
        {pluginSetting: false, settingOverride: undefined, campaignSetting: undefined},
        {pluginSetting: undefined, settingOverride: false, campaignSetting: undefined},
        {pluginSetting: false, settingOverride: false, campaignSetting: undefined},
        {pluginSetting: false, settingOverride: false, campaignSetting: undefined},
        {pluginSetting: false, settingOverride: false, campaignSetting: false},
        {pluginSetting: false, settingOverride: undefined, campaignSetting: false},
    ])('should not create Atlas token', async (s) => {
        const settingsToUse = {
            registerToken: s.pluginSetting,
        };

        const settingsOverrides = {
            registerToken: s.settingOverride,
        };

        const campaignSettings = {
            createEncounter: s.campaignSetting,
            campaignName: "Test Campaign",
        };

        const character = {
            id: 123456,
            name: "Test Character",
        } as DdbCharacter;

        const newToken = await AtlasRegistrator.getNewToken(character, "Images", "Characters/Test Campaign", appMock);
        const result = await AtlasRegistrator.registerTokens(settingsToUse, settingsOverrides, campaignSettings, [newToken], pluginMock);
        expect(result).toEqual([]);
    });

    it('should not register party encounter', async () => {
        const result = await AtlasRegistrator.registerEncounter({} as DdbCampaign, [], {createEncounter: false}, {} as App, pluginMock);
        expect(result).toBeFalsy();
    });

    it('should register party encounter', async () => {

        const date = new Date(2026, 1, 1, 13)
        vi.setSystemTime(date)
        
        const campaign = {
            id: 123456,
            name: "Test Campaign",
            characters: [
                {
                    characterId: 1,
                    characterName: "Character 1"
                },
                {
                    characterId: 2,
                    characterName: "Character 2"
                }
            ]
        } as DdbCampaign;

        let encounterJson = null;

        const appMock = {
            vault: {
                getFiles: () => [],
                create: async (path: string, content: string) => {
                    encounterJson = content;
                    return;
                }
            }
        } as unknown as App;

        const tokens: TokenMadeByGm[] = [{
            id: 'token-Character 1',
            name: 'Character 1',
            collectionId: 'collection-1',
            imagePath: 'Images/Character 1_1.png',
        }, {
            id: 'token-Character 2',
            name: 'Character 2',
            collectionId: 'collection-1',
            imagePath: 'Images/Character 2_1.png',
        }]

        const result = await AtlasRegistrator.registerEncounter(campaign, tokens, {createEncounter: true}, appMock, pluginMock);
        expect(result).toBe(true);
        await expect(encounterJson).toMatchFileSnapshot(`snapshots/atlas-encounters/${campaign.id}.json`);
    });

});
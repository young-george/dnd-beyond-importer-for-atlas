import {beforeEach, expect, it, describe, vi, afterAll} from "vitest";
import {DdbApiResponse, DdbCampaign, DdbCharacter} from "../src/types";
import {App} from "obsidian";
import AtlasRegistrator from "../src/atlas-registrator";
import fs from "fs";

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

        const appMock = {
            vault: {
                getFiles: () => [],
                create: async (path: string, content: string) => {
                    tokenJson = content;
                    return;
                }
            }
        } as unknown as App;

        const result = await AtlasRegistrator.registerToken({registerToken: true}, undefined, undefined, character, 'images', '', appMock);

        await expect(tokenJson).toMatchFileSnapshot(`snapshots/atlas-tokens/${fileName}`);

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

        const imageDirectory = "images";
        const folder = "Characters/Test Campaign";

        const appMock = {
            vault: {
                getFiles: () => [],
                create: async (path: string, content: string) => {
                    // Mock implementation of vault.create
                    return;
                }
            }
        } as unknown as App;

        const result = await AtlasRegistrator.registerToken(settingsToUse, settingsOverrides, campaignSettings, character, imageDirectory, folder, appMock);

        expect(result).toBe(true);
    });

    it('should not register party encounter', async () => {
        const result = await AtlasRegistrator.registerEncounter({} as DdbCampaign, {createEncounter: false}, {} as App);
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
        
        const result = await AtlasRegistrator.registerEncounter(campaign, {createEncounter: true}, appMock);
        expect(result).toBe(true);
        await expect(encounterJson).toMatchFileSnapshot(`snapshots/atlas-encounters/${campaign.id}.json`);
    });

});
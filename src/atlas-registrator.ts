import {
    CampaignImportSettings,
    DdbCampaign,
    DdbCharacter,
    DnDBeyondImporterSettings
} from "./types";
import {App, Plugin} from "obsidian";
import Utilities from "./utilities";
import {onAtlasReady} from "../atlas";
import {TokenForCreator, TokenMadeByGm} from "../atlas-api";

export default class AtlasRegistrator {

    static async getNewToken(character: DdbCharacter, imageDirectory: string, folder?: string, app?: App): Promise<TokenForCreator> {
        return {
            name: character?.name ?? "Unknown",
            image: await app!.vault.adapter.readBinary(`${imageDirectory}/${character?.name ?? "character"}_${character?.id}.png`),
            statblockPath: Utilities.toPath(folder ?? '', `${character?.name}.md`),
            playerCharacter: true,
            tags: ['D&D Beyond Character'],
        }
    }
    
    static async registerTokens(pluginSettings: Partial<DnDBeyondImporterSettings>, settingsOverrides?: Partial<DnDBeyondImporterSettings>, campaignSettings?: Partial<CampaignImportSettings>, newTokens?: TokenForCreator[], plugin?: Plugin): Promise<readonly (TokenMadeByGm | null)[]> {
        if (settingsOverrides?.registerToken || (pluginSettings.registerToken && settingsOverrides?.registerToken !== false) || campaignSettings?.createEncounter) {
            return new Promise((resolve, reject) => {
                onAtlasReady(plugin!, async (api) => {
                    const collectionIds = api.collections.list().map(c => c.id);
                    const allTokens = (await Promise.all(collectionIds.map(async (collectionId) => {
                        return await api.libraryTokens.list(collectionId);
                    }))).flat().filter(t => t.playerCharacter)

                    const missingTokens = newTokens?.filter(t => !allTokens.some(at => at.name === t.name)) ?? [];

                    const result = await api.assetManager.createTokens(missingTokens);
                    resolve(result);
                });
            });
        }
        
        return new Promise((resolve) => resolve([]));
    }

    static async registerEncounter(campaign: DdbCampaign, characters: readonly (TokenMadeByGm | null)[], campaignSettings: Partial<CampaignImportSettings> | undefined, app: App, plugin: Plugin) {
        if (campaignSettings?.createEncounter) {
            onAtlasReady(plugin!, async (api) => {
                const collectionId = api.collections.defaultId();

                const encounter = {
                    "description": campaign.name,
                    "tokens": characters,
                    "atlasRecord": {
                        "format": 1,
                        "name": campaign.name,
                        "collection": collectionId,
                        "tags": ["D&D Beyond Importer"],
                        "id": `encounter-${campaign.id}-ddbi`,
                        "createdAt": Date.now(),
                        "modifiedAt": Date.now(),
                        "type": "encounter"
                    }
                }

                await app.vault.create(`atlas-vtt/collections/${collectionId}/encounters/encounter-${campaign.id}-ddbi.json`, JSON.stringify(encounter, null, 2));
            });
            return true;
        }
        return false;
    }
}
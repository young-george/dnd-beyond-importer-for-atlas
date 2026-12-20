import {
    CampaignImportSettings,
    DdbCampaign,
    DdbCampaignCharacter,
    DdbCharacter,
    DnDBeyondImporterSettings
} from "./types";
import {App} from "obsidian";
import Utilities from "./utilities";

export default class AtlasRegistrator {

    static async registerToken(pluginSettings: Partial<DnDBeyondImporterSettings>, settingsOverrides?: Partial<DnDBeyondImporterSettings>, campaignSettings?: Partial<CampaignImportSettings>, character?: DdbCharacter, imageDirectory?: string, folder?: string, app?: App) {
        
        if (settingsOverrides?.registerToken || (pluginSettings.registerToken && settingsOverrides?.registerToken !== false) || campaignSettings?.createEncounter) {

            const tokenId = `token-${character?.id}-ddbi`;

            const atlasDefinition = {
                "atlasRecord": {
                    "format": 1,
                    "type": "token",
                    "showRing": true,
                    "name": character?.name,
                    "imagePath": `${imageDirectory}/${character?.name ?? "character"}_${character?.id}.png`,
                    "size": 1,
                    "statblockPath": Utilities.toPath(folder ?? '', `${character?.name}.md`),
                    "playerCharacter": true,
                    "collection": "Default",
                    "tags": [],
                    "thumbnailPath": `${imageDirectory}/${character?.name ?? "character"}_${character?.id}.png`,
                    "id": tokenId,
                    "createdAt": Date.now(),
                    "modifiedAt": Date.now()
                }
            }

            if (!app?.vault.getFiles().some(f => f.name == `${tokenId}.json`)) {
                await app?.vault.create(`atlas-vtt/collections/Default/tokens/${tokenId}.json`, JSON.stringify(atlasDefinition, null, 2));
                return true;
            }
            return false;
        }
    }

    static async registerEncounter(campaign: DdbCampaign, campaignSettings: Partial<CampaignImportSettings> | undefined, app: App) {
        if (campaignSettings?.createEncounter) {

            const encounter = {
                "description": campaign.name,
                "tokens": campaign.characters.map(c => ({
                    "id": `token-${c?.characterId}-ddbi`,
                    "name": c?.characterName ?? "Unknown",
                    "size": 1,
                    "statblockPath": `${c?.characterName}.md`
                })),
                "atlasRecord": {
                    "format": 1,
                    "name": campaign.name,
                    "collection": "Default",
                    "tags": ["D&D Beyond Importer"],
                    "id": `encounter-${campaign.id}-ddbi`,
                    "createdAt": Date.now(),
                    "modifiedAt": Date.now(),
                    "type": "encounter"
                }
            }

            await app.vault.create(`atlas-vtt/collections/Default/encounters/encounter-${campaign.id}-ddbi.json`, JSON.stringify(encounter, null, 2));
            return true;
        }
        return false;
    }
}
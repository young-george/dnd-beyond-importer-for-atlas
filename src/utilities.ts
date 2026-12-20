import {AdvState, DdbModifier, DnDBeyondImporterSettings} from "./types";

export default class Utilities {

    static toModString(mod: number): string {
        return `${mod >= 0 ? "+" : ""}${mod}`;
    }

    static getAdvantageState(allMods: DdbModifier[], subType: string, broadSubType: string): AdvState {
        const hasAdv = allMods.some((m) => m.type === "advantage" && (m.subType === subType || m.subType === broadSubType) && (!m.restriction || m.restriction === " unless you are Incapacitated."));
        const hasDis = allMods.some((m) => m.type === "disadvantage" && (m.subType === subType || m.subType === broadSubType) && (!m.restriction || m.restriction === " unless you are Incapacitated."));
        if (hasAdv && hasDis) return "none";
        if (hasAdv) return "advantage";
        if (hasDis) return "disadvantage";
        return "none";
    }

    static formatAdvMarkerMd(advState: AdvState): string {
        return {
            "advantage": "adv",
            "disadvantage": "dis",
            "none": ""
        }[advState];
    }
    
    static getOrdinal(n: number): string {
        let ord = 'th';

        if (n % 10 == 1 && n % 100 != 11)
        {
            ord = 'st';
        }
        else if (n % 10 == 2 && n % 100 != 12)
        {
            ord = 'nd';
        }
        else if (n % 10 == 3 && n % 100 != 13)
        {
            ord = 'rd';
        }

        return ord;
    }
    
    static shouldImport(settingKey: 'importWhenOpening' | 'importOnStartup', frontmatter: Record<string, any> | null | undefined, globalSettings: Partial<DnDBeyondImporterSettings>): boolean {
        if (!frontmatter?.["dndbeyond_id"]) {
            return false;
        }

        const setting = {
            "undefined": undefined,
            "true": true,
            "false": false
        }[(frontmatter?.[settingKey] as string | undefined) ?? "undefined"];

        // checked on each leaf change so that changing relevant setting doesn't require a restart to take effect
        return !((!globalSettings[settingKey] && !setting) || setting === false);
        
    }
    
    static toPath(...parts: string[]): string {
        return parts.filter(Boolean).map(p => p.trim()).join("/");
    }
}

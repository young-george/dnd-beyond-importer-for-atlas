import AbstractRenderer from "./abstract.renderer";
import {allTools} from "../damageTypes";
import {DdbModifier} from "../types";
import {armorDetails, languageDetails, toolDetails, weaponDetails} from "../tool-details";

export default class ProficienciesRenderer extends AbstractRenderer {

    render() {
        return `${this.renderProficiencies()}\n${this.buildWeaponMastery()}`;
    }

    renderProficiencies(): string {

        const collect = (filterFn: (m: DdbModifier) => boolean): string[] =>
            [
                ...new Set(
                    this.character.allModifiers()
                        .filter(filterFn)
                        .map((m) => m.friendlySubtypeName ?? m.subType)
                        .filter(Boolean).filter(m => !m.includes("Select a") && !m.includes("Choose a"))
                ),
            ] as string[];

        const customProficiencies = (typeId: number, lookup: {id: number,  name: string,  description?: string}[]): string[] => 
            [
                ...new Set(
                    this.character.raw.characterValues.filter(cv => cv.typeId === typeId).map(cv => lookup.find(l => `${l.id}` === cv.valueId)?.name ?? '').filter(Boolean)
                )
            ]
        
        const languages = [
            ...collect((m) => m.type === "language"),
            ...customProficiencies(35, languageDetails),
            ...this.character.raw.customProficiencies.filter(cp => cp.type === 3).map(cp => cp.name)
        ].toSorted((a, b) => a.localeCompare(b))
        
        const armors = [
            ...collect((m) => m.type === "proficiency" && (m.subType ?? "").includes("armor")),
            ...customProficiencies(32, armorDetails)   
        ].toSorted((a, b) => a.localeCompare(b));
        
        const weapons = [
                ...collect((m) => m.type === "proficiency" && (m.subType ?? "").includes("weapon")),
            ...customProficiencies(33, weaponDetails)
            ].toSorted((a, b) => a.localeCompare(b));

        const tools = [
            ...collect((m) => m.type === "proficiency" && allTools.includes(m.subType ?? "")),
            ...customProficiencies(34, toolDetails),
            ...this.character.raw.customProficiencies.filter(cp => cp.type === 2).map(cp => cp.name)
        ].toSorted((a, b) => a.localeCompare(b));
        
        let md = '';
        if (languages.length) md += `languages: ${languages.join(", ")}\n`;
        if (armors.length) md += `armor_training: ${armors.join(", ")}\n`;
        if (weapons.length) md += `weapon_proficiencies: ${weapons.join(", ")}\n`;
        if (tools.length) md += `tool_proficiencies: ${tools.join(", ")}`;

        return md;
    }

    buildWeaponMastery(): string {
        const mods = this.character.allModifiers().filter(m => m.type == "weapon-mastery" && !m.friendlySubtypeName?.includes(","));

        return `weapon_mastery:
${mods.map(m => `  - name: "${this.character.linkName(m.friendlySubtypeName ?? "", m.description ?? "")}"`).join("\n")}
`;
    }


}
    
import AbstractRenderer from "./abstract.renderer";
import Utilities from "../utilities";
import {DdbSpell} from "../types";
import {statKeys} from "../damageTypes";

export default class SpellcastingRenderer extends AbstractRenderer {
 
    render(): string {
        return `${this.renderSpellcastingDetails()}
${this.renderSpellSlots()}
${this.renderSpells()}`;
    }

    getSpellSlots() {
        return this.character.raw.classes?.map(c => c.definition?.spellRules?.levelSpellSlots[c.level ?? 0]).toSorted((a, b) => (a?.length ?? 0) - (b?.length ?? 0))[0];
    }
    
    renderSpellcastingDetails(): string {
        const spellcastingAbility = this.character.raw.classes?.[0].definition?.spellCastingAbilityId;

        if (!spellcastingAbility) return "";
        
        const spellcastingModifier = this.character.spellcastingModifier;
        
        const spellAttackBonus = spellcastingModifier + this.character.proficiencyBonus + (this.character.allModifiers().filter(mod => mod.type === "bonus" && mod.subType === "spell-attacks")?.sum(m => m.value ?? 0) ?? 0);
        const spellSaveDc = 8 + this.character.proficiencyBonus + spellcastingModifier + (this.character.allModifiers().filter(mod => mod.type === "bonus" && mod.subType === "spell-save-dc")?.sum(m => m.value ?? 0) ?? 0);

        return `
spellcasting_ability: "${statKeys[spellcastingAbility - 1].label}"
spell_save_dc: ${spellSaveDc}
spell_attack_bonus: ${spellAttackBonus >= 0 ? `+${spellAttackBonus}` : `${spellAttackBonus}`}
`
    }

    renderSpellSlots(): string {
        const slots = this.getSpellSlots();
        if (!slots || !this.character.spellcastingModifier) return "";

        const slotDetails = slots.map((s, i) => {
            const slotName =  `${i + 1}${Utilities.getOrdinal(i + 1)} Level`
            const used = this.character.useAtlasResource(
                (frontMatter) => frontMatter?.slots?.find(d => d.name === slotName)?.used ?? 0,
                (char) => s - (char.raw.spellSlots?.[i]?.used ?? 0)
            );
            return {
                name: slotName,
                max: s,
                used
            }
        });


        return `slots:\n${slotDetails.map((s) => `- name: ${s.name}\n  max: ${s.max}\n  used: ${s.used}`).join("\n")}\n`;
    }

    renderSpells(): string {
        let allSpells: DdbSpell[] = [];

        if (Array.isArray(this.character.raw.classSpells)) {
            for (const cs of this.character.raw.classSpells) {
                for (const spell of cs.spells ?? []) allSpells.push(spell);
            }
        }

        for (const src of ["race", "background", "feat", "class", "item"]) {
            for (const spell of this.character.raw.spells?.[src] ?? []) allSpells.push(spell);
        }

        if (!allSpells.length) return "";

        allSpells = allSpells.toSorted((a, b) => a.definition?.name?.localeCompare(b.definition?.name ?? "") ?? 0);
        
        const spellTabNames = ['spellcasting', 'tab_2', 'tab_3', 'tab_4', 'tab_5', 'tab_6', 'tab_7', 'tab_8', 'tab_9', 'tab_10'];

        const maximumLevel = this.getSpellSlots()?.filter(Boolean).length;
        
        const byLevel: Map<number, DdbSpell[]> = new Map();
        for (const spell of allSpells) {
            const lvl = spell.definition?.level ?? 0;
            if (!byLevel.has(lvl)) byLevel.set(lvl, []);
            byLevel.get(lvl)!.push(spell);
            if (spell.definition?.canCastAtHigherLevel && spell.definition.level != 0){
                Array.from({length: maximumLevel! - (spell.definition.level ?? 0)}, (_, i) => (spell.definition!.level ?? 0) + i + 1).forEach(lvl => {
                    if (!byLevel.has(lvl)) byLevel.set(lvl, []);
                    byLevel.get(lvl)!.push({...spell, upcastLevel: lvl});
                });
            }
        }

        const durations: Record<string, (duration: {durationUnit: string, durationInterval: number}) => string> = {
            "Time": ({durationUnit, durationInterval}) => `Up to ${durationInterval} ${durationUnit.toLowerCase()}${durationInterval > 1 ? 's' : ''}`,
            "Concentration": ({durationUnit, durationInterval}) => `Concentration, up to ${durationInterval} ${durationUnit.toLowerCase()}${durationInterval > 1 ? 's' : ''}`,
        }
        
        const costs: Record<number, string> = {
            1: 'Action',
            3: 'Bonus Action',
            4: 'Reaction',
            6: 'Time: 1 minute',
            7: 'Time: 1 hour',
            8: 'Other'
        }

        return [...byLevel.entries()].map(([lvl, spells]) => {
            return `${spellTabNames[lvl]}:\n${spells.map(spell => `- name: "${this.character.linkName(spell.definition?.name, spell.definition?.description)} ${spell.upcastLevel ? `(Upcast)` : ""}" 
  attack: "${this.getAttackRoll(spell)}"
  range: ${spell.definition?.range?.rangeValue ? `${spell.definition?.range?.rangeValue} ft` : spell.definition?.range?.origin}
  duration: ${durations[spell.definition?.duration?.durationType ?? "None"]?.(spell.definition?.duration ?? {durationUnit: "None", durationInterval: 0}) ?? spell.definition?.duration?.durationType}
  cost: "${costs[spell.definition?.activation?.activationType ?? 8]}"
  damage: ${this.getDamage(spell)}
  type: ${this.getDamageType(spell)}
`).join("")}`
        }).join('\n');
    }
    
    private getAttackRoll(spell: DdbSpell): string {

        if (!spell.definition?.requiresAttackRoll && !spell.definition?.requiresSavingThrow) {
            return '';
        }
        
        const spellcastingAbilityId = spell.spellCastingAbilityId ?? this.character.raw.classes?.find(c => c.id == spell.characterClassId)?.definition?.spellCastingAbilityId ?? this.character.raw.classes?.find(c => c.definition?.spellCastingAbilityId)?.definition?.spellCastingAbilityId;

        const spellAttackBonus = spellcastingAbilityId ?
            (this.character.getSpellcastingModifier(spellcastingAbilityId) +
                this.character.proficiencyBonus +
                (this.character.allModifiers().find(mod => mod.type === "bonus" && mod.subType === "spell-attacks")?.value ?? 0))
            : 0;

        const spellSaveDc = 8 + this.character.proficiencyBonus + this.character.getSpellcastingModifier(spellcastingAbilityId) + (this.character.allModifiers().filter(mod => mod.type === "bonus" && mod.subType === "spell-save-dc")?.sum(m => m.value ?? 0) ?? 0);
       
        if (spell.definition?.saveDcAbilityId) {
            return `DC${spellSaveDc} ${statKeys[spell.definition?.saveDcAbilityId - 1]?.label}`;
        }
        if (spell.activation?.activationType === 1) {
            return Utilities.toModString(spellAttackBonus);
        }
        return '';

    }
    
    private getDamage(spell: DdbSpell): string {
        
        if (spell.upcastLevel){
            const modifiers = spell.definition?.modifiers.filter(mod => mod.type == 'damage' || (mod.type == 'bonus' && mod.subType == 'hit-points')).map(mod => ({usePrimaryStat: mod.usePrimaryStat, baseDice: mod.die, upcastDice: mod.atHigherLevels?.higherLevelDefinitions?.[0]?.dice}));
            
            const diceStrings = modifiers?.map(mod => {
                const diceCount = (mod.baseDice?.diceCount ?? 0) + ((mod.upcastDice?.diceCount ?? 0) * ((spell.upcastLevel ?? 0) - (spell.definition?.level ?? 0)));
                const fixedValue = mod.usePrimaryStat ? this.character.spellcastingModifier : (mod.baseDice?.fixedValue ?? 0);
                return `${diceCount}d${mod.baseDice?.diceValue}${fixedValue ? ` ${Utilities.toModString(fixedValue)}` : ""}`;
            });
            
            return Array.from(new Set(diceStrings)).join(" + ") ?? "";
        }
 
        const diceStrings = spell.definition?.modifiers.filter(mod => mod.type == 'damage' || (mod.type == 'bonus' && mod.subType == 'hit-points')).map(mod => {
            const atLevel = mod.atHigherLevels?.higherLevelDefinitions?.find(hl => hl.level != 1 && hl.level <= this.character.level)?.dice ?? mod.die;
            return atLevel?.diceString + (mod.usePrimaryStat ? ` + ${this.character.spellcastingModifier}` : (mod.die?.fixedValue ? ` + ${mod.die?.fixedValue}` : ""));
        }) ?? []
        
        return Array.from(new Set(diceStrings)).join(" + ") ?? "";
    }
    
    private getDamageType(spell: DdbSpell): string {
        return Array.from(new Set([
                ...spell.definition?.modifiers.filter(mod => mod.type == 'damage').map(mod => mod.friendlySubtypeName) ?? [],
                ...spell.definition?.modifiers.filter(mod => mod.type == 'bonus' && mod.subType == 'hit-points').map(mod => 'Healing') ?? []
           ])).join(", ") ?? "";
    }

}
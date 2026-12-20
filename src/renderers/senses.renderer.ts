import AbstractRenderer from "./abstract.renderer";
import {senses} from "../damageTypes";

export default class SensesRenderer extends AbstractRenderer {
    
    private getProfBonusForSkill(skill: string): number {
        const prof = this.character.findModifiers("proficiency", skill).length > 0;
        const halfProf = this.character.findModifiers("half-proficiency", [skill, 'ability-checks']).length > 0;
        return prof ? this.character.proficiencyBonus : (halfProf ? Math.floor(this.character.proficiencyBonus / 2) : 0);
    }
    
    render(): string {
        const perception = this.character.raw.characterValues.find(c => c.typeId == 5)?.value ?? 10 + this.character.stats.wis.mod + this.getProfBonusForSkill("perception") + (this.character.allModifiers()?.filter(m => m.type === "bonus" && m.subType === "passive-perception").reduce((sum, m) => sum + (m.value ?? 0), 0) ?? 0);
        const investigation = this.character.raw.characterValues.find(c => c.typeId == 6)?.value ?? 10 + this.character.stats.int.mod + this.getProfBonusForSkill("investigation") + (this.character.allModifiers()?.filter(m => m.type === "bonus" && m.subType === "passive-investigation").reduce((sum, m) => sum + (m.value ?? 0), 0) ?? 0);
        const insight = this.character.raw.characterValues.find(c => c.typeId == 7)?.value ?? 10 + this.character.stats.wis.mod + this.getProfBonusForSkill("insight") + (this.character.allModifiers()?.filter(m => m.type === "bonus" && m.subType === "passive-insight").reduce((sum, m) => sum + (m.value ?? 0), 0) ?? 0);

        const otherSenses = this.character.allModifiers()?.filter(m => m.type === "set-base").map(m => ({ senseId: m.entityId, description: `${m.friendlySubtypeName} ${m.value}ft` }));
        const overrides = this.character.raw.customSenses?.filter(s => s.distance != null).map(s => ({ senseId: s.senseId, description: `${senses[s.senseId - 1].name} ${s.distance}ft` }));

        const mapped: string[] = [];
        otherSenses.forEach(sense => mapped[sense.senseId] = sense.description);
        overrides.forEach(sense => mapped[sense.senseId] = sense.description);
            
        const otherSensesString = mapped.filter(s => s != null).join(", ");
            
        return `senses: Passive Perception **${perception}**, Passive Investigation **${investigation}**, Passive Insight **${insight}**, ${otherSensesString}
passive_perception: ${perception}
passive_investigation: ${investigation}
passive_insight: ${insight}
`;
    }
}
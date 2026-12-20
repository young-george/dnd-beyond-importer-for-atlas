import CharacterSheet from "../character-sheet";
import {DnDBeyondImporterSettings, SheetFrontmatter} from "../types";

export default abstract class AbstractRenderer {
    
    character: CharacterSheet;
    pluginSettings: Partial<DnDBeyondImporterSettings>
    existingFrontmatter?: SheetFrontmatter

    constructor(character: CharacterSheet, pluginSettings: Partial<DnDBeyondImporterSettings>, existingFrontmatter?: SheetFrontmatter) {
        this.character = character;
        this.pluginSettings = pluginSettings;
        this.existingFrontmatter = existingFrontmatter;
    }
    
    abstract render(): string;
    
}
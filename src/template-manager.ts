import {App, Modal} from "obsidian";

export default class TemplateManager {

    constructor(private app: App) {
    }
    
    public verifyTemplate() {
        const template = this.app.vault.getAbstractFileByPath('atlas-vtt/statblock-templates/5e-2024-Character-Sheet.atlastemplate');
        
        if (!template){
            const modal = new Modal(this.app);
            modal.setTitle("Template Missing");
            
            modal.contentEl.createEl("p", {text: "The 5e 2024 Character Sheet template is missing. Please install the template from the Armarium"});

            const btnRow = modal.contentEl.createDiv({ cls: "dndbi-import-btn-row" });
            
            const openButton = btnRow.createEl("button", {
                text: "Open Armarium",
                cls: "mod-cta",
            })
            openButton.addEventListener("click", () => {
                window.open("obsidian://atlas-vtt-install?uid=84b6a9acf6503e644507e6a17b00ea53&version=3", "_blank");
                modal.close();
            });
            
            modal.open();
        }
    }
    
}
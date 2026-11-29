import AbstractRenderer from "./abstract.renderer";

export default class DeathSavesRenderer extends AbstractRenderer {
    
    render(): string {
        const successUsed = this.character.useAtlasResource<number>(
            (frontMatter) => frontMatter?.death_save_success?.[0]?.used ?? 0,
            (char) => 3 - (char.raw.deathSaves?.successCount ?? 0)
        );
        const failureUsed = this.character.useAtlasResource<number>(
            (frontMatter) => frontMatter?.death_save_failure?.[0]?.used ?? 0,
            (char) => 3 - (char.raw.deathSaves?.failCount ?? 0)
        );
        
        return `death_save_success:
- name: Success
  max: 3
  used: ${successUsed}
  templateMax: 3
death_save_failure:
- name: Failure
  max: 3
  used: ${failureUsed}
  templateMax: 3`;
    }

}
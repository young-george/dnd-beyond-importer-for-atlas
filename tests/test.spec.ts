import { expect,  it} from "vitest";
import fs from 'fs';
import {DdbApiResponse, SheetFrontmatter} from "../src/types";
import MarkdownBuilder from "../src/markdown.builder";
import '../src/array-extensions';

it.each(fs.readdirSync('tests/ddb-characters'))('%s', async (fileName) => {

    const file = fs.readFileSync(`tests/ddb-characters/${fileName}`, 'utf-8');

    const markdown = MarkdownBuilder.buildMarkdown(JSON.parse(file) as DdbApiResponse, {embedDndBeyond: true, importSkillValues: true});

    await expect(markdown).toMatchFileSnapshot(`snapshots/${fileName}.md`);

});

it('should use existing frontmatter values when enabled', async () => {
    const file = fs.readFileSync(`tests/ddb-characters/artificer.json`, 'utf-8');

    const existingFrontmatter: SheetFrontmatter = {
        hit_dice_pool: [{name: 'Hit Dice (d8)', max: 0, used: 0}, {name: 'Artificer (d8)', max: 5, used: 2}],
        death_save_failure: [{used: 1}],
        death_save_success: [{used: 2}],
        heroic_inspiration: [{used: 1}],
        slots: [
            {name: '1st Level', used: 2}, {name: '2nd Level', used: 1}
        ]
    }
    
    const markdown = MarkdownBuilder.buildMarkdown(JSON.parse(file) as DdbApiResponse, {embedDndBeyond: true, importSkillValues: true, atlasResources: true}, existingFrontmatter);

    await expect(markdown).toMatchFileSnapshot(`snapshots/artificer-atlas-resources.md`);

}); 
# Release Notes

## 1.2.2
- Update 'Automatically register token in Atlas' to use official Atlas token creation APIs. Creating a token with Atlas registration
enabled will now cause Atlas' token creation screen to appear, giving you more control of the appearance of the token (like 
zoom, position, ring appearance, etc.).

## 1.2.1
- Support Atlas' new counters per action/ability use, allowing for more accurate tracking of uses in Atlas.
    - Requires latest version of Atlas and the [5e 2024 character sheet](obsidian://atlas-vtt-install?uid=84b6a9acf6503e644507e6a17b00ea53&version=6) template.
- Integrate with the Atlas Update Hub.

## 1.2.0

### New Features
#### Party Import
- When importing a character, turn on 'Import Party' to import all characters from the connected D&D Beyond campaign.
- D&D Beyond campaign URLs or ids are _not_ supported. The import must be done using a character from the campaign you'd like to import.

#### Per-import settings
- When importing a character or party, you can now override the plugin settings for just that import.
- These settings overrides are stored in the statblock's frontmatter, so they are remembered across refreshes of the character sheet.

#### [BETA] Automatic Atlas registration
- When importing a character or party, the plugin can now automatically register the character(s) as player tokens in the Atlas asset manager.
- When importing a party, the plugin can also automatically register an encounter with all party members as combatants.
- This feature is in beta, and may not work in all cases. Please report any issues.

## 1.1.2
- Fix issue with AC bonuses applying multiple times, and with AC bonuses from unequipped items being applied.
- Fix issue with half-proficiency not being applied to passive skills.
- Fix issue with racial ability score increases applying when they are not supposed to.
- Update saving throw overrides to use the new `_save_override` and `_save_prof` template fields.
- Automatically suggest installation of the required character sheet template if it is not installed.

## 1.1.1
- Improve support for weapon proficiencies.
- Support customised weapon names.
- Link weapon descriptions.
- Improve handling of custom proficiencies.

## 1.1.0
### New Beta Feature: Track resources in Atlas
- Add a new setting `Track resources in Atlas` (disabled by default), which prevents plugin from overwriting Atlas resources when refreshing the character sheet.
- When `Track resources in Atlas` is enabled, the plugin will use the existing values in Atlas for uses of spell slots, hit dice, heroic inspiration, and death saves, instead of overwriting them with values from D&D Beyond.
- You can freely rely on Atlas to track uses of these fields, while still using D&D Beyond for managing the character sheet and other details.
- When this setting is enabled, right-click on the 'Refresh sheet from D&D Beyond' button to force refresh those resources anyway.

### Other Changes
- Fix issue with Unarmed Strike using the wrong To Hit calculation.
- Fix issue with some spells not showing To Hit or DC when they should.
- Show attack roll or save DC in the Spellcasting list section.
- Fix issue with spell damage not including the spellcasting ability modifier when upcasting.
- Invert spell slot tracking, so they appear to count up rather than down.
- Fix issue with spellcasting ability modifier or a fixed value not being included in the damage roll when upcasting.
- Improve handling of when racial Ability Score Increase should be applied.

## 1.0.12
- Improve handling of spell durations, add handling for generic types.

## 1.0.11
- Remove plugin template management, as templates can now be shared through the Armarium.
- Fix issue with spells were missing the spellcasting ability modifier in the damage roll.

## 1.0.10
- Correctly show heroic inspiration and death save results.
- Handle advantage and disadvantage using Atlas' `adv` and `dis` markers, making the relevant rolls automatically roll with Advantage or Disadvantage.
- Include skills with no proficiency in the statblock, to correctly render the dropdown in Atlas Online.
- Fix issue with rendering of initiative in Atlas Online, including advantage/disadvantage.

## 1.0.9
- Fix issue with reaction spells not appearing.
- Fix an issue with spells upcasting all the way to level 9.
- Fix an issue with healing spells not showing dice rolls.
- Warn the user when the `5e (2024) Character Sheet` template is out of date, offering to update it.
- Fix issue with weapon behaviours and damage dice not showing correctly for versatile weapons.

## 1.0.8
- Fix issue with multiline allies/organisations.
- Improve rendering of Uses checkboxes.
- Account for base walking speed overrides.
- Handle the extra ability score increase that can be selected when configuring abilities before selecting a background.
- Remove colours from ▲A and ▼D icons in statblock, as they are not supported in Atlas Online.

## 1.0.7
- Support skill overrides from D&D Beyond. If a skill modifier is overridden in D&D Beyond, the plugin will now import the overridden value instead of the default value.
- Fix issue where some spells would not show an attack roll.
- Improve support for custom skills.
- Show selected class feature options, like selected Eldritch Invocations.

## 1.0.6
- Improve error handling when checking for the 5e character sheet template.

## 1.0.5
- Fix issue with spellcasting costs.

## v1.0.4
- Rewrite HTML styling into Markdown, so that it can be shown properly in Atlas Online.

## v1.0.1
- Add additional spellcasting details, including cost (action, bonus action, reaction), damage dice, damage type.
- Add support for upcasting spells.
- Exclude additional feats from being imported: "Hero's Journey Boon", "Faction Renown", "Neutral Faction Renown", "Subfaction Renown"

## v1.0.0 — Initial Release

- Import any public D&D Beyond character sheet as a Markdown note formatted to work with Atlas VTT.
/**
 * Type definitions for the Atlas VTT plugin API, version 0.5.
 * Documentation: https://atlas-vtt.dev/docs/api
 *
 * Add this file to your source directory and import from it with `import type`. It contains no runtime code.
 *
 * Copyright (C) 2025-2026 Fabian Urbanek. Part of Atlas VTT.
 * SPDX-License-Identifier: AGPL-3.0-only
 */
import type { EventRef, TFile } from 'obsidian';

declare module 'obsidian' {
  interface Workspace {
    /** Triggered when the API is available. Each load of Atlas VTT creates a new instance. */
    on(name: 'atlas-vtt:api-ready', callback: (api: AtlasApi) => unknown, ctx?: unknown): EventRef;
    /** Triggered when Atlas VTT unloads. All registrations made through the API have been removed. */
    on(name: 'atlas-vtt:api-unload', callback: (api: AtlasApi) => unknown, ctx?: unknown): EventRef;
  }
}

export interface ApiVersion {
  readonly major: number;
  readonly minor: number;
}

/** Takes back what a call added: the setting, the overlay. Calling it again, or after Atlas unloaded, does nothing. */
export type Remove = () => void;

/** Fills `el`, a row of Appearance settings, while the panel shows it; what it returns runs when the panel goes. */
export type SettingMount = (el: HTMLElement) => (() => void) | void;

/** The layer over one Atlas view where plugins put panels of their own. */
export interface ViewOverlayHost {
  /**
   * Fills the view above the map and Atlas's own panels and below Atlas's dialogs; takes no pointer events itself, its
   * children do. Map keys, map paste and map pointer tools never run for an event whose target is inside it. The same
   * element for every call on the same view; it carries the Atlas theme's variables, and
   * `--atlas-overlay-corner-room`: the height from the view's bottom edge that Atlas's controls at its bottom left take
   * (online play's button), `0px` where there are none. It has the attribute `data-atlas-corner-busy` while a menu of
   * those controls is open.
   */
  readonly el: HTMLElement;
  /** Calls `listener` once, when the view closes and takes `el` with it. */
  readonly onGone: (listener: () => void) => Remove;
  /** While true, Atlas's view under the layer is inert (no focus, no presses), as under one of Atlas's own dialogs. False again, the view closing or Atlas unloading ends it. */
  readonly setModal: (modal: boolean) => void;
}

/** A picture Atlas draws over every token's ring, sized by the ring and turned with the token's art. */
export interface TokenOverlay {
  /** The picture's URL; a data URL keeps it offline. */
  readonly image: string;
  /** The picture's width in ring diameters: 1 fits the ring, more reaches past it. */
  readonly span: number;
}

/** A token on the map a companion can follow and move. */
export interface TokenHandle {
  readonly id: string;
  /** The nameplate's name; empty for a token that has none. */
  readonly name: string;
  /** World pixels, as tokens are stored. `cellSize` turns them into cells. */
  readonly x: number;
  readonly y: number;
  /** The library token it was placed from (`libraryTokens.list`), where it was placed from one. */
  readonly assetId?: string;
  /** The vault path of its picture. */
  readonly imagePath: string;
  /** Its live colour (Ring Color, `tokens.setColour`), `#rrggbb`; null for none. */
  readonly ringColour: string | null;
}

/** A row a companion adds to the menu of a token on the map. */
export interface TokenMenuItem {
  /** The row's words, in the user's language. */
  readonly title: string;
  /** An icon's id, as Obsidian's `setIcon` takes one. */
  readonly icon?: string;
  /**
   * Called when the GM chooses the row. `token` is the one the menu was opened on; `tokens` are those the row
   * acts on, as Atlas' own rows do: the selected tokens when `token` is one of them, otherwise `token` alone.
   */
  readonly onClick: (token: TokenHandle, tokens: readonly TokenHandle[]) => void;
}

/** Where a companion puts a token. */
export interface TokenMove {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

/** How a move is recorded. */
export interface PlaceOptions {
  /**
   * True while the token is still on its way: the move is applied but not
   * recorded, so a companion feeding a position many times a second neither
   * fills the undo history nor leaves a step per frame. Place once more
   * without it to record where the token came to rest. That one step holds
   * only the last move: undoing it puts the token back where the last moving
   * place left it, not where the moves began.
   */
  readonly moving?: boolean;
}

/** Options for `dice.roll`. */
export interface DiceRollOptions {
  /** Label shown on the roll card (for example, the book or creature name). */
  readonly label?: string;
  /** Subtitle or ability name shown on the roll card. */
  readonly abilityName?: string;
  /** Advantage or disadvantage override. */
  readonly advantage?: 'advantage' | 'disadvantage';
  /** The window document the roll came from, so a pop-out window shows the roll card when no map is visible there. */
  readonly document?: Document;
  /** A collection whose dice a bare bonus (`+6`) rolls with, where it has its own; else the dice it rolls with without one. */
  readonly collectionId?: string;
}

/** What Atlas VTT offers other plugins: `app.plugins.plugins['atlas-vtt'].api`. */
export interface AtlasApi {
  /** Stays 0.3 for the companions that take one exact version; `currentApi` says what the API offers. */
  readonly apiVersion: ApiVersion;
  readonly currentApi: ApiVersion;
  readonly atlasVersion: string;
  /** Since API 0.4. */
  readonly companions: CompanionsApi;
  readonly appearance: {
    /** Adds a row to Appearance settings, after Atlas's switches and above the colours; the welcome wizard shows it too. */
    readonly addSetting: (mount: SettingMount) => Remove;
  };
  readonly tokens: {
    /** Draws `overlay` over every token on the map, in the player window too. */
    readonly addOverlay: (overlay: TokenOverlay) => Remove;
    /** Adds a row to the menu of every token on the map, in the GM's window, after Atlas' own and before Delete. */
    readonly addMenuItem: (item: TokenMenuItem) => Remove;
    /** The tokens the GM sees on the map in front: on the level shown, none kept beside the map; empty where no map is open. */
    readonly list: () => readonly TokenHandle[];
    /** World pixels one grid cell spans, so a companion can work in cells; null without a map. */
    readonly cellSize: () => number | null;
    /** Calls `listener` whenever that map changes, including which map it is. */
    readonly onChange: (listener: () => void) => Remove;
    /** Moves tokens together, so several that moved at once arrive at once; a token `tokens` does not list stays where it is. */
    readonly place: (moves: readonly TokenMove[], options?: PlaceOptions) => void;
    /**
     * Gives the tokens `ids` names (on the map `list` reads) a live colour, as the token menu's Ring Color does, or takes it
     * away (`null`); `#rrggbb`. Players online see it at once. One undo step; ids it does not list are skipped.
     */
    readonly setColour: (ids: readonly string[], colour: string | null) => void;
  };
  /** The rings a token can wear, and the vault's own rings plugins add: the GM picks them in Atlas's ring panel. */
  readonly rings: RingsApi;
  readonly statblocks: {
    /** The library's templates, built-ins first, then the vault's by name; only built-ins until the library has read the vault. */
    readonly templates: () => readonly TemplateSummary[];
    /**
     * Draws a statblock into `host` as the panel beside a native statblock note draws it, with the same
     * classes and widths, and its values edited in place. What needs a note is left out: the card's
     * menu (editing, changing or copying the template, Properties), linking tokens and rests; the
     * art is chosen in Atlas's token panel and handed to the plugin (`art`).
     */
    readonly sheet: (host: HTMLElement, props: StatblockSheetProps) => SheetHandle;
  };
  readonly gameSystems: {
    /** The built-in game systems, then the user's by name; only built-ins until Atlas has opened the user's. */
    readonly list: () => readonly GameSystemSummary[];
  };
  readonly collections: {
    /** The library's collections, as the asset manager lists them; none until Atlas has read the library. */
    readonly list: () => readonly CollectionSummary[];
    /** The collection new content goes to when none is chosen; null until Atlas has read the library. */
    readonly defaultId: () => string | null;
    /** Opens Atlas's dialog for a new collection; resolves with the collection made, or null when it was closed. */
    readonly createWithDialog: () => Promise<CollectionSummary | null>;
  };
  /** Tokens of the library, as the asset manager's Tokens tab shows them; `tokens` are those on the map. */
  readonly libraryTokens: {
    /** The library tokens of a collection, in no set order. Rejects a collection the library does not hold. */
    readonly list: (collectionId: string) => Promise<readonly LibraryTokenSummary[]>;
    /**
     * Makes a library token as Atlas's token creator does: the art converted and cropped into the
     * ring, written to Atlas's assets folder with a thumbnail, and the token recorded in the
     * collection. With `whole` the GM can move all of the art in Edit token and let it come over the ring. Rejects input that is not a token, and a collection the library does not hold.
     */
    readonly create: (token: NewToken) => Promise<CreatedToken>;
    /**
     * Changes a library token in place: it keeps its id, so encounters keep it, and new art is written over its art file
     * as the token editor writes it, so maps that placed it and notes that name its picture show the new art. Resolves
     * with the token's id and art path, or null when no token has that id. Rejects input that is no change.
     */
    readonly update: (id: string, change: TokenChange) => Promise<CreatedToken | null>;
    /**
     * Deletes library tokens with the art no other token uses, without asking, and takes them out of encounters (one left
     * empty goes too). Copies on maps are not looked for. Ids that name no token are skipped.
     */
    readonly remove: (ids: readonly string[]) => Promise<void>;
    /** Where a token's ring lies over the picture it is made from, so a plugin can frame art to show whole inside it. */
    readonly ring: () => TokenRing;
  };
  /** Maps of the library, as the asset manager's Maps tab shows them. */
  readonly libraryMaps: {
    /**
     * Makes a library map as Atlas's map creator does: the image optimised and written to Atlas's assets folder with a
     * thumbnail, recorded in the collection, and optionally creates a scene on it (`createScene`). Rejects invalid
     * input and a collection the library does not hold.
     */
    readonly create: (map: NewMap) => Promise<CreatedMap>;
  };
  readonly books: {
    /** Registers the plugin that reads books; the Books tab shows while one is registered. */
    readonly setProvider: (provider: BookProvider) => Remove;
    /** Adds the provider's book to the library or changes it, keeping its tags and a name the user gave it. Rejects while no provider is registered. */
    readonly upsert: (book: BookUpsert) => Promise<void>;
    /** Removes one of the registered provider's books from the library; an id that names none of its books is skipped. Rejects while no provider is registered. */
    readonly remove: (id: string) => Promise<void>;
    /** The library's books, of every provider, once Atlas has read them: an empty list means the library holds none. */
    readonly list: () => Promise<readonly BookSummary[]>;
  };
  readonly assetManager: AssetManagerApi;
  readonly playerView: {
    /**
     * Shows a picture to the players as Atlas's "Display on player view" shows an image of the vault: in the player
     * window and at an online table, as a handout the player window's bar takes back. The picture is PNG or WebP bytes,
     * kept in one file of Atlas's that `name` names, which the next picture shown replaces. Resolves with whether
     * players are shown a picture once Atlas's display has had it (the one before, where this one was refused): false where neither the player window nor an online
     * table is open (Atlas has said so to the GM), and then nothing of the call stays. Rejects bytes that are no PNG or
     * WebP, writing nothing.
     */
    readonly showImage: (image: ArrayBuffer, name: string) => Promise<boolean>;
    /**
     * Whether players are shown a handout now: a displayed image, in the player window or at an online table, or the
     * loot window. It is what the player window's bar reads to offer its take-back.
     */
    readonly handoutShown: () => boolean;
    /** Calls `listener` whenever `handoutShown` may answer differently. */
    readonly onHandoutChange: (listener: () => void) => Remove;
    /** Takes the handout back from the players, as the bar's button does. */
    readonly takeBackHandout: () => void;
  };
  readonly views: {
    /**
     * Brings an Atlas tab to the front (the active one where it is Atlas's, else Atlas's map, else a start page, opened
     * where none is) and gives the element Atlas lays over that view for plugins' own panels. Null where no tab could open.
     */
    readonly overlayHost: () => Promise<ViewOverlayHost | null>;
  };
  readonly dice: {
    /**
     * Rolls `formula` (for example `"2d6+3"` or `"1d20+5 adv"`) with Atlas's dice: into the dice log and 3D dice tray
     * of an open map on screen (else an open map), and shown at the top right of `options.document` (or the active
     * window) where no map on screen there shows it. Returns `false` if the formula is refused or nothing can roll it.
     */
    readonly roll: (formula: string, options?: DiceRollOptions) => boolean;
    /**
     * `text` in pieces, as Atlas reads rolls in statblock texts and notes: its words (`formula` null) and every roll
     * written in it with the formula `roll` takes for it (`"Hit: 2d6 + 3"` gives `"Hit: "` and `"2d6 + 3"` → `"2d6+3"`).
     * The pieces put together are `text`.
     */
    readonly rolls: (text: string) => readonly { readonly text: string; readonly formula: string | null }[];
  };
}

/** A kind of statblock a game system writes ("Creature", "Hazard"), and the template it starts from. */
export interface StatblockRoleSummary {
  readonly id: string;
  /** In the system's words. */
  readonly name: string;
  /** A template of the library, as `statblocks.templates` names it. */
  readonly templateId: string;
}

/** A game system: built into Atlas, or one the user saved. */
export interface GameSystemSummary {
  readonly id: string;
  readonly name: string;
  readonly builtIn: boolean;
  /** Never empty: a system that names no kinds has the generic creature and NPC. */
  readonly statblockRoles: readonly StatblockRoleSummary[];
}

/** A collection of the library: where tokens go. */
export interface CollectionSummary {
  readonly id: string;
  readonly name: string;
  /** The game system it was set from, one `gameSystems.list` names; null for none. */
  readonly systemId: string | null;
  /** The kinds of statblock it writes: its own where its settings set them, else its system's; never empty. */
  readonly statblockRoles: readonly StatblockRoleSummary[];
}

/**
 * A square over a picture, all three in fractions of the picture's width: its left edge, its top edge (also by the width,
 * so 1 is the middle of a picture twice as tall as wide) and its side. It may reach past the picture's edges.
 */
export interface PictureSquare {
  readonly x: number;
  readonly y: number;
  readonly side: number;
}

/**
 * Since API 0.5. The whole art behind a token's square `image`, as Create tokens keeps it: Atlas draws this picture in
 * place of the square one, so in Edit token the GM can move and zoom all of it and let it come over the ring (Overflow).
 * Until then the ring cuts it.
 */
export interface WholeArt {
  /** The art's bytes, of any proportions: a still PNG, JPEG, WebP, GIF or BMP of at most 16 MiB. See-through art gets vellum behind it. */
  readonly image: ArrayBuffer;
  /**
   * The square of this picture that the token's `image` shows. Atlas lays the art so that it lies in the ring as `image`
   * alone would, by `libraryTokens.ring()`. A token holds art 3 token diameters long: of a longer
   * picture, what lies farthest from this square is cut off, and the rest lies where it did.
   */
  readonly frame: PictureSquare;
}

/** A library token to make. */
export interface NewToken {
  readonly collectionId: string;
  readonly name: string;
  /** The art's bytes: a PNG, JPEG, WebP, GIF or BMP. */
  readonly image: ArrayBuffer;
  /** Since API 0.5: the art `image` is a square of, for a still `image`. An older Atlas ignores it and makes the token from `image`. */
  readonly whole?: WholeArt;
  /** The statblock note the token links; the note need not exist yet, and nothing is written into it. */
  readonly statblockPath?: string;
  /**
   * The token's tags, as the asset manager's tag sidebar lists them: each trimmed and registered in the collection, an
   * empty one left out, one the collection has already in its spelling (case and spaces aside), and each once.
   */
  readonly tags?: readonly string[];
  /** Its ring and colour, which its placed tokens follow; left out, Atlas's default ring. See-through art in a ring gets vellum behind it, as in Create tokens. */
  readonly look?: LookInput;
  /**
   * Since API 0.5: what your plugin knows the token by, a text of at most 200 characters, best begun with your plugin's
   * id. It is kept with the token and listed with it, whatever the GM renames it to and wherever they move it, so a call
   * cut off before it answered can be told from one that made nothing. The GM never sees it. An older Atlas ignores it.
   */
  readonly key?: string;
  /** Since API 0.5: `true` makes the token a player character, as "Make player character" in the asset manager does: it stands under Players, and sees once placed on a map. An older Atlas ignores it. */
  readonly playerCharacter?: boolean;
}

/** A token for the token creator (`assetManager.createTokens`): what `libraryTokens.create` takes, but for the collection, which the GM chooses there. */
export type TokenForCreator = Omit<NewToken, 'collectionId'>;

/** A token the GM made in the token creator, as they left it there. */
export interface TokenMadeByGm extends CreatedToken {
  readonly name: string;
  readonly collectionId: string;
}

/** What to change on a library token; a field left out stays. */
export interface TokenChange {
  readonly name?: string;
  /**
   * New art's bytes (PNG, JPEG, WebP, GIF, BMP), converted and cropped into the ring as `create` does. Where the GM gives
   * the token other art while the call runs, theirs stays, and the call makes the rest of the change.
   */
  readonly image?: ArrayBuffer;
  /**
   * Since API 0.5: the art the new `image` is a square of; refused without `image`. It takes the place of the whole art the
   * token had. New art without it leaves the token no whole art.
   */
  readonly whole?: WholeArt;
  /** The statblock note the token links. Since API 0.5 `null` takes its link away; an older Atlas refuses it. Neither note is written. */
  readonly statblockPath?: string | null;
  /** Tags that replace the token's own, taken as `create` takes them; left out, the token keeps its tags. */
  readonly tags?: readonly string[];
  /**
   * Its ring and colour, as `LookInput` says; `null`: none of its own, so Atlas's default ring. Its placed tokens follow
   * them on every map, but for what was changed on a placed token itself.
   */
  readonly look?: LookInput | null;
  /**
   * Since API 0.5: `true` makes the token a player character, `false` no longer one. Tokens already on a map keep the
   * sight they have. An older Atlas ignores it beside other changes and refuses it alone: ask for API 0.5 first.
   */
  readonly playerCharacter?: boolean;
}

/** A library token made by `libraryTokens.create` or changed by `libraryTokens.update`. */
export interface CreatedToken {
  readonly id: string;
  /** The vault path of its art: a statblock note whose `image` names it shows the token's art. */
  readonly imagePath: string;
}

/** A library token as `libraryTokens.list` names it. */
export interface LibraryTokenSummary {
  readonly id: string;
  readonly name: string;
  /** The vault path of its art. */
  readonly imagePath: string;
  /** The statblock note it links, where it links one. */
  readonly statblockPath?: string;
  /** Its tags, by the names the asset manager shows. */
  readonly tags: readonly string[];
  /** Its own ring and colour, where it has one: its placed tokens follow them. */
  readonly look?: LookSummary;
  /** Since API 0.5: when it was last changed, in milliseconds since 1970; any change of it sets it, the GM's too. */
  readonly modifiedAt?: number;
  /** Since API 0.5: the key it was made with (`NewToken.key`), where it was made with one. */
  readonly key?: string;
  /** Since API 0.5: there, and `true`, for a player character. */
  readonly playerCharacter?: true;
}

/** A circle over a picture, in fractions of the picture's side from its top-left corner. */
export interface PictureCircle {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

/**
 * Where the ring of a medium token at ring size 1 lies over a picture handed to `libraryTokens.create` or
 * `libraryTokens.update`: its art shows inside `opening` and nowhere else, and `outer` is the ring's outer edge.
 */
export interface TokenRing {
  readonly opening: PictureCircle;
  readonly outer: PictureCircle;
  /**
   * The ring's own picture, as a URL a page can draw: centred on `outer` and as wide, at its own proportions, it is the
   * ring Atlas draws on the map, in the colour of a token that has no ring colour of its own.
   */
  readonly picture: string;
}

/** A library map to make. */
export interface NewMap {
  readonly collectionId: string;
  readonly name: string;
  /** The map's bytes: a PNG, JPEG, WebP, GIF or BMP. */
  readonly image: ArrayBuffer;
  /** The map's tags, as the asset manager's tag sidebar lists them. */
  readonly tags?: readonly string[];
  /** Also creates an empty scene on this map in the same collection. */
  readonly createScene?: boolean;
}

/** A library map made by `libraryMaps.create`, with the scene made on it where asked. */
export interface CreatedMap {
  readonly id: string;
  /** The vault path of its stored map image. */
  readonly mapFilePath: string;
  readonly sceneId?: string;
  readonly scenePath?: string;
}

/**
 * A picture handed to the API: new bytes (PNG, JPEG, WebP, AVIF, GIF or WebM, at most 16 MiB for a still, 32 MiB for one that moves), which Atlas copies
 * at the call, or a picture already in the vault by its path. A ring keeps a copy beside its file either way. Where a
 * still is asked for (a ring's picture, shape and background), a picture that moves (WebM, an animated GIF, WebP or PNG)
 * is refused.
 */
export type PictureInput = ArrayBuffer | { readonly path: string };

/**
 * The ring a library token wears and its colour. A field left out, or `undefined`, stays as it is; what the GM chose
 * besides in Atlas's ring panel (background, art) always does.
 */
export interface LookInput {
  /** A ring's id (`rings.list`); `null` wears no ring. A ring that is deleted later shows as the default ring. */
  readonly ring?: string | null;
  /**
   * `#rrggbb`, which dyes a ring whose `colouring` is `'recolour'`; white is no colour, `null` goes back to none of its
   * own. A placed token's live colour (`tokens.setColour`) wins over it.
   */
  readonly colour?: string | null;
}

/** The ring and colour a library token has of its own; a field left out where it follows Atlas's default. Frozen. */
export interface LookSummary {
  readonly ring?: string | null;
  readonly colour?: string;
}

/**
 * Where a ring leaves the art visible: a circle, in fractions of the ring picture's half width, from the picture's centre
 * (`y` below it). `x` lies within -1 to 1, `y` within the picture: as far as its height by its width, up or down.
 */
export interface RingOpeningSummary {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  /** With a `shape`: how far the whole opening reaches from that centre, in the same unit, whichever side is most. */
  readonly reach?: number;
}

/** A ring a token can wear: one that comes with Atlas, or one of the vault's own (`atlas-vtt/rings/`). Frozen. */
export interface RingSummary {
  /** What a look names it by (`LookInput.ring`). Built-in ones start with `atlas:`. */
  readonly id: string;
  readonly name: string;
  readonly tags: readonly string[];
  readonly builtIn: boolean;
  /** It has a moving picture beside its still. */
  readonly animated: boolean;
  readonly opening: RingOpeningSummary;
  /** The picture's height by its width. */
  readonly aspect: number;
  /** The picture's width in token diameters: 1 fits the square, more reaches past it. */
  readonly span: number;
  /** `'recolour'`: a token's colour dyes it. */
  readonly colouring: 'recolour' | 'none';
  readonly author?: string;
  readonly licence?: string;
  /** The name the plugin that added it gave it (`NewRing.source`), or the file an import made it from. */
  readonly source?: string;
  /** Its still picture, as an address a page can draw. */
  readonly picture: string;
  /** Its shape (an opening that is no circle), as an address a page can draw. */
  readonly shape?: string;
  /** What it brings to lie behind the art, as an address a page can draw. */
  readonly background?: string;
}

/** A ring a plugin adds to the vault. It is the vault's own from then on: it stays when the plugin goes. */
export interface NewRing {
  /** At most 120 characters. */
  readonly name: string;
  /** The still picture, which must be see-through where the art shows; one that moves is refused. */
  readonly picture: PictureInput;
  /** A moving picture (WebM, an animated GIF, WebP or PNG) played in place of the still: in view, as many at once as the device plays. */
  readonly animation?: PictureInput;
  readonly tags?: readonly string[];
  /**
   * Where the art shows, in fractions of the picture's half width from its centre. Left out, Atlas finds it from the
   * picture's transparency, as its own import does, and with it `span`, the proportions and a `shape` for an opening
   * that is no circle; a picture without a see-through opening is then refused.
   */
  readonly opening?: RingOpeningSummary;
  /** For an opening that is no circle: a still as large as the ring's, opaque where the art may show. */
  readonly shape?: PictureInput;
  /** Within 0.5 to 3. Left out: what was found, else 1. */
  readonly span?: number;
  /** Left out: `'recolour'`. */
  readonly colouring?: 'recolour' | 'none';
  /** A still behind the art that the ring brings along, as a Foundry ring set does. */
  readonly background?: PictureInput;
  readonly author?: string;
  readonly licence?: string;
  /**
   * The plugin's own name for this ring. Adding a ring with a `source` an own ring has already changes that ring in
   * place, keeping its id, so tokens that wear it keep wearing it. Start it with the plugin's id: an import names its
   * rings by their file names.
   */
  readonly source?: string;
}

/** What to change on a ring; a field left out stays. A new picture replaces the one before; `null` takes an optional one away. */
export type RingChange = {
  readonly [K in keyof NewRing]?: K extends 'animation' | 'shape' | 'background' ? NewRing[K] | null : NewRing[K];
};

/** The rings a token can wear, and the vault's own that plugins add. */
export interface RingsApi {
  /**
   * Built-in rings first, then the vault's own by name; an own ring is listed once its file and its picture are both in the
   * vault. Right after Atlas starts, the vault's own may not be read yet: `list` answers with the rings known then, and
   * `onChange` tells when the rest are there. `add`, `update`, `remove` and a look that names a ring wait for them.
   */
  readonly list: () => readonly RingSummary[];
  /** The ring a token without a choice wears; null where the GM chose none. */
  readonly defaultId: () => string | null;
  /**
   * Writes the ring and its pictures into the vault and resolves with it as `list` names it. Rejects what is no ring,
   * pictures past 16 MiB for a still, 32 MiB for one that moves, and a picture without an opening where none was given; nothing is written then.
   */
  readonly add: (ring: NewRing) => Promise<RingSummary>;
  /** Changes an own ring in place; null where no ring has that id. Rejects a built-in ring, and one a newer Atlas wrote. */
  readonly update: (id: string, change: RingChange) => Promise<RingSummary | null>;
  /** Puts an own ring and its pictures in the vault's trash. Tokens that wore it show the default ring. An id of no own ring does nothing. */
  readonly remove: (id: string) => Promise<void>;
  /** Calls `listener` whenever a ring came, changed or went: also when Atlas has read the vault's own after its start, and through sync from another device. */
  readonly onChange: (listener: () => void) => Remove;
}

/** A statblock template of the library. */
export interface TemplateSummary {
  readonly id: string;
  /** The name pickers show: a built-in's own, else its file's name. */
  readonly name: string;
  readonly builtIn: boolean;
}

/** What a statblock sheet draws and edits. */
export interface StatblockSheetProps {
  /** A template of the library, built-in or a vault file. */
  readonly templateId?: string;
  /**
   * A template not in the library yet, as its `.atlastemplate` file would hold it (its JSON value);
   * wins over `templateId`. A template Atlas cannot read draws no card, and the sheet says why.
   */
  readonly template?: unknown;
  /** The statblock's values, shaped as a native statblock note's properties. */
  readonly values: Readonly<Record<string, unknown>>;
  /** Called with all the values, a copy, after every edit that changed them. */
  readonly onChange: (values: Record<string, unknown>) => void;
  /**
   * The art the card's Image block shows, where no note holds it. A click on the socket opens Atlas's
   * token panel, as beside a note, and a trash on the socket's art takes it away; Atlas writes
   * nothing and hands the choice to `onChoose`. Without it the socket shows the image value and
   * takes no clicks.
   */
  readonly art?: SheetArt;
  /**
   * Words about values, by the key of the value each is about: a template field's key, or
   * `<key>.<n>` for the value in column n (from 0) of a Table's first row. A mark on a part of a
   * value the sheet does not draw on its own shows beside that value.
   */
  readonly marks?: Readonly<Record<string, FieldMark>>;
  /** Called with a mark's key when the user accepts the value it doubts; without it a doubt has no check. */
  readonly onAccept?: (key: string) => void;
  /**
   * Called with the key of the value under the pointer whenever it changes, and with null once the
   * pointer leaves the values: a field's key (the first of a block that shows several), or
   * `<key>.<n>` over a value of a Table's first row.
   */
  readonly onHover?: (key: string | null) => void;
  /**
   * Called with a value's key when the user asks to show where it stands in the plugin's source: a
   * crosshair button beside the value under the pointer. Without it the sheet has no such button.
   */
  readonly onFix?: (key: string) => void;
}

/** A word about a value of a statblock sheet. */
export interface FieldMark {
  /** In plain words, in the user's language: the sheet shows it as it is, in the mark's tooltip. */
  readonly text: string;
  /**
   * `doubt` (also without a tone): a warning with a check that calls `onAccept`. `changed`: a small dot
   * in the muted text colour saying the plugin changed the value, with no check.
   */
  readonly tone?: 'doubt' | 'changed';
}

/** The art a statblock sheet's Image block shows, and where the token panel's choice goes. */
export interface SheetArt {
  /** Any address an image loads from (a vault resource path, a `blob:` or `data:` address); null for an empty socket. */
  readonly src: string | null;
  /** Since API 0.5: the vault path of the file `src` shows, where it shows one. Art of a library token is drawn with that token's look. */
  readonly imagePath?: string;
  /** The collection whose tokens the panel lists; Atlas's default collection without it. */
  readonly collectionId?: string;
  /** Since API 0.5: a way to art that only the plugin has, as a button over the panel's choices. `label` is shown as it is; the panel closes, then `run` is called. */
  readonly pick?: { readonly label: string; readonly run: () => void };
  readonly onChoose: (choice: ArtChoice) => void;
}

/** What the user chose in a sheet's token panel: a library token, a vault image, or no art. */
export type ArtChoice =
    | {
  readonly kind: 'token';
  readonly tokenId: string;
  /** The vault path of the token's art. */
  readonly imagePath: string;
  readonly name: string;
  /** The statblock note the token links; null for none. */
  readonly linkedNote: string | null;
}
    | { readonly kind: 'image'; readonly path: string }
    | { readonly kind: 'remove' };

/** A sheet shown by `statblocks.sheet`. */
export interface SheetHandle {
  /** Draws the sheet with new props; values alone change in place, keeping focus and what is being typed. */
  update(props: StatblockSheetProps): void;
  /**
   * Commits a value still being typed (calling `onChange`), then takes the sheet out of its element.
   * Calling it again, or after Atlas unloaded, does nothing.
   */
  destroy(): void;
}

/** The books part of the plugin API: the provider that reads books, and the books it hands Atlas. */

/**
 * What a book provider says of a book: one line, shown with the book's name where the pointer rests on its cover, and
 * how far a reading is (0 to 1) while it runs, a bar along the cover's foot.
 */
export interface BookStatus {
  readonly line: string;
  readonly progress: number | null;
  /** The book was added and has not been opened since: its cover carries a quiet mark until it is. */
  readonly unopened?: boolean;
}

/**
 * A book the provider is adding: shown on the Books tab, in its collection, from the moment the add begins until the
 * provider lists it no more, by then a book of the library.
 */
export interface PendingBook {
  /** The provider's own key for the add, the same while it runs. */
  readonly key: string;
  /** Shown on its card, which has no cover yet. */
  readonly name: string;
  readonly collectionId: string;
  /** How far the add has come, 0 to 1; null while the provider cannot say (the add waits its turn). */
  readonly progress: number | null;
  /**
   * The book's id once the provider knows it. While the add is listed, the book's own card is not shown; once it is
   * no longer listed, the book's card takes the place of the add's.
   */
  readonly bookId?: string | null;
  /**
   * The cover's width divided by its height, once the provider knows it; null or left out before. The card takes the
   * cover's shape from it, so the cover that follows stands in the same place.
   */
  readonly aspect?: number | null;
}

/** A box on screen, in CSS pixels of the window from its top left corner. */
export interface BookRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A row a book provider adds to a book's menu in the asset manager. */
export interface BookMenuItem {
  readonly title: string;
  /** A Lucide icon id, as Obsidian's `setIcon` takes it. */
  readonly icon: string;
  readonly run: () => void;
}

/** A page the user bookmarked in a book, offered when linking a map pin to a book page. */
export interface BookBookmark {
  readonly bookId: string;
  /** 1-based page number, matching `BookPageLink.page`. */
  readonly page: number;
  /** The user's name for the bookmark, or `''` if unnamed. */
  readonly name: string;
}

/** What a provider tells of a page it shows (`BookProvider.showPage`). */
export interface PageShown {
  /** The page's width over its height, as soon as it is known: Atlas shapes the box to it. */
  sized(aspect: number): void;
  /** The page is drawn: Atlas takes away what it showed while it waited. */
  drawn(): void;
  /** The page cannot be shown (the book or its PDF is missing, the page is past its end): Atlas says so in the box. */
  failed(): void;
}

/** A pinned book-page preview placed in the companion's book stash (`BookProvider.stashPage`). */
export interface StashPageRequest {
  readonly bookId: string;
  readonly label: string;
  /** Optional thumbnail data URL of the rendered page; provider falls back to the book's cover when omitted. */
  readonly thumbnail?: string | null;
  /** Where the preview stands on screen (window CSS pixels) as it enters the stash, so it can fly into its stash card. */
  readonly from?: BookRect | null;
  /** Corner radius of the preview in CSS pixels, matching its frame during flight. */
  readonly corner?: number | null;
  /** Where the preview will stand on screen (window CSS pixels) when brought back out of the stash. */
  readonly target?: () => BookRect | null;
  readonly onShow: () => void;
  readonly onClose: () => void;
}

/**
 * The plugin that reads books: Atlas shows its books on the asset manager's Books tab and asks it to open, add and
 * delete them. Only one provider is registered at a time.
 */
export interface BookProvider {
  /** The plugin's id; books it hands in are recorded as its own. */
  readonly id: string;
  /**
   * Opens the book; the asset manager closes first. `from` is where the book's cover stood on the Books tab as the
   * asset manager began to close, for a provider that shows the book coming from there. A book opened elsewhere than
   * from its card is opened without it, and a provider may ignore it.
   */
  open(bookId: string, from?: BookRect): void;
  /** Opens the book at a link's place: `subpath` is the link's part after `#`, such as `page=12&rect=72,500,300,540`. */
  openAt?(bookId: string, subpath: string): void;
  /**
   * Draws one page of the book, the one a link's `subpath` names, into `host`, a box of Atlas's, and nothing else: no
   * reader around it. The page fills the box (its shape is the page's once `sized` was told) sharp at the screen's pixel
   * density. While the box changes size the page drawn is stretched with it, and drawn anew, sharp, once the size holds
   * still. Returns what takes it away again; nothing is drawn after that.
   */
  showPage?(bookId: string, subpath: string, host: HTMLElement, shown: PageShown): Remove;
  /** Places a pinned book-page preview in the provider's book stash beside stashed books; returns a remover that takes it out silently. */
  stashPage?(request: StashPageRequest): Remove;
  /** Lets the user choose a PDF to add to the collection (the Books tab's Create and empty state). */
  add(collectionId: string): void;
  /** A PDF dropped on the Books tab, to add to the collection. */
  drop(file: File | TFile, collectionId: string): void;
  /** The book's status line and reading progress; null for none. */
  status(bookId: string): BookStatus | null;
  /** Calls `listener` whenever a status, a menu or the books being added may have changed. */
  subscribe(listener: () => void): Remove;
  /** The books being added now, in the order they are added: the first is under way, the others wait their turn. */
  pending?(): readonly PendingBook[];
  /**
   * Shows the book for reading inside `host`, a box of Atlas's that the provider fills, and returns what takes it
   * away again. Atlas calls it each time the place comes on screen and calls the remover as it leaves. While the book
   * holds the keys, those pressed in `host` reach its elements and go no further.
   */
  show?(bookId: string, host: HTMLElement): Remove;
  /**
   * Searches the text of the books of `collectionId` for `query` and shows what it finds inside `host`, a box of
   * Atlas's under the Books tab's books, and returns what takes it away again. While the box stays, Atlas calls it again
   * with the same box whenever the query or the collection changes, for the new results in place of the old, and calls
   * the remover it was last given as the box leaves. A result the provider opens closes the asset manager first
   * (`assetManager.close`).
   */
  search?(query: string, collectionId: string, host: HTMLElement): Remove;
  /** Rows of its own for the book's menu, after Atlas's Open. */
  menu?(bookId: string): readonly BookMenuItem[];
  /** Pages the user bookmarked across the provider's books, offered when linking a map pin. */
  bookmarks?(): Promise<readonly BookBookmark[]>;
  /**
   * The user deleted the book in the asset manager (after confirming), or the collection it was in; Atlas has removed
   * it from the library. The provider deletes everything it kept of the book, such as what the user marked in it, and
   * leaves what was made from it (notes, tokens) and its PDF, which Atlas moves to the trash itself where the user asked.
   */
  forget(bookId: string): Promise<void>;
  /**
   * The book is in another collection now. `by` says who put it there: `'user'` moved it in the asset manager;
   * `'atlas'` placed it (its collection was renamed or deleted, a hand-in named a collection the library does not
   * hold, or books were placed as the provider registered).
   */
  collectionChanged(bookId: string, collectionId: string, by: 'user' | 'atlas'): void;
}

/** A book as a provider hands it to `books.upsert`. */
export interface BookUpsert {
  /** The PDF's SHA-256. */
  readonly id: string;
  /** The provider's name for the book. A name the user gave it in Atlas is shown instead, and an upsert never changes it. */
  readonly name: string;
  /**
   * Where the book goes. Null, or a collection the library does not hold, leaves the book where it is, or puts a new
   * one in the default collection; where the book is then elsewhere than named, or than it was (its collection renamed
   * or gone), `collectionChanged` says where.
   */
  readonly collectionId: string | null;
  /** A vault or adapter path of the cover picture; null while there is none. */
  readonly coverPath: string | null;
  readonly pdfPath: string | null;
  /**
   * When the user last worked on the book (read, opened, edited or imported from it), in ms since the epoch: the
   * book's modified date, so a library sorted by date shows it first. Left out, a change the upsert makes stamps it.
   */
  readonly workedAt?: number | null;
  /**
   * The cover's width divided by its height, kept with the book so its card has the cover's shape before the picture
   * has loaded. Null takes it away; left out keeps what the book has.
   */
  readonly aspect?: number | null;
}

/** A book of the library as `books.list` names it. */
export interface BookSummary {
  readonly id: string;
  /** The name the library shows: the user's own where they renamed the book in Atlas, else the provider's. */
  readonly name: string;
  readonly collectionId: string;
  readonly tags: readonly string[];
  readonly coverPath: string | null;
  readonly pdfPath: string | null;
  /** The cover's width divided by its height, as the provider last gave it; null for none. */
  readonly aspect: number | null;
  /** The id of the plugin whose book it is. */
  readonly provider: string;
}

/** One release of a companion, as it ships its notes. */
export interface CompanionNote {
  /** `x.y.z`; a note with any other version is left out. */
  readonly version: string;
  /** `YYYY-MM-DD`. */
  readonly date?: string;
  readonly title?: string;
  /** Headings, paragraphs, bullets, bold, italic, code and `https:` links are shown; everything else as text. */
  readonly markdown: string;
}

/** What a companion tells Atlas about itself, so Atlas's updates window shows it beside Atlas. */
export interface CompanionSignIn {
  /** Its id in its manifest. */
  readonly id: string;
  /** `owner/name` on GitHub, where its manifest and CHANGELOG.md are read. */
  readonly repository: string;
  /** The oldest API it works with. */
  readonly needsApi: ApiVersion;
  /** A picture as a data URL (`data:image/…`), so it needs no network. */
  readonly icon?: string;
  /** Its notes, newest first, as it ships them. */
  readonly notes: readonly CompanionNote[];
}

export interface CompanionsApi {
  /**
   * Shows the companion in Atlas's updates window: its notes, whether a newer release is out, and whether it needs a
   * newer Atlas. Name, author and installed version are read from its manifest in Obsidian. Signing in again with the
   * same id replaces the first; the first one's `Remove` then does nothing. Call it once Atlas announces its API.
   */
  readonly signIn: (companion: CompanionSignIn) => Remove;
}

/** A tab of the asset manager that `assetManager.open` can open on. */
export type AssetManagerTabId = 'scenes' | 'maps' | 'encounters' | 'tokens' | 'party' | 'books';

/** What `assetManager.open` shows as the manager opens, over the place it was left at. */
export interface AssetManagerShow {
  /**
   * Library assets (tokens, maps, encounters, scenes) by id: the manager shows the collection that holds the first one it
   * knows, with those of them in that collection selected and scrolled to, and no search or tag filter hiding them.
   * Ids it does not know are left out; with none it knows, it opens as without them.
   */
  readonly ids?: readonly string[];
  /** Text for the search field, as the GM would type it. */
  readonly search?: string;
}

/** How the token editor of `assetManager.editTokens` closed. */
export interface EditedTokens {
  /** Whether the GM saved: at least one of the tokens was stored. */
  readonly saved: boolean;
}

/** Atlas's asset manager, its token creator and its token editor. */
export interface AssetManagerApi {
  /**
   * Opens the asset manager over the window on `tab`, or where it was left.
   * `show` names assets to show selected, or text for its search field.
   */
  readonly open: (tab?: AssetManagerTabId, show?: AssetManagerShow) => void;
  /**
   * Since API 0.5. Opens Atlas's token creator with a card for each of `tokens`, all selected, where the GM chooses ring,
   * background, depth, name, tags and collection and takes out what they do not want. Nothing is stored until they press
   * Create, and nothing at all where they close it instead; cards left in the asset manager's own creator are not
   * touched. `collectionId` is the collection it opens with; left out, Atlas's default. It lies over everything in
   * Atlas's window, plugins' panels included. Resolves once it has closed, with what became of each token, in the order
   * given: null for one that was not made. One is named also where the vault could not say whether it was stored, so look
   * it up (`libraryTokens.list`) before you count on it. While a creator or editor of these calls is open already, nothing opens and
   * all are null. Rejects, before anything opens, for a token `libraryTokens.create` would refuse, and for an unknown
   * collection.
   */
  readonly createTokens: (tokens: readonly TokenForCreator[], collectionId?: string) => Promise<readonly (TokenMadeByGm | null)[]>;
  /**
   * Since API 0.5. Opens Atlas's token editor on the library tokens `ids` names, in that order and all selected, so a
   * ring, background or depth chosen there goes to all of them. It lies over everything in Atlas's window, plugins'
   * panels included, without the asset manager, and closing it leaves the GM where they were. Resolves once it has
   * closed. Ids that name no token are left out; with none left, or while such an editor is open already, nothing opens
   * and it resolves with `saved` false. Rejects what is no list of ids.
   */
  readonly editTokens: (ids: readonly string[]) => Promise<EditedTokens>;
  /** Closes the asset manager where it is open. */
  readonly close: () => void;
}
/** A legal page as plain data: shown by routes/Info.svelte as text only (links are written [text](address)). */
export type Block = string | { list: string[] } | { head: string[]; rows: string[][] };
export interface LegalDoc { title: string; lead: string; sections: { h: string; body: Block[] }[] }
export type LegalId = 'notice' | 'cookies' | 'terms';
export type LegalTexts = Record<LegalId, LegalDoc>;

export type ConversationTurn = { text: string; sender: 'user' | 'studio' };
export interface Guidance {
  reply: string;
  lang: 0 | 1 | 2;
  service?: string;
  gift?: boolean;
  inquiry?: boolean;
  whatsapp?: boolean;
  creative?: boolean;
  needsReview?: boolean;
}
export const welcome: string;
export const prompts: string[][];
export function guide(message: string, history?: ConversationTurn[], knowledge?: Knowledge, giftPage?: boolean): Guidance;

export type KnowledgeEntry = { answers: string[]; questions?: string[]; enabled?: boolean };
export type GiftEntry = KnowledgeEntry & { price: number; name: string; time: string; details: string[] };
export type Knowledge = Record<string, KnowledgeEntry> & Record<`gift.${string}`, GiftEntry>;
export const defaults: Knowledge;

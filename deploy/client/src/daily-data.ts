/* Daily challenge question draw — pure logic shared by client and server grading. */
import { questionBank } from "./boss-bank";

export interface DailyQuestion { id: string; week: number; part: string; q: string; options: string[]; answer: number; hint: string; why: string }

function hashSeed(text: string): number {
  let h = 2166136261;
  for (const ch of text) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}
function seededShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed || 1;
  const rand = () => { s = (Math.imul(s, 1103515245) + 12345) % 2147483648; return Math.abs(s) / 2147483648; };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Same 5 questions for everyone on a date: deterministic from the date. */
export function dailyQuestions(dateKey: string): DailyQuestion[] {
  const seed = hashSeed(`daily:${dateKey}`);
  const weeks = seededShuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], seed).slice(0, 5);
  return weeks.map((week, i) => {
    const bank = questionBank(week).filter((q) => q.part === (i % 2 === 0 ? "theory" : "practical"));
    const picked = bank[(seed + i * 7919) % bank.length]!;
    const [q, correct, w1, w2, w3, hint, why] = picked.tuple;
    const options = seededShuffle([correct, w1, w2, w3], seed + i * 131);
    return { id: picked.id, week, part: picked.part, q, options, answer: options.indexOf(correct), hint, why };
  });
}



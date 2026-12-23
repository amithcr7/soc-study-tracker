// Weekly Knowledge Check question bank: 100 questions per week
// (50 theory + 50 practical). The first 10 of each part are hand-written
// (boss.ts theory + boss-practical.ts practical); the rest are derived
// deterministically from that week's own lessons — key concepts, simple
// explanations, analogies, advanced points (theory) and lab tasks, lab
// steps, expected outputs, scenarios, detection logic, pitfalls and
// lesson quiz answers (practical) — each tagged to its lesson topic.
// Attempts draw only questions the learner has never attended; after the
// bank is exhausted a new cycle starts from least-recently-seen.

import { WEEKS, type Topic } from "./curriculum";
import { LESSONS, ANSWERS } from "./lessons";
import { SIMPLE, SIMPLE_QUESTIONS } from "./simple";
import { ADVANCED } from "./advanced";
import {
  BOSS_QUESTION_TOPIC,
  THEORY_QUESTIONS,
  type BossQuestion,
  type BossQuestionTuple,
} from "./boss";
import { PRACTICAL, PRACTICAL_QUESTION_TOPIC } from "./boss-practical";

export const BANK_PER_PART = 50;
export const BANK_TOTAL = BANK_PER_PART * 2;
export const DRAW_PER_PART = 10;

interface BankQuestion {
  id: string;
  part: "theory" | "practical";
  topicIndex: number;
  tuple: BossQuestionTuple;
}

function trunc(text: string, max = 220): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
}

/** Deterministic distractors: same field from other topics (same week first). */
function distractors(
  weekTopics: Topic[],
  selfId: string,
  pick: (t: Topic) => string | undefined,
  seed: number,
): string[] {
  const pool: string[] = [];
  const ordered = [...weekTopics].sort((a, b) => a.id.localeCompare(b.id));
  for (let k = 0; k < ordered.length; k++) {
    const t = ordered[(seed + k) % ordered.length];
    if (!t || t.id === selfId) continue;
    const v = pick(t);
    if (v && !pool.includes(v)) pool.push(v);
    if (pool.length >= 3) break;
  }
  // Fallback: topics from other weeks (deterministic order).
  if (pool.length < 3) {
    for (const w of WEEKS) {
      for (const t of w.topics) {
        if (t.id === selfId) continue;
        const v = pick(t);
        if (v && !pool.includes(v)) pool.push(v);
        if (pool.length >= 3) break;
      }
      if (pool.length >= 3) break;
    }
  }
  while (pool.length < 3) pool.push("None of the other options");
  return pool.slice(0, 3);
}

function tuple(
  q: string,
  correct: string,
  wrong: string[],
  hint: string,
  why: string,
): BossQuestionTuple {
  return [q, trunc(correct), trunc(wrong[0] ?? ""), trunc(wrong[1] ?? ""), trunc(wrong[2] ?? ""), hint, trunc(why, 300)];
}

function generatedTheory(weekNum: number, topics: Topic[]): BankQuestion[] {
  const out: BankQuestion[] = [];
  const perTopic: BankQuestion[][] = topics.map((topic, ti) => {
    const lesson = LESSONS[topic.id];
    const guide = SIMPLE[topic.id];
    const adv = ADVANCED[topic.id];
    const list: BankQuestion[] = [];
    const add = (suffix: string, t: BossQuestionTuple) =>
      list.push({ id: `w${weekNum}-t-gen-${topic.id}-${suffix}`, part: "theory", topicIndex: ti, tuple: t });

    lesson?.points.forEach((point, pi) => {
      add(
        `point${pi}`,
        tuple(
          `Theory: which statement is correct about “${topic.title}”?`,
          point,
          distractors(topics, topic.id, (t) => LESSONS[t.id]?.points[pi], ti + pi),
          `Think about the lesson “${topic.title}” — ${topic.detail}`,
          `From the lesson “${topic.title}”: ${point}`,
        ),
      );
    });
    if (guide) {
      add(
        "simple",
        tuple(
          `Theory: which simple explanation matches “${topic.title}”?`,
          guide.simple,
          distractors(topics, topic.id, (t) => SIMPLE[t.id]?.simple, ti + 3),
          `Remember “Explain like I'm new” in the ${topic.title} lesson.`,
          `Simple meaning of ${topic.title}: ${guide.simple}`,
        ),
      );
      add(
        "analogy",
        tuple(
          `Theory: which real-life example fits “${topic.title}”?`,
          guide.analogy,
          distractors(topics, topic.id, (t) => SIMPLE[t.id]?.analogy, ti + 5),
          `The lesson ${topic.title} used a real-life example. Which one was it?`,
          `Real-life example for ${topic.title}: ${guide.analogy}`,
        ),
      );
    }
    adv?.deep.slice(0, 3).forEach((point, pi) => {
      add(
        `deep${pi}`,
        tuple(
          `Theory (advanced): which statement is correct about “${topic.title}”?`,
          point,
          distractors(topics, topic.id, (t) => ADVANCED[t.id]?.deep[pi], ti + pi + 7),
          `Advanced deep-dive of the ${topic.title} lesson.`,
          `Advanced point from “${topic.title}”: ${point}`,
        ),
      );
    });
    add(
      "detail",
      tuple(
        `Theory: the lesson “${topic.title}” mainly teaches you…`,
        topic.detail,
        distractors(topics, topic.id, (t) => t.detail, ti + 11),
        `Week ${weekNum} module list — what was this lesson about?`,
        `“${topic.title}” covers: ${topic.detail}`,
      ),
    );
    return list;
  });
  // Round-robin across topics so the bank covers the whole week evenly.
  let added = true;
  let round = 0;
  while (added) {
    added = false;
    for (const list of perTopic) {
      const item = list[round];
      if (item) {
        out.push(item);
        added = true;
      }
    }
    round += 1;
  }
  return out;
}

function generatedPractical(weekNum: number, topics: Topic[]): BankQuestion[] {
  const out: BankQuestion[] = [];
  const perTopic: BankQuestion[][] = topics.map((topic, ti) => {
    const lesson = LESSONS[topic.id];
    const guide = SIMPLE[topic.id];
    const adv = ADVANCED[topic.id];
    const list: BankQuestion[] = [];
    const add = (suffix: string, t: BossQuestionTuple) =>
      list.push({ id: `w${weekNum}-p-gen-${topic.id}-${suffix}`, part: "practical", topicIndex: ti, tuple: t });

    if (lesson) {
      add(
        "labgoal",
        tuple(
          `Practical: in the hands-on lab for “${topic.title}”, what is your task?`,
          lesson.lab,
          distractors(topics, topic.id, (t) => LESSONS[t.id]?.lab, ti + 1),
          `Remember the lab goal at the end of the ${topic.title} lesson.`,
          `Lab task for ${topic.title}: ${lesson.lab}`,
        ),
      );
    }
    guide?.steps.slice(0, 3).forEach((step, si) => {
      add(
        `step${si}`,
        tuple(
          `Practical: which step belongs to the “${topic.title}” lab?`,
          step,
          distractors(topics, topic.id, (t) => SIMPLE[t.id]?.steps[si], ti + si + 2),
          `Step-by-step lab in the ${topic.title} lesson.`,
          `Correct lab step for ${topic.title}: ${step}`,
        ),
      );
    });
    if (guide) {
      add(
        "expect",
        tuple(
          `Practical: after finishing the “${topic.title}” lab, what should you see / be able to do?`,
          guide.expect,
          distractors(topics, topic.id, (t) => SIMPLE[t.id]?.expect, ti + 4),
          `“What you should see” box in the ${topic.title} lesson.`,
          `Expected result for ${topic.title}: ${guide.expect}`,
        ),
      );
    }
    if (adv) {
      add(
        "scenario",
        tuple(
          `Practical scenario: ${trunc(adv.scenario, 260)} Which lesson's skill solves this?`,
          topic.title,
          distractors(topics, topic.id, (t) => t.title, ti + 6),
          `Which Week ${weekNum} lesson covered this situation?`,
          `This scenario is from “${topic.title}”. ${adv.scenario}`,
        ),
      );
      add(
        "detection",
        tuple(
          `Practical: which detection idea fits “${topic.title}”?`,
          adv.detection,
          distractors(topics, topic.id, (t) => ADVANCED[t.id]?.detection, ti + 8),
          `“Detection logic — how you would catch it” in the ${topic.title} lesson.`,
          `Detection for ${topic.title}: ${adv.detection}`,
        ),
      );
      add(
        "pitfall",
        tuple(
          `Practical: which analyst mistake must you avoid in “${topic.title}”?`,
          adv.pitfall,
          distractors(topics, topic.id, (t) => ADVANCED[t.id]?.pitfall, ti + 9),
          `“Analyst pitfall — common mistake” in the ${topic.title} lesson.`,
          `Pitfall in ${topic.title}: ${adv.pitfall}`,
        ),
      );
    }
    const checkQ = SIMPLE_QUESTIONS[topic.id]?.[0];
    const answer = ANSWERS[topic.id];
    if (checkQ && answer) {
      add(
        "check",
        tuple(
          `Practical: ${checkQ}`,
          answer,
          distractors(topics, topic.id, (t) => ANSWERS[t.id], ti + 10),
          `Quiz question from the ${topic.title} lesson. Think like an analyst on shift.`,
          answer,
        ),
      );
    }
    const advQ = SIMPLE_QUESTIONS[topic.id]?.[1];
    if (advQ && adv) {
      add(
        "interview",
        tuple(
          `Practical (interview style): ${advQ}`,
          adv.interviewA,
          distractors(topics, topic.id, (t) => ADVANCED[t.id]?.interviewA, ti + 12),
          `Advanced interview question from the ${topic.title} lesson.`,
          adv.interviewA,
        ),
      );
    }
    return list;
  });
  let added = true;
  let round = 0;
  while (added) {
    added = false;
    for (const list of perTopic) {
      const item = list[round];
      if (item) {
        out.push(item);
        added = true;
      }
    }
    round += 1;
  }
  return out;
}

const bankCache = new Map<number, BankQuestion[]>();

/** Full 100-question bank for a week (50 theory + 50 practical). */
export function questionBank(weekNum: number): BankQuestion[] {
  const cached = bankCache.get(weekNum);
  if (cached) return cached;
  const week = WEEKS.find((w) => w.week === weekNum);
  const topics = week?.topics ?? [];
  const theoryHand: BankQuestion[] = (THEORY_QUESTIONS[weekNum] ?? []).map((t, i) => ({
    id: `w${weekNum}-t-hand-${i}`,
    part: "theory",
    topicIndex: BOSS_QUESTION_TOPIC[weekNum]?.[i] ?? 0,
    tuple: t,
  }));
  const practicalHand: BankQuestion[] = (PRACTICAL[weekNum] ?? []).map((t, i) => ({
    id: `w${weekNum}-p-hand-${i}`,
    part: "practical",
    topicIndex: PRACTICAL_QUESTION_TOPIC[weekNum]?.[i] ?? 0,
    tuple: t,
  }));
  const theory = [...theoryHand, ...generatedTheory(weekNum, topics)].slice(0, BANK_PER_PART);
  const practical = [...practicalHand, ...generatedPractical(weekNum, topics)].slice(0, BANK_PER_PART);
  const bank = [...theory, ...practical];
  bankCache.set(weekNum, bank);
  return bank;
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed * 9301 + 49297;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    const tmp = out[i];
    if (tmp !== undefined && out[j] !== undefined) {
      out[i] = out[j];
      out[j] = tmp;
    }
  }
  return out;
}

function toBossQuestion(bq: BankQuestion, seed: number): BossQuestion {
  const [q, correct, w1, w2, w3, hint, why] = bq.tuple;
  const options = seededShuffle([correct, w1, w2, w3], seed);
  return {
    id: bq.id,
    origIndex: 0,
    part: bq.part,
    topicIndex: bq.topicIndex,
    q,
    options,
    answer: options.indexOf(correct),
    hint,
    why,
  };
}

export interface BossDraw {
  questions: BossQuestion[];
  /** true when the bank was exhausted and a new cycle (oldest first) began */
  newCycle: boolean;
  seenInBank: number;
  bankTotal: number;
}

/**
 * Draw 10 theory + 10 practical the learner has never attended.
 * `seenAt` maps question id -> ISO time attended. If a part has fewer
 * than 10 unseen, fill from least-recently-seen (new cycle).
 */
export function drawBossQuestions(
  weekNum: number,
  seenAt: Map<string, string>,
  seed: number,
): BossDraw {
  const bank = questionBank(weekNum);
  const seenInBank = bank.filter((b) => seenAt.has(b.id)).length;
  let newCycle = false;
  const drawPart = (part: "theory" | "practical", partSeed: number): BossQuestion[] => {
    const pool = bank.filter((b) => b.part === part);
    const unseen = seededShuffle(
      pool.filter((b) => !seenAt.has(b.id)),
      partSeed,
    );
    const picked = unseen.slice(0, DRAW_PER_PART);
    if (picked.length < DRAW_PER_PART) {
      newCycle = true;
      const oldestFirst = pool
        .filter((b) => seenAt.has(b.id))
        .sort((a, b) => (seenAt.get(a.id) ?? "").localeCompare(seenAt.get(b.id) ?? ""));
      for (const b of oldestFirst) {
        if (picked.length >= DRAW_PER_PART) break;
        if (!picked.some((p) => p.id === b.id)) picked.push(b);
      }
    }
    return seededShuffle(picked, partSeed + 31).map((b, i) =>
      toBossQuestion(b, partSeed + i * 13 + weekNum),
    );
  };
  const questions = [
    ...drawPart("theory", seed + weekNum * 1000),
    ...drawPart("practical", seed + weekNum * 2000 + 7),
  ];
  return { questions, newCycle, seenInBank, bankTotal: bank.length };
}

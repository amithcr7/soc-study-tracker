/* Daily quest definitions — pure logic shared by client and server. */

export interface QuestDef {
  id: string;
  title: string;
  simple: string;
  glyph: string;
  target: number;
  unit: string;
  goLabel: string;
  goTab: "course" | "practice" | "terminal" | "today";
}

export const QUESTS: QuestDef[] = [
  { id: "lesson-1", title: "Finish 1 lesson", simple: "Open your current lesson, learn it, do the lab, mark it complete.", glyph: "📚", target: 1, unit: "lesson", goLabel: "Go to lessons", goTab: "course" },
  { id: "mission-1", title: "Complete 1 terminal mission", simple: "Type real commands in the built-in terminal and finish one mission.", glyph: "⌨️", target: 1, unit: "mission", goLabel: "Open terminals", goTab: "terminal" },
  { id: "study-60", title: "Study 60 minutes today", simple: "Log 60 minutes of study today — learn, lab or revise, any mix.", glyph: "⏱️", target: 60, unit: "minutes", goLabel: "Open today's plan", goTab: "today" },
  { id: "quiz-8", title: "Answer 8 quiz questions correctly", simple: "Play Quiz mode in Practice. Each correct answer counts.", glyph: "❓", target: 8, unit: "correct answers", goLabel: "Play the quiz", goTab: "practice" },
  { id: "game-1", title: "Finish 1 practice game", simple: "Triage simulator, Match the Port, or know a full flashcard deck.", glyph: "🎮", target: 1, unit: "game", goLabel: "Open practice", goTab: "practice" },
  { id: "revise-30", title: "Revise for 30 minutes", simple: "Log a 30-minute Revise block today. Old lessons, strong memory.", glyph: "🔁", target: 30, unit: "revise minutes", goLabel: "Open today's plan", goTab: "today" },
  { id: "xp-100", title: "Earn 100 XP today", simple: "Lessons, missions, quiz answers, games — any XP counts.", glyph: "⭐", target: 100, unit: "XP", goLabel: "Go to lessons", goTab: "course" },
];

export function questForDate(dateKey: string): QuestDef {
  const [y = 2026, m = 1, d = 1] = dateKey.split("-").map(Number);
  const dayNumber = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
  return QUESTS[((dayNumber % QUESTS.length) + QUESTS.length) % QUESTS.length] as QuestDef;
}

export interface QuestActivity {
  lessonsToday: number;
  missionsToday: number;
  minutesToday: number;
  reviseMinutesToday: number;
  quizCorrectToday: number;
  gamesToday: number;
  xpToday: number;
  courseComplete: boolean;
}

export function questProgress(quest: QuestDef, a: QuestActivity): number {
  switch (quest.id) {
    case "lesson-1":
      return a.courseComplete ? quest.target : Math.min(a.lessonsToday, quest.target);
    case "mission-1":
      return Math.min(a.missionsToday, quest.target);
    case "study-60":
      return Math.min(a.minutesToday, quest.target);
    case "quiz-8":
      return Math.min(a.quizCorrectToday, quest.target);
    case "game-1":
      return Math.min(a.gamesToday, quest.target);
    case "revise-30":
      return Math.min(a.reviseMinutesToday, quest.target);
    case "xp-100":
      return Math.min(a.xpToday, quest.target);
    default:
      return 0;
  }
}


import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { ALL_TOPICS } from "./curriculum";
import { currentStreak, fmtMinutes, last7Days, minutesOn, todayKey } from "./study";
import { Progress, WidgetFrame } from "./widget-kit";
import { istTodayKey, questForDate, xpState } from "./game";

export function Widget() {
  const state = useQuery({ queryKey: ["state"], queryFn: () => api.getState({}) });
  const data = state.data;

  if (!data) {
    return (
      <WidgetFrame>
        <Progress label="SOC study today" value={0} goal={210} unit="min" caption="Loading…" />
      </WidgetFrame>
    );
  }

  const target = data.settings.dailyTargetMinutes;
  const todayMinutes = minutesOn(data.sessions, todayKey());
  const streak = currentStreak(data.sessions);
  const doneSet = new Set(data.doneTopicIds);
  const nextTopic = ALL_TOPICS.find((t) => !doneSet.has(t.id));
  const xp = xpState(data.xpTotal);
  const quest = questForDate(istTodayKey());
  const questDone = data.questCompletions.some((q) => q.date === istTodayKey());
  const bars = last7Days(data.sessions).map((d) => ({
    label: d.label,
    value: d.minutes,
  }));

  return (
    <WidgetFrame>
      <Progress
        label="SOC study today"
        value={todayMinutes}
        goal={target}
        unit="min"
        caption={
          todayMinutes >= target
            ? `Target hit · ${streak}-day streak · Lv ${xp.current.level} ${xp.current.title} ⭐${xp.total}`
            : `${fmtMinutes(target - todayMinutes)} to go · ${streak}-day streak · Lv ${xp.current.level} ⭐${xp.total} · Quest: ${questDone ? "done ✓" : quest.title}`
        }
        bars={bars}
        threshold={target}
      />
    </WidgetFrame>
  );
}

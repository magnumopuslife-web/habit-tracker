import React, { useEffect, useMemo, useState } from "react";

const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const categories = ["Spirit", "Body", "Mind", "Purpose", "Relationships", "Business", "Lifestyle", "Rest"];
const targets = ["Daily", "5x / week", "4x / week", "3x / week", "2x / week", "1x / week"];
const STORAGE_KEY = "gt-personal-habit-dashboard-v3";

const initialHabits = [
  {
    id: 1,
    name: "Morning prayer / reflection",
    category: "Spirit",
    target: "Daily",
    completed: [false, false, false, false, false, false, false],
    why: "Start from purpose before pressure.",
  },
  {
    id: 2,
    name: "Move my body",
    category: "Body",
    target: "5x / week",
    completed: [false, false, false, false, false, false, false],
    why: "Energy is stewardship.",
  },
  {
    id: 3,
    name: "Write / create",
    category: "Purpose",
    target: "4x / week",
    completed: [false, false, false, false, false, false, false],
    why: "Keep giving language to the lesson.",
  },
  {
    id: 4,
    name: "Protect deep work time",
    category: "Business",
    target: "5x / week",
    completed: [false, false, false, false, false, false, false],
    why: "Build the mission before reacting to the noise.",
  },
  {
    id: 5,
    name: "Intentional connection",
    category: "Relationships",
    target: "3x / week",
    completed: [false, false, false, false, false, false, false],
    why: "People grow where they are seen.",
  },
];

const initialReflection = {
  see: "I am becoming a person who keeps promises to myself.",
  speak: "I move with discipline, grace, and purpose today.",
  be: "Present, focused, and faithful.",
  do: "Complete the next right action before chasing the next shiny thing.",
  have: "Peace, momentum, and measurable progress.",
};

const initialWeeklyReview = {
  wins: "",
  obstacles: "",
  lesson: "",
  adjustment: "",
};

const initialGratitude = {
  daytime: ["", "", "", "", "", "", ""],
  evening: ["", "", "", "", "", "", ""],
};

function hasBrowserStorage() {
  try {
    if (typeof window === "undefined") return false;
    if (!window.localStorage) return false;
    const testKey = "__habit_tracker_storage_test__";
    window.localStorage.setItem(testKey, "ok");
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

function getSavedDashboard() {
  if (!hasBrowserStorage()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveDashboard(data) {
  if (!hasBrowserStorage()) return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

function getTodayIndex() {
  const day = new Date().getDay();
  return day === 0 ? 6 : day - 1;
}

function normalizeCategory(category) {
  if (category === "Calling") return "Purpose";
  return categories.includes(category) ? category : "Mind";
}

function normalizeHabit(habit) {
  return {
    id: habit?.id || Date.now(),
    name: typeof habit?.name === "string" ? habit.name : "Untitled habit",
    category: normalizeCategory(habit?.category),
    target: targets.includes(habit?.target) ? habit.target : "Daily",
    completed: Array.from({ length: 7 }, (_, index) => Boolean(habit?.completed?.[index])),
    why: typeof habit?.why === "string" ? habit.why : "Build the person before chasing the outcome.",
  };
}

function completionRate(habits) {
  const safeHabits = Array.isArray(habits) ? habits : [];
  const total = safeHabits.length * 7;
  const done = safeHabits.reduce((sum, habit) => {
    const completed = Array.isArray(habit.completed) ? habit.completed : [];
    return sum + completed.filter(Boolean).length;
  }, 0);
  return total === 0 ? 0 : Math.round((done / total) * 100);
}

function todayCompletionRate(habits, todayIndex) {
  const safeHabits = Array.isArray(habits) ? habits : [];
  if (safeHabits.length === 0) return 0;
  const done = safeHabits.filter((habit) => Boolean(habit.completed?.[todayIndex])).length;
  return Math.round((done / safeHabits.length) * 100);
}

function bestStreakForHabit(completed) {
  const safeCompleted = Array.isArray(completed) ? completed : [];
  let best = 0;
  let current = 0;

  safeCompleted.forEach((day) => {
    if (day) {
      current += 1;
      best = Math.max(best, current);
    } else {
      current = 0;
    }
  });

  return best;
}

function targetNumber(target) {
  if (target === "Daily") return 7;
  const match = String(target).match(/^(\d)x/);
  return match ? Number(match[1]) : 7;
}

function weeklyReviewHasContent(review) {
  return Object.values(review || {}).some((value) => String(value || "").trim().length > 0);
}

function normalizeGratitude(gratitude) {
  return {
    daytime: Array.from({ length: 7 }, (_, index) => String(gratitude?.daytime?.[index] || "")),
    evening: Array.from({ length: 7 }, (_, index) => String(gratitude?.evening?.[index] || "")),
  };
}

function gratitudeHasContent(gratitude, dayIndex) {
  return Boolean(String(gratitude?.daytime?.[dayIndex] || "").trim() || String(gratitude?.evening?.[dayIndex] || "").trim());
}

function rhythmScore(habits) {
  const safeHabits = Array.isArray(habits) ? habits : [];
  if (safeHabits.length === 0) return 0;

  const total = safeHabits.reduce((sum, habit) => {
    const completed = Array.isArray(habit.completed) ? habit.completed.filter(Boolean).length : 0;
    const target = Math.max(1, targetNumber(habit.target));
    const habitScore = Math.min(completed / target, 1) * 100;
    return sum + habitScore;
  }, 0);

  return Math.round(total / safeHabits.length);
}

function rhythmLabel(score) {
  if (score >= 90) return "Locked in";
  if (score >= 75) return "Strong rhythm";
  if (score >= 50) return "Building rhythm";
  if (score > 0) return "Finding rhythm";
  return "Ready to start";
}

function updateHabitFields(habits, habitId, updates) {
  return habits.map((habit) => (habit.id === habitId ? normalizeHabit({ ...habit, ...updates }) : habit));
}

function runDashboardTests() {
  const sampleHabits = [
    { completed: [true, true, false, false, false, false, false] },
    { completed: [true, false, true, false, true, false, false] },
  ];
  const editableHabit = {
    id: 99,
    name: "Old name",
    category: "Mind",
    target: "Daily",
    completed: [true, false, false, false, false, false, false],
    why: "Old why",
  };

  console.assert(completionRate([]) === 0, "completionRate returns 0 for no habits");
  console.assert(completionRate(sampleHabits) === 36, "completionRate calculates rounded weekly percentage");
  console.assert(todayCompletionRate(sampleHabits, 0) === 100, "todayCompletionRate handles all completed for a day");
  console.assert(todayCompletionRate(sampleHabits, 3) === 0, "todayCompletionRate handles none completed for a day");
  console.assert(bestStreakForHabit([true, true, false, true]) === 2, "bestStreakForHabit finds the longest run");
  console.assert(bestStreakForHabit([false, false, false]) === 0, "bestStreakForHabit handles no completions");
  console.assert(targetNumber("3x / week") === 3, "targetNumber parses weekly target");
  console.assert(targetNumber("Daily") === 7, "targetNumber treats Daily as 7");
  console.assert(normalizeHabit({ name: "Test", completed: [true] }).completed.length === 7, "normalizeHabit always returns seven days");
  console.assert(normalizeCategory("Calling") === "Purpose", "normalizeCategory migrates Calling to Purpose");
  console.assert(categories.includes("Lifestyle") === true, "categories includes Lifestyle");
  console.assert(categories.includes("Mind") === true, "categories includes Mind");
  console.assert(weeklyReviewHasContent({ wins: "A win", obstacles: "", lesson: "", adjustment: "" }) === true, "weeklyReviewHasContent detects content");
  console.assert(weeklyReviewHasContent(initialWeeklyReview) === false, "weeklyReviewHasContent detects empty review");
  console.assert(normalizeGratitude({ daytime: ["Thanks"], evening: [] }).daytime.length === 7, "normalizeGratitude returns seven daytime entries");
  console.assert(normalizeGratitude({ daytime: [], evening: ["Peace"] }).evening.length === 7, "normalizeGratitude returns seven evening entries");
  console.assert(gratitudeHasContent({ daytime: ["Thanks"], evening: [""] }, 0) === true, "gratitudeHasContent detects daytime gratitude");
  console.assert(gratitudeHasContent(initialGratitude, 0) === false, "gratitudeHasContent detects empty gratitude");
  console.assert(rhythmScore([{ target: "3x / week", completed: [true, true, true, false, false, false, false] }]) === 100, "rhythmScore gives full credit when target is met");
  console.assert(rhythmScore([{ target: "4x / week", completed: [true, true, false, false, false, false, false] }]) === 50, "rhythmScore scores progress against target");
  console.assert(rhythmLabel(95) === "Locked in", "rhythmLabel handles high scores");
  console.assert(rhythmLabel(0) === "Ready to start", "rhythmLabel handles zero score");
  console.assert(updateHabitFields([editableHabit], 99, { name: "New name" })[0].name === "New name", "updateHabitFields updates habit name");
  console.assert(updateHabitFields([editableHabit], 99, { category: "Body" })[0].category === "Body", "updateHabitFields updates habit category");
  console.assert(updateHabitFields([editableHabit], 99, { category: "Calling" })[0].category === "Purpose", "updateHabitFields migrates old Calling category");
  console.assert(updateHabitFields([editableHabit], 99, { target: "3x / week" })[0].target === "3x / week", "updateHabitFields updates habit target");
  console.assert(updateHabitFields([editableHabit], 99, { why: "New why" })[0].why === "New why", "updateHabitFields updates habit why");
  console.assert(updateHabitFields([editableHabit], 99, { name: "New name" })[0].completed[0] === true, "updateHabitFields preserves checkmarks");
}

export default function HabitTrackerDashboard() {
  const saved = useMemo(() => getSavedDashboard(), []);

  const [habits, setHabits] = useState(() => {
    const savedHabits = Array.isArray(saved?.habits) ? saved.habits.map(normalizeHabit) : initialHabits;
    return savedHabits;
  });
  const [reflection, setReflection] = useState(() => ({ ...initialReflection, ...(saved?.reflection || {}) }));
  const [weeklyReview, setWeeklyReview] = useState(() => ({ ...initialWeeklyReview, ...(saved?.weeklyReview || {}) }));
  const [gratitude, setGratitude] = useState(() => normalizeGratitude(saved?.gratitude || initialGratitude));
  const [newHabit, setNewHabit] = useState("");
  const [newCategory, setNewCategory] = useState("Spirit");
  const [newTarget, setNewTarget] = useState("Daily");
  const [newWhy, setNewWhy] = useState("");
  const [canSave, setCanSave] = useState(() => hasBrowserStorage());
  const [activeTab, setActiveTab] = useState("today");
  const [editingHabitId, setEditingHabitId] = useState(null);
  const [editingHabit, setEditingHabit] = useState(null);

  useEffect(() => {
    runDashboardTests();
  }, []);

  useEffect(() => {
    setCanSave(saveDashboard({ habits, reflection, weeklyReview, gratitude }));
  }, [habits, reflection, weeklyReview, gratitude]);

  const stats = useMemo(() => {
    const rate = completionRate(habits);
    const totalDone = habits.reduce((sum, habit) => sum + habit.completed.filter(Boolean).length, 0);
    const bestStreak = habits.reduce((best, habit) => Math.max(best, bestStreakForHabit(habit.completed)), 0);
    const todayIndex = getTodayIndex();
    const todayDone = habits.filter((habit) => habit.completed[todayIndex]).length;
    const todayRate = todayCompletionRate(habits, todayIndex);
    const rhythm = rhythmScore(habits);
    const rhythmStatus = rhythmLabel(rhythm);

    return { rate, totalDone, bestStreak, todayDone, todayIndex, todayRate, rhythm, rhythmStatus };
  }, [habits]);

  const categorySummary = useMemo(() => {
    return categories
      .map((category) => {
        const categoryHabits = habits.filter((habit) => habit.category === category);
        return {
          category,
          count: categoryHabits.length,
          rate: completionRate(categoryHabits),
        };
      })
      .filter((item) => item.count > 0);
  }, [habits]);

  const todaysHabits = useMemo(() => {
    return habits.map((habit) => {
      const doneCount = habit.completed.filter(Boolean).length;
      const target = targetNumber(habit.target);
      return {
        ...habit,
        doneToday: Boolean(habit.completed[stats.todayIndex]),
        doneCount,
        target,
        targetMet: doneCount >= target,
      };
    });
  }, [habits, stats.todayIndex]);

  function toggleHabitDay(habitId, dayIndex) {
    setHabits((current) =>
      current.map((habit) =>
        habit.id === habitId
          ? {
              ...habit,
              completed: habit.completed.map((value, index) => (index === dayIndex ? !value : value)),
            }
          : habit
      )
    );
  }

  function addHabit() {
    const name = newHabit.trim();
    if (!name) return;

    setHabits((current) => [
      ...current,
      {
        id: Date.now(),
        name,
        category: newCategory,
        target: newTarget,
        completed: [false, false, false, false, false, false, false],
        why: newWhy.trim() || "Build the person before chasing the outcome.",
      },
    ]);

    setNewHabit("");
    setNewWhy("");
    setNewTarget("Daily");
  }

  function startEditingHabit(habit) {
    setEditingHabitId(habit.id);
    setEditingHabit({
      name: habit.name,
      category: habit.category,
      target: habit.target,
      why: habit.why,
    });
  }

  function cancelEditingHabit() {
    setEditingHabitId(null);
    setEditingHabit(null);
  }

  function saveEditingHabit() {
    if (!editingHabitId || !editingHabit) return;
    const name = editingHabit.name.trim();
    if (!name) return;

    setHabits((current) =>
      updateHabitFields(current, editingHabitId, {
        name,
        category: editingHabit.category,
        target: editingHabit.target,
        why: editingHabit.why.trim() || "Build the person before chasing the outcome.",
      })
    );

    cancelEditingHabit();
  }

  function updateEditingHabit(field, value) {
    setEditingHabit((current) => ({ ...(current || {}), [field]: value }));
  }

  function resetWeek() {
    setHabits((current) => current.map((habit) => ({ ...habit, completed: [false, false, false, false, false, false, false] })));
  }

  function clearWeeklyReview() {
    setWeeklyReview(initialWeeklyReview);
  }

  function updateGratitude(section, dayIndex, value) {
    setGratitude((current) => {
      const normalized = normalizeGratitude(current);
      return {
        ...normalized,
        [section]: normalized[section].map((entry, index) => (index === dayIndex ? value : entry)),
      };
    });
  }

  function clearTodayGratitude() {
    const todayIndex = getTodayIndex();
    setGratitude((current) => {
      const normalized = normalizeGratitude(current);
      return {
        daytime: normalized.daytime.map((entry, index) => (index === todayIndex ? "" : entry)),
        evening: normalized.evening.map((entry, index) => (index === todayIndex ? "" : entry)),
      };
    });
  }

  function restoreDefaults() {
    setHabits(initialHabits);
    setReflection(initialReflection);
    setWeeklyReview(initialWeeklyReview);
    setGratitude(initialGratitude);
    setNewHabit("");
    setNewWhy("");
    setNewTarget("Daily");
  }

  function deleteHabit(habitId) {
    setHabits((current) => current.filter((habit) => habit.id !== habitId));
    if (editingHabitId === habitId) cancelEditingHabit();
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-950 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="mb-3 inline-flex rounded-full bg-slate-950 px-3 py-1 text-sm font-semibold text-white">Personal Growth Dashboard</div>
            {!canSave && (
              <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Preview mode is running, but browser saving is unavailable in this environment. Your changes will still work during this session.
              </div>
            )}
            <h1 className="text-3xl font-bold tracking-tight md:text-5xl">GT’s Habit Tracker</h1>
            <p className="mt-3 max-w-2xl text-base text-slate-600 md:text-lg">
              A private rhythm board for keeping promises, protecting purpose, and turning intention into visible progress.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
              <span aria-hidden="true">📅</span> {dayLabels[stats.todayIndex]} / This week
            </div>
            <div className="mt-1 text-2xl font-bold">{stats.rate}% complete</div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-5">
          <StatCard icon="🎵" title="Rhythm Score" value={`${stats.rhythm}%`} detail={stats.rhythmStatus} />
          <StatCard icon="🎯" title="Weekly Completion" value={`${stats.rate}%`} detail="All possible check-ins" />
          <StatCard icon="✅" title="Total Wins" value={stats.totalDone} detail="Completed check-ins" />
          <StatCard icon="🔥" title="Best Streak" value={`${stats.bestStreak} days`} detail="Longest current rhythm" />
          <StatCard icon="📈" title="Today" value={`${stats.todayDone}/${habits.length}`} detail={`${stats.todayRate}% of today complete`} />
        </section>

        <nav className="grid w-full grid-cols-2 gap-2 rounded-2xl bg-white p-2 shadow-sm md:w-[680px] md:grid-cols-4">
          <TabButton active={activeTab === "today"} onClick={() => setActiveTab("today")}>Today</TabButton>
          <TabButton active={activeTab === "tracker"} onClick={() => setActiveTab("tracker")}>Tracker</TabButton>
          <TabButton active={activeTab === "reflection"} onClick={() => setActiveTab("reflection")}>Reflection</TabButton>
          <TabButton active={activeTab === "insights"} onClick={() => setActiveTab("insights")}>Insights</TabButton>
        </nav>

        {activeTab === "today" && (
          <section className="space-y-4">
            <Panel title={`Today View — ${dayLabels[stats.todayIndex]}`}>
              <div className="mb-5 grid gap-4 md:grid-cols-[1fr_240px] md:items-end">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm font-semibold text-slate-600">
                    <span>{stats.todayDone} of {habits.length} habits completed today</span>
                    <span>{stats.todayRate}%</span>
                  </div>
                  <ProgressBar value={stats.todayRate} />
                </div>
                <div className="rounded-2xl border bg-slate-50 p-4">
                  <div className="text-sm font-bold uppercase tracking-wide text-slate-500">Rhythm Score</div>
                  <div className="mt-1 text-3xl font-bold">{stats.rhythm}%</div>
                  <div className="text-sm font-semibold text-slate-600">{stats.rhythmStatus}</div>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {todaysHabits.map((habit) => (
                  <button
                    key={habit.id}
                    onClick={() => toggleHabitDay(habit.id, stats.todayIndex)}
                    className={`rounded-2xl border p-5 text-left transition hover:scale-[1.01] ${habit.doneToday ? "border-slate-950 bg-slate-950 text-white" : "bg-white hover:bg-slate-50"}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-lg font-bold">{habit.name}</div>
                        <div className={`mt-1 text-sm ${habit.doneToday ? "text-slate-200" : "text-slate-500"}`}>{habit.why}</div>
                      </div>
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xl font-bold ${habit.doneToday ? "border-white bg-white text-slate-950" : "bg-slate-50 text-slate-400"}`}>
                        {habit.doneToday ? "✓" : "○"}
                      </div>
                    </div>
                    <div className={`mt-4 flex flex-wrap gap-2 text-xs font-semibold ${habit.doneToday ? "text-slate-100" : "text-slate-600"}`}>
                      <span className="rounded-full border px-3 py-1">{habit.category}</span>
                      <span className="rounded-full border px-3 py-1">{habit.doneCount}/{habit.target} this week</span>
                      {habit.targetMet && <span className="rounded-full border px-3 py-1">Target met</span>}
                    </div>
                  </button>
                ))}
              </div>
            </Panel>

            <Panel title="Today’s Focus">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border bg-slate-50 p-5">
                  <div className="text-sm font-bold uppercase tracking-wide text-slate-500">Speak</div>
                  <p className="mt-2 text-lg font-semibold text-slate-900">{reflection.speak}</p>
                </div>
                <div className="rounded-2xl border bg-slate-50 p-5">
                  <div className="text-sm font-bold uppercase tracking-wide text-slate-500">Do</div>
                  <p className="mt-2 text-lg font-semibold text-slate-900">{reflection.do}</p>
                </div>
              </div>
            </Panel>

            <Panel
              title="Daily Gratitude"
              action={
                gratitudeHasContent(gratitude, stats.todayIndex) && (
                  <button onClick={clearTodayGratitude} className="rounded-xl border bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50">
                    Clear today
                  </button>
                )
              }
            >
              <div className="grid gap-4 md:grid-cols-2">
                <GratitudeBox
                  label="Today I’m grateful for..."
                  helper="A gratitude thought for the day as you move through it."
                  value={gratitude.daytime[stats.todayIndex]}
                  onChange={(value) => updateGratitude("daytime", stats.todayIndex, value)}
                />
                <GratitudeBox
                  label="As I close today, I’m grateful for..."
                  helper="A before-bed reflection to close the day with attention and peace."
                  value={gratitude.evening[stats.todayIndex]}
                  onChange={(value) => updateGratitude("evening", stats.todayIndex, value)}
                />
              </div>
              <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                Begin with gratitude. End with gratitude. That’s not just logging blessings — that’s training attention.
              </div>
            </Panel>
          </section>
        )}

        {activeTab === "tracker" && (
          <section className="space-y-4">
            <Panel title="＋ Add a habit">
              <div className="grid gap-3 md:grid-cols-[1.4fr_160px_140px_1.4fr_auto]">
                <input
                  value={newHabit}
                  onChange={(event) => setNewHabit(event.target.value)}
                  placeholder="Example: Read 10 pages"
                  className="rounded-xl border bg-white px-3 py-2 outline-none ring-slate-300 focus:ring-2"
                />
                <select
                  value={newCategory}
                  onChange={(event) => setNewCategory(event.target.value)}
                  className="rounded-xl border bg-white px-3 py-2 outline-none ring-slate-300 focus:ring-2"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
                <select
                  value={newTarget}
                  onChange={(event) => setNewTarget(event.target.value)}
                  className="rounded-xl border bg-white px-3 py-2 outline-none ring-slate-300 focus:ring-2"
                >
                  {targets.map((target) => (
                    <option key={target} value={target}>{target}</option>
                  ))}
                </select>
                <input
                  value={newWhy}
                  onChange={(event) => setNewWhy(event.target.value)}
                  placeholder="Why this matters"
                  className="rounded-xl border bg-white px-3 py-2 outline-none ring-slate-300 focus:ring-2"
                />
                <button onClick={addHabit} className="rounded-xl bg-slate-950 px-4 py-2 font-semibold text-white hover:bg-slate-800">
                  Add
                </button>
              </div>
            </Panel>

            <Panel
              title="Weekly Habit Board"
              action={
                <div className="flex flex-wrap gap-2">
                  <button onClick={resetWeek} className="rounded-xl border bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50">↻ Reset week</button>
                  <button onClick={restoreDefaults} className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100">Restore defaults</button>
                </div>
              }
            >
              <div className="space-y-3">
                <div className="hidden grid-cols-[1.5fr_120px_90px_repeat(7,54px)_90px] gap-2 px-2 text-sm font-semibold text-slate-500 md:grid">
                  <div>Habit</div>
                  <div>Category</div>
                  <div>Target</div>
                  {dayLabels.map((day) => <div key={day} className="text-center">{day}</div>)}
                  <div />
                </div>

                {habits.map((habit) => {
                  const doneCount = habit.completed.filter(Boolean).length;
                  const target = targetNumber(habit.target);
                  const targetMet = doneCount >= target;
                  const isEditing = editingHabitId === habit.id;

                  if (isEditing && editingHabit) {
                    return (
                      <div key={habit.id} className="rounded-2xl border-2 border-slate-950 bg-white p-4">
                        <div className="grid gap-3 md:grid-cols-[1.4fr_160px_140px_1.4fr]">
                          <label className="block">
                            <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">Habit</span>
                            <input
                              value={editingHabit.name}
                              onChange={(event) => updateEditingHabit("name", event.target.value)}
                              className="w-full rounded-xl border bg-white px-3 py-2 outline-none ring-slate-300 focus:ring-2"
                            />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">Category</span>
                            <select
                              value={editingHabit.category}
                              onChange={(event) => updateEditingHabit("category", event.target.value)}
                              className="w-full rounded-xl border bg-white px-3 py-2 outline-none ring-slate-300 focus:ring-2"
                            >
                              {categories.map((category) => (
                                <option key={category} value={category}>{category}</option>
                              ))}
                            </select>
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">Target</span>
                            <select
                              value={editingHabit.target}
                              onChange={(event) => updateEditingHabit("target", event.target.value)}
                              className="w-full rounded-xl border bg-white px-3 py-2 outline-none ring-slate-300 focus:ring-2"
                            >
                              {targets.map((targetOption) => (
                                <option key={targetOption} value={targetOption}>{targetOption}</option>
                              ))}
                            </select>
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">Why</span>
                            <input
                              value={editingHabit.why}
                              onChange={(event) => updateEditingHabit("why", event.target.value)}
                              className="w-full rounded-xl border bg-white px-3 py-2 outline-none ring-slate-300 focus:ring-2"
                            />
                          </label>
                        </div>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="text-sm text-slate-500">
                            Editing keeps your current weekly checkmarks intact.
                          </div>
                          <div className="flex gap-2">
                            <button onClick={cancelEditingHabit} className="rounded-xl border bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50">
                              Cancel
                            </button>
                            <button onClick={saveEditingHabit} className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
                              Save changes
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={habit.id} className="grid gap-3 rounded-2xl border bg-white p-4 md:grid-cols-[1.5fr_120px_90px_repeat(7,54px)_90px] md:items-center">
                      <div>
                        <div className="font-semibold">{habit.name}</div>
                        <div className="mt-1 text-sm text-slate-500">{habit.why}</div>
                        <div className="mt-3 md:hidden">
                          <ProgressBar value={Math.round((doneCount / 7) * 100)} />
                        </div>
                        <div className={`mt-2 text-xs font-semibold ${targetMet ? "text-green-700" : "text-slate-500"}`}>
                          {doneCount}/{target} target checks
                        </div>
                      </div>

                      <span className="w-fit rounded-full border px-3 py-1 text-xs font-semibold text-slate-600">{habit.category}</span>
                      <div className="text-sm font-medium text-slate-500">{habit.target}</div>

                      <div className="grid grid-cols-7 gap-2 md:contents">
                        {habit.completed.map((done, index) => (
                          <button
                            key={`${habit.id}-${dayLabels[index]}`}
                            onClick={() => toggleHabitDay(habit.id, index)}
                            className={`flex h-11 items-center justify-center rounded-xl border text-lg font-bold transition hover:scale-105 ${done ? "bg-slate-950 text-white" : "bg-slate-50 text-slate-400"}`}
                            aria-label={`Toggle ${habit.name} for ${dayLabels[index]}`}
                          >
                            {done ? "✓" : "○"}
                          </button>
                        ))}
                      </div>

                      <div className="flex gap-1">
                        <button
                          onClick={() => startEditingHabit(habit)}
                          className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-950"
                          aria-label={`Edit ${habit.name}`}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteHabit(habit.id)}
                          className="rounded-xl px-3 py-2 text-xl text-slate-400 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Delete ${habit.name}`}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </section>
        )}

        {activeTab === "reflection" && (
          <Panel title="See → Speak → Be → Do → Have">
            <div className="grid gap-4 md:grid-cols-5">
              {Object.entries(reflection).map(([key, value]) => (
                <div key={key} className="rounded-2xl border bg-white p-4">
                  <div className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">{key}</div>
                  <textarea
                    value={value}
                    onChange={(event) => setReflection((current) => ({ ...current, [key]: event.target.value }))}
                    className="min-h-36 w-full resize-none rounded-xl border bg-slate-50 p-3 text-sm outline-none focus:ring-2 focus:ring-slate-300"
                  />
                </div>
              ))}
            </div>
          </Panel>
        )}

        {activeTab === "insights" && (
          <section className="space-y-4">
            <Panel
              title="Weekly Review"
              action={
                <button onClick={clearWeeklyReview} className="rounded-xl border bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50">
                  Clear review
                </button>
              }
            >
              <div className="grid gap-4 md:grid-cols-2">
                <ReviewBox
                  label="Wins"
                  helper="What worked? Where did you show up?"
                  value={weeklyReview.wins}
                  onChange={(value) => setWeeklyReview((current) => ({ ...current, wins: value }))}
                />
                <ReviewBox
                  label="Obstacles"
                  helper="What got in the way? No shame, just data."
                  value={weeklyReview.obstacles}
                  onChange={(value) => setWeeklyReview((current) => ({ ...current, obstacles: value }))}
                />
                <ReviewBox
                  label="Lesson"
                  helper="What did this week teach you?"
                  value={weeklyReview.lesson}
                  onChange={(value) => setWeeklyReview((current) => ({ ...current, lesson: value }))}
                />
                <ReviewBox
                  label="Adjustment"
                  helper="What will you change next week?"
                  value={weeklyReview.adjustment}
                  onChange={(value) => setWeeklyReview((current) => ({ ...current, adjustment: value }))}
                />
              </div>
              <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                {weeklyReviewHasContent(weeklyReview)
                  ? "Good. You’re not just tracking behavior — you’re learning from it."
                  : "At the end of the week, use this section to turn your checkmarks into wisdom."}
              </div>
            </Panel>

            <Panel title="Rhythm Score">
              <div className="grid gap-4 md:grid-cols-[220px_1fr] md:items-center">
                <div className="rounded-2xl bg-slate-950 p-6 text-white">
                  <div className="text-sm font-bold uppercase tracking-wide text-slate-300">Current rhythm</div>
                  <div className="mt-2 text-5xl font-black">{stats.rhythm}%</div>
                  <div className="mt-2 text-lg font-semibold">{stats.rhythmStatus}</div>
                </div>
                <div className="space-y-3 text-slate-700">
                  <p>
                    Rhythm Score measures progress against each habit’s weekly target, not against seven days for everything.
                  </p>
                  <p>
                    Example: a 3x/week habit reaches full rhythm at 3 completed check-ins. A Daily habit reaches full rhythm at 7.
                  </p>
                  <ProgressBar value={stats.rhythm} />
                </div>
              </div>
            </Panel>

            <Panel title="Category Momentum">
              <div className="space-y-4">
                {categorySummary.map((item) => (
                  <div key={item.category}>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-medium">{item.category}</span>
                      <span className="text-slate-500">{item.rate}%</span>
                    </div>
                    <ProgressBar value={item.rate} />
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="Coach’s Read">
              <div className="space-y-3 text-slate-700">
                <p>Your dashboard should not shame you. It should tell the truth with enough grace to help you move again.</p>
                <p>A missed day is data, not your identity. Look for the pattern, adjust the system, then get back in rhythm.</p>
                <p>This version tries to save in your browser when possible. In a restricted preview, it will keep working for the current session even when browser storage is blocked.</p>
              </div>
            </Panel>
          </section>
        )}
      </div>
    </main>
  );
}

function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${active ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100"}`}
    >
      {children}
    </button>
  );
}

function Panel({ title, action, children }) {
  return (
    <section className="rounded-2xl bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b p-5 md:flex-row md:items-center md:justify-between">
        <h2 className="text-xl font-bold">{title}</h2>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function ReviewBox({ label, helper, value, onChange }) {
  return (
    <label className="block rounded-2xl border bg-white p-4">
      <div className="text-sm font-bold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 text-sm text-slate-500">{helper}</div>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-3 min-h-32 w-full resize-none rounded-xl border bg-slate-50 p-3 text-sm outline-none focus:ring-2 focus:ring-slate-300"
      />
    </label>
  );
}

function GratitudeBox({ label, helper, value, onChange }) {
  return (
    <label className="block rounded-2xl border bg-white p-4">
      <div className="text-sm font-bold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 text-sm text-slate-500">{helper}</div>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Write one thing, small or big."
        className="mt-3 min-h-28 w-full resize-none rounded-xl border bg-slate-50 p-3 text-sm outline-none focus:ring-2 focus:ring-slate-300"
      />
    </label>
  );
}

function StatCard({ icon, title, value, detail }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-xl">{icon}</div>
      <div className="text-sm font-medium text-slate-500">{title}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
      <div className="mt-1 text-sm text-slate-500">{detail}</div>
    </section>
  );
}

function ProgressBar({ value }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));

  return (
    <div className="h-3 overflow-hidden rounded-full bg-slate-100">
      <div className="h-full rounded-full bg-slate-950 transition-all" style={{ width: `${safeValue}%` }} />
    </div>
  );
}

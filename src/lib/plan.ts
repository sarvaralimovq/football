// Plan generation logic - generates training/supplement/meal plan from survey
export type Position = "GK" | "DEF" | "MID" | "FWD";
export type Experience = "beginner" | "intermediate" | "advanced" | "professional";
export type DayKey = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";

export interface SurveyData {
  personal_data?: { name?: string; age?: number; height?: number; weight?: number; gender?: string };
  football_data?: { position?: Position; weekly_club_sessions?: number; experience_level?: Experience; weak_points?: string[] };
  goals_data?: { main_goal?: string; gym_access?: boolean; gym_frequency?: string; home_training?: boolean; morning_runs?: boolean };
  supplements_data?: { current_supplements?: string[]; planning_to_buy?: string[]; diet_style?: string; meals_per_day?: number; water_intake?: string };
  health_data?: { sleep_quality?: number; injuries?: string[]; stress_level?: number; notes?: string };
}

export interface Exercise { name: string; sets: number; reps: string; time?: string; }
export interface DayPlan { day: DayKey; session_type: "morning" | "club" | "gym" | "rest"; label: string; exercises: Exercise[]; }
export interface SupplementItem { name: string; time: string; dose: string; instructions?: string; }
export interface Meal { name: string; time: string; foods: string[]; calories: number; protein: number; carbs: number; fat: number; }
export interface GeneratedPlan {
  week: DayPlan[];
  supplements: SupplementItem[];
  meals: Meal[];
  macros: { calories: number; protein: number; carbs: number; fat: number };
  generated_at: string;
}

const DAYS: DayKey[] = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

function setsRepsFor(exp: Experience): { sets: number; reps: string } {
  switch (exp) {
    case "beginner": return { sets: 3, reps: "8-10" };
    case "intermediate": return { sets: 4, reps: "8-12" };
    case "advanced": return { sets: 5, reps: "5-8" };
    case "professional": return { sets: 5, reps: "5-8" };
    default: return { sets: 3, reps: "8-10" };
  }
}

export function generatePlan(s: SurveyData): GeneratedPlan {
  const weight = s.personal_data?.weight ?? 70;
  const exp = (s.football_data?.experience_level ?? "intermediate") as Experience;
  const sr = setsRepsFor(exp);
  const goal = s.goals_data?.main_goal ?? "general";
  const hasGym = !!s.goals_data?.gym_access;
  const morningRuns = !!s.goals_data?.morning_runs;
  const clubSessions = s.football_data?.weekly_club_sessions ?? 3;
  const supps = s.supplements_data?.current_supplements ?? [];

  // Decide club days
  const clubDays: DayKey[] = clubSessions >= 5 ? ["monday","tuesday","wednesday","thursday","friday"]
    : clubSessions === 4 ? ["monday","tuesday","thursday","friday"]
    : clubSessions === 3 ? ["monday","wednesday","friday"]
    : clubSessions === 2 ? ["tuesday","thursday"]
    : ["wednesday"];
  const gymDays: DayKey[] = hasGym ? ["tuesday","thursday","saturday"] : [];

  const goalAccent = (() => {
    if (goal.toLowerCase().includes("tezlik") || goal.toLowerCase().includes("speed")) return "speed";
    if (goal.toLowerCase().includes("kuch") || goal.toLowerCase().includes("strength") || goal.toLowerCase().includes("mushak")) return "strength";
    if (goal.toLowerCase().includes("texnika") || goal.toLowerCase().includes("technique")) return "technique";
    if (goal.toLowerCase().includes("tashlash") || goal.toLowerCase().includes("cut")) return "cut";
    return "general";
  })();

  const morningEx: Exercise[] = [
    { name: "Dynamic warm-up", sets: 1, reps: "5 min" },
    goalAccent === "speed"
      ? { name: "Sprint intervals 30m", sets: 6, reps: "30m" }
      : { name: "Easy run", sets: 1, reps: "20 min" },
    { name: "Agility ladder", sets: 3, reps: "60s" },
    { name: "Plank", sets: 3, reps: "45s" },
    { name: "Stretching", sets: 1, reps: "5 min" },
  ];

  const gymLeg: Exercise[] = [
    { name: "Back Squat", sets: sr.sets, reps: sr.reps },
    { name: "Romanian Deadlift", sets: sr.sets, reps: sr.reps },
    { name: "Walking Lunges", sets: 3, reps: "12/leg" },
    { name: "Leg Press", sets: 3, reps: "10-12" },
    { name: "Calf Raises", sets: 4, reps: "12-15" },
    { name: "Box Jumps", sets: 4, reps: "6" },
  ];
  const gymUpper: Exercise[] = [
    { name: "Bench Press", sets: sr.sets, reps: sr.reps },
    { name: "Barbell Row", sets: sr.sets, reps: sr.reps },
    { name: "Pull-up", sets: 4, reps: "AMRAP" },
    { name: "Overhead Press", sets: 3, reps: "8-10" },
    { name: "Bicep Curl", sets: 3, reps: "10-12" },
    { name: "Triceps Pushdown", sets: 3, reps: "10-12" },
  ];
  const gymFull: Exercise[] = [
    { name: "Power Clean", sets: 5, reps: "3" },
    { name: "Front Squat", sets: 4, reps: "6" },
    { name: "Pull-up", sets: 4, reps: "AMRAP" },
    { name: "Sled Push", sets: 4, reps: "20m" },
    { name: "Battle Ropes", sets: 4, reps: "30s" },
    { name: "Plank to Push-up", sets: 3, reps: "10" },
  ];
  const clubEx: Exercise[] = [
    { name: "Technical drills", sets: 1, reps: "20 min" },
    { name: "Tactical work", sets: 1, reps: "20 min" },
    { name: "Scrimmage", sets: 1, reps: "30 min" },
  ];

  const week: DayPlan[] = DAYS.map((day, idx) => {
    if (day === "sunday") return { day, session_type: "rest", label: "Rest", exercises: [] };
    const isClub = clubDays.includes(day);
    const isGym = gymDays.includes(day) && !isClub;
    if (isGym) {
      const gymEx = idx === 1 ? gymLeg : idx === 3 ? gymUpper : gymFull;
      return { day, session_type: "gym", label: idx === 1 ? "Gym — Legs" : idx === 3 ? "Gym — Upper" : "Gym — Full body", exercises: gymEx };
    }
    if (isClub) return { day, session_type: "club", label: "Club training", exercises: clubEx };
    if (morningRuns) return { day, session_type: "morning", label: "Morning session", exercises: morningEx };
    return { day, session_type: "rest", label: "Active rest", exercises: [{ name: "Light stretching", sets: 1, reps: "15 min" }] };
  });

  // Supplements
  const supplements: SupplementItem[] = [];
  const all = new Set([...(s.supplements_data?.current_supplements ?? []), ...(s.supplements_data?.planning_to_buy ?? [])].map(x => x.toLowerCase()));
  if (all.has("creatine")) {
    supplements.push({ name: "Creatine", time: "07:00", dose: "5g", instructions: "Suv bilan" });
  }
  if (all.has("protein") || all.has("gainer")) {
    supplements.push({ name: all.has("gainer") ? "Gainer" : "Protein", time: "08:00", dose: "1 porsiya", instructions: "Sut bilan" });
    supplements.push({ name: "Protein (post-workout)", time: "17:30", dose: "30g", instructions: "Suv bilan" });
  }
  if (all.has("isotonic") || all.has("izotonik")) {
    supplements.push({ name: "Izotonik", time: "15:30", dose: "500ml", instructions: "Mashq oldidan" });
  }
  if (all.has("bcaa")) {
    supplements.push({ name: "BCAA", time: "16:00", dose: "10g", instructions: "Mashq paytida" });
  }
  // Water reminders
  ["08:00","10:00","12:00","14:00","16:00","18:00","20:00"].forEach(t => {
    supplements.push({ name: "Water", time: t, dose: "500ml" });
  });

  // Macros
  const proteinTarget = Math.round(weight * 2.2);
  const carbsTarget = Math.round(weight * 4);
  const fatTarget = Math.round(weight * 0.8);
  let kcalPerKg = 32;
  if (goalAccent === "cut") kcalPerKg = 28;
  if (goalAccent === "strength") kcalPerKg = 36;
  const calories = Math.round(weight * kcalPerKg);

  const meals: Meal[] = [
    { name: "Breakfast", time: "07:30", foods: ["3 tuxum", "non", "banan", "asal"], calories: Math.round(calories * 0.22), protein: Math.round(proteinTarget * 0.22), carbs: Math.round(carbsTarget * 0.25), fat: Math.round(fatTarget * 0.25) },
    { name: "Snack 1", time: "10:30", foods: ["yong'oq", "olma"], calories: Math.round(calories * 0.10), protein: Math.round(proteinTarget * 0.08), carbs: Math.round(carbsTarget * 0.10), fat: Math.round(fatTarget * 0.15) },
    { name: "Lunch", time: "13:00", foods: ["guruch", "tovuq", "salat", "zaytun moyi"], calories: Math.round(calories * 0.30), protein: Math.round(proteinTarget * 0.30), carbs: Math.round(carbsTarget * 0.30), fat: Math.round(fatTarget * 0.25) },
    { name: "Snack 2", time: "16:00", foods: ["tvorog", "mevalar"], calories: Math.round(calories * 0.13), protein: Math.round(proteinTarget * 0.15), carbs: Math.round(carbsTarget * 0.10), fat: Math.round(fatTarget * 0.10) },
    { name: "Dinner", time: "19:30", foods: ["baliq", "kartoshka", "sabzavotlar"], calories: Math.round(calories * 0.25), protein: Math.round(proteinTarget * 0.25), carbs: Math.round(carbsTarget * 0.25), fat: Math.round(fatTarget * 0.25) },
  ];

  return {
    week,
    supplements,
    meals,
    macros: { calories, protein: proteinTarget, carbs: carbsTarget, fat: fatTarget },
    generated_at: new Date().toISOString(),
  };
}

export function dateKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function startOfWeek(d: Date) {
  const day = d.getDay(); // 0 Sun..6 Sat
  const diff = (day === 0 ? -6 : 1 - day); // Monday start
  const r = new Date(d);
  r.setDate(d.getDate() + diff);
  r.setHours(0, 0, 0, 0);
  return r;
}

export function dayKeyFromDate(d: Date): DayKey {
  const map: DayKey[] = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
  return map[d.getDay()];
}

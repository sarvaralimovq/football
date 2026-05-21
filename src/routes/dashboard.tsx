import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useT } from "@/lib/i18n";
import { generatePlan, dayKeyFromDate, dateKey, type GeneratedPlan } from "@/lib/plan";
import { quoteOfTheDay } from "@/lib/quotes";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard")({ component: Dashboard });

function Dashboard() {
  const { t, lang, setLang } = useT();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<any[]>([]);
  const [supplogs, setSupplogs] = useState<any[]>([]);
  const today = dateKey(new Date());
  const todayKey = dayKeyFromDate(new Date());

  useEffect(() => {
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) { navigate({ to: "/" }); return; }
      const { data: p } = await supabase.from("profiles").select("*").eq("id", s.session.user.id).maybeSingle();
      if (!p?.onboarding_completed) { navigate({ to: "/onboarding" }); return; }
      setProfile(p);
      const [{ data: tl }, { data: sl }] = await Promise.all([
        supabase.from("training_logs").select("*").eq("user_id", s.session.user.id).eq("date", today),
        supabase.from("supplement_logs").select("*").eq("user_id", s.session.user.id).eq("date", today),
      ]);
      setLogs(tl ?? []);
      setSupplogs(sl ?? []);
      setLoading(false);
    })();
  }, [navigate, today]);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin" /></div>;

  const plan = profile?.plan_data as GeneratedPlan | null;
  const todayPlan = plan?.week.find(d => d.day === todayKey);
  const completedCount = logs.filter(l => l.is_completed).length;
  const totalCount = todayPlan?.exercises.length ?? 0;

  const toggleExercise = async (ex: { name: string; sets: number; reps: string }) => {
    const existing = logs.find(l => l.exercise_name === ex.name);
    const isCompleted = !(existing?.is_completed ?? false);
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) return;
    await supabase.from("training_logs").upsert({
      user_id: s.session.user.id, date: today, session_type: todayPlan?.session_type,
      exercise_name: ex.name, sets: ex.sets, reps: ex.reps,
      is_completed: isCompleted, completed_at: isCompleted ? new Date().toISOString() : null,
    }, { onConflict: "user_id,date,exercise_name" });
    const { data: tl } = await supabase.from("training_logs").select("*").eq("user_id", s.session.user.id).eq("date", today);
    setLogs(tl ?? []);
    if (isCompleted && (tl?.filter(l => l.is_completed).length ?? 0) === totalCount) {
      import("canvas-confetti").then(m => m.default({ particleCount: 150, spread: 70, origin: { y: 0.6 } }));
      toast.success(t.confettiMsg);
    }
  };

  const toggleSupp = async (s: { name: string; time: string; dose: string }) => {
    const existing = supplogs.find(l => l.supplement_name === s.name && l.time === s.time + ":00");
    const isTaken = !(existing?.is_taken ?? false);
    const { data: sess } = await supabase.auth.getSession();
    if (!sess.session) return;
    await supabase.from("supplement_logs").upsert({
      user_id: sess.session.user.id, date: today, supplement_name: s.name,
      time: s.time + ":00", dose: s.dose, is_taken: isTaken,
      taken_at: isTaken ? new Date().toISOString() : null,
    }, { onConflict: "user_id,date,supplement_name,time" });
    const { data: sl } = await supabase.from("supplement_logs").select("*").eq("user_id", sess.session.user.id).eq("date", today);
    setSupplogs(sl ?? []);
  };

  const recalculate = async () => {
    if (!profile) return;
    const plan = generatePlan(profile);
    await supabase.from("profiles").update({ plan_data: plan as any }).eq("id", profile.id);
    setProfile({ ...profile, plan_data: plan });
    toast.success("✓");
  };

  const signOut = async () => { await supabase.auth.signOut(); navigate({ to: "/" }); };

  const waterTaken = supplogs.filter(l => l.supplement_name === "Water" && l.is_taken).length;
  const waterTarget = 7;

  return (
    <div className="min-h-screen pb-20">
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur border-b border-border px-4 py-3 flex justify-between items-center">
        <div className="flex items-center gap-2 font-bold">⚽ {t.appName}</div>
        <div className="flex items-center gap-2">
          <button onClick={() => setLang(lang === "uz" ? "en" : "uz")} className="text-xs px-2 py-1 rounded-full border border-border">{lang.toUpperCase()}</button>
        </div>
      </header>

      <div className="px-4 py-4">
        <p className="text-sm text-muted-foreground italic">"{quoteOfTheDay(lang)}"</p>
      </div>

      <Tabs defaultValue="plan" className="px-2">
        <TabsList className="grid grid-cols-5 w-full bg-card">
          <TabsTrigger value="plan">📅</TabsTrigger>
          <TabsTrigger value="supp">💊</TabsTrigger>
          <TabsTrigger value="meals">🍽️</TabsTrigger>
          <TabsTrigger value="progress">📈</TabsTrigger>
          <TabsTrigger value="profile">👤</TabsTrigger>
        </TabsList>

        <TabsContent value="plan" className="space-y-3 mt-4 px-2">
          <Card className="p-4">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-lg font-bold">{t.todaysPlan}</h2>
              <span className="text-sm text-muted-foreground">{completedCount}/{totalCount}</span>
            </div>
            <div className="text-sm text-muted-foreground mb-3">{todayPlan?.label}</div>
            <div className="space-y-2">
              {todayPlan?.exercises.map(ex => {
                const log = logs.find(l => l.exercise_name === ex.name);
                const done = log?.is_completed;
                return (
                  <div key={ex.name} className={`p-3 rounded-lg border flex items-center justify-between gap-2 ${done ? "bg-primary/10 border-primary/30" : "bg-muted/20 border-border"}`}>
                    <div>
                      <div className={`font-medium ${done ? "line-through text-muted-foreground" : ""}`}>{ex.name}</div>
                      <div className="text-xs text-muted-foreground">{ex.sets}×{ex.reps}</div>
                    </div>
                    <Button size="sm" variant={done ? "secondary" : "default"} onClick={() => toggleExercise(ex)}>
                      {done ? "✓" : t.markDone}
                    </Button>
                  </div>
                );
              })}
            </div>
          </Card>
          <Button variant="outline" className="w-full" onClick={recalculate}>{t.recalculate}</Button>
        </TabsContent>

        <TabsContent value="supp" className="space-y-3 mt-4 px-2">
          <Card className="p-4">
            <div className="flex justify-between mb-3">
              <span className="font-bold">{t.waterToday}</span>
              <span>{waterTaken * 500}ml / {waterTarget * 500}ml</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-secondary transition-all" style={{ width: `${Math.min(100, (waterTaken / waterTarget) * 100)}%` }} />
            </div>
          </Card>
          <div className="space-y-2">
            {plan?.supplements.map((s, i) => {
              const log = supplogs.find(l => l.supplement_name === s.name && l.time === s.time + ":00");
              const taken = log?.is_taken;
              return (
                <Card key={`${s.name}-${s.time}-${i}`} className="p-3 flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2"><span className="text-xs font-mono text-muted-foreground">{s.time}</span><span className="font-medium">{s.name}</span></div>
                    <div className="text-xs text-muted-foreground">{s.dose}{s.instructions ? ` · ${s.instructions}` : ""}</div>
                  </div>
                  <button onClick={() => toggleSupp(s)} className={`w-6 h-6 rounded border-2 ${taken ? "bg-primary border-primary" : "border-border"} flex items-center justify-center`}>
                    {taken && <span className="text-primary-foreground text-xs">✓</span>}
                  </button>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="meals" className="space-y-3 mt-4 px-2">
          <Card className="p-4">
            <h3 className="font-bold mb-3">Macros</h3>
            <div className="space-y-2 text-sm">
              <MacroBar label="🔥 Calories" value={0} target={plan?.macros.calories ?? 0} unit="kcal" />
              <MacroBar label="🥩 Protein" value={0} target={plan?.macros.protein ?? 0} unit="g" />
              <MacroBar label="🍚 Carbs" value={0} target={plan?.macros.carbs ?? 0} unit="g" />
              <MacroBar label="💧 Fat" value={0} target={plan?.macros.fat ?? 0} unit="g" />
            </div>
          </Card>
          {plan?.meals.map(m => (
            <Card key={m.name} className="p-3">
              <div className="flex justify-between items-center mb-1">
                <span className="font-semibold">{m.name}</span>
                <span className="text-xs text-muted-foreground">{m.time} · {m.calories}kcal</span>
              </div>
              <div className="text-sm text-muted-foreground">{m.foods.join(", ")}</div>
              <div className="text-xs text-muted-foreground mt-1">P {m.protein}g · C {m.carbs}g · F {m.fat}g</div>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="progress" className="space-y-3 mt-4 px-2">
          <Card className="p-4">
            <h3 className="font-bold mb-2">{t.progress}</h3>
            <p className="text-sm text-muted-foreground">Vazn, kuch va bajarilish statistikasi tez orada to'liq grafiklar bilan keladi.</p>
          </Card>
        </TabsContent>

        <TabsContent value="profile" className="space-y-3 mt-4 px-2">
          <Card className="p-4">
            <div className="text-lg font-bold">{profile?.personal_data?.name ?? "—"}</div>
            <div className="text-sm text-muted-foreground">{profile?.football_data?.position} · {profile?.football_data?.experience_level}</div>
            <div className="text-xs text-muted-foreground mt-1">{profile?.email}</div>
          </Card>
          <Card className="p-4">
            <h3 className="font-bold mb-2">🤖 {t.telegram}</h3>
            <p className="text-sm text-muted-foreground">
              Telegram botga ulanish — botingiz tokenini va Chat ID ni Profile → Telegram'da kiriting. Bot va eslatma yuborish to'liq sozlanishi keyingi bosqichda qo'shiladi.
            </p>
          </Card>
          <Button variant="outline" className="w-full" onClick={() => navigate({ to: "/onboarding" })}>{t.editProfile}</Button>
          <Button variant="destructive" className="w-full" onClick={signOut}>{t.signOut}</Button>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function MacroBar({ label, value, target, unit }: { label: string; value: number; target: number; unit: string }) {
  const pct = target ? Math.min(100, (value / target) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs"><span>{label}</span><span className="text-muted-foreground">{value} / {target} {unit}</span></div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden mt-1"><div className="h-full bg-primary" style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

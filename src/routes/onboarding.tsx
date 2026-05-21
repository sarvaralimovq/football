import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useT } from "@/lib/i18n";
import { toast } from "sonner";

export const Route = createFileRoute("/onboarding")({ component: Onboarding });

const STEPS = ["personalInfo", "football", "goals", "diet", "health"] as const;

function Onboarding() {
  const { t } = useT();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [form, setForm] = useState<any>({
    personal_data: { name: "", age: 20, height: 175, weight: 70, gender: "male" },
    football_data: { position: "MID", weekly_club_sessions: 3, experience_level: "intermediate", weak_points: [] },
    goals_data: { main_goal: "Tezlik oshirish", gym_access: true, gym_frequency: "3x", home_training: true, morning_runs: true },
    supplements_data: { current_supplements: [], planning_to_buy: [], diet_style: "Standart", meals_per_day: 5, water_intake: "3L" },
    health_data: { sleep_quality: 4, injuries: [], stress_level: 3, notes: "" },
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) navigate({ to: "/" });
      else setUserId(data.session.user.id);
    });
  }, [navigate]);

  const setField = (group: string, key: string, value: any) =>
    setForm((f: any) => ({ ...f, [group]: { ...f[group], [key]: value } }));

  const finish = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      const { generatePlan } = await import("@/lib/plan");
      const plan = generatePlan(form);
      const { error } = await supabase.from("profiles").update({
        ...form,
        plan_data: plan,
        onboarding_completed: true,
      }).eq("id", userId);
      if (error) throw error;
      toast.success("✓");
      navigate({ to: "/dashboard" });
    } catch (e) {
      toast.error((e as Error).message);
      setSaving(false);
    }
  };

  const next = () => step < STEPS.length - 1 ? setStep(step + 1) : finish();

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-lg p-6 bg-card">
        <div className="mb-6">
          <div className="flex justify-between text-xs text-muted-foreground mb-2">
            <span>{t.onboarding.step} {step + 1} {t.onboarding.of} {STEPS.length}</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
          </div>
        </div>

        <h2 className="text-2xl font-bold mb-4">{t.onboarding[STEPS[step]]}</h2>

        {step === 0 && (
          <div className="space-y-3">
            <Field label={t.onboarding.fullName}><input className="w-full bg-input rounded-md px-3 py-2 border border-border"
              value={form.personal_data.name} onChange={e => setField("personal_data", "name", e.target.value)} /></Field>
            <Field label={t.onboarding.age}><input type="number" min={16} max={50} className="w-full bg-input rounded-md px-3 py-2 border border-border"
              value={form.personal_data.age} onChange={e => setField("personal_data", "age", +e.target.value)} /></Field>
            <Field label={t.onboarding.height}><input type="number" className="w-full bg-input rounded-md px-3 py-2 border border-border"
              value={form.personal_data.height} onChange={e => setField("personal_data", "height", +e.target.value)} /></Field>
            <Field label={t.onboarding.weight}><input type="number" step={0.1} className="w-full bg-input rounded-md px-3 py-2 border border-border"
              value={form.personal_data.weight} onChange={e => setField("personal_data", "weight", +e.target.value)} /></Field>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <div className="text-sm mb-2">{t.onboarding.position}</div>
              <div className="grid grid-cols-4 gap-2">
                {(["GK","DEF","MID","FWD"] as const).map(p => (
                  <button key={p} onClick={() => setField("football_data","position",p)}
                    className={`py-2 rounded-md border ${form.football_data.position===p?"bg-primary text-primary-foreground border-primary":"border-border"}`}>{p}</button>
                ))}
              </div>
            </div>
            <Field label={`${t.onboarding.clubSessions}: ${form.football_data.weekly_club_sessions}`}>
              <input type="range" min={1} max={6} className="w-full" value={form.football_data.weekly_club_sessions}
                onChange={e => setField("football_data","weekly_club_sessions",+e.target.value)} />
            </Field>
            <Field label={t.onboarding.experience}>
              <select className="w-full bg-input rounded-md px-3 py-2 border border-border"
                value={form.football_data.experience_level}
                onChange={e => setField("football_data","experience_level",e.target.value)}>
                <option value="beginner">{t.onboarding.beginner}</option>
                <option value="intermediate">{t.onboarding.intermediate}</option>
                <option value="advanced">{t.onboarding.advanced}</option>
                <option value="professional">{t.onboarding.professional}</option>
              </select>
            </Field>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <Field label={t.onboarding.mainGoal}>
              <select className="w-full bg-input rounded-md px-3 py-2 border border-border"
                value={form.goals_data.main_goal}
                onChange={e => setField("goals_data","main_goal",e.target.value)}>
                {["Tezlik oshirish","Mushak kuchi","Texnika","Og'irlik tashlash","Umumiy tayyorgarlik"].map(g => <option key={g}>{g}</option>)}
              </select>
            </Field>
            <Toggle label={t.onboarding.gymAccess} value={form.goals_data.gym_access}
              onChange={v => setField("goals_data","gym_access",v)} />
            <Toggle label={t.onboarding.homeTraining} value={form.goals_data.home_training}
              onChange={v => setField("goals_data","home_training",v)} />
            <Toggle label={t.onboarding.morningRuns} value={form.goals_data.morning_runs}
              onChange={v => setField("goals_data","morning_runs",v)} />
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <MultiSelect label={t.onboarding.currentSupplements}
              options={["Creatine","Protein","Gainer","Isotonic","BCAA"]}
              value={form.supplements_data.current_supplements}
              onChange={v => setField("supplements_data","current_supplements",v)} />
            <Field label={t.onboarding.dietStyle}>
              <select className="w-full bg-input rounded-md px-3 py-2 border border-border"
                value={form.supplements_data.diet_style}
                onChange={e => setField("supplements_data","diet_style",e.target.value)}>
                {["Standart","Oqsil ko'p","Keto","Vegetarian"].map(g => <option key={g}>{g}</option>)}
              </select>
            </Field>
            <Field label={`${t.onboarding.mealsPerDay}: ${form.supplements_data.meals_per_day}`}>
              <input type="range" min={3} max={6} className="w-full" value={form.supplements_data.meals_per_day}
                onChange={e => setField("supplements_data","meals_per_day",+e.target.value)} />
            </Field>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            <Field label={`${t.onboarding.sleepQuality}: ${"⭐".repeat(form.health_data.sleep_quality)}`}>
              <input type="range" min={1} max={5} className="w-full" value={form.health_data.sleep_quality}
                onChange={e => setField("health_data","sleep_quality",+e.target.value)} />
            </Field>
            <MultiSelect label={t.onboarding.injuries}
              options={["Tizza","To'piq","Bel","Yelka","Son"]}
              value={form.health_data.injuries}
              onChange={v => setField("health_data","injuries",v)} />
            <Field label={t.onboarding.notes}>
              <textarea className="w-full bg-input rounded-md px-3 py-2 border border-border min-h-[80px]"
                value={form.health_data.notes} onChange={e => setField("health_data","notes",e.target.value)} />
            </Field>
          </div>
        )}

        <div className="flex gap-2 mt-6">
          {step > 0 && <Button variant="outline" onClick={() => setStep(step - 1)} className="flex-1">{t.onboarding.back}</Button>}
          <Button onClick={next} disabled={saving} className="flex-1">
            {saving ? t.onboarding.generating : step === STEPS.length - 1 ? t.onboarding.finish : t.onboarding.next}
          </Button>
        </div>
      </Card>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="text-sm text-muted-foreground block mb-1">{label}</label>{children}</div>;
}
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between p-3 rounded-md bg-muted/30 border border-border">
      <span className="text-sm">{label}</span>
      <button onClick={() => onChange(!value)}
        className={`w-12 h-6 rounded-full relative transition-colors ${value ? "bg-primary" : "bg-muted"}`}>
        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-background transition-transform ${value ? "translate-x-6" : "translate-x-0.5"}`} />
      </button>
    </div>
  );
}
function MultiSelect({ label, options, value, onChange }: { label: string; options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (o: string) => onChange(value.includes(o) ? value.filter(v => v !== o) : [...value, o]);
  return (
    <div>
      <div className="text-sm text-muted-foreground mb-2">{label}</div>
      <div className="flex flex-wrap gap-2">
        {options.map(o => (
          <button key={o} onClick={() => toggle(o)}
            className={`px-3 py-1.5 rounded-full text-sm border ${value.includes(o) ? "bg-primary text-primary-foreground border-primary" : "border-border"}`}>{o}</button>
        ))}
      </div>
    </div>
  );
}

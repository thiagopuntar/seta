"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import type { Athlete } from "@/domain/athlete";
import { getIsoWeekNumber } from "@/domain/athlete-week";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type WeekDay = { date: Date; label: string; dayNumber: string; isoDate: string };
type Period = "morning" | "afternoon";

const weekdayLabels = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const monthLabels = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function getWeekDays(referenceDate = new Date(), weekOffset = 0): WeekDay[] {
  const monday = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate(), 12);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + weekOffset * 7);

  return weekdayLabels.map((label, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return {
      date,
      label,
      dayNumber: String(date.getDate()).padStart(2, "0"),
      isoDate: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
    };
  });
}

function getWeekLabel(days: WeekDay[]): string {
  const first = days[0].date;
  const last = days[days.length - 1].date;
  if (first.getMonth() === last.getMonth()) return `${days[0].dayNumber} a ${days[5].dayNumber} ${monthLabels[last.getMonth()]}`;
  return `${days[0].dayNumber} ${monthLabels[first.getMonth()]} a ${days[5].dayNumber} ${monthLabels[last.getMonth()]}`;
}

function SunriseIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 18h18M5 15a7 7 0 0 1 14 0M12 3v3m-8 1 2.2 2.2M20 7l-2.2 2.2M2 22h20" /></svg>;
}

function SunsetIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 18h18M5 15a7 7 0 0 1 14 0M12 3v3m-8 1 2.2 2.2M20 7l-2.2 2.2M2 22h20" /><path d="M8 11.5 6 9.5m10 2 2-2" /></svg>;
}

function EmptyTrainingIcon() {
  return <svg aria-hidden="true" viewBox="0 0 48 48"><rect x="7" y="10" width="34" height="31" rx="5" /><path d="M15 7v7m18-7v7M7 19h34m-25 9h6m-6 7h4" /><circle cx="34" cy="34" r="7" fill="white" /><path d="M34 30v8m-4-4h8" /></svg>;
}

export function AthleteDetail({ athleteId }: { athleteId: string }) {
  const router = useRouter();
  const [athlete, setAthlete] = useState<Athlete | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [isTrainingModalOpen, setIsTrainingModalOpen] = useState(false);
  const [isWeekGoalModalOpen, setIsWeekGoalModalOpen] = useState(false);
  const [arrowsVolume, setArrowsVolume] = useState(1000);
  const [goalInput, setGoalInput] = useState(1000);
  const [loadedWeekStartDate, setLoadedWeekStartDate] = useState<string | null>(null);
  const [isSavingWeekGoal, setIsSavingWeekGoal] = useState(false);
  const [weekGoalError, setWeekGoalError] = useState("");
  const [weekOffset, setWeekOffset] = useState(0);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const weekDays = getWeekDays(new Date(), weekOffset);
  const weekStartDate = weekDays[0].isoDate;
  const weekEndDate = weekDays[5].isoDate;
  const weekNumber = getIsoWeekNumber(weekDays[0].date);
  const isWeekGoalLoading = loadState === "ready" && loadedWeekStartDate !== weekStartDate;

  useEffect(() => {
    let isCurrent = true;
    async function loadAthlete() {
      try {
        const client = getSupabaseBrowserClient();
        const { data: sessionData, error: sessionError } = await client.auth.getSession();
        if (sessionError) throw sessionError;
        if (!sessionData.session) {
          router.replace("/");
          return;
        }
        const { data, error } = await client.from("athletes").select("id,name,comments").eq("id", athleteId).maybeSingle();
        if (error) throw error;
        if (isCurrent) {
          setAthlete(data);
          setLoadState(data ? "ready" : "error");
        }
      } catch {
        if (isCurrent) setLoadState("error");
      }
    }
    void loadAthlete();
    return () => { isCurrent = false; };
  }, [athleteId, router]);

  useEffect(() => {
    if (loadState !== "ready") return;
    let isCurrent = true;
    async function loadWeekGoal() {
      try {
        const client = getSupabaseBrowserClient();
        const { data, error } = await client
          .from("athlete_weeks")
          .select("arrows_volume")
          .eq("athlete_id", athleteId)
          .eq("start_date", weekStartDate)
          .maybeSingle();
        if (error) throw error;
        if (isCurrent) {
          const savedVolume = data?.arrows_volume ?? 1000;
          setArrowsVolume(savedVolume);
          setGoalInput(savedVolume);
          setWeekGoalError("");
          setLoadedWeekStartDate(weekStartDate);
        }
      } catch {
        if (isCurrent) {
          setArrowsVolume(1000);
          setGoalInput(1000);
          setWeekGoalError("Não foi possível carregar a meta semanal.");
          setLoadedWeekStartDate(weekStartDate);
        }
      }
    }
    void Promise.resolve().then(loadWeekGoal);
    return () => { isCurrent = false; };
  }, [athleteId, loadState, weekStartDate]);

  function openTrainingModal() {
    setIsTrainingModalOpen(true);
  }

  function openWeekGoalModal() {
    setGoalInput(arrowsVolume);
    setWeekGoalError("");
    setIsWeekGoalModalOpen(true);
  }

  async function handleSaveWeekGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedVolume = Math.max(0, Math.trunc(goalInput));
    setIsSavingWeekGoal(true);
    setWeekGoalError("");
    try {
      const client = getSupabaseBrowserClient();
      const { data, error } = await client
        .from("athlete_weeks")
        .upsert({
          athlete_id: athleteId,
          week_number: weekNumber,
          start_date: weekStartDate,
          end_date: weekEndDate,
          arrows_volume: normalizedVolume,
        }, { onConflict: "athlete_id,start_date" })
        .select("arrows_volume")
        .single();
      if (error) throw error;
      setArrowsVolume(data.arrows_volume);
      setGoalInput(data.arrows_volume);
      setLoadedWeekStartDate(weekStartDate);
      setIsWeekGoalModalOpen(false);
    } catch {
      setWeekGoalError("Não foi possível salvar a meta. Tente novamente.");
    } finally {
      setIsSavingWeekGoal(false);
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch" || event.pointerType === "pen") {
      pointerStart.current = { x: event.clientX, y: event.clientY };
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLElement>) {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start || (event.pointerType !== "touch" && event.pointerType !== "pen")) return;
    const horizontalDistance = event.clientX - start.x;
    const verticalDistance = event.clientY - start.y;
    if (Math.abs(horizontalDistance) < 55 || Math.abs(verticalDistance) > 90) return;
    setWeekOffset((currentOffset) => currentOffset + (horizontalDistance < 0 ? 1 : -1));
  }

  if (loadState === "loading") return <main className="detail-shell detail-loading" role="status">Carregando atleta…</main>;
  if (loadState === "error" || !athlete) {
    return <main className="detail-shell detail-loading"><div><p>Não foi possível abrir este atleta.</p><Link href="/">Voltar para minha equipe</Link></div></main>;
  }

  return (
    <main className="detail-shell">
      <div className="detail-topbar">
        <Link aria-label="Voltar para minha equipe" className="detail-back" href="/"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6M9 12h11" /></svg></Link>
        <span className="detail-athlete">{athlete.name}</span>
      </div>
      <header aria-label={`Semana de ${getWeekLabel(weekDays)}`} className="week-header">
        <div className="week-heading"><p className="week-label">{getWeekLabel(weekDays)}</p></div>
        <button aria-label="Definir meta semanal de flechas" className="week-goal-button" disabled={isWeekGoalLoading} onClick={openWeekGoalModal} type="button">
          <span>{isWeekGoalLoading ? "…" : `${new Intl.NumberFormat("pt-BR").format(arrowsVolume)} flechas`}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m14 6 4 4M5 19l4.2-.8L19 8.4a2.1 2.1 0 0 0-3-3l-9.8 9.8L5 19Z" /></svg>
        </button>
      </header>
      <section
        aria-label="Treinos da semana"
        className="week-days"
        onPointerCancel={() => { pointerStart.current = null; }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        {weekDays.map((day) => (
          <article className="day-card" key={day.isoDate}>
            <h2 className="day-title">{day.label} {day.dayNumber}<span>{monthLabels[day.date.getMonth()]}</span></h2>
            <TrainingPeriod day={day} period="morning" onAdd={openTrainingModal} />
            <TrainingPeriod day={day} period="afternoon" onAdd={openTrainingModal} />
          </article>
        ))}
      </section>
      <nav aria-label="Navegação entre semanas" className="week-navigation">
        <button aria-label="Semana anterior" className="week-navigation-button" onClick={() => setWeekOffset((currentOffset) => currentOffset - 1)} type="button">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6" /></svg>
        </button>
        <button aria-label="Próxima semana" className="week-navigation-button" onClick={() => setWeekOffset((currentOffset) => currentOffset + 1)} type="button">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6" /></svg>
        </button>
      </nav>
      {isWeekGoalModalOpen && (
        <div className="training-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsWeekGoalModalOpen(false); }}>
          <section aria-labelledby="week-goal-title" aria-modal="true" className="training-modal week-goal-modal" role="dialog">
            <div className="training-modal-heading"><div><p className="dialog-kicker">META SEMANAL DE FLECHAS</p><h2 id="week-goal-title">{getWeekLabel(weekDays)}</h2></div><button aria-label="Fechar" className="training-close" onClick={() => setIsWeekGoalModalOpen(false)} type="button">×</button></div>
            <form onSubmit={(event) => void handleSaveWeekGoal(event)}>
              <label className="form-label" htmlFor="week-arrows-volume">Volume semanal</label>
              <div className="volume-input-wrap">
                <input autoFocus id="week-arrows-volume" inputMode="numeric" min="0" onChange={(event) => setGoalInput(Number(event.target.value) || 0)} step="10" type="number" value={goalInput} />
                <div aria-label="Ajustar volume em 10 flechas" className="volume-stepper">
                  <button aria-label="Aumentar 10 flechas" onClick={() => setGoalInput((currentVolume) => currentVolume + 10)} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m7 14 5-5 5 5" /></svg></button>
                  <button aria-label="Diminuir 10 flechas" disabled={goalInput < 10} onClick={() => setGoalInput((currentVolume) => Math.max(0, currentVolume - 10))} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m7 10 5 5 5-5" /></svg></button>
                </div>
              </div>
              <p className="volume-help">Ajuste em intervalos de 10 flechas.</p>
              {weekGoalError && <p className="form-error" role="alert">{weekGoalError}</p>}
              <div className="form-actions"><button className="save-button" disabled={isSavingWeekGoal} type="submit">{isSavingWeekGoal ? "Salvando…" : "Salvar meta"}</button></div>
            </form>
          </section>
        </div>
      )}
      {isTrainingModalOpen && (
        <div className="training-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsTrainingModalOpen(false); }}>
          <section aria-labelledby="training-modal-title" aria-modal="true" className="training-modal" role="dialog">
            <div className="training-modal-heading"><h2 id="training-modal-title">Adicionar Treinamento</h2><button aria-label="Fechar" className="training-close" onClick={() => setIsTrainingModalOpen(false)} type="button">×</button></div>
          </section>
        </div>
      )}
    </main>
  );
}

function TrainingPeriod({ day, period, onAdd }: { day: WeekDay; period: Period; onAdd: () => void }) {
  const isMorning = period === "morning";
  const periodLabel = isMorning ? "Manhã" : "Tarde";
  const periodClass = isMorning ? "period-morning" : "period-afternoon";
  return (
    <section aria-label={`${periodLabel} de ${day.label} ${day.dayNumber}`} className={`training-period ${periodClass}`}>
      <div className="period-heading">
        <span aria-label={periodLabel} className="period-icon" role="img">{isMorning ? <SunriseIcon /> : <SunsetIcon />}</span>
        <button aria-label={`Adicionar treino da ${periodLabel.toLocaleLowerCase("pt-BR")} de ${day.label} ${day.dayNumber}`} className="period-add" onClick={onAdd} type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg></button>
      </div>
      <button className="training-empty" onClick={onAdd} type="button"><EmptyTrainingIcon /><span>Nenhum treino definido</span></button>
    </section>
  );
}

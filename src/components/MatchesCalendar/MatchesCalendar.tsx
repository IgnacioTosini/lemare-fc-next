"use client";

import type { Match } from "@/types";
import { formatTeamDate, getMatchResultLabel, MATCH_LOCATION_LABELS, TEAM_TIME_ZONE } from "@/utils/matches";
import { useMemo, useRef, useState } from "react";
import { FiCalendar, FiChevronLeft, FiChevronRight, FiClock, FiEdit2, FiMapPin } from "react-icons/fi";
import { useMatchesCalendarAnimations } from "./MatchesCalendar.animations";
import "./_matchesCalendar.scss";

const WEEK_DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

type MatchesCalendarProps = {
  matches: Match[];
  initialMonthIso: string;
  eyebrow?: string;
  title?: string;
  onMatchSelect?: (match: Match) => void;
};

type MonthCursor = { year: number; month: number };

function zonedParts(value: string | Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TEAM_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(typeof value === "string" ? new Date(value) : value);
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return { year: get("year"), month: get("month") - 1, day: get("day") };
}

function dateKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function matchDateKey(match: Match) {
  const parts = zonedParts(match.date);
  return dateKey(parts.year, parts.month, parts.day);
}

function cursorFromIso(value: string): MonthCursor {
  const parts = zonedParts(value);
  return { year: parts.year, month: parts.month };
}

function formatMonth(cursor: MonthCursor) {
  const label = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(cursor.year, cursor.month, 1)));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function formatSelectedDate(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  const label = new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function formatTime(value: string) {
  return formatTeamDate(value, { hour: "2-digit", minute: "2-digit" });
}

export function MatchesCalendar({
  matches,
  initialMonthIso,
  eyebrow = "Agenda mensual",
  title = "Calendario de partidos",
  onMatchSelect,
}: MatchesCalendarProps) {
  const scopeRef = useRef<HTMLElement | null>(null);
  const initialCursor = useMemo(() => cursorFromIso(initialMonthIso), [initialMonthIso]);
  const todayParts = useMemo(() => zonedParts(initialMonthIso), [initialMonthIso]);
  const todayKey = dateKey(todayParts.year, todayParts.month, todayParts.day);
  const [cursor, setCursor] = useState<MonthCursor>(initialCursor);

  const matchesByDate = useMemo(() => {
    const grouped = new Map<string, Match[]>();
    [...matches].sort((a, b) => a.date.localeCompare(b.date)).forEach((match) => {
      const key = matchDateKey(match);
      grouped.set(key, [...(grouped.get(key) ?? []), match]);
    });
    return grouped;
  }, [matches]);

  const initialSelectedDate = useMemo(() => {
    const monthPrefix = `${initialCursor.year}-${String(initialCursor.month + 1).padStart(2, "0")}`;
    if (matchesByDate.has(todayKey)) return todayKey;
    return [...matchesByDate.keys()].find((key) => key.startsWith(monthPrefix)) ?? todayKey;
  }, [initialCursor.month, initialCursor.year, matchesByDate, todayKey]);
  const [selectedDate, setSelectedDate] = useState(initialSelectedDate);

  const calendarDays = useMemo(() => {
    const firstWeekDay = new Date(Date.UTC(cursor.year, cursor.month, 1)).getUTCDay();
    const mondayOffset = (firstWeekDay + 6) % 7;
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(Date.UTC(cursor.year, cursor.month, index - mondayOffset + 1));
      const year = date.getUTCFullYear();
      const month = date.getUTCMonth();
      const day = date.getUTCDate();
      return { year, month, day, key: dateKey(year, month, day), currentMonth: month === cursor.month };
    });
  }, [cursor]);

  const selectedMatches = matchesByDate.get(selectedDate) ?? [];
  const monthKey = `${cursor.year}-${cursor.month}`;
  useMatchesCalendarAnimations(scopeRef, monthKey, selectedDate);

  const selectMonth = (year: number, month: number) => {
    const normalized = new Date(Date.UTC(year, month, 1));
    const nextCursor = { year: normalized.getUTCFullYear(), month: normalized.getUTCMonth() };
    const prefix = `${nextCursor.year}-${String(nextCursor.month + 1).padStart(2, "0")}`;
    const firstMatch = [...matchesByDate.keys()].find((key) => key.startsWith(prefix));
    setCursor(nextCursor);
    setSelectedDate(firstMatch ?? dateKey(nextCursor.year, nextCursor.month, 1));
  };

  return (
    <section className="matchesCalendar" ref={scopeRef} aria-labelledby={`matches-calendar-${title.replace(/\s+/g, "-").toLowerCase()}`}>
      <header className="matchesCalendarHeader">
        <div><span>{eyebrow}</span><h2 id={`matches-calendar-${title.replace(/\s+/g, "-").toLowerCase()}`}>{title}</h2></div>
        <div className="matchesCalendarNavigation">
          <button type="button" onClick={() => selectMonth(cursor.year, cursor.month - 1)} aria-label="Mes anterior" title="Mes anterior"><FiChevronLeft /></button>
          <strong aria-live="polite">{formatMonth(cursor)}</strong>
          <button type="button" onClick={() => selectMonth(cursor.year, cursor.month + 1)} aria-label="Mes siguiente" title="Mes siguiente"><FiChevronRight /></button>
          <button className="calendarTodayButton" type="button" onClick={() => { setCursor(initialCursor); setSelectedDate(todayKey); }}>Hoy</button>
        </div>
      </header>

      <div className="matchCalendarWeekDays" aria-hidden="true">
        {WEEK_DAYS.map((day) => <span key={day}>{day}</span>)}
      </div>

      <div className="matchCalendarGrid">
        {calendarDays.map((calendarDay) => {
          const dayMatches = calendarDay.currentMonth ? matchesByDate.get(calendarDay.key) ?? [] : [];
          const isSelected = calendarDay.key === selectedDate;
          return (
            <div key={calendarDay.key} className={`matchCalendarDay ${calendarDay.currentMonth ? "" : "outsideMonth"} ${calendarDay.key === todayKey ? "today" : ""} ${isSelected ? "selected" : ""}`}>
              <button className="matchCalendarDayNumber" type="button" disabled={!calendarDay.currentMonth} aria-pressed={isSelected} onClick={() => setSelectedDate(calendarDay.key)}>{calendarDay.day}</button>
              <div className="matchCalendarDayEvents">
                {dayMatches.map((match) => (
                  <button key={match.id} type="button" className={`matchCalendarEvent ${match.status.toLowerCase()}`} onClick={() => setSelectedDate(calendarDay.key)} aria-label={`${formatTime(match.date)}, Lemare FC contra ${match.opponentName}, ${getMatchResultLabel(match)}`}>
                    <span>{formatTime(match.date)}</span><strong>{match.opponentName}</strong><b>{getMatchResultLabel(match)}</b>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <section className="matchCalendarAgenda" aria-label={`Partidos del ${formatSelectedDate(selectedDate)}`}>
        <header><div><FiCalendar /><div><span>Día seleccionado</span><h3>{formatSelectedDate(selectedDate)}</h3></div></div><strong>{selectedMatches.length} {selectedMatches.length === 1 ? "partido" : "partidos"}</strong></header>
        {selectedMatches.length > 0 ? (
          <div className="matchCalendarAgendaList">
            {selectedMatches.map((match) => (
              <article key={match.id}>
                <time dateTime={match.date}><FiClock /> {formatTime(match.date)} hs</time>
                <div><span>Lemare FC vs</span><strong>{match.opponentName}</strong></div>
                <span><FiMapPin /> {MATCH_LOCATION_LABELS[match.location]}</span>
                <b className={match.status.toLowerCase()}>{getMatchResultLabel(match)}</b>
                {onMatchSelect && <button type="button" onClick={() => onMatchSelect(match)} title="Editar partido"><FiEdit2 /><span>Editar</span></button>}
              </article>
            ))}
          </div>
        ) : <p className="matchCalendarEmpty">No hay partidos programados para este día.</p>}
      </section>
    </section>
  );
}

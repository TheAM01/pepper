"use client";

import { useMemo, useState, type ReactNode } from "react";
import { mutate as globalMutate } from "swr";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { IconChip } from "@/components/ui/IconChip";
import { CalendarIcon, ClockIcon, SettingsIcon, TargetIcon, WalletIcon } from "@/components/ui/icons";
import { Field, Input, Select } from "@/components/ui/fields";
import { Segmented } from "@/components/ui/Segmented";
import { DASHBOARD_KEY } from "@/hooks/useDashboard";
import { SETTINGS_KEY } from "@/hooks/useSettings";
import { api } from "@/lib/client/api";
import { formatDuration, MINUTE } from "@/lib/time/duration";
import { scheduleTimeZone } from "@/lib/time/schedule";
import { dateKeyIn, formatTime, wallTimeToDate, zoneLabel } from "@/lib/time/zones";
import { applyTheme } from "@/lib/theme";
import type { SettingsDTO } from "@/types/api";

function timeZoneOptions(): string[] {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return ["Asia/Karachi", "America/Chicago", "UTC"];
  }
}

function Section({ title, description, icon, children }: { title: string; description?: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} description={description} action={<IconChip>{icon}</IconChip>} />
      <CardContent className="grid gap-4 py-5 sm:grid-cols-2">{children}</CardContent>
    </Card>
  );
}

export function SettingsForm({ initial }: { initial: SettingsDTO }) {
  const [baseline, setBaseline] = useState(initial);
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "saved" | "error"; message?: string }>({ kind: "idle" });
  const zones = useMemo(() => timeZoneOptions(), []);
  const dirty = JSON.stringify(form) !== JSON.stringify(baseline);

  const set = <K extends keyof SettingsDTO>(key: K, value: SettingsDTO[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setStatus({ kind: "idle" });
  };

  const save = async () => {
    setStatus({ kind: "saving" });
    try {
      const saved = await api.patch<SettingsDTO>(SETTINGS_KEY, form);
      applyTheme(saved.theme);
      setBaseline(saved);
      setForm(saved);
      await Promise.all([globalMutate(SETTINGS_KEY, saved, false), globalMutate(DASHBOARD_KEY)]);
      setStatus({ kind: "saved" });
    } catch (e) {
      setStatus({ kind: "error", message: e instanceof Error ? e.message : "Could not save" });
    }
  };

  const schedulePreview = useMemo(() => {
    try {
      const tz = scheduleTimeZone(form);
      const key = dateKeyIn(new Date(), tz);
      const start = wallTimeToDate(key, form.dayStart, tz);
      const fmt = (d: Date) =>
        `${formatTime(d, form.localTimeZone, form.hourCycle)} ${zoneLabel(form.localTimeZone, form.localLabel, d)} = ${formatTime(d, form.workTimeZone, form.hourCycle)} ${zoneLabel(form.workTimeZone, form.workLabel, d)}`;
      return `Today your day starts at ${fmt(start)}`;
    } catch {
      return null;
    }
  }, [form]);

  const number = (value: string) => (value === "" ? 0 : Number(value));

  return (
    <div className="space-y-6">
      <datalist id="time-zones">
        {zones.map((zone) => (
          <option key={zone} value={zone} />
        ))}
      </datalist>

      <Section icon={<ClockIcon />} title="Time zones" description="Your clock and your workplace's clock. Labels are optional overrides.">
        <Field label="Local time zone">
          <Input list="time-zones" value={form.localTimeZone} onChange={(e) => set("localTimeZone", e.target.value)} />
        </Field>
        <Field label="Local label" hint="Blank = automatic">
          <Input value={form.localLabel} onChange={(e) => set("localLabel", e.target.value)} placeholder="PKT" />
        </Field>
        <Field label="Work time zone">
          <Input list="time-zones" value={form.workTimeZone} onChange={(e) => set("workTimeZone", e.target.value)} />
        </Field>
        <Field label="Work label" hint="Blank = automatic (CST / CDT)">
          <Input value={form.workLabel} onChange={(e) => set("workLabel", e.target.value)} placeholder="auto" />
        </Field>
      </Section>

      <Section icon={<CalendarIcon />} title="Work schedule" description="Used for the countdown and “day left”. An end before the start crosses midnight.">
        <Field label="Schedule is in">
          <Segmented
            ariaLabel="Schedule zone"
            size="md"
            value={form.scheduleZone}
            options={[
              { value: "local", label: "Local time", tooltip: "Day start/end are in your local time zone" },
              { value: "work", label: "Work time", tooltip: "Day start/end are in your workplace's time zone" },
            ]}
            onChange={(v) => set("scheduleZone", v)}
          />
        </Field>
        <div />
        <Field label="Day start">
          <Input type="time" value={form.dayStart} onChange={(e) => set("dayStart", e.target.value)} />
        </Field>
        <Field label="Day end">
          <Input type="time" value={form.dayEnd} onChange={(e) => set("dayEnd", e.target.value)} />
        </Field>
        {schedulePreview && <p className="rounded-lg bg-accent/60 px-3 py-2 font-mono text-xs text-accent-foreground sm:col-span-2">{schedulePreview}</p>}
      </Section>

      <Section icon={<TargetIcon />} title="Targets" description="Optimal work and break time per day.">
        <Field label="Optimal work (hours)" hint={formatDuration(form.optimalWorkMinutes * MINUTE)}>
          <Input
            type="number"
            min={0}
            max={24}
            step={0.25}
            value={form.optimalWorkMinutes / 60}
            onChange={(e) => set("optimalWorkMinutes", Math.round(number(e.target.value) * 60))}
          />
        </Field>
        <Field label="Optimal break (minutes)">
          <Input
            type="number"
            min={0}
            max={600}
            value={form.optimalBreakMinutes}
            onChange={(e) => set("optimalBreakMinutes", number(e.target.value))}
          />
        </Field>
      </Section>

      <Section icon={<WalletIcon />} title="Pay" description="Day of the month. Short months clamp to their last day.">
        <Field label="Payday">
          <Input type="number" min={1} max={31} value={form.payday} onChange={(e) => set("payday", number(e.target.value))} />
        </Field>
        <Field label="Payment received">
          <Input type="number" min={1} max={31} value={form.paymentDay} onChange={(e) => set("paymentDay", number(e.target.value))} />
        </Field>
      </Section>

      <Section icon={<SettingsIcon />} title="Preferences" description="Clock, format, theme and break behaviour.">
        <Field label="Clock tooltip entries" hint="Upcoming hours shown, and how many “show more” adds">
          <Input type="number" min={1} max={24} value={form.clockEntries} onChange={(e) => set("clockEntries", number(e.target.value))} />
        </Field>
        <Field label="Hour format">
          <Segmented
            ariaLabel="Hour format"
            size="md"
            value={form.hourCycle}
            options={[
              { value: "24", label: "24h", tooltip: "Show times like 18:30" },
              { value: "12", label: "12h", tooltip: "Show times like 6:30 PM" },
            ]}
            onChange={(v) => set("hourCycle", v)}
          />
        </Field>
        <Field label="Theme">
          <Segmented
            ariaLabel="Theme"
            size="md"
            value={form.theme}
            options={[
              { value: "system", label: "System", tooltip: "Follow your device's light/dark setting" },
              { value: "light", label: "Light", tooltip: "Always light" },
              { value: "dark", label: "Dark", tooltip: "Always dark" },
            ]}
            onChange={(v) => set("theme", v)}
          />
        </Field>
        <Field label="Start-of-day task" hint="Created and started automatically when you start a new day. Leave empty to turn off.">
          <Input value={form.startDayTask} onChange={(e) => set("startDayTask", e.target.value)} placeholder="Dev Team Scrum" maxLength={300} />
        </Field>
        <Field label="After a break">
          <Select
            value={form.autoResumeAfterBreak ? "resume" : "idle"}
            onChange={(e) => set("autoResumeAfterBreak", e.target.value === "resume")}
          >
            <option value="resume">Resume the paused task</option>
            <option value="idle">Stay idle</option>
          </Select>
        </Field>
      </Section>

      <div className="sticky bottom-4 flex items-center justify-end gap-4 rounded-xl border border-border bg-popover/90 px-4 py-3 shadow-popover backdrop-blur">
        <span className="text-sm text-muted-foreground" role="status">
          {status.kind === "saved" && "Saved"}
          {status.kind === "error" && status.message}
          {status.kind === "idle" && dirty && "Unsaved changes"}
        </span>
        <Button onClick={save} loading={status.kind === "saving"} disabled={!dirty} tooltip={dirty ? "Save all changes" : "No changes to save"}>
          {status.kind === "saving" ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </div>
  );
}

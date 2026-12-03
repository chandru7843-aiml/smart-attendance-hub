import { createFileRoute, Link } from "@tanstack/react-router";
import { Users, UserCheck, UserX, Percent, CalendarCheck, ArrowRight } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { useStore, percent, DEPARTMENTS, DEPT_CODES } from "@/lib/store";
import { PageHeader } from "@/components/app-layout";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — SmartAttend" },
      { name: "description", content: "Overview of student attendance: totals, present, absent and percentage." },
      { property: "og:title", content: "Dashboard — SmartAttend" },
      { property: "og:description", content: "Overview of student attendance at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const st = useStore();
  const dates = Object.keys(st.attendance).sort();
  const latest = dates[dates.length - 1];
  const rec = latest ? st.attendance[latest] ?? {} : {};
  const ids = new Set(st.students.map((s) => s.id));
  const marks = Object.entries(rec).filter(([id]) => ids.has(id));
  const present = marks.filter(([, v]) => v === "P").length;
  const absent = marks.length - present;

  const trend = dates.slice(-10).map((d) => {
    const r = Object.entries(st.attendance[d] ?? {}).filter(([id]) => ids.has(id));
    return { day: d.slice(5), pct: percent(r.filter(([, v]) => v === "P").length, r.length) };
  });
  const byDept = DEPARTMENTS.map((dep) => {
    const dIds = new Set(st.students.filter((s) => s.department === dep).map((s) => s.id));
    let p = 0, t = 0;
    for (const r of Object.values(st.attendance)) for (const [id, v] of Object.entries(r)) if (dIds.has(id)) { t++; if (v === "P") p++; }
    return { dep, code: DEPT_CODES[dep] ?? dep, pct: percent(p, t), count: dIds.size };
  });
  const label = latest ? new Date(latest + "T00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) : "No records yet";

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Dashboard"
        subtitle={`Latest attendance: ${label}`}
        action={<Button asChild size="lg"><Link to="/attendance"><CalendarCheck /> Mark attendance</Link></Button>}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Students" value={st.students.length} hint={`Across ${DEPARTMENTS.length} departments`} icon={Users} />
        <StatCard label="Present Students" value={present} hint={label} icon={UserCheck} tone="success" />
        <StatCard label="Absent Students" value={absent} hint={label} icon={UserX} tone="destructive" />
        <StatCard label="Attendance Percentage" value={`${percent(present, marks.length)}%`} hint={`Latest day · ${marks.length} marked`} icon={Percent} tone="gradient" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border bg-card p-5 shadow-card lg:col-span-2">
          <h2 className="font-bold">Attendance trend</h2>
          <p className="text-sm text-muted-foreground">Last 10 recorded days (%)</p>
          <ChartContainer config={{ pct: { label: "Attendance %", color: "var(--chart-1)" } }} className="mt-4 h-64 w-full">
            <BarChart data={trend}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="day" tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} tickLine={false} axisLine={false} width={32} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="pct" fill="var(--color-pct)" radius={6} />
            </BarChart>
          </ChartContainer>
        </div>
        <div className="rounded-2xl border bg-card p-5 shadow-card">
          <h2 className="font-bold">By department</h2>
          <p className="text-sm text-muted-foreground">Overall attendance</p>
          <ul className="mt-4 space-y-4">
            {byDept.map((d) => (
              <li key={d.dep}>
                <div className="flex justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate font-medium">{d.dep} <span className="text-muted-foreground">· {d.count}</span></span>
                  <span className="shrink-0 font-semibold">{d.pct}%</span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-muted">
                  <div className="h-2 rounded-full bg-gradient-primary" style={{ width: `${d.pct}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <Button asChild variant="ghost" className="mt-4 w-full"><Link to="/reports">View reports <ArrowRight /></Link></Button>
        </div>
      </div>
    </div>
  );
}

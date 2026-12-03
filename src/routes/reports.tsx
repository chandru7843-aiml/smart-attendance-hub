import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { UserCheck, UserX, Percent, CalendarDays } from "lucide-react";
import { useStore, studentStats, percent, toISODate, DEPARTMENTS } from "@/lib/store";
import { PageHeader } from "@/components/app-layout";
import { StatCard } from "@/components/stat-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Attendance Reports — SmartAttend" },
      { name: "description", content: "Daily, monthly and student-wise attendance reports with percentages." },
      { property: "og:title", content: "Attendance Reports — SmartAttend" },
      { property: "og:description", content: "Daily, monthly and student-wise reports." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReportsPage,
});

function PctBadge({ pct }: { pct: number }) {
  return <Badge variant={pct >= 75 ? "secondary" : "destructive"}>{pct}%</Badge>;
}

function DeptFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="grid gap-2"><Label>Department</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label="Department"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All departments</SelectItem>
          {DEPARTMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
        </SelectContent>
      </Select></div>
  );
}

function ReportsPage() {
  const st = useStore();
  const [date, setDate] = useState("");
  const [month, setMonth] = useState("");
  const [dept, setDept] = useState("all");
  const [studentId, setStudentId] = useState("");
  useEffect(() => {
    const dates = Object.keys(st.attendance).sort();
    setDate((d) => d || dates[dates.length - 1] || toISODate(new Date()));
    setMonth((m) => m || toISODate(new Date()).slice(0, 7));
    setStudentId((s) => s || st.students[0]?.id || "");
  }, [st]);

  const students = st.students.filter((s) => dept === "all" || s.department === dept);
  const day = st.attendance[date] ?? {};
  const dayRows = students.map((s) => ({ s, v: day[s.id] }));
  const dP = dayRows.filter((r) => r.v === "P").length;
  const dA = dayRows.filter((r) => r.v === "A").length;

  const monthRows = students.map((s) => ({ s, ...studentStats(st, s.id, month) }));
  const mP = monthRows.reduce((a, r) => a + r.present, 0);
  const mT = monthRows.reduce((a, r) => a + r.total, 0);
  const workingDays = Object.keys(st.attendance).filter((d) => d.startsWith(month)).length;

  const student = st.students.find((s) => s.id === studentId);
  const sStats = student ? studentStats(st, student.id) : null;
  const history = student
    ? Object.keys(st.attendance).sort().reverse().map((d) => ({ d, v: st.attendance[d]?.[student.id] })).filter((h) => h.v)
    : [];

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Attendance Reports" subtitle="Daily, monthly and student-wise attendance." />
      <Tabs defaultValue="daily">
        <TabsList className="mb-4">
          <TabsTrigger value="daily">Daily</TabsTrigger>
          <TabsTrigger value="monthly">Monthly</TabsTrigger>
          <TabsTrigger value="student">Student-wise</TabsTrigger>
        </TabsList>

        <TabsContent value="daily" className="space-y-4">
          <div className="grid gap-4 rounded-2xl border bg-card p-4 shadow-card sm:grid-cols-2">
            <div className="grid gap-2"><Label htmlFor="rdate">Date</Label>
              <Input id="rdate" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
            <DeptFilter value={dept} onChange={setDept} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Present" value={dP} hint={date} icon={UserCheck} tone="success" />
            <StatCard label="Absent" value={dA} hint={`${students.length - dP - dA} not marked`} icon={UserX} tone="destructive" />
            <StatCard label="Attendance Percentage" value={`${percent(dP, dP + dA)}%`} hint="Of students marked" icon={Percent} tone="gradient" />
          </div>
          <ReportTable head={["Student", "Register No.", "Department", "Status"]}>
            {dayRows.map(({ s, v }) => (
              <tr key={s.id} className="border-t">
                <td className="px-4 py-3 font-semibold">{s.name}</td>
                <td className="px-4 py-3 font-mono text-xs">{s.regNo}</td>
                <td className="px-4 py-3">{s.department}</td>
                <td className="px-4 py-3">
                  {v === "P" ? <Badge className="bg-success text-success-foreground">Present</Badge>
                    : v === "A" ? <Badge variant="destructive">Absent</Badge>
                    : <Badge variant="outline">Not marked</Badge>}
                </td>
              </tr>
            ))}
          </ReportTable>
        </TabsContent>

        <TabsContent value="monthly" className="space-y-4">
          <div className="grid gap-4 rounded-2xl border bg-card p-4 shadow-card sm:grid-cols-2">
            <div className="grid gap-2"><Label htmlFor="rmonth">Month</Label>
              <Input id="rmonth" type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></div>
            <DeptFilter value={dept} onChange={setDept} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Working days recorded" value={workingDays} hint={month} icon={CalendarDays} />
            <StatCard label="Students below 75%" value={monthRows.filter((r) => r.total > 0 && r.pct < 75).length} hint="Need attention" icon={UserX} tone="destructive" />
            <StatCard label="Attendance Percentage" value={`${percent(mP, mT)}%`} hint="Average for the month" icon={Percent} tone="gradient" />
          </div>
          <ReportTable head={["Student", "Register No.", "Present", "Absent", "Percentage"]}>
            {monthRows.map((r) => (
              <tr key={r.s.id} className="border-t">
                <td className="px-4 py-3 font-semibold">{r.s.name}</td>
                <td className="px-4 py-3 font-mono text-xs">{r.s.regNo}</td>
                <td className="px-4 py-3 text-success">{r.present}</td>
                <td className="px-4 py-3 text-destructive">{r.absent}</td>
                <td className="px-4 py-3"><PctBadge pct={r.pct} /></td>
              </tr>
            ))}
          </ReportTable>
        </TabsContent>

        <TabsContent value="student" className="space-y-4">
          <div className="rounded-2xl border bg-card p-4 shadow-card">
            <div className="grid max-w-md gap-2"><Label>Student</Label>
              <Select value={studentId} onValueChange={setStudentId}>
                <SelectTrigger aria-label="Student"><SelectValue placeholder="Choose a student" /></SelectTrigger>
                <SelectContent>{st.students.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} · {s.regNo}</SelectItem>)}</SelectContent>
              </Select></div>
          </div>
          {student && sStats && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <StatCard label="Days Present" value={sStats.present} hint={`of ${sStats.total} days`} icon={UserCheck} tone="success" />
                <StatCard label="Days Absent" value={sStats.absent} hint={`${student.department} · Year ${student.year}`} icon={UserX} tone="destructive" />
                <StatCard label="Attendance Percentage" value={`${sStats.pct}%`} hint={sStats.pct >= 75 ? "Eligible (≥ 75%)" : "Below 75% requirement"} icon={Percent} tone="gradient" />
              </div>
              <ReportTable head={["Date", "Status"]}>
                {history.map((h) => (
                  <tr key={h.d} className="border-t">
                    <td className="px-4 py-3">{new Date(h.d + "T00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</td>
                    <td className="px-4 py-3">{h.v === "P" ? <Badge className="bg-success text-success-foreground">Present</Badge> : <Badge variant="destructive">Absent</Badge>}</td>
                  </tr>
                ))}
              </ReportTable>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ReportTable({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card shadow-card">
      <table className="w-full min-w-[480px] text-sm">
        <thead className="bg-muted/60 text-left text-muted-foreground">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

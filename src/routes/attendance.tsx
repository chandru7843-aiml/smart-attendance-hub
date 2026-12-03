import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, X, Save, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { useStore, actions, toISODate, DEPARTMENTS, type Status } from "@/lib/store";
import { PageHeader } from "@/components/app-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/attendance")({
  head: () => ({
    meta: [
      { title: "Mark Attendance — SmartAttend" },
      { name: "description", content: "Mark students present or absent for any date and department." },
      { property: "og:title", content: "Mark Attendance — SmartAttend" },
      { property: "og:description", content: "Daily attendance marking." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AttendancePage,
});

function AttendancePage() {
  const st = useStore();
  const [date, setDate] = useState("");
  const [dept, setDept] = useState(DEPARTMENTS[0] ?? "");
  const [marks, setMarks] = useState<Record<string, Status>>({});

  useEffect(() => { setDate(toISODate(new Date())); }, []);
  const students = st.students.filter((s) => s.department === dept);
  const saved = st.attendance[date];
  useEffect(() => {
    const m: Record<string, Status> = {};
    for (const s of students) { const v = saved?.[s.id]; if (v) m[s.id] = v; }
    setMarks(m);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, dept, saved, st.students]);

  const present = students.filter((s) => marks[s.id] === "P").length;
  const absent = students.filter((s) => marks[s.id] === "A").length;
  const unmarked = students.length - present - absent;

  function markAll(v: Status) { setMarks(Object.fromEntries(students.map((s) => [s.id, v]))); }
  function save() {
    if (!date) return toast.error("Select a date");
    if (unmarked > 0) return toast.error(`${unmarked} student(s) not marked yet`);
    actions.saveAttendance(date, marks);
    toast.success(`Attendance saved for ${dept} on ${date}`);
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Attendance Management" subtitle="Select a date and department, then mark each student." />
      <div className="grid gap-4 rounded-2xl border bg-card p-4 shadow-card sm:grid-cols-2">
        <div className="grid gap-2"><Label htmlFor="date">Select Date</Label>
          <Input id="date" type="date" value={date} max={toISODate(new Date())} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="grid gap-2"><Label>Select Department</Label>
          <Select value={dept} onValueChange={setDept}>
            <SelectTrigger aria-label="Select Department"><SelectValue /></SelectTrigger>
            <SelectContent>{DEPARTMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
          </Select></div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-success/15 px-3 py-1 text-sm font-semibold text-success">Present {present}</span>
        <span className="rounded-full bg-destructive/10 px-3 py-1 text-sm font-semibold text-destructive">Absent {absent}</span>
        <span className="rounded-full bg-muted px-3 py-1 text-sm font-semibold text-muted-foreground">Unmarked {unmarked}</span>
        {saved && <span className="text-xs text-muted-foreground">Previously saved records loaded</span>}
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={() => markAll("P")}><CheckCheck /> All present</Button>
          <Button variant="outline" onClick={() => markAll("A")}>All absent</Button>
        </div>
      </div>

      <ul className="mt-4 divide-y rounded-2xl border bg-card shadow-card">
        {students.map((s) => (
          <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
            <div className="min-w-0">
              <p className="truncate font-semibold">{s.name}</p>
              <p className="font-mono text-xs text-muted-foreground">{s.regNo} · Year {s.year}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" aria-label={`Mark ${s.name} present`}
                className={cn(marks[s.id] === "P" && "border-success bg-success text-success-foreground hover:bg-success/90 hover:text-success-foreground")}
                onClick={() => setMarks({ ...marks, [s.id]: "P" })}><Check /> <span className="hidden sm:inline">Present</span></Button>
              <Button size="sm" variant="outline" aria-label={`Mark ${s.name} absent`}
                className={cn(marks[s.id] === "A" && "border-destructive bg-destructive text-destructive-foreground hover:bg-destructive/90 hover:text-destructive-foreground")}
                onClick={() => setMarks({ ...marks, [s.id]: "A" })}><X /> <span className="hidden sm:inline">Absent</span></Button>
            </div>
          </li>
        ))}
        {students.length === 0 && <li className="p-10 text-center text-muted-foreground">No students in this department.</li>}
      </ul>

      <div className="sticky bottom-4 mt-6 flex justify-end">
        <Button size="lg" className="shadow-card" onClick={save} disabled={students.length === 0}><Save /> Save Attendance</Button>
      </div>
    </div>
  );
}

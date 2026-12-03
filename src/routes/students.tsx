import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useStore, actions, studentStats, DEPARTMENTS, type Student } from "@/lib/store";
import { PageHeader } from "@/components/app-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/students")({
  head: () => ({
    meta: [
      { title: "Students — SmartAttend" },
      { name: "description", content: "Add, search, edit and remove students." },
      { property: "og:title", content: "Students — SmartAttend" },
      { property: "og:description", content: "Manage the student list." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudentsPage,
});

type Draft = Omit<Student, "id"> & { id?: string };
const blank: Draft = { name: "", regNo: "", department: DEPARTMENTS[0] ?? "", year: 1 };

function StudentsPage() {
  const st = useStore();
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("all");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toDelete, setToDelete] = useState<Student | null>(null);

  const list = st.students.filter((s) =>
    (dept === "all" || s.department === dept) &&
    (s.name.toLowerCase().includes(q.toLowerCase()) || s.regNo.toLowerCase().includes(q.toLowerCase())));

  function save() {
    if (!draft) return;
    const name = draft.name.trim(), regNo = draft.regNo.trim().toUpperCase();
    if (!name || !regNo) return toast.error("Please enter name and register number");
    if (st.students.some((s) => s.regNo.toUpperCase() === regNo && s.id !== draft.id))
      return toast.error("Register number already exists");
    const data = { name, regNo, department: draft.department, year: draft.year };
    if (draft.id) { actions.updateStudent({ ...data, id: draft.id }); toast.success("Student updated"); }
    else { actions.addStudent(data); toast.success("Student added"); }
    setDraft(null);
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Student Management" subtitle={`${st.students.length} students enrolled`}
        action={<Button size="lg" onClick={() => setDraft({ ...blank })}><Plus /> Add Student</Button>} />

      <div className="rounded-2xl border bg-card shadow-card">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search by name or register number" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select value={dept} onValueChange={setDept}>
            <SelectTrigger className="sm:w-56" aria-label="Filter department"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All departments</SelectItem>
              {DEPARTMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Student</th>
                <th className="px-4 py-3 font-medium">Register No.</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Department</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Year</th>
                <th className="hidden px-4 py-3 font-medium lg:table-cell">Attendance</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((s) => {
                const pct = studentStats(st, s.id).pct;
                return (
                  <tr key={s.id} className="border-t">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="grid size-9 shrink-0 place-items-center rounded-full bg-accent font-bold text-primary">
                          {s.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}
                        </div>
                        <span className="font-semibold">{s.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{s.regNo}</td>
                    <td className="hidden px-4 py-3 md:table-cell">{s.department}</td>
                    <td className="hidden px-4 py-3 sm:table-cell">Year {s.year}</td>
                    <td className="hidden px-4 py-3 lg:table-cell">
                      <Badge variant={pct >= 75 ? "secondary" : "destructive"}>{pct}%</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="icon" aria-label={`Edit ${s.name}`} onClick={() => setDraft({ ...s })}><Pencil /></Button>
                      <Button variant="ghost" size="icon" aria-label={`Delete ${s.name}`} className="text-destructive" onClick={() => setToDelete(s)}><Trash2 /></Button>
                    </td>
                  </tr>
                );
              })}
              {list.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">No students found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{draft?.id ? "Edit Student" : "Add Student"}</DialogTitle></DialogHeader>
          {draft && (
            <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
              <div className="grid gap-2"><Label htmlFor="name">Student Name</Label>
                <Input id="name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></div>
              <div className="grid gap-2"><Label htmlFor="reg">Register Number</Label>
                <Input id="reg" value={draft.regNo} onChange={(e) => setDraft({ ...draft, regNo: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2"><Label>Department</Label>
                  <Select value={draft.department} onValueChange={(v) => setDraft({ ...draft, department: v })}>
                    <SelectTrigger aria-label="Department"><SelectValue /></SelectTrigger>
                    <SelectContent>{DEPARTMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                  </Select></div>
                <div className="grid gap-2"><Label>Year</Label>
                  <Select value={String(draft.year)} onValueChange={(v) => setDraft({ ...draft, year: Number(v) })}>
                    <SelectTrigger aria-label="Year"><SelectValue /></SelectTrigger>
                    <SelectContent>{[1, 2, 3, 4].map((y) => <SelectItem key={y} value={String(y)}>Year {y}</SelectItem>)}</SelectContent>
                  </Select></div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
                <Button type="submit">{draft.id ? "Save changes" : "Add Student"}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>This removes the student and their attendance records.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (toDelete) { actions.deleteStudent(toDelete.id); toast.success("Student deleted"); } }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

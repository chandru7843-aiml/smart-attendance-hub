import { useSyncExternalStore } from "react";

export type Status = "P" | "A";
export interface Student {
  id: string;
  name: string;
  regNo: string;
  department: string;
  year: number;
}
export interface AppState {
  students: Student[];
  attendance: Record<string, Record<string, Status>>; // date -> studentId -> status
}

export const DEPARTMENTS = ["Computer Science", "Electronics", "Mechanical", "Civil", "Information Technology"];
export const DEPT_CODES: Record<string, string> = {
  "Computer Science": "CSE",
  Electronics: "ECE",
  Mechanical: "MEC",
  Civil: "CIV",
  "Information Technology": "IT",
};

const KEY = "smartattend-v1";
const EMPTY: AppState = { students: [], attendance: {} };

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const NAMES = [
  "Aarav Sharma", "Priya Nair", "Rahul Verma", "Sneha Iyer", "Karthik Raja", "Ananya Gupta",
  "Vikram Singh", "Divya Menon", "Arjun Reddy", "Meera Krishnan", "Rohan Das", "Kavya Pillai",
  "Siddharth Rao", "Ishita Joshi", "Naveen Kumar", "Pooja Hegde", "Aditya Patel", "Lakshmi Prasad",
  "Harish Babu", "Nisha Thomas", "Gautham Menon", "Swathi Rajan", "Manoj Pandian", "Deepika Sen",
];

function seed(): AppState {
  let s = 42;
  const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const students: Student[] = NAMES.map((name, i) => {
    const department = DEPARTMENTS[i % DEPARTMENTS.length] ?? "Computer Science";
    const year = (i % 4) + 1;
    return {
      id: `s${i + 1}`,
      name,
      regNo: `${2026 - year}${DEPT_CODES[department] ?? "GEN"}${String(i + 101).padStart(3, "0")}`,
      department,
      year,
    };
  });
  const attendance: AppState["attendance"] = {};
  const today = new Date();
  for (let back = 1; back <= 45; back++) {
    const d = new Date(today);
    d.setDate(today.getDate() - back);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    const rec: Record<string, Status> = {};
    for (const st of students) rec[st.id] = rand() < 0.85 ? "P" : "A";
    attendance[toISODate(d)] = rec;
  }
  return { students, attendance };
}

let state: AppState | null = null;
const listeners = new Set<() => void>();

function load(): AppState {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? (JSON.parse(raw) as AppState) : seed();
  } catch {
    state = seed();
  }
  localStorage.setItem(KEY, JSON.stringify(state));
  return state;
}

function set(next: AppState) {
  state = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export function useStore(): AppState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    load,
    () => EMPTY,
  );
}

export const actions = {
  addStudent(s: Omit<Student, "id">) {
    const cur = load();
    set({ ...cur, students: [...cur.students, { ...s, id: `s${Date.now()}` }] });
  },
  updateStudent(s: Student) {
    const cur = load();
    set({ ...cur, students: cur.students.map((x) => (x.id === s.id ? s : x)) });
  },
  deleteStudent(id: string) {
    const cur = load();
    const attendance: AppState["attendance"] = {};
    for (const [d, rec] of Object.entries(cur.attendance)) {
      const { [id]: _removed, ...rest } = rec;
      attendance[d] = rest;
    }
    set({ students: cur.students.filter((x) => x.id !== id), attendance });
  },
  saveAttendance(date: string, marks: Record<string, Status>) {
    const cur = load();
    set({ ...cur, attendance: { ...cur.attendance, [date]: { ...(cur.attendance[date] ?? {}), ...marks } } });
  },
  reset() {
    set(seed());
  },
};

/** Percentage of present marks, rounded to one decimal; 0 when nothing recorded. */
export function percent(present: number, total: number): number {
  return total === 0 ? 0 : Math.round((present / total) * 1000) / 10;
}

export function studentStats(st: AppState, studentId: string, monthPrefix?: string) {
  let present = 0;
  let total = 0;
  for (const [d, rec] of Object.entries(st.attendance)) {
    if (monthPrefix && !d.startsWith(monthPrefix)) continue;
    const v = rec[studentId];
    if (!v) continue;
    total++;
    if (v === "P") present++;
  }
  return { present, absent: total - present, total, pct: percent(present, total) };
}

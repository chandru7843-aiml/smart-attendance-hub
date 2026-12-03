import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({ label, value, hint, icon: Icon, tone = "primary" }: {
  label: string; value: string | number; hint: string; icon: LucideIcon; tone?: "primary" | "success" | "destructive" | "gradient";
}) {
  const g = tone === "gradient";
  return (
    <div className={cn("rounded-2xl border p-5 shadow-card", g ? "border-transparent bg-gradient-primary text-primary-foreground" : "bg-card")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={cn("text-sm font-medium", g ? "text-primary-foreground/85" : "text-muted-foreground")}>{label}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight">{value}</p>
        </div>
        <div className={cn("grid size-11 shrink-0 place-items-center rounded-xl",
          g && "bg-primary-foreground/20",
          tone === "primary" && "bg-accent text-primary",
          tone === "success" && "bg-success/15 text-success",
          tone === "destructive" && "bg-destructive/10 text-destructive")}>
          <Icon className="size-5" />
        </div>
      </div>
      <p className={cn("mt-3 text-xs", g ? "text-primary-foreground/80" : "text-muted-foreground")}>{hint}</p>
    </div>
  );
}

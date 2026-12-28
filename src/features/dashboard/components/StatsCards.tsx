import { CheckCircle2, FileStack, PencilLine, type LucideIcon } from "lucide-react";

import { AnimatedNumber, Stagger, StaggerItem } from "@/components/shared/motion";
import type { MessageKey } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

import type { DashboardStats } from "../types";

interface StatsCardsProps {
  stats: DashboardStats;
}

const CARDS: { key: keyof DashboardStats; label: MessageKey; hint: MessageKey; icon: LucideIcon; tone: string }[] = [
  { key: "total", label: "dashboard.stats.total", hint: "dashboard.stats.totalHint", icon: FileStack, tone: "bg-accent text-primary" },
  { key: "inProgress", label: "dashboard.stats.inProgress", hint: "dashboard.stats.inProgressHint", icon: PencilLine, tone: "bg-warning-soft text-warning-soft-foreground" },
  { key: "completed", label: "dashboard.stats.completed", hint: "dashboard.stats.completedHint", icon: CheckCircle2, tone: "bg-success-soft text-success-soft-foreground" },
];

export const StatsCards = async ({ stats }: StatsCardsProps) => {
  const t = await getT();
  return (
  <Stagger as="ul" trigger="mount" delay={0.1} className="grid gap-4 sm:grid-cols-3">
    {CARDS.map(({ key, label, hint, icon: Icon, tone }) => (
      <StaggerItem
        as="li"
        key={key}
        className="group relative overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-shadow hover:shadow-md"
      >
        <div aria-hidden className="absolute -right-8 -top-8 size-28 rounded-full bg-primary/5 transition-transform duration-500 group-hover:scale-125" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">{t(label)}</p>
            <AnimatedNumber value={stats[key]} className="mt-2 block text-3xl font-semibold tabular-nums tracking-tight" />
            <p className="mt-1 text-xs text-muted-foreground">{t(hint)}</p>
          </div>
          <span className={cn("grid size-10 place-items-center rounded-xl", tone)}>
            <Icon aria-hidden className="size-5" />
          </span>
        </div>
      </StaggerItem>
    ))}
  </Stagger>
);
};

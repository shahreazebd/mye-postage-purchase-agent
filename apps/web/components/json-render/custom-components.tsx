"use client";

import type { BaseComponentProps, ComponentRenderer } from "@json-render/react";
import { MinusIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { KeyValueListProps, MetricProps } from "../../../../agent/lib/ui-catalog";

type GridComponentProps = {
  columns: number | null;
  gap: "sm" | "md" | "lg" | "xl" | null;
  className: string | null;
};

const GRID_COLS_MAP: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-4",
  5: "grid-cols-2 sm:grid-cols-5",
  6: "grid-cols-2 sm:grid-cols-6",
};

const GRID_GAP_MAP: Record<string, string> = {
  sm: "gap-2",
  md: "gap-3",
  lg: "gap-4",
  xl: "gap-6",
};

export function GridComponent({ props, children }: BaseComponentProps<GridComponentProps>) {
  const n = Math.max(1, Math.min(6, props.columns ?? 1));
  const colsClass = GRID_COLS_MAP[n] ?? "grid-cols-1";
  const gapClass = GRID_GAP_MAP[props.gap ?? "md"] ?? "gap-3";

  return (
    <div className={cn("grid w-full min-w-0", colsClass, gapClass, props.className)}>
      {children}
    </div>
  );
}

export function MetricComponent({ props }: BaseComponentProps<MetricProps>) {
  const trend = props.trend ?? "neutral";
  const TrendIcon =
    trend === "up" ? TrendingUpIcon : trend === "down" ? TrendingDownIcon : MinusIcon;

  return (
    <div className="w-full min-w-0 rounded-xl border bg-card p-4 text-card-foreground shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{props.label}</span>
        {props.change ? (
          <Badge
            variant="outline"
            className={cn(
              "gap-1 font-normal",
              trend === "up" && "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
              trend === "down" && "border-destructive/30 bg-destructive/10 text-destructive",
            )}
          >
            <TrendIcon className="size-3" />
            {props.change}
          </Badge>
        ) : null}
      </div>
      <div className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">
        {props.value}
      </div>
      {props.description ? (
        <p className="mt-1 text-xs text-muted-foreground">{props.description}</p>
      ) : null}
    </div>
  );
}

export function KeyValueListComponent({ props }: BaseComponentProps<KeyValueListProps>) {
  const cols = Math.max(1, Math.min(4, props.columns ?? 2));
  const gridClass =
    cols === 1
      ? "grid-cols-1"
      : cols === 3
        ? "grid-cols-1 sm:grid-cols-3"
        : cols === 4
          ? "grid-cols-2 sm:grid-cols-4"
          : "grid-cols-1 sm:grid-cols-2";

  return (
    <dl className={cn("grid gap-3 rounded-xl border bg-card p-4 text-sm shadow-xs", gridClass)}>
      {props.items.map((item, index) => (
        <div key={`${item.label}-${index}`} className="min-w-0 space-y-0.5">
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd className="flex flex-wrap items-center gap-1.5 font-medium text-foreground">
            <span className="truncate">{item.value}</span>
            {item.badge ? (
              <Badge variant="secondary" className="text-[11px] font-normal">
                {item.badge}
              </Badge>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export const JsonRenderFallback: ComponentRenderer = ({ element, children, loading }) => {
  if (loading) {
    return (
      <div className="h-12 w-full animate-pulse rounded-lg bg-muted/50">
        {children}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
      Unsupported component: <code>{element.type}</code>
      {children}
    </div>
  );
};

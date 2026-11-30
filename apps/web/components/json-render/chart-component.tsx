"use client";

import type { BaseComponentProps } from "@json-render/react";
import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import type { ChartProps, ChartSeries } from "../../../../agent/lib/ui-catalog";

const DEFAULT_CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

type ChartDatum = Record<string, string | number | boolean | null>;

function resolveColor(explicitColor: string | null | undefined, index: number): string {
  if (explicitColor && explicitColor.trim().length > 0) {
    return explicitColor;
  }
  return DEFAULT_CHART_COLORS[index % DEFAULT_CHART_COLORS.length];
}

function formatMetricValue(
  raw: unknown,
  prefix: string | null | undefined,
  suffix: string | null | undefined,
): string {
  const formatted =
    typeof raw === "number"
      ? raw.toLocaleString()
      : raw === null || raw === undefined
        ? ""
        : String(raw);
  return `${prefix ?? ""}${formatted}${suffix ?? ""}`;
}

function buildChartConfig(
  props: ChartProps,
  isSliceChart: boolean,
): { config: ChartConfig; sliceColors: string[] } {
  const config: ChartConfig = {};
  const sliceColors: string[] = [];

  if (isSliceChart) {
    props.data.forEach((item, index) => {
      const sliceKey = String(item[props.xKey] ?? `Item ${index + 1}`);
      const color = resolveColor(
        typeof item.color === "string" ? item.color : null,
        index,
      );
      sliceColors.push(color);
      config[sliceKey] = {
        label: sliceKey,
        color,
      };
    });
    return { config, sliceColors };
  }

  props.series.forEach((s, index) => {
    const color = resolveColor(s.color, index);
    config[s.key] = {
      label: s.label ?? s.key,
      color,
    };
  });

  return { config, sliceColors };
}

function SeriesTooltipFormatter({
  prefix,
  suffix,
}: {
  prefix: string | null;
  suffix: string | null;
}) {
  return (
    <ChartTooltipContent
      formatter={(value, name) => (
        <div className="flex flex-1 items-center justify-between gap-4 leading-none">
          <span className="text-muted-foreground">{name}</span>
          <span className="font-mono font-medium text-foreground tabular-nums">
            {formatMetricValue(value, prefix, suffix)}
          </span>
        </div>
      )}
    />
  );
}

function renderCartesianAxes(props: ChartProps) {
  const isHorizontal = props.horizontal === true && props.type === "bar";
  const formatAxis = (v: unknown) => formatMetricValue(v, props.valuePrefix, props.valueSuffix);

  if (isHorizontal) {
    return (
      <>
        <XAxis
          type="number"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={formatAxis}
        />
        <YAxis
          dataKey={props.xKey}
          type="category"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          width={96}
        />
      </>
    );
  }

  return (
    <>
      <XAxis
        dataKey={props.xKey}
        tickLine={false}
        axisLine={false}
        tickMargin={8}
        label={
          props.xLabel
            ? { value: props.xLabel, position: "insideBottom", offset: -4 }
            : undefined
        }
      />
      <YAxis
        tickLine={false}
        axisLine={false}
        tickMargin={8}
        width={48}
        tickFormatter={formatAxis}
        label={
          props.yLabel
            ? { value: props.yLabel, angle: -90, position: "insideLeft" }
            : undefined
        }
      />
    </>
  );
}

function renderBarSeries(props: ChartProps, series: ChartSeries[]) {
  const isHorizontal = props.horizontal === true;
  const isStacked = props.stacked === true;

  return series.map((s, index) => {
    const stackId = s.stackId ?? (isStacked ? "stack" : undefined);
    const radius: [number, number, number, number] = stackId
      ? [0, 0, 0, 0]
      : isHorizontal
        ? [0, 6, 6, 0]
        : [6, 6, 0, 0];

    return (
      <Bar
        key={s.key}
        dataKey={s.key}
        name={s.label ?? s.key}
        fill={`var(--color-${s.key}, ${resolveColor(s.color, index)})`}
        stackId={stackId}
        radius={radius}
      >
        {props.showValues ? (
          <LabelList
            dataKey={s.key}
            position={isHorizontal ? "right" : "top"}
            className="fill-foreground text-[11px]"
            formatter={(val: unknown) =>
              formatMetricValue(val, props.valuePrefix, props.valueSuffix)
            }
          />
        ) : null}
      </Bar>
    );
  });
}

function renderLineSeries(props: ChartProps, series: ChartSeries[]) {
  const curveType = props.curve ?? "monotone";

  return series.map((s, index) => {
    const color = `var(--color-${s.key}, ${resolveColor(s.color, index)})`;
    return (
      <Line
        key={s.key}
        type={curveType}
        dataKey={s.key}
        name={s.label ?? s.key}
        stroke={color}
        strokeWidth={2}
        dot={{ r: 3, fill: color }}
        activeDot={{ r: 5 }}
      >
        {props.showValues ? (
          <LabelList
            dataKey={s.key}
            position="top"
            className="fill-foreground text-[11px]"
            formatter={(val: unknown) =>
              formatMetricValue(val, props.valuePrefix, props.valueSuffix)
            }
          />
        ) : null}
      </Line>
    );
  });
}

function renderAreaSeries(props: ChartProps, series: ChartSeries[], gradientIdPrefix: string) {
  const curveType = props.curve ?? "monotone";
  const isStacked = props.stacked === true;

  return (
    <>
      <defs>
        {series.map((s, index) => {
          const color = `var(--color-${s.key}, ${resolveColor(s.color, index)})`;
          return (
            <linearGradient
              key={`grad-${s.key}`}
              id={`${gradientIdPrefix}-${s.key}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="5%" stopColor={color} stopOpacity={0.35} />
              <stop offset="95%" stopColor={color} stopOpacity={0.04} />
            </linearGradient>
          );
        })}
      </defs>
      {series.map((s, index) => {
        const color = `var(--color-${s.key}, ${resolveColor(s.color, index)})`;
        const stackId = s.stackId ?? (isStacked ? "stack" : undefined);
        return (
          <Area
            key={s.key}
            type={curveType}
            dataKey={s.key}
            name={s.label ?? s.key}
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradientIdPrefix}-${s.key})`}
            stackId={stackId}
          />
        );
      })}
    </>
  );
}

function renderChartElement(
  props: ChartProps,
  sliceColors: string[],
  gradientIdPrefix: string,
) {
  const showGrid = props.showGrid !== false;
  const showLegend =
    props.showLegend ??
    (props.series.length > 1 ||
      props.type === "pie" ||
      props.type === "donut" ||
      props.type === "radar" ||
      props.type === "radial");

  const tooltip = (
    <ChartTooltip
      content={<SeriesTooltipFormatter prefix={props.valuePrefix} suffix={props.valueSuffix} />}
    />
  );
  const legend = showLegend ? <ChartLegend content={<ChartLegendContent />} /> : null;
  const grid = showGrid ? <CartesianGrid vertical={false} strokeDasharray="3 3" /> : null;
  const margin = { top: 12, right: 16, left: 4, bottom: props.xLabel ? 16 : 4 };

  switch (props.type) {
    case "bar":
      return (
        <BarChart
          data={props.data as ChartDatum[]}
          layout={props.horizontal ? "vertical" : "horizontal"}
          margin={margin}
        >
          {grid}
          {renderCartesianAxes(props)}
          {tooltip}
          {legend}
          {renderBarSeries(props, props.series)}
        </BarChart>
      );

    case "line":
      return (
        <LineChart data={props.data as ChartDatum[]} margin={margin}>
          {grid}
          {renderCartesianAxes(props)}
          {tooltip}
          {legend}
          {renderLineSeries(props, props.series)}
        </LineChart>
      );

    case "area":
      return (
        <AreaChart data={props.data as ChartDatum[]} margin={margin}>
          {grid}
          {renderCartesianAxes(props)}
          {tooltip}
          {legend}
          {renderAreaSeries(props, props.series, gradientIdPrefix)}
        </AreaChart>
      );

    case "composed":
      return (
        <ComposedChart data={props.data as ChartDatum[]} margin={margin}>
          {grid}
          {renderCartesianAxes(props)}
          {tooltip}
          {legend}
          {props.series.map((s, index) => {
            const color = `var(--color-${s.key}, ${resolveColor(s.color, index)})`;
            const kind = s.type ?? (index === 0 ? "bar" : "line");
            if (kind === "line") {
              return (
                <Line
                  key={s.key}
                  type={props.curve ?? "monotone"}
                  dataKey={s.key}
                  name={s.label ?? s.key}
                  stroke={color}
                  strokeWidth={2}
                  dot={{ r: 3, fill: color }}
                />
              );
            }
            if (kind === "area") {
              return (
                <Area
                  key={s.key}
                  type={props.curve ?? "monotone"}
                  dataKey={s.key}
                  name={s.label ?? s.key}
                  stroke={color}
                  fill={color}
                  fillOpacity={0.2}
                  stackId={s.stackId ?? undefined}
                />
              );
            }
            return (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label ?? s.key}
                fill={color}
                radius={[6, 6, 0, 0]}
                stackId={s.stackId ?? undefined}
              />
            );
          })}
        </ComposedChart>
      );

    case "pie":
    case "donut": {
      const valueKey = props.series[0]?.key ?? "value";
      const isDonut = props.type === "donut";
      return (
        <PieChart>
          <ChartTooltip
            content={
              <ChartTooltipContent
                nameKey={props.xKey}
                formatter={(value, name) => (
                  <div className="flex flex-1 items-center justify-between gap-4 leading-none">
                    <span className="text-muted-foreground">{name}</span>
                    <span className="font-mono font-medium text-foreground tabular-nums">
                      {formatMetricValue(value, props.valuePrefix, props.valueSuffix)}
                    </span>
                  </div>
                )}
              />
            }
          />
          {showLegend ? <ChartLegend content={<ChartLegendContent nameKey={props.xKey} />} /> : null}
          <Pie
            data={props.data as ChartDatum[]}
            dataKey={valueKey}
            nameKey={props.xKey}
            innerRadius={isDonut ? "52%" : 0}
            outerRadius="82%"
            paddingAngle={isDonut ? 3 : 1}
            strokeWidth={2}
          >
            {props.data.map((_, index) => (
              <Cell
                key={`slice-${index}`}
                fill={sliceColors[index] ?? DEFAULT_CHART_COLORS[index % DEFAULT_CHART_COLORS.length]}
              />
            ))}
          </Pie>
        </PieChart>
      );
    }

    case "radar":
      return (
        <RadarChart data={props.data as ChartDatum[]} outerRadius="74%">
          <PolarGrid />
          <PolarAngleAxis dataKey={props.xKey} />
          <PolarRadiusAxis />
          {tooltip}
          {legend}
          {props.series.map((s, index) => {
            const color = `var(--color-${s.key}, ${resolveColor(s.color, index)})`;
            return (
              <Radar
                key={s.key}
                dataKey={s.key}
                name={s.label ?? s.key}
                stroke={color}
                fill={color}
                fillOpacity={0.28}
              />
            );
          })}
        </RadarChart>
      );

    case "radial": {
      const valueKey = props.series[0]?.key ?? "value";
      const coloredData = props.data.map((item, index) => ({
        ...item,
        fill: sliceColors[index] ?? DEFAULT_CHART_COLORS[index % DEFAULT_CHART_COLORS.length],
      }));
      return (
        <RadialBarChart data={coloredData} innerRadius="28%" outerRadius="92%">
          <PolarAngleAxis type="number" domain={[0, "dataMax"]} tick={false} />
          <ChartTooltip content={<ChartTooltipContent nameKey={props.xKey} />} />
          {showLegend ? <ChartLegend content={<ChartLegendContent nameKey={props.xKey} />} /> : null}
          <RadialBar dataKey={valueKey} background cornerRadius={6} />
        </RadialBarChart>
      );
    }

    case "scatter": {
      const yKey = props.series[0]?.key ?? "y";
      return (
        <ScatterChart margin={margin}>
          {grid}
          <XAxis
            type="number"
            dataKey={props.xKey}
            name={props.xLabel ?? props.xKey}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="number"
            dataKey={yKey}
            name={props.yLabel ?? yKey}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: unknown) =>
              formatMetricValue(v, props.valuePrefix, props.valueSuffix)
            }
          />
          <ZAxis range={[60, 200]} />
          <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<ChartTooltipContent />} />
          {legend}
          {props.series.map((s, index) => (
            <Scatter
              key={s.key}
              name={s.label ?? s.key}
              data={props.data as ChartDatum[]}
              fill={`var(--color-${s.key}, ${resolveColor(s.color, index)})`}
            />
          ))}
        </ScatterChart>
      );
    }
  }
}

export function ChartComponent({ props, loading }: BaseComponentProps<ChartProps>) {
  const isSliceChart =
    props.type === "pie" || props.type === "donut" || props.type === "radial";
  const hasData = Array.isArray(props.data) && props.data.length > 0;
  const hasSeries = Array.isArray(props.series) && props.series.length > 0;

  const { config, sliceColors } = useMemo(
    () => buildChartConfig(props, isSliceChart),
    [props, isSliceChart],
  );

  const height = Math.max(200, Math.min(520, props.height ?? 280));
  const gradientPrefix = useMemo(
    () => `chart-grad-${Math.random().toString(36).slice(2, 8)}`,
    [],
  );

  return (
    <div className="w-full rounded-xl border bg-card p-4 text-card-foreground shadow-xs">
      {props.title || props.description ? (
        <div className="mb-3 space-y-0.5">
          {props.title ? <h3 className="text-sm font-semibold tracking-tight">{props.title}</h3> : null}
          {props.description ? (
            <p className="text-xs text-muted-foreground">{props.description}</p>
          ) : null}
        </div>
      ) : null}

      {!hasData || !hasSeries ? (
        <div
          className={cn(
            "flex items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground",
            loading && "animate-pulse bg-muted/40",
          )}
          style={{ height }}
        >
          {loading ? "Loading chart…" : (props.emptyMessage ?? "No chart data available.")}
        </div>
      ) : (
        <ChartContainer
          config={config}
          className="aspect-auto w-full"
          style={{ height }}
        >
          {renderChartElement(props, sliceColors, gradientPrefix)}
        </ChartContainer>
      )}
    </div>
  );
}

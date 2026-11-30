import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/react/schema";
import { shadcnComponentDefinitions } from "@json-render/shadcn/catalog";
import { z } from "zod";
import { DEMO_CARRIERS } from "./batch-postage-validation";

export const CHART_TYPES = [
  "bar",
  "line",
  "area",
  "pie",
  "donut",
  "radar",
  "radial",
  "scatter",
  "composed",
] as const;

export const chartSeriesSchema = z.object({
  key: z.string(),
  label: z.string().nullable(),
  color: z.string().nullable(),
  type: z.enum(["bar", "line", "area"]).nullable(),
  stackId: z.string().nullable(),
});

export const chartPropsSchema = z.object({
  type: z.enum(CHART_TYPES),
  title: z.string().nullable(),
  description: z.string().nullable(),
  data: z.array(
    z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
  ),
  xKey: z.string(),
  series: z.array(chartSeriesSchema),
  horizontal: z.boolean().nullable(),
  stacked: z.boolean().nullable(),
  curve: z.enum(["monotone", "linear", "step"]).nullable(),
  showGrid: z.boolean().nullable(),
  showLegend: z.boolean().nullable(),
  showValues: z.boolean().nullable(),
  height: z.number().nullable(),
  xLabel: z.string().nullable(),
  yLabel: z.string().nullable(),
  valuePrefix: z.string().nullable(),
  valueSuffix: z.string().nullable(),
  emptyMessage: z.string().nullable(),
});

export const metricPropsSchema = z.object({
  label: z.string(),
  value: z.string(),
  change: z.string().nullable(),
  trend: z.enum(["up", "down", "neutral"]).nullable(),
  description: z.string().nullable(),
});

export const keyValueListPropsSchema = z.object({
  items: z.array(
    z.object({
      label: z.string(),
      value: z.string(),
      badge: z.string().nullable(),
    }),
  ),
  columns: z.number().nullable(),
});

export const batchReviewOrderSchema = z.object({
  id: z.string(),
  marketplaceOrderId: z.string(),
  purchaseDate: z.string(),
  buyerName: z.string(),
  addressLine1: z.string(),
  addressLine2: z.string().nullable().optional(),
  city: z.string(),
  postCode: z.string(),
  countryCode: z.string(),
  phone: z.string(),
  originalSku: z.string(),
  modifiedSku: z.string(),
  totalItems: z.number(),
  totalWeightGrams: z.number(),
  currency: z.string(),
  totalPrice: z.number(),
  isValid: z.boolean(),
  validationErrors: z.array(z.string()),
  isInternational: z.boolean(),
  estimatedCost: z.number(),
});

export const batchReviewPropsSchema = z.object({
  batchId: z.string(),
  storeName: z.string(),
  marketplace: z.string(),
  originCountryCode: z.string(),
  defaultCarrier: z.enum(DEMO_CARRIERS),
  availableCarriers: z.array(z.enum(DEMO_CARRIERS)),
  orders: z.array(batchReviewOrderSchema),
});

export const purchasedOrderSchema = z.object({
  id: z.string(),
  marketplaceOrderId: z.string(),
  buyerName: z.string(),
  addressLine1: z.string(),
  city: z.string(),
  postCode: z.string(),
  countryCode: z.string(),
  modifiedSku: z.string(),
  totalItems: z.number(),
  totalWeightGrams: z.number(),
  currency: z.string(),
  isInternational: z.boolean(),
  trackingNumber: z.string(),
  cost: z.number(),
  status: z.enum(["SUCCESS", "FAILED"]),
});

export const salesReportRowSchema = z.object({
  orderId: z.string(),
  sku: z.string(),
  quantity: z.number(),
  buyer: z.string(),
  carrier: z.string(),
  trackingNumber: z.string(),
  status: z.string(),
  cost: z.number(),
});

export const batchDownloadsPropsSchema = z.object({
  batchId: z.string(),
  storeName: z.string(),
  marketplace: z.string(),
  carrier: z.enum(DEMO_CARRIERS),
  purchasedAt: z.string(),
  totalPurchased: z.number(),
  totalFailed: z.number(),
  totalCost: z.number(),
  currency: z.string(),
  orders: z.array(purchasedOrderSchema),
  salesReportRows: z.array(salesReportRowSchema),
});

export type ChartSeries = z.infer<typeof chartSeriesSchema>;
export type ChartProps = z.infer<typeof chartPropsSchema>;
export type MetricProps = z.infer<typeof metricPropsSchema>;
export type KeyValueListProps = z.infer<typeof keyValueListPropsSchema>;
export type BatchReviewProps = z.infer<typeof batchReviewPropsSchema>;
export type BatchDownloadsProps = z.infer<typeof batchDownloadsPropsSchema>;

/**
 * Shared json-render catalog used by both the agent prompt (server/compile time)
 * and the Next.js React registry (client).
 */
export const uiCatalog = defineCatalog(schema, {
  components: {
    // Layout & navigation
    Card: shadcnComponentDefinitions.Card,
    Stack: shadcnComponentDefinitions.Stack,
    Grid: shadcnComponentDefinitions.Grid,
    Separator: shadcnComponentDefinitions.Separator,
    Tabs: shadcnComponentDefinitions.Tabs,
    Accordion: shadcnComponentDefinitions.Accordion,
    Collapsible: shadcnComponentDefinitions.Collapsible,
    Pagination: shadcnComponentDefinitions.Pagination,

    // Overlays
    Dialog: shadcnComponentDefinitions.Dialog,
    Drawer: shadcnComponentDefinitions.Drawer,
    Tooltip: shadcnComponentDefinitions.Tooltip,
    Popover: shadcnComponentDefinitions.Popover,
    DropdownMenu: shadcnComponentDefinitions.DropdownMenu,

    // Content & feedback
    Heading: shadcnComponentDefinitions.Heading,
    Text: shadcnComponentDefinitions.Text,
    Image: shadcnComponentDefinitions.Image,
    Avatar: shadcnComponentDefinitions.Avatar,
    Badge: shadcnComponentDefinitions.Badge,
    Alert: shadcnComponentDefinitions.Alert,
    Carousel: shadcnComponentDefinitions.Carousel,
    Table: shadcnComponentDefinitions.Table,
    Progress: shadcnComponentDefinitions.Progress,
    Skeleton: shadcnComponentDefinitions.Skeleton,
    Spinner: shadcnComponentDefinitions.Spinner,

    // Inputs & actions
    Button: shadcnComponentDefinitions.Button,
    Link: shadcnComponentDefinitions.Link,
    Input: shadcnComponentDefinitions.Input,
    Textarea: shadcnComponentDefinitions.Textarea,
    Select: shadcnComponentDefinitions.Select,
    Checkbox: shadcnComponentDefinitions.Checkbox,
    Radio: shadcnComponentDefinitions.Radio,
    Switch: shadcnComponentDefinitions.Switch,
    Slider: shadcnComponentDefinitions.Slider,
    Toggle: shadcnComponentDefinitions.Toggle,
    ToggleGroup: shadcnComponentDefinitions.ToggleGroup,
    ButtonGroup: shadcnComponentDefinitions.ButtonGroup,

    // Data visualization & domain summaries
    Chart: {
      props: chartPropsSchema,
      description:
        "Interactive shadcn/Recharts chart supporting bar (vertical, horizontal, grouped, stacked), line, area, pie, donut, radar, radial, scatter, and composed (mixed bar+line+area) visualizations.",
      example: {
        type: "bar",
        title: "Labels Purchased (Last 7 Days)",
        description: "Daily shipment count",
        xKey: "date",
        series: [
          { key: "labels", label: "Labels", color: null, type: null, stackId: null },
        ],
        data: [
          { date: "Nov 24", labels: 19 },
          { date: "Nov 25", labels: 25 },
        ],
        horizontal: false,
        stacked: false,
        curve: "monotone",
        showGrid: true,
        showLegend: false,
        showValues: true,
        height: 280,
        xLabel: null,
        yLabel: "Labels",
        valuePrefix: null,
        valueSuffix: null,
        emptyMessage: null,
      },
    },
    Metric: {
      props: metricPropsSchema,
      description:
        "KPI metric card showing a label, headline value, optional delta/change badge, trend direction (up/down/neutral), and helper description.",
      example: {
        label: "Total Labels",
        value: "98",
        change: "+12%",
        trend: "up",
        description: "From 106 orders",
      },
    },
    KeyValueList: {
      props: keyValueListPropsSchema,
      description:
        "Structured key-value grid for shipment summaries, carrier rates, addresses, and label receipts.",
      example: {
        columns: 2,
        items: [
          { label: "Carrier", value: "USPS Priority Mail", badge: "Best Value" },
          { label: "Cost", value: "$8.45", badge: null },
        ],
      },
    },
    BatchReview: {
      props: batchReviewPropsSchema,
      description:
        "Interactive bulk postage pre-purchase review UI from prepare_batch_postage. Shows carrier selector, validity checks, international order flags, inline order editing, order removal/selection, and Buy Postage / Cancel buttons.",
    },
    BatchDownloads: {
      props: batchDownloadsPropsSchema,
      description:
        "Post-purchase bulk postage confirmation UI from execute_batch_postage. Shows purchase summary, tracking numbers table, and downloadable Report (.csv) + Merged Postages (.pdf) buttons.",
    },
  },
  actions: {
    sendMessage: {
      params: z.object({
        message: z.string(),
      }),
      description:
        "Send a follow-up message to the assistant when the user clicks a quick action, drill-down, or confirmation button.",
    },
    submitForm: {
      params: z.object({
        summary: z.string().nullable(),
        statePath: z.string().nullable(),
        values: z.record(z.string(), z.unknown()).nullable(),
      }),
      description:
        "Submit interactive form state back to the assistant as a structured user reply. Pass statePath (e.g. '/form') or explicit values.",
    },
    openUrl: {
      params: z.object({
        url: z.string(),
        newTab: z.boolean().nullable(),
      }),
      description:
        "Open an external http/https URL such as a tracking page or shipping label PDF.",
    },
  },
});

export type UICatalog = typeof uiCatalog;

export const uiCatalogPrompt = uiCatalog.prompt({
  mode: "inline",
  customRules: [
    "ONLY generate a ```spec block when visual UI genuinely improves the answer (charts/graphs, KPI dashboards, tables, rate comparisons, shipment/label cards, or interactive forms/selectors).",
    "For plain greetings, brief clarifications, or 1-2 sentence replies, respond in plain English text WITHOUT a ```spec block.",
    "NEVER render ASCII or Unicode bar charts (such as '███') in code blocks when on web chat. Always use the Chart component inside a ```spec block instead.",
    "CRITICAL DATA INTEGRITY: NEVER invent, estimate, or fabricate postage counts, prices, orders, carriers, or analytics data. Populate Chart, Metric, Table, and KeyValueList strictly with real data returned by your tools (or empty initial form state when collecting user input).",
    "Choose the best Chart.type for the user's request: 'bar' (use horizontal: true for horizontal bars, stacked: true for stacked bars), 'line' (trends over time), 'area' (volume/cumulative trends, stacked: true for stacked areas), 'pie' or 'donut' (share/distribution breakdowns), 'radar' (multi-dimensional carrier/metric comparison), 'radial' (goal/SLA gauges), 'scatter' (correlations like weight vs cost), and 'composed' (mixed bar/line/area series using series[i].type).",
    "Include clear titles, descriptions, valuePrefix (e.g. '$') or valueSuffix, and showLegend: true whenever a chart has multiple series or pie/donut/radial/radar slices.",
    "Always include every prop key in Chart (use null for unused optional fields) or omit only if optional; keeping unused props as null ensures strict schema compatibility.",
    "LAYOUT ARCHITECTURE (chat column is ~720px wide — keep wide elements on separate rows):",
    "1. Always use a root vertical Stack (direction: 'vertical', gap: 'md') to stack major sections vertically.",
    "2. KPI Metric rows (2-4 Metric cards): ALWAYS place them horizontally in a Grid (columns: 4 for 4 metrics, columns: 3 for 3, columns: 2 for 2; gap: 'md') — never stack Metric cards vertically.",
    "3. Charts and Tables MUST be on separate full-width rows (2+ vertical rows, NOT side-by-side): NEVER put a Table inside a multi-column Grid, and NEVER put a Chart and a Table side-by-side in the same Grid. Put each Chart and each Table on its own full-width row inside the root vertical Stack (or separate Tabs).",
    "4. Do NOT wrap a single Chart inside a Card — Chart already renders inside its own bordered card with title and description.",
    "5. For multi-row lists (list_orders, list_shipments, list_carriers, analytics breakdowns), use a full-width Table (optionally inside a full-width Card with title/description; omit redundant Table.caption when Card already has title/description).",
    "6. When displaying single-order postage (get_order_postage) or parcel tracking (track_parcel), combine Card + Badge (status) + KeyValueList (IDs, carrier, tracking) + Button/Link with openUrl for labelLink/tracking URLs, and Alert if status is FAILED.",
    "7. When building interactive forms or quick-action buttons, wire Button on.press to 'sendMessage' or 'submitForm' (with $bindState on Input/Select/Radio/Checkbox/Switch) so user clicks immediately continue the conversation. For example, after a chart you can offer drill-down Buttons like 'Split by carrier', 'Split by store', or 'View failed orders' using sendMessage.",
    "8. For simple 2-3 choice clarifying questions or confirmations that should pause the current turn, prefer the ask_question tool so the user gets a native confirmation/choice card.",
    "9. For bulk/batch postage purchases: after calling prepare_batch_postage, render ONLY a single BatchReview component in ```spec (do NOT add extra Alert/Card/Table components above or below it). CRITICAL: Always pass the COMPLETE orders array returned by prepare_batch_postage verbatim into BatchReview.props.orders — NEVER filter, omit, or exclude orders yourself. After the user clicks Buy Postage and execute_batch_postage succeeds, render a single BatchDownloads component in ```spec.",
    "10. End the ```spec fence cleanly with a single closing ``` and never emit empty code blocks.",
  ],
});

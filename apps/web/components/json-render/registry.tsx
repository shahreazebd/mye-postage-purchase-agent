"use client";

import { defineRegistry } from "@json-render/react";
import { shadcnComponents } from "@json-render/shadcn";
import { uiCatalog } from "../../../../agent/lib/ui-catalog";
import { BatchDownloadsComponent } from "./batch-downloads";
import { BatchReviewComponent } from "./batch-review";
import { ChartComponent } from "./chart-component";
import {
  GridComponent,
  KeyValueListComponent,
  MetricComponent,
} from "./custom-components";

/**
 * Client-side React registry mapping every uiCatalog entry to its
 * @json-render/shadcn or custom Recharts/shadcn implementation.
 */
export const { registry: uiRegistry } = defineRegistry(uiCatalog, {
  components: {
    // Layout & navigation
    Card: shadcnComponents.Card,
    Stack: shadcnComponents.Stack,
    Grid: GridComponent,
    Separator: shadcnComponents.Separator,
    Tabs: shadcnComponents.Tabs,
    Accordion: shadcnComponents.Accordion,
    Collapsible: shadcnComponents.Collapsible,
    Pagination: shadcnComponents.Pagination,

    // Overlays
    Dialog: shadcnComponents.Dialog,
    Drawer: shadcnComponents.Drawer,
    Tooltip: shadcnComponents.Tooltip,
    Popover: shadcnComponents.Popover,
    DropdownMenu: shadcnComponents.DropdownMenu,

    // Content & feedback
    Heading: shadcnComponents.Heading,
    Text: shadcnComponents.Text,
    Image: shadcnComponents.Image,
    Avatar: shadcnComponents.Avatar,
    Badge: shadcnComponents.Badge,
    Alert: shadcnComponents.Alert,
    Carousel: shadcnComponents.Carousel,
    Table: shadcnComponents.Table,
    Progress: shadcnComponents.Progress,
    Skeleton: shadcnComponents.Skeleton,
    Spinner: shadcnComponents.Spinner,

    // Inputs & actions
    Button: shadcnComponents.Button,
    Link: shadcnComponents.Link,
    Input: shadcnComponents.Input,
    Textarea: shadcnComponents.Textarea,
    Select: shadcnComponents.Select,
    Checkbox: shadcnComponents.Checkbox,
    Radio: shadcnComponents.Radio,
    Switch: shadcnComponents.Switch,
    Slider: shadcnComponents.Slider,
    Toggle: shadcnComponents.Toggle,
    ToggleGroup: shadcnComponents.ToggleGroup,
    ButtonGroup: shadcnComponents.ButtonGroup,

    // Custom data visualization & domain summaries
    Chart: ChartComponent,
    Metric: MetricComponent,
    KeyValueList: KeyValueListComponent,
    BatchReview: BatchReviewComponent,
    BatchDownloads: BatchDownloadsComponent,
  },
  // Action handlers are wired dynamically inside SpecRenderer via JSONUIProvider
  // so they have access to the active chat session's onSendMessage callback.
  actions: {
    sendMessage: async () => {},
    submitForm: async () => {},
    openUrl: async () => {},
  },
});

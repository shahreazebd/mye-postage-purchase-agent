"use client";

import type { BaseComponentProps } from "@json-render/react";
import { CheckCircle2Icon, FileSpreadsheetIcon, FileTextIcon, Loader2Icon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { BatchDownloadsProps } from "../../../../agent/lib/ui-catalog";
import { downloadMergedPostagesPdf, downloadSalesReportCsv } from "./postage-files";

export function BatchDownloadsComponent({ props }: BaseComponentProps<BatchDownloadsProps>) {
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    setGeneratingPdf(true);
    try {
      await downloadMergedPostagesPdf(props);
    } finally {
      setGeneratingPdf(false);
    }
  };

  return (
    <div className="w-full overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
      {/* Header + Downloads */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
            <CheckCircle2Icon className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">
              {props.totalPurchased} label{props.totalPurchased === 1 ? "" : "s"} purchased
            </h3>
            <p className="text-xs text-muted-foreground">
              {props.storeName} · {props.carrier.replace("_", " ")} · Total{" "}
              <span className="font-medium text-foreground tabular-nums">
                {props.currency} {props.totalCost.toFixed(2)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => downloadSalesReportCsv(props)}
            size="sm"
            type="button"
            variant="outline"
          >
            <FileSpreadsheetIcon className="size-4" />
            Report (.csv)
          </Button>
          <Button
            disabled={generatingPdf || props.orders.length === 0}
            onClick={handleDownloadPdf}
            size="sm"
            type="button"
          >
            {generatingPdf ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <FileTextIcon className="size-4" />
            )}
            Postages (.pdf)
          </Button>
        </div>
      </div>

      {/* Purchased Labels Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b bg-muted/35 text-muted-foreground">
            <tr>
              <th className="px-4 py-2 font-medium">Buyer</th>
              <th className="px-4 py-2 font-medium">Order ID</th>
              <th className="px-4 py-2 font-medium">Destination</th>
              <th className="px-4 py-2 font-medium">Tracking</th>
              <th className="px-4 py-2 font-medium text-right">Cost</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {props.orders.map((order) => (
              <tr key={order.id}>
                <td className="px-4 py-2 font-medium">{order.buyerName}</td>
                <td className="px-4 py-2 font-mono text-muted-foreground">
                  {order.marketplaceOrderId}
                </td>
                <td className="px-4 py-2 text-muted-foreground">
                  {order.city}, {order.countryCode}
                </td>
                <td className="px-4 py-2 font-mono text-foreground">{order.trackingNumber}</td>
                <td className="px-4 py-2 text-right tabular-nums">
                  {order.currency} {order.cost.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

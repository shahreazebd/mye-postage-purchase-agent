"use client";

import type { BaseComponentProps } from "@json-render/react";
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  GlobeIcon,
  PencilIcon,
  RotateCcwIcon,
  ShoppingBagIcon,
  XIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  validateBatchOrder,
  type BatchOrderFields,
  type DemoCarrier,
  type ValidatedBatchOrder,
} from "../../../../agent/lib/batch-postage-validation";
import type { BatchReviewProps } from "../../../../agent/lib/ui-catalog";
import { useChatActions } from "./chat-actions-context";

type BatchOrderEdit = Partial<
  Pick<
    BatchOrderFields,
    | "buyerName"
    | "addressLine1"
    | "city"
    | "postCode"
    | "countryCode"
    | "phone"
    | "modifiedSku"
    | "totalWeightGrams"
  >
>;

export function BatchReviewComponent({ props }: BaseComponentProps<BatchReviewProps>) {
  const { sendMessage } = useChatActions();

  const [carrier, setCarrier] = useState<DemoCarrier>(props.defaultCarrier);
  const [excludedIds, setExcludedIds] = useState<Set<string>>(() => new Set());
  const [editsById, setEditsById] = useState<Record<string, BatchOrderEdit>>({});
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [decision, setDecision] = useState<"open" | "purchased" | "cancelled">("open");

  const evaluatedOrders = useMemo<ValidatedBatchOrder[]>(() => {
    return props.orders.map((base) => {
      const merged: BatchOrderFields = { ...base, ...editsById[base.id] };
      return validateBatchOrder(merged, props.originCountryCode, carrier);
    });
  }, [props.orders, props.originCountryCode, editsById, carrier]);

  const selectedOrders = useMemo(
    () => evaluatedOrders.filter((o) => !excludedIds.has(o.id)),
    [evaluatedOrders, excludedIds],
  );

  const selectedInvalid = useMemo(
    () => selectedOrders.filter((o) => !o.isValid),
    [selectedOrders],
  );

  const selectedInternational = useMemo(
    () => selectedOrders.filter((o) => o.isInternational),
    [selectedOrders],
  );

  const estimatedTotal = useMemo(
    () => selectedOrders.reduce((sum, o) => sum + o.estimatedCost, 0),
    [selectedOrders],
  );

  const currency = props.orders[0]?.currency ?? "GBP";
  const isLocked = decision !== "open";
  const canPurchase =
    !isLocked && selectedOrders.length > 0 && selectedInvalid.length === 0;

  const toggleOrder = (orderId: string) => {
    if (isLocked) return;
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) next.delete(orderId);
      else next.add(orderId);
      return next;
    });
  };

  const excludeMatching = (predicate: (order: ValidatedBatchOrder) => boolean) => {
    if (isLocked) return;
    setExcludedIds((prev) => {
      const next = new Set(prev);
      for (const order of evaluatedOrders) {
        if (predicate(order)) next.add(order.id);
      }
      return next;
    });
  };

  const handleBuyPostage = async () => {
    if (!canPurchase || !sendMessage) return;
    setDecision("purchased");

    const payload = {
      batchId: props.batchId,
      carrier,
      orders: selectedOrders.map((o) => ({
        id: o.id,
        ...(editsById[o.id] ?? {}),
      })),
    };

    await sendMessage(
      `Buy postage for ${selectedOrders.length} order${selectedOrders.length === 1 ? "" : "s"} via ${carrier.replace("_", " ")} (batch ${props.batchId}).`,
      {
        clientContext: {
          batchPurchaseSubmission: payload,
        },
      },
    );
  };

  const handleCancel = async () => {
    if (isLocked || !sendMessage) return;
    setDecision("cancelled");
    await sendMessage(`Cancel batch postage purchase ${props.batchId}.`);
  };

  const editingOrder = editingOrderId
    ? evaluatedOrders.find((o) => o.id === editingOrderId) ?? null
    : null;

  const hasIssuesOrIntl =
    selectedInvalid.length > 0 || selectedInternational.length > 0 || excludedIds.size > 0;

  return (
    <div className="w-full overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold tracking-tight">{props.storeName}</h3>
            <span className="text-xs text-muted-foreground">
              {props.marketplace} • Origin {props.originCountryCode}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {selectedOrders.length} of {evaluatedOrders.length} orders selected • Est.{" "}
            <span className="font-medium text-foreground tabular-nums">
              {currency} {estimatedTotal.toFixed(2)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Carrier</span>
          <Select
            disabled={isLocked}
            onValueChange={(value) => setCarrier(value as DemoCarrier)}
            value={carrier}
          >
            <SelectTrigger className="h-8 w-36 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {props.availableCarriers.map((c) => (
                <SelectItem key={c} value={c}>
                  {c.replace("_", " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Slim Contextual Status & Cleanup Bar */}
      {hasIssuesOrIntl ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/35 px-4 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {selectedInvalid.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-destructive">
                <AlertCircleIcon className="size-3.5 shrink-0" />
                {selectedInvalid.length} invalid (edit or remove)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2Icon className="size-3.5 shrink-0" />
                All selected valid
              </span>
            )}

            {selectedInternational.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
                <GlobeIcon className="size-3.5 shrink-0" />
                {selectedInternational.length} international (
                {Array.from(new Set(selectedInternational.map((o) => o.countryCode))).join(", ")})
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {selectedInvalid.length > 0 ? (
              <Button
                disabled={isLocked}
                onClick={() => excludeMatching((o) => !o.isValid)}
                size="xs"
                type="button"
                variant="outline"
              >
                Remove invalid
              </Button>
            ) : null}
            {selectedInternational.length > 0 ? (
              <Button
                disabled={isLocked}
                onClick={() => excludeMatching((o) => o.isInternational)}
                size="xs"
                type="button"
                variant="ghost"
              >
                Remove intl
              </Button>
            ) : null}
            {excludedIds.size > 0 ? (
              <Button
                disabled={isLocked}
                onClick={() => setExcludedIds(new Set())}
                size="xs"
                type="button"
                variant="ghost"
              >
                <RotateCcwIcon className="size-3" />
                Restore ({excludedIds.size})
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Clean Order Rows */}
      <div className="divide-y">
        {evaluatedOrders.map((order) => {
          const isIncluded = !excludedIds.has(order.id);
          const isEdited = Boolean(editsById[order.id]);

          return (
            <div
              key={order.id}
              className={cn(
                "flex items-center justify-between gap-3 px-4 py-2.5 text-xs transition-colors",
                !isIncluded && "bg-muted/30 opacity-50",
                isIncluded && !order.isValid && "bg-destructive/5",
              )}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <input
                  aria-label={`Select order ${order.marketplaceOrderId}`}
                  checked={isIncluded}
                  className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary"
                  disabled={isLocked}
                  onChange={() => toggleOrder(order.id)}
                  type="checkbox"
                />

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-medium text-foreground">{order.buyerName}</span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {order.marketplaceOrderId}
                    </span>
                    {!order.isValid ? (
                      <Badge variant="destructive" className="h-4 px-1.5 text-[10px]">
                        Invalid
                      </Badge>
                    ) : null}
                    {order.isInternational ? (
                      <Badge
                        variant="outline"
                        className="h-4 border-amber-500/40 bg-amber-500/10 px-1.5 text-[10px] text-amber-700 dark:text-amber-300"
                      >
                        Intl • {order.countryCode}
                      </Badge>
                    ) : null}
                    {isEdited ? (
                      <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                        Edited
                      </Badge>
                    ) : null}
                  </div>

                  {!order.isValid ? (
                    <p className="text-[11px] text-destructive">
                      {order.validationErrors.join(" • ")}
                    </p>
                  ) : (
                    <p className="truncate text-[11px] text-muted-foreground">
                      {[order.addressLine1, order.city, order.postCode, order.countryCode]
                        .filter(Boolean)
                        .join(", ")}
                      {" · "}
                      {order.modifiedSku} × {order.totalItems} ({order.totalWeightGrams}g)
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <span className="mr-1 font-mono text-xs text-muted-foreground tabular-nums">
                  {order.currency} {order.estimatedCost.toFixed(2)}
                </span>

                {!order.isValid && isIncluded ? (
                  <Button
                    disabled={isLocked}
                    onClick={() => setEditingOrderId(order.id)}
                    size="xs"
                    type="button"
                    variant="outline"
                  >
                    Fix
                  </Button>
                ) : (
                  <Button
                    aria-label={`Edit order ${order.marketplaceOrderId}`}
                    className="text-muted-foreground hover:text-foreground"
                    disabled={isLocked}
                    onClick={() => setEditingOrderId(order.id)}
                    size="icon-xs"
                    title="Edit order"
                    type="button"
                    variant="ghost"
                  >
                    <PencilIcon className="size-3.5" />
                  </Button>
                )}

                <Button
                  aria-label={
                    isIncluded
                      ? `Remove order ${order.marketplaceOrderId}`
                      : `Restore order ${order.marketplaceOrderId}`
                  }
                  className="text-muted-foreground hover:text-foreground"
                  disabled={isLocked}
                  onClick={() => toggleOrder(order.id)}
                  size="icon-xs"
                  title={isIncluded ? "Remove from batch" : "Restore to batch"}
                  type="button"
                  variant="ghost"
                >
                  {isIncluded ? (
                    <XIcon className="size-3.5" />
                  ) : (
                    <RotateCcwIcon className="size-3.5" />
                  )}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer HITL Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/20 px-4 py-3">
        <span className="text-xs text-muted-foreground">
          {decision === "purchased"
            ? `Submitted ${selectedOrders.length} orders via ${carrier.replace("_", " ")}.`
            : decision === "cancelled"
              ? "Batch cancelled."
              : selectedOrders.length === 0
                ? "Select at least 1 order to purchase."
                : selectedInvalid.length > 0
                  ? "Fix or remove invalid orders to continue."
                  : `${selectedOrders.length} label${selectedOrders.length === 1 ? "" : "s"} · ${carrier.replace("_", " ")}`}
        </span>

        {!isLocked ? (
          <div className="flex items-center gap-2">
            <Button onClick={handleCancel} size="sm" type="button" variant="ghost">
              Cancel
            </Button>
            <Button
              disabled={!canPurchase}
              onClick={handleBuyPostage}
              size="sm"
              type="button"
            >
              <ShoppingBagIcon className="size-3.5" />
              Buy Postage ({currency} {estimatedTotal.toFixed(2)})
            </Button>
          </div>
        ) : null}
      </div>

      {/* Inline Edit Dialog */}
      {editingOrder ? (
        <OrderEditDialog
          carrier={carrier}
          onClose={() => setEditingOrderId(null)}
          onSave={(updated) => {
            setEditsById((prev) => ({ ...prev, [editingOrder.id]: updated }));
            setEditingOrderId(null);
          }}
          order={editingOrder}
          originCountryCode={props.originCountryCode}
        />
      ) : null}
    </div>
  );
}

function OrderEditDialog({
  carrier,
  onClose,
  onSave,
  order,
  originCountryCode,
}: {
  readonly carrier: DemoCarrier;
  readonly onClose: () => void;
  readonly onSave: (edit: BatchOrderEdit) => void;
  readonly order: ValidatedBatchOrder;
  readonly originCountryCode: string;
}) {
  const [form, setForm] = useState<BatchOrderEdit>({
    buyerName: order.buyerName,
    addressLine1: order.addressLine1,
    city: order.city,
    postCode: order.postCode,
    countryCode: order.countryCode,
    phone: order.phone,
    modifiedSku: order.modifiedSku,
    totalWeightGrams: order.totalWeightGrams,
  });

  const liveValidation = validateBatchOrder(
    { ...order, ...form },
    originCountryCode,
    carrier,
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Order {order.marketplaceOrderId}</DialogTitle>
          <DialogDescription>
            Update recipient address, SKU, or parcel weight. Validation updates live.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 py-2 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Buyer Name">
              <Input
                value={form.buyerName ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, buyerName: e.target.value }))}
              />
            </Field>
            <Field label="Phone">
              <Input
                value={form.phone ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </Field>
          </div>

          <Field label="Street Address">
            <Input
              value={form.addressLine1 ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, addressLine1: e.target.value }))}
            />
          </Field>

          <div className="grid grid-cols-3 gap-3">
            <Field label="City">
              <Input
                value={form.city ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              />
            </Field>
            <Field label="Postcode">
              <Input
                value={form.postCode ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, postCode: e.target.value }))}
              />
            </Field>
            <Field label="Country (2-letter)">
              <Input
                maxLength={2}
                value={form.countryCode ?? ""}
                onChange={(e) =>
                  setForm((f) => ({ ...f, countryCode: e.target.value.toUpperCase() }))
                }
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Mapped SKU">
              <Input
                value={form.modifiedSku ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, modifiedSku: e.target.value }))}
              />
            </Field>
            <Field label="Weight (grams)">
              <Input
                min={1}
                type="number"
                value={form.totalWeightGrams ?? 0}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    totalWeightGrams: Number(e.target.value) || 0,
                  }))
                }
              />
            </Field>
          </div>

          {!liveValidation.isValid ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-destructive">
              Remaining issues: {liveValidation.validationErrors.join(" • ")}
            </div>
          ) : (
            <div className="rounded-md border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-emerald-700 dark:text-emerald-300">
              Order is valid ({liveValidation.isInternational ? "International" : "Domestic"} • Est. {order.currency} {liveValidation.estimatedCost.toFixed(2)}).
            </div>
          )}
        </div>

        <DialogFooter>
          <Button onClick={onClose} size="sm" type="button" variant="outline">
            Cancel
          </Button>
          <Button onClick={() => onSave(form)} size="sm" type="button">
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  children,
}: {
  readonly label: string;
  readonly children: React.ReactNode;
}) {
  return (
    <label className="space-y-1">
      <span className="block font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

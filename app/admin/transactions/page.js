"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminGate, AdminCard } from "@/components/AdminGate";
import { TransactionReviewRow } from "@/components/AdminReview";
import { Icon } from "@/components/icons";
import { adminApi } from "@/lib/adminApi";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const FILTERS = [
  { id: "pending", label: "Needs review" },
  { id: "completed", label: "Completed" },
  { id: "rejected", label: "Declined" },
  { id: "all", label: "All" },
];

export default function AdminTransactionsPage() {
  return (
    <AdminGate>
      <AllTransactions />
    </AdminGate>
  );
}

function AllTransactions() {
  const [filter, setFilter] = useState("pending");
  const [txs, setTxs] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [error, setError] = useState("");

  const load = useCallback(async (status) => {
    const r = await adminApi("listTransactions", { status });
    if (r.ok) {
      setTxs(r.transactions);
      setPendingCount(r.pendingCount);
      setError("");
    } else {
      setError(r.error || "Could not load transactions.");
      setTxs([]);
    }
  }, []);

  useEffect(() => {
    setTxs(null);
    load(filter);
  }, [filter, load]);

  const decide = async (tx, approve, reason) => {
    const r = await adminApi(approve ? "approveTransaction" : "rejectTransaction", {
      txId: tx.id,
      reason,
    });
    if (!r.ok) {
      setError(r.error || "Could not update that transaction.");
      return;
    }
    await load(filter);
  };

  const backdate = async (tx, date) => {
    const r = await adminApi("setTransactionDate", { txId: tx.id, date });
    if (!r.ok) {
      setError(r.error || "Could not change that date.");
      return;
    }
    await load(filter);
  };

  return (
    <div className="flex flex-col gap-5">
      <Button render={<Link href="/admin" />} nativeButton={false} variant="ghost" size="sm" className="self-start">
        <Icon.ArrowLeft data-icon="inline-start" /> All members
      </Button>

      <AdminCard
        title="Transactions"
        desc="Every transaction on the platform. Approve to release the funds, decline to return them."
        action={pendingCount > 0 ? <Badge variant="outline">{pendingCount} awaiting review</Badge> : null}
      >
        <ToggleGroup
          value={[filter]}
          onValueChange={(v) => v.length && setFilter(v[0])}
          variant="outline"
          size="sm"
          spacing={2}
          className="mb-4 flex-wrap"
        >
          {FILTERS.map((f) => (
            <ToggleGroupItem key={f.id} value={f.id}>
              {f.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        {error && (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {txs === null ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : txs.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{filter === "pending" ? "All caught up" : "No transactions"}</EmptyTitle>
              <EmptyDescription>
                {filter === "pending" ? "Nothing is waiting for review." : "No transactions here yet."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="flex flex-col gap-2">
            {txs.map((tx) => (
              <TransactionReviewRow
                key={tx.id}
                tx={tx}
                showUser
                onDecide={(approve, reason) => decide(tx, approve, reason)}
                onDate={(date) => backdate(tx, date)}
              />
            ))}
          </div>
        )}
      </AdminCard>
    </div>
  );
}

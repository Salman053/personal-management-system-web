"use client";

import { useMemo, useState } from "react";
import { Plus, TrendingUp, TrendingDown, Wallet, HandCoins, Download } from "lucide-react";
import { toast } from "sonner";
import { useMainContext } from "@/contexts/app-context";
import { financeServices } from "@/services/transactions";
import { FinanceRecord } from "@/types";
import { useModalState } from "@/hooks/use-modal-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { IncomeManager } from "@/components/finances/income-manager";
import { ExpenseManager } from "@/components/finances/expense-manager";
import LendingManager from "@/components/finances/lending-manager";
import { TransactionsTable } from "@/components/finances/transactions-table";
import { FinancialCharts } from "@/components/finances/financial-charts";
import { AdvancedFilters } from "@/components/finances/advance-filter";
import { SubscriptionsManager } from "@/components/finances/subscriptions-manager";
import { BudgetsManager } from "@/components/finances/budgets-manager";
import { RecurringTransactionsManager } from "@/components/finances/recurring-transactions-manager";
import { UpcomingDues } from "@/components/finances/upcoming-dues";
import ConfirmDialog from "@/components/system/confirm-dialog";
import FinanceRecordDialog from "@/components/finances/finance-dialog";

interface DateFilter {
  from: Date | null;
  to: Date | null;
  year: number | null;
}

interface Filters {
  search: string;
  type: string;
  category: string;
  medium: string;
  dateFilter: DateFilter;
}

function downloadCsv(records: FinanceRecord[]) {
  const header = ["Date", "Type", "Category", "Amount", "Medium", "Counterparty", "Status", "Description"];
  const rows = records.map((r) => [
    r.date ? new Date(r.date).toISOString().split("T")[0] : "",
    r.type || "",
    r.category || "",
    String(r.amount ?? ""),
    r.medium || "",
    r.counterparty || "",
    r.status || "",
    (r.description || "").replace(/"/g, '""'),
  ]);
  const csv = [header, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `finances-${new Date().toISOString().split("T")[0]}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function FinancesPage() {
  const { finances, loading } = useMainContext();
  const [recordType, setRecordType] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [deletingRecord, setDeletingRecord] = useState("");
  const [editingRecord, setEditingRecord] = useState<FinanceRecord | null>(null);
  const { modalState, toggleModal, closeModal, openModal } = useModalState({
    isDeletingRecordModalOpen: false,
    isFinanceDialogOpen: false,
  });
  const [filters, setFilters] = useState<Filters>({
    search: "",
    type: "all",
    category: "all",
    medium: "all",
    dateFilter: { from: null, to: null, year: null },
  });

  const parsedFilterDates = useMemo(
    () => ({
      from: filters.dateFilter.from ? new Date(filters.dateFilter.from) : null,
      to: filters.dateFilter.to ? new Date(filters.dateFilter.to) : null,
      year: filters.dateFilter.year,
    }),
    [filters.dateFilter]
  );

  const filteredTransactions = useMemo(() => {
    return finances.filter((transaction: FinanceRecord) => {
      const q = filters.search.toLowerCase();
      const matchesSearch =
        !q ||
        transaction.description?.toLowerCase().includes(q) ||
        transaction.category?.toLowerCase().includes(q) ||
        transaction.counterparty?.toLowerCase().includes(q);

      const matchesType = filters.type === "all" || transaction.type === filters.type;
      const matchesCategory = filters.category === "all" || transaction.category === filters.category;
      const matchesMedium = filters.medium === "all" || transaction.medium === filters.medium;

      const transactionDate = new Date(transaction.date);
      const matchesDateRange =
        (!parsedFilterDates.from || transactionDate >= parsedFilterDates.from) &&
        (!parsedFilterDates.to || transactionDate <= parsedFilterDates.to);
      const matchesYear = !parsedFilterDates.year || transactionDate.getFullYear() === parsedFilterDates.year;

      return matchesSearch && matchesType && matchesCategory && matchesMedium && matchesDateRange && matchesYear;
    });
  }, [finances, filters, parsedFilterDates]);

  const totals = useMemo(() => {
    const sumByType = (type: string) =>
      filteredTransactions
        .filter((t: FinanceRecord) => t.type === type)
        .reduce((sum: number, t: FinanceRecord) => sum + Number(t.amount || 0), 0);
    const countByType = (type: string) => filteredTransactions.filter((t: FinanceRecord) => t.type === type).length;

    return {
      income: sumByType("Income"),
      expenses: sumByType("Expense"),
      borrowed: sumByType("Borrowed"),
      lent: sumByType("Lent"),
      incomeCount: countByType("Income"),
      expenseCount: countByType("Expense"),
    };
  }, [filteredTransactions]);

  const netCashFlow = totals.income - totals.expenses;
  const lendingBalance = totals.lent - totals.borrowed;

  const handleAddTransaction = (type: "Income" | "Lent" | "Borrowed" | "Expense") => {
    setEditingRecord(null);
    setRecordType(type);
    openModal("isFinanceDialogOpen");
  };

  const handleEditTransaction = (transaction: FinanceRecord) => {
    setEditingRecord(transaction);
    setRecordType(transaction.type);
    openModal("isFinanceDialogOpen");
  };

  const handleDeleteTransaction = async () => {
    try {
      await financeServices.deleteRecord(deletingRecord);
      closeModal("isDeletingRecordModalOpen");
      setDeletingRecord("");
      toast.success("Transaction deleted");
    } catch (error) {
      console.error("Error deleting transaction:", error);
      toast.error("Failed to delete transaction");
    }
  };

  const handleSaveRecord = () => {
    closeModal("isFinanceDialogOpen");
    setEditingRecord(null);
  };

  return (
    <>
      <div className="space-y-6">
        <PageHeader
          title="Finances"
          description="Track income, expenses, lending, and your overall cash flow."
          icon={<Wallet className="h-5 w-5" />}
          actions={
            <>
              <Button variant="outline" onClick={() => downloadCsv(filteredTransactions)} disabled={filteredTransactions.length === 0}>
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
              <Button onClick={() => handleAddTransaction("Income")}>
                <Plus className="h-4 w-4" />
                Add transaction
              </Button>
            </>
          }
        />

        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <StatCard
            label="Total income"
            value={`Rs. ${totals.income.toLocaleString()}`}
            hint={`${totals.incomeCount} transactions`}
            icon={<TrendingUp className="h-4 w-4" />}
            tone="bg-chart-3/10 text-chart-3"
          />
          <StatCard
            label="Total expenses"
            value={`Rs. ${totals.expenses.toLocaleString()}`}
            hint={`${totals.expenseCount} transactions`}
            icon={<TrendingDown className="h-4 w-4" />}
            tone="bg-chart-4/10 text-chart-4"
          />
          <StatCard
            label="Net cash flow"
            value={`Rs. ${netCashFlow.toLocaleString()}`}
            hint="Income minus expenses"
            icon={<Wallet className="h-4 w-4" />}
            tone={netCashFlow >= 0 ? "bg-chart-1/10 text-chart-1" : "bg-destructive/10 text-destructive"}
          />
          <StatCard
            label="Lending balance"
            value={`Rs. ${Math.abs(lendingBalance).toLocaleString()}`}
            hint={lendingBalance >= 0 ? "You are owed" : "You owe"}
            icon={<HandCoins className="h-4 w-4" />}
            tone="bg-chart-2/10 text-chart-2"
          />
        </div>

        <AdvancedFilters filters={filters} onFiltersChange={setFilters} transactions={finances} />

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-lg bg-muted/50 p-1">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="income">Income</TabsTrigger>
            <TabsTrigger value="expenses">Expenses</TabsTrigger>
            <TabsTrigger value="lending">Lending</TabsTrigger>
            <TabsTrigger value="transactions">All transactions</TabsTrigger>
            <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
            <TabsTrigger value="budgets">Budgets</TabsTrigger>
            <TabsTrigger value="recurring">Recurring</TabsTrigger>
            <TabsTrigger value="dues">Upcoming dues</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <FinancialCharts transactions={filteredTransactions} />
          </TabsContent>

          <TabsContent value="income" className="space-y-4">
            <IncomeManager
              transactions={filteredTransactions}
              onEdit={handleEditTransaction}
              onDelete={(recordId) => {
                toggleModal("isDeletingRecordModalOpen");
                setDeletingRecord(recordId);
              }}
              onAdd={() => handleAddTransaction("Income")}
            />
          </TabsContent>

          <TabsContent value="expenses" className="space-y-4">
            <ExpenseManager
              transactions={filteredTransactions}
              onEdit={handleEditTransaction}
              onDelete={(recordId) => {
                toggleModal("isDeletingRecordModalOpen");
                setDeletingRecord(recordId);
              }}
              onAdd={() => handleAddTransaction("Expense")}
            />
          </TabsContent>

          <TabsContent value="lending" className="space-y-4">
            <LendingManager
              transactions={filteredTransactions}
              onEdit={handleEditTransaction}
              onDelete={(recordId) => {
                toggleModal("isDeletingRecordModalOpen");
                setDeletingRecord(recordId);
              }}
              onAdd={handleAddTransaction}
            />
          </TabsContent>

          <TabsContent value="transactions" className="space-y-4">
            <TransactionsTable
              transactions={filteredTransactions}
              loading={loading}
              onEdit={handleEditTransaction}
              onDelete={(recordId) => {
                toggleModal("isDeletingRecordModalOpen");
                setDeletingRecord(recordId);
              }}
            />
          </TabsContent>

          <TabsContent value="subscriptions" className="space-y-4">
            <SubscriptionsManager />
          </TabsContent>

          <TabsContent value="budgets" className="space-y-4">
            <BudgetsManager />
          </TabsContent>

          <TabsContent value="recurring" className="space-y-4">
            <RecurringTransactionsManager />
          </TabsContent>

          <TabsContent value="dues" className="space-y-4">
            <UpcomingDues />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            <FinancialCharts transactions={filteredTransactions} detailed />
          </TabsContent>
        </Tabs>
      </div>

      <ConfirmDialog
        requireText="Delete"
        open={modalState.isDeletingRecordModalOpen}
        lockWhilePending
        destructive
        onCancel={() => toggleModal("isDeletingRecordModalOpen")}
        onConfirm={handleDeleteTransaction}
      />

      <FinanceRecordDialog
        recordType={recordType as any}
        open={modalState.isFinanceDialogOpen}
        onOpenChange={() => toggleModal("isFinanceDialogOpen")}
        record={editingRecord}
        onSave={handleSaveRecord}
      />
    </>
  );
}

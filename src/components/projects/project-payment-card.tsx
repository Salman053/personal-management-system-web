import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, History } from "lucide-react";
import { ProjectPayment } from "@/types";

export default function PaymentStatusCard({
  paymentData,
  onAddPaymentClick,
  onHistoryClick,
  projectPayments,
}: {
  paymentData: any;
  onAddPaymentClick: () => void;
  onHistoryClick: () => void;
  projectPayments: ProjectPayment[];
}) {
  const paidFromPayments = projectPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const totalPaid = Number(paymentData?.advanceAmount || 0) + paidFromPayments;
  const totalAmount = Number(paymentData?.totalAmount || 0);
  const remainingAmount = Math.max(0, totalAmount - totalPaid);
  const progress = totalAmount > 0 ? Math.min(100, Math.round((totalPaid / totalAmount) * 100)) : 0;

  return (
    <Card className="border-border/70 shadow-none">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-medium">Payment status</CardTitle>
          <div className="flex gap-1">
            <Button onClick={onHistoryClick} variant="ghost" size="sm">
              <History className="h-4 w-4" />
              History
            </Button>
            <Button onClick={onAddPaymentClick} size="sm">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Paid</span>
            <span className="font-medium tabular-nums">{progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-muted">
            <div className="h-2 rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total</span>
            <span className="font-medium tabular-nums">Rs. {totalAmount.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Paid</span>
            <span className="font-medium tabular-nums text-chart-3">Rs. {totalPaid.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Remaining</span>
            <span className="font-medium tabular-nums text-chart-4">Rs. {remainingAmount.toLocaleString()}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

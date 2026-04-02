import { useState } from "react";
import { useAdminGetDebtors, useAdminSendReminder } from "@workspace/api-client-react";
import { AlertCircle, Bell } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import AppShell from "@/components/layout/app-shell";
import { useToast } from "@/hooks/use-toast";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export default function AdminDebtors() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const { data: debtors, isLoading } = useAdminGetDebtors({ month, year });
  const sendReminder = useAdminSendReminder();
  const { toast } = useToast();

  const handleSendReminders = async () => {
    try {
      const result = await sendReminder.mutateAsync({ data: { month, year } });
      toast({
        title: "Reminders Sent",
        description: `Sent: ${result.sent}, Failed: ${result.failed}`,
      });
    } catch {
      toast({ title: "Failed to send reminders", variant: "destructive" });
    }
  };

  const years = [now.getFullYear() - 1, now.getFullYear()];

  return (
    <AppShell>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground font-serif">Debtors</h1>
            <p className="text-muted-foreground mt-1">Members who have not paid for a given month</p>
          </div>
          <Button
            onClick={handleSendReminders}
            disabled={sendReminder.isPending || !debtors || (debtors as any[]).length === 0}
            className="shrink-0"
          >
            <Bell className="mr-2 h-4 w-4" />
            {sendReminder.isPending ? "Sending..." : "Send Email Reminders"}
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <Select value={String(month)} onValueChange={v => setMonth(parseInt(v, 10))}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((m, i) => (
                <SelectItem key={i + 1} value={String(i + 1)}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={String(year)} onValueChange={v => setYear(parseInt(v, 10))}>
            <SelectTrigger className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map(y => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Debtors for {MONTHS[month - 1]} {year}
              {debtors && <span className="text-muted-foreground font-normal text-sm ml-1">({(debtors as any[]).length} members)</span>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
              </div>
            ) : debtors && (debtors as any[]).length > 0 ? (
              <div className="space-y-2">
                {(debtors as any[]).map((debtor) => (
                  <div key={debtor.memberId} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/30 transition-colors">
                    <div>
                      <p className="font-medium text-sm">{debtor.fullName}</p>
                      <p className="text-xs text-muted-foreground">{debtor.email} · House {debtor.houseNumber} · {debtor.phone}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm text-destructive">₦{(debtor.amountOwed ?? 0).toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Owed</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : debtors && (debtors as any[]).length === 0 ? (
              <div className="text-center py-12">
                <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <AlertCircle className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-lg font-medium">All members paid!</h3>
                <p className="text-muted-foreground mt-2">Every member has paid for {MONTHS[month - 1]} {year}.</p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

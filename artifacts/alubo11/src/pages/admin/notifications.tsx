import { useState } from "react";
import { useAdminListNotifications, useAdminSendReminder } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Bell } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import AppShell from "@/components/layout/app-shell";
import { useToast } from "@/hooks/use-toast";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function statusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  if (status === "sent") return "default";
  if (status === "failed") return "destructive";
  return "secondary";
}

export default function AdminNotifications() {
  const now = new Date();
  const [month, setMonth] = useState<number | undefined>(now.getMonth() + 1);
  const [year, setYear] = useState<number | undefined>(now.getFullYear());
  const [page, setPage] = useState(1);
  const limit = 20;
  const { data, isLoading } = useAdminListNotifications({ month, year, page, limit });
  const sendReminder = useAdminSendReminder();
  const { toast } = useToast();
  const totalPages = data ? Math.ceil(data.total / limit) : 1;
  const years = [now.getFullYear() - 1, now.getFullYear()];

  const handleSend = async () => {
    const m = month ?? now.getMonth() + 1;
    const y = year ?? now.getFullYear();
    try {
      const result = await sendReminder.mutateAsync({ data: { month: m, year: y } });
      toast({ title: `Reminders sent: ${result.sent}, failed: ${result.failed}` });
    } catch {
      toast({ title: "Failed to send reminders", variant: "destructive" });
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground font-serif">Notifications</h1>
            <p className="text-muted-foreground mt-1">Email reminder history</p>
          </div>
          <Button onClick={handleSend} disabled={sendReminder.isPending}>
            <Bell className="mr-2 h-4 w-4" />
            {sendReminder.isPending ? "Sending..." : "Send Reminders Now"}
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <Select value={month ? String(month) : "all"} onValueChange={v => { setMonth(v === "all" ? undefined : parseInt(v, 10)); setPage(1); }}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="All months" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Months</SelectItem>
              {MONTHS.map((m, i) => (
                <SelectItem key={i + 1} value={String(i + 1)}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={year ? String(year) : "all"} onValueChange={v => { setYear(v === "all" ? undefined : parseInt(v, 10)); setPage(1); }}>
            <SelectTrigger className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Years</SelectItem>
              {years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              {data ? `${data.total} notifications` : "Loading..."}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
              </div>
            ) : data && data.data.length > 0 ? (
              <>
                <div className="space-y-2">
                  {data.data.map((n: any) => (
                    <div key={n.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/30 transition-colors">
                      <div>
                        <p className="font-medium text-sm">{n.memberName}</p>
                        <p className="text-xs text-muted-foreground">
                          {n.memberEmail} · {n.subject}
                        </p>
                        {n.sentAt && (
                          <p className="text-xs text-muted-foreground">
                            Sent: {format(new Date(n.sentAt), 'MMM d, yyyy HH:mm')}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={statusVariant(n.status)} className="capitalize">{n.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-4 pt-4">
                    <Button variant="outline" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</Button>
                    <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
                    <Button variant="outline" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</Button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <Bell className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium">No notifications found</h3>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

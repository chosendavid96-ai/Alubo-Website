import { useState } from "react";
import { useAdminListReceipts } from "@workspace/api-client-react";
import { format } from "date-fns";
import { FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import AppShell from "@/components/layout/app-shell";
import { Link } from "wouter";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export default function AdminReceipts() {
  const now = new Date();
  const [month, setMonth] = useState<number | undefined>(now.getMonth() + 1);
  const [year, setYear] = useState<number | undefined>(now.getFullYear());
  const [page, setPage] = useState(1);
  const limit = 20;
  const { data, isLoading } = useAdminListReceipts({ month, year, page, limit });
  const totalPages = data ? Math.ceil(data.total / limit) : 1;
  const years = [now.getFullYear() - 1, now.getFullYear()];

  return (
    <AppShell>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground font-serif">Receipts</h1>
          <p className="text-muted-foreground mt-1">All generated payment receipts</p>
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
              <FileText className="h-5 w-5" />
              {data ? `${data.total} receipts` : "Loading..."}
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
                  {data.data.map((receipt: any) => (
                    <div key={receipt.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/30 transition-colors">
                      <div>
                        <p className="font-medium text-sm">{receipt.memberName}</p>
                        <p className="text-xs text-muted-foreground">
                          House {receipt.houseNumber} · {MONTHS[(receipt.paymentMonth ?? 1) - 1]} {receipt.paymentYear}
                          {receipt.paymentDate && ` · ${format(new Date(receipt.paymentDate), 'MMM d, yyyy')}`}
                        </p>
                        <p className="text-xs font-mono text-muted-foreground">{receipt.receiptNumber}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-sm">₦{(receipt.amount ?? 0).toLocaleString()}</span>
                        <Link href={`/receipt/${receipt.paymentId}`}>
                          <Button variant="outline" size="sm">View</Button>
                        </Link>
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
                <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium">No receipts found</h3>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

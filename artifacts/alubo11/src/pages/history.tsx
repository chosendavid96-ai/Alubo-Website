import { useState } from "react";
import { useGetMyPaymentHistory } from "@workspace/api-client-react";
import { format } from "date-fns";
import { FileText, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import AppShell from "@/components/layout/app-shell";
import { Link } from "wouter";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function statusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  if (status === "paid") return "default";
  if (status === "failed") return "destructive";
  return "secondary";
}

export default function History() {
  const [page, setPage] = useState(1);
  const limit = 12;
  const { data, isLoading, isError } = useGetMyPaymentHistory({ page, limit });

  const totalPages = data ? Math.ceil(data.total / limit) : 1;

  return (
    <AppShell>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground font-serif">Payment History</h1>
          <p className="text-muted-foreground mt-1">All your past levy payments</p>
        </div>

        {isLoading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-40 rounded-xl" />
            ))}
          </div>
        )}

        {isError && (
          <div className="text-center py-12">
            <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
            <h2 className="text-xl font-bold">Failed to load payment history</h2>
            <p className="text-muted-foreground mt-2">Please try refreshing the page.</p>
          </div>
        )}

        {data && data.data.length === 0 && (
          <Card>
            <CardContent className="py-16 text-center">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No payments yet</h3>
              <p className="text-muted-foreground mt-2">When you make payments, they'll appear here.</p>
              <Link href="/pay" className="mt-4 inline-block">
                <Button>Pay Now</Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {data && data.data.length > 0 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.data.map((payment: any) => (
                <Card key={payment.id} className="shadow-sm hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">
                        {MONTHS[(payment.paymentMonth ?? 1) - 1]} {payment.paymentYear}
                      </CardTitle>
                      <Badge variant={statusVariant(payment.status ?? "")} className="capitalize">
                        {payment.status}
                      </Badge>
                    </div>
                    <CardDescription>
                      {payment.paidAt
                        ? `Paid on ${format(new Date(payment.paidAt), 'MMM d, yyyy')}`
                        : payment.dueDate
                        ? `Due ${format(new Date(payment.dueDate), 'MMM d, yyyy')}`
                        : "—"
                      }
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Amount</span>
                      <span className="font-semibold">₦{(payment.amount ?? 0).toLocaleString()}</span>
                    </div>
                    {payment.paymentChannel && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Channel</span>
                        <span className="text-sm capitalize">{payment.paymentChannel}</span>
                      </div>
                    )}
                    {payment.status === "paid" && (
                      <Link href={`/receipt/${payment.id}`}>
                        <Button variant="outline" size="sm" className="w-full mt-2">
                          <FileText className="mr-1 h-3 w-3" />
                          View Receipt
                        </Button>
                      </Link>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-4">
                <Button
                  variant="outline"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
                <Button
                  variant="outline"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

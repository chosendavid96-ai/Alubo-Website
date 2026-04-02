import { useParams } from "wouter";
import { useGetReceipt } from "@workspace/api-client-react";
import { format } from "date-fns";
import { AlertCircle, Printer } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import AppShell from "@/components/layout/app-shell";
import { Link } from "wouter";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export default function Receipt() {
  const { paymentId } = useParams<{ paymentId: string }>();
  const { data: receipt, isLoading, isError } = useGetReceipt(parseInt(paymentId, 10));

  if (isLoading) {
    return (
      <AppShell>
        <div className="max-w-2xl mx-auto space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </AppShell>
    );
  }

  if (isError || !receipt) {
    return (
      <AppShell>
        <div className="text-center py-12">
          <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
          <h2 className="text-xl font-bold">Receipt not found</h2>
          <p className="text-muted-foreground mt-2">This receipt may not exist or you don't have access to it.</p>
          <Link href="/history" className="mt-4 inline-block">
            <Button variant="outline">Back to History</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground font-serif">Receipt</h1>
            <p className="text-muted-foreground mt-1">{receipt.receiptNumber}</p>
          </div>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
        </div>

        <Card className="shadow-md print:shadow-none">
          <CardContent className="p-8">
            <div className="flex items-center justify-between border-b border-border pb-6 mb-6">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="h-8 w-8 rounded bg-primary flex items-center justify-center">
                    <span className="text-primary-foreground font-bold font-serif text-lg">A</span>
                  </div>
                  <span className="font-bold text-xl tracking-tight">Alubo 11</span>
                </div>
                <p className="text-sm text-muted-foreground">Community Security Levy</p>
              </div>
              <div className="text-right">
                <p className="font-medium">RECEIPT</p>
                <p className="text-sm text-muted-foreground font-mono">{receipt.receiptNumber}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 mb-6">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Billed To</p>
                <p className="font-semibold">{receipt.memberName}</p>
                <p className="text-sm text-muted-foreground">{receipt.memberEmail}</p>
                <p className="text-sm text-muted-foreground">{receipt.address}</p>
                <p className="text-sm font-medium">House No: {receipt.houseNumber}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Payment Date</p>
                <p className="font-semibold">{format(new Date(receipt.paymentDate), 'MMMM d, yyyy')}</p>
                <p className="text-xs text-muted-foreground mt-3 uppercase tracking-wide mb-1">Period</p>
                <p className="font-semibold">{MONTHS[(receipt.paymentMonth ?? 1) - 1]} {receipt.paymentYear}</p>
              </div>
            </div>

            <table className="w-full mb-6">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left text-xs text-muted-foreground uppercase tracking-wide pb-2">Description</th>
                  <th className="text-right text-xs text-muted-foreground uppercase tracking-wide pb-2">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border">
                  <td className="py-3">
                    <p className="font-medium">Monthly Security Levy</p>
                    <p className="text-sm text-muted-foreground">{MONTHS[(receipt.paymentMonth ?? 1) - 1]} {receipt.paymentYear}</p>
                  </td>
                  <td className="py-3 text-right font-semibold">₦{(receipt.amount ?? 0).toLocaleString()}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td className="pt-4 font-bold text-lg">Total Paid</td>
                  <td className="pt-4 text-right font-bold text-xl text-primary">₦{(receipt.amount ?? 0).toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>

            <div className="bg-muted/50 rounded-lg p-4 space-y-1.5">
              {receipt.paymentReference && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Reference</span>
                  <span className="font-mono">{receipt.paymentReference}</span>
                </div>
              )}
              {receipt.transactionId && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Transaction ID</span>
                  <span className="font-mono">{receipt.transactionId}</span>
                </div>
              )}
              {receipt.paymentChannel && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Payment Method</span>
                  <span className="capitalize">{receipt.paymentChannel}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Receipt Generated</span>
                <span>{format(new Date(receipt.generatedAt), 'MMM d, yyyy')}</span>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-border text-center text-xs text-muted-foreground">
              <p>Thank you for your payment to the Alubo 11 Community.</p>
              <p className="mt-1">This is an official payment receipt generated by the Alubo 11 Community Portal.</p>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Link href="/history">
            <Button variant="outline">Back to History</Button>
          </Link>
          <Link href="/dashboard">
            <Button variant="outline">Dashboard</Button>
          </Link>
        </div>
      </div>
    </AppShell>
  );
}

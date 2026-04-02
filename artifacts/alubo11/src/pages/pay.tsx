import { useState } from "react";
import { useGetCurrentPaymentStatus, useInitiatePayment } from "@workspace/api-client-react";
import { format } from "date-fns";
import { CreditCard, CheckCircle2, AlertCircle, ExternalLink } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import AppShell from "@/components/layout/app-shell";
import { Link } from "wouter";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export default function PayPage() {
  const { data: status, isLoading, isError } = useGetCurrentPaymentStatus();
  const initiatePayment = useInitiatePayment();
  const [initiating, setInitiating] = useState(false);

  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  const handlePay = async () => {
    setInitiating(true);
    try {
      const result = await initiatePayment.mutateAsync({
        data: {
          month: currentMonth,
          year: currentYear,
        },
      });
      window.location.href = result.authorizationUrl;
    } catch (err: any) {
      console.error("Payment error:", err);
      setInitiating(false);
    }
  };

  if (isLoading) {
    return (
      <AppShell>
        <div className="max-w-2xl mx-auto space-y-6">
          <Skeleton className="h-10 w-48 mb-2" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </AppShell>
    );
  }

  if (isError || !status) {
    return (
      <AppShell>
        <div className="text-center py-12">
          <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
          <h2 className="text-xl font-bold">Failed to load payment status</h2>
          <p className="text-muted-foreground mt-2">Please try refreshing the page.</p>
        </div>
      </AppShell>
    );
  }

  const monthName = MONTHS[status.month - 1];

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground font-serif">Pay Security Levy</h1>
          <p className="text-muted-foreground mt-1">
            {monthName} {status.year} Monthly Levy
          </p>
        </div>

        <Card className={`border-l-4 shadow-md ${status.isPaid ? 'border-l-primary' : 'border-l-amber-500'}`}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              {status.isPaid ? (
                <><CheckCircle2 className="h-6 w-6 text-primary" /> Payment Complete</>
              ) : (
                <><CreditCard className="h-6 w-6 text-amber-500" /> Payment Due</>
              )}
            </CardTitle>
            <CardDescription>
              {monthName} {status.year} — Due by {format(new Date(status.dueDate), 'MMMM do, yyyy')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-muted/50 rounded-lg p-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Amount</span>
                <span className="text-2xl font-bold">₦{status.amount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center mt-2">
                <span className="text-sm text-muted-foreground">Status</span>
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  status.isPaid ? 'bg-primary/10 text-primary' : 'bg-amber-100 text-amber-700'
                }`}>
                  {status.isPaid ? 'Paid' : 'Unpaid'}
                </span>
              </div>
              {status.payment?.paidAt && (
                <div className="flex justify-between items-center mt-2">
                  <span className="text-sm text-muted-foreground">Paid on</span>
                  <span className="text-sm font-medium">
                    {format(new Date(status.payment.paidAt), 'MMMM do, yyyy')}
                  </span>
                </div>
              )}
              {status.payment?.paymentChannel && (
                <div className="flex justify-between items-center mt-2">
                  <span className="text-sm text-muted-foreground">Channel</span>
                  <span className="text-sm font-medium capitalize">{status.payment.paymentChannel}</span>
                </div>
              )}
            </div>

            {status.isPaid ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  You have already paid for {monthName} {status.year}. Thank you!
                </div>
                {status.payment && (
                  <Link href={`/receipt/${status.payment.id}`}>
                    <Button variant="outline" className="w-full">
                      View Receipt
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Your payment will be processed securely via Paystack. You will be redirected to the payment page.
                </p>
                <Button
                  size="lg"
                  className="w-full text-md h-12"
                  onClick={handlePay}
                  disabled={initiating || initiatePayment.isPending}
                >
                  <ExternalLink className="mr-2 h-5 w-5" />
                  {initiating || initiatePayment.isPending ? "Initiating..." : `Pay ₦${status.amount.toLocaleString()} via Paystack`}
                </Button>
                {initiatePayment.isError && (
                  <p className="text-sm text-destructive text-center">
                    Payment could not be initiated. Please try again.
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

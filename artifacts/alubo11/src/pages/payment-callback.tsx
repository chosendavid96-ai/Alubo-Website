import { useEffect } from "react";
import { useLocation } from "wouter";
import { useVerifyPayment } from "@workspace/api-client-react";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import AppShell from "@/components/layout/app-shell";
import { Link } from "wouter";

export default function PaymentCallback() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const reference = searchParams.get("reference") || "";

  const { data, isLoading, isError } = useVerifyPayment(reference, {
    query: { enabled: !!reference, retry: false } as any,
  });

  return (
    <AppShell>
      <div className="max-w-lg mx-auto space-y-8 pt-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <Card className="shadow-md">
          <CardHeader className="text-center pb-2">
            {isLoading && (
              <>
                <div className="flex justify-center mb-4">
                  <Loader2 className="h-12 w-12 text-primary animate-spin" />
                </div>
                <CardTitle className="text-xl">Verifying Payment...</CardTitle>
              </>
            )}
            {isError && (
              <>
                <div className="flex justify-center mb-4">
                  <XCircle className="h-12 w-12 text-destructive" />
                </div>
                <CardTitle className="text-xl text-destructive">Verification Failed</CardTitle>
              </>
            )}
            {data && data.status === "paid" && (
              <>
                <div className="flex justify-center mb-4">
                  <CheckCircle2 className="h-12 w-12 text-primary" />
                </div>
                <CardTitle className="text-xl text-primary">Payment Successful!</CardTitle>
              </>
            )}
            {data && data.status !== "paid" && !isLoading && !isError && (
              <>
                <div className="flex justify-center mb-4">
                  <XCircle className="h-12 w-12 text-destructive" />
                </div>
                <CardTitle className="text-xl text-destructive">Payment Failed</CardTitle>
              </>
            )}
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            {isLoading && (
              <p className="text-muted-foreground">
                Please wait while we verify your payment with Paystack...
              </p>
            )}
            {isError && (
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  We couldn't verify your payment. Please check your payment history or contact support.
                </p>
                <div className="flex flex-col gap-2">
                  <Link href="/history">
                    <Button variant="outline" className="w-full">View Payment History</Button>
                  </Link>
                  <Link href="/pay">
                    <Button className="w-full">Try Again</Button>
                  </Link>
                </div>
              </div>
            )}
            {data && data.status === "paid" && (
              <div className="space-y-4">
                <div className="bg-muted/50 rounded-lg p-4 text-left space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Amount</span>
                    <span className="font-semibold">₦{data.amount.toLocaleString()}</span>
                  </div>
                  {data.paymentReference && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Reference</span>
                      <span className="text-sm font-mono">{data.paymentReference}</span>
                    </div>
                  )}
                  {data.paymentChannel && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Channel</span>
                      <span className="text-sm capitalize">{data.paymentChannel}</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <Link href={`/receipt/${data.id}`}>
                    <Button className="w-full">View Receipt</Button>
                  </Link>
                  <Link href="/dashboard">
                    <Button variant="outline" className="w-full">Back to Dashboard</Button>
                  </Link>
                </div>
              </div>
            )}
            {data && data.status !== "paid" && !isLoading && !isError && (
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  Your payment was not completed successfully. Please try again.
                </p>
                <div className="flex flex-col gap-2">
                  <Link href="/pay">
                    <Button className="w-full">Try Again</Button>
                  </Link>
                  <Link href="/dashboard">
                    <Button variant="outline" className="w-full">Back to Dashboard</Button>
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

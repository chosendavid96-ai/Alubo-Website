import { useGetDashboardStats } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Link } from "wouter";
import { CreditCard, CheckCircle2, AlertCircle, History, FileText } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import AppShell from "@/components/layout/app-shell";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function Dashboard() {
  const { data: stats, isLoading, isError } = useGetDashboardStats();

  if (isLoading) {
    return (
      <AppShell>
        <div className="space-y-6">
          <div>
            <Skeleton className="h-10 w-48 mb-2" />
            <Skeleton className="h-5 w-64" />
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-48 rounded-xl" />
            <Skeleton className="h-48 rounded-xl" />
            <Skeleton className="h-48 rounded-xl" />
          </div>
        </div>
      </AppShell>
    );
  }

  if (isError || !stats) {
    return (
      <AppShell>
        <div className="text-center py-12">
          <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
          <h2 className="text-xl font-bold">Failed to load dashboard</h2>
          <p className="text-muted-foreground mt-2">There was an error loading your dashboard data.</p>
        </div>
      </AppShell>
    );
  }

  const currentMonthName = MONTHS[stats.currentMonth - 1];
  
  return (
    <AppShell>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground font-serif">Welcome back</h1>
          <p className="text-muted-foreground mt-1">Here's your community levy status for {currentMonthName} {stats.currentYear}.</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Current Status Card */}
          <Card className={`col-span-full lg:col-span-2 border-l-4 shadow-md ${stats.isPaid ? 'border-l-primary' : 'border-l-destructive'}`}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {stats.isPaid ? (
                  <><CheckCircle2 className="h-6 w-6 text-primary" /> Current Month Status</>
                ) : (
                  <><AlertCircle className="h-6 w-6 text-destructive" /> Current Month Status</>
                )}
              </CardTitle>
              <CardDescription>
                {currentMonthName} {stats.currentYear} Security Levy
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                  <div className="text-4xl font-bold tracking-tight mb-2">
                    ₦{stats.amountDue.toLocaleString()}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      stats.isPaid 
                        ? 'bg-primary/10 text-primary' 
                        : 'bg-destructive/10 text-destructive'
                    }`}>
                      {stats.isPaid ? 'Paid' : 'Unpaid'}
                    </span>
                    {!stats.isPaid && (
                      <span className="text-sm text-muted-foreground">
                        Due by {format(new Date(stats.dueDate), 'MMMM do, yyyy')}
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="flex flex-col gap-2 min-w-[200px]">
                  {!stats.isPaid ? (
                    <Link href="/pay">
                      <Button size="lg" className="w-full text-md h-12 shadow-sm">
                        <CreditCard className="mr-2 h-5 w-5" />
                        Pay Now
                      </Button>
                    </Link>
                  ) : (
                    stats.currentPayment && (
                      <Link href={`/receipt/${stats.currentPayment.id}`}>
                        <Button variant="outline" className="w-full">
                          <FileText className="mr-2 h-4 w-4" />
                          View Receipt
                        </Button>
                      </Link>
                    )
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Stats Card */}
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Payment Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Paid (All Time)</p>
                <p className="text-2xl font-bold">₦{stats.totalPaid.toLocaleString()}</p>
              </div>
              <div className="border-t border-border pt-4">
                <p className="text-sm text-muted-foreground mb-1">Last Payment Date</p>
                <p className="font-medium">
                  {stats.lastPaymentDate ? format(new Date(stats.lastPaymentDate), 'MMM do, yyyy') : 'No payments yet'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-xl font-bold tracking-tight mb-4">Quick Links</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/history">
              <Card className="hover:bg-muted/50 transition-colors cursor-pointer shadow-sm">
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="p-3 bg-primary/10 rounded-lg text-primary">
                    <History className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-medium">Payment History</h3>
                    <p className="text-sm text-muted-foreground">View all past records</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            {/* Add more quick links as needed */}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

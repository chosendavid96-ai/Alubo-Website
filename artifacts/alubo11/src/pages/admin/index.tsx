import { useAdminGetStats, useAdminGetRecentActivity, useAdminGetComplianceStats } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Users, CheckCircle2, AlertCircle, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import AppShell from "@/components/layout/app-shell";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export default function AdminDashboard() {
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();
  const { data: stats, isLoading: statsLoading } = useAdminGetStats({ month: currentMonth, year: currentYear });
  const { data: recentActivity, isLoading: activityLoading } = useAdminGetRecentActivity({ limit: 10 });
  const { data: compliance, isLoading: complianceLoading } = useAdminGetComplianceStats();

  return (
    <AppShell>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground font-serif">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Overview for {MONTHS[currentMonth - 1]} {currentYear}
          </p>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statsLoading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
          ) : stats ? (
            <>
              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                    <Users className="h-4 w-4" /> Total Members
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{stats.totalMembers}</div>
                </CardContent>
              </Card>
              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-primary" /> Paid This Month
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">{stats.totalPaidThisMonth}</div>
                  <p className="text-xs text-muted-foreground mt-1">₦{stats.totalAmountCollected.toLocaleString()} collected</p>
                </CardContent>
              </Card>
              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4 text-destructive" /> Unpaid This Month
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-destructive">{stats.totalUnpaidThisMonth}</div>
                  <p className="text-xs text-muted-foreground mt-1">₦{stats.totalOutstanding.toLocaleString()} outstanding</p>
                </CardContent>
              </Card>
              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                    <TrendingUp className="h-4 w-4 text-amber-500" /> Levy Amount
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">₦{stats.levyAmount.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground mt-1">per month</p>
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>

        {/* Compliance Chart */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Compliance Trend (Last 6 Months)</CardTitle>
            <CardDescription>Percentage of members who have paid</CardDescription>
          </CardHeader>
          <CardContent>
            {complianceLoading ? (
              <Skeleton className="h-32" />
            ) : compliance ? (
              <div className="space-y-3">
                {compliance.map((item: any) => (
                  <div key={`${item.month}-${item.year}`} className="flex items-center gap-3">
                    <span className="text-sm text-muted-foreground w-20 shrink-0">{item.label}</span>
                    <div className="flex-1 bg-muted rounded-full h-3 overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${item.compliancePercentage}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium w-12 text-right">{item.compliancePercentage}%</span>
                    <span className="text-xs text-muted-foreground w-16 text-right">{item.paid}/{item.total}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12" />)}
              </div>
            ) : recentActivity && (recentActivity as any[]).length > 0 ? (
              <div className="space-y-3">
                {(recentActivity as any[]).map((item) => (
                  <div key={item.paymentId} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="font-medium text-sm">{item.memberName}</p>
                      <p className="text-xs text-muted-foreground">
                        House {item.houseNumber} · {MONTHS[(item.paymentMonth ?? 1) - 1]} {item.paymentYear}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm">₦{(item.amount ?? 0).toLocaleString()}</p>
                      <span className={`text-xs font-medium capitalize ${
                        item.status === "paid" ? "text-primary" : "text-destructive"
                      }`}>
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No recent activity</p>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

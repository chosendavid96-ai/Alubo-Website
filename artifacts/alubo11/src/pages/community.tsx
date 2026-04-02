import { useState } from "react";
import { useGetCommunityPayments } from "@workspace/api-client-react";
import { format } from "date-fns";
import { CheckCircle2, Users, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import AppShell from "@/components/layout/app-shell";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const ZONE_COLORS: Record<string, string> = {
  A: "bg-blue-100 text-blue-800 border-blue-200",
  B: "bg-green-100 text-green-800 border-green-200",
  C: "bg-orange-100 text-orange-800 border-orange-200",
  D: "bg-purple-100 text-purple-800 border-purple-200",
};

function buildMonthOptions() {
  const options: { month: number; year: number; label: string }[] = [];
  const start = new Date(2025, 6, 1); // July 2025
  const now = new Date();
  let cursor = new Date(start);
  while (cursor <= now) {
    options.push({
      month: cursor.getMonth() + 1,
      year: cursor.getFullYear(),
      label: `${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`,
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return options.reverse(); // most recent first
}

const MONTH_OPTIONS = buildMonthOptions();

export default function Community() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = MONTH_OPTIONS[selectedIndex];

  const { data, isLoading } = useGetCommunityPayments(
    { month: selected.month, year: selected.year },
    { query: { staleTime: 1000 * 60 } as any }
  );

  const goToPrev = () => setSelectedIndex((i) => Math.min(i + 1, MONTH_OPTIONS.length - 1));
  const goToNext = () => setSelectedIndex((i) => Math.max(i - 1, 0));

  return (
    <AppShell>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground font-serif">Community Payments</h1>
          <p className="text-muted-foreground mt-1">
            See who has paid their security levy each month.
          </p>
        </div>

        {/* Month selector */}
        <Card className="shadow-sm">
          <CardContent className="pt-4">
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={goToPrev}
                  disabled={selectedIndex >= MONTH_OPTIONS.length - 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>

                <Select
                  value={String(selectedIndex)}
                  onValueChange={(v) => setSelectedIndex(Number(v))}
                >
                  <SelectTrigger className="w-52">
                    <SelectValue placeholder="Select month" />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTH_OPTIONS.map((opt, i) => (
                      <SelectItem key={`${opt.year}-${opt.month}`} value={String(i)}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button
                  variant="outline"
                  size="icon"
                  onClick={goToNext}
                  disabled={selectedIndex <= 0}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              {data && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10">
                  <Users className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium text-primary">
                    {data.totalPaid} member{data.totalPaid !== 1 ? "s" : ""} paid
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Zone key */}
        <div className="flex flex-wrap gap-2">
          {["A", "B", "C", "D"].map(zone => (
            <span
              key={zone}
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${ZONE_COLORS[zone]}`}
            >
              <MapPin className="h-3 w-3" />
              Zone {zone}
            </span>
          ))}
        </div>

        {/* Payment list */}
        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
        ) : data && data.payments.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.payments.map((entry, i) => (
              <Card
                key={i}
                className="shadow-sm border border-border hover:shadow-md transition-shadow"
              >
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="flex-shrink-0 h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm text-foreground truncate">{entry.fullName}</p>
                      {entry.zone && (
                        <span className={`inline-flex items-center text-xs font-medium px-1.5 py-0.5 rounded border flex-shrink-0 ${ZONE_COLORS[entry.zone] ?? ""}`}>
                          Zone {entry.zone}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-xs text-muted-foreground">House {entry.houseNumber}</p>
                      <span className="text-muted-foreground">·</span>
                      <p className="text-xs text-muted-foreground">
                        {entry.paidAt ? format(new Date(entry.paidAt), "MMM d") : "—"}
                      </p>
                    </div>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <p className="text-sm font-bold text-primary">₦{Number(entry.amount).toLocaleString()}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="shadow-sm">
            <CardContent className="py-16 text-center">
              <Users className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-1">No payments recorded</h3>
              <p className="text-sm text-muted-foreground">
                No members have paid for {selected.label} yet.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Settings } from "lucide-react";
import AppShell from "@/components/layout/app-shell";

export default function AdminSettings() {
  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground font-serif">Settings</h1>
          <p className="text-muted-foreground mt-1">System configuration</p>
        </div>

        <Card className="shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-primary/10 rounded-lg">
                <Settings className="h-6 w-6 text-primary" />
              </div>
              <div>
                <CardTitle>Portal Configuration</CardTitle>
                <CardDescription>Configure the Alubo 11 Community Portal</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-muted/50 rounded-lg p-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Monthly Levy</p>
                <p className="text-2xl font-bold">₦5,000</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Due Date</p>
                <p className="text-2xl font-bold">20th</p>
                <p className="text-xs text-muted-foreground">of every month</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              To update the levy amount or due date, contact your system administrator to update the database settings.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

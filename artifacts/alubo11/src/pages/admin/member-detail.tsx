import { useState } from "react";
import { useParams } from "wouter";
import { useAdminGetMember, useAdminUpdateMember, useAdminDeactivateMember } from "@workspace/api-client-react";
import { format } from "date-fns";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AppShell from "@/components/layout/app-shell";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function statusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  if (status === "paid") return "default";
  if (status === "failed") return "destructive";
  return "secondary";
}

export default function AdminMemberDetail() {
  const { id } = useParams<{ id: string }>();
  const memberId = parseInt(id, 10);
  const { data, isLoading, isError, refetch } = useAdminGetMember(memberId);
  const updateMember = useAdminUpdateMember();
  const setStatus = useAdminDeactivateMember();
  const { toast } = useToast();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [houseNumber, setHouseNumber] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  const member = data?.member;
  const payments = data?.payments ?? [];

  if (!editing && member && fullName === "") {
    setFullName(member.fullName);
    setPhone(member.phone);
    setAddress(member.address);
    setHouseNumber(member.houseNumber);
    setIsAdmin(member.isAdmin);
  }

  const handleSave = async () => {
    try {
      await updateMember.mutateAsync({ id: memberId, data: { fullName, phone, address, houseNumber, isAdmin } });
      await refetch();
      setEditing(false);
      toast({ title: "Member updated successfully" });
    } catch {
      toast({ title: "Update failed", variant: "destructive" });
    }
  };

  const handleToggleStatus = async () => {
    if (!member) return;
    try {
      await setStatus.mutateAsync({ id: memberId, data: { status: member.status === "active" ? "inactive" : "active" } });
      await refetch();
      toast({ title: `Member ${member.status === "active" ? "deactivated" : "activated"}` });
    } catch {
      toast({ title: "Status update failed", variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <AppShell>
        <div className="max-w-4xl mx-auto space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </AppShell>
    );
  }

  if (isError || !member) {
    return (
      <AppShell>
        <div className="text-center py-12">
          <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
          <h2 className="text-xl font-bold">Member not found</h2>
          <Link href="/admin/members"><Button variant="outline" className="mt-4">Back to Members</Button></Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center gap-3">
          <Link href="/admin/members">
            <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground font-serif">{member.fullName}</h1>
            <p className="text-muted-foreground mt-1">House {member.houseNumber} · {member.email}</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <CardTitle>Member Details</CardTitle>
              <div className="flex gap-2">
                {editing ? (
                  <>
                    <Button size="sm" onClick={handleSave} disabled={updateMember.isPending}>Save</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                  </>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Edit</Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {editing ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label>Full Name</Label>
                    <Input value={fullName} onChange={e => setFullName(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Phone</Label>
                    <Input value={phone} onChange={e => setPhone(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>House Number</Label>
                    <Input value={houseNumber} onChange={e => setHouseNumber(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Address</Label>
                    <Input value={address} onChange={e => setAddress(e.target.value)} />
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="isAdmin" checked={isAdmin} onChange={e => setIsAdmin(e.target.checked)} />
                    <Label htmlFor="isAdmin">Administrator</Label>
                  </div>
                </div>
              ) : (
                <dl className="space-y-3">
                  {[
                    { label: "Email", value: member.email },
                    { label: "Phone", value: member.phone },
                    { label: "House Number", value: member.houseNumber },
                    { label: "Address", value: member.address },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex justify-between">
                      <dt className="text-sm text-muted-foreground">{label}</dt>
                      <dd className="text-sm font-medium">{value}</dd>
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-1">
                    <dt className="text-sm text-muted-foreground">Status</dt>
                    <dd className="flex gap-2 items-center">
                      <Badge variant={member.status === "active" ? "default" : "secondary"}>{member.status}</Badge>
                      {member.isAdmin && <Badge variant="outline" className="text-amber-600 border-amber-300">Admin</Badge>}
                    </dd>
                  </div>
                </dl>
              )}

              <div className="pt-4 border-t border-border">
                <Button
                  variant="outline"
                  size="sm"
                  className={member.status === "active" ? "text-destructive hover:text-destructive" : ""}
                  onClick={handleToggleStatus}
                  disabled={setStatus.isPending}
                >
                  {member.status === "active" ? "Deactivate Member" : "Activate Member"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
              <CardDescription>{payments.length} payments</CardDescription>
            </CardHeader>
            <CardContent>
              {payments.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No payments yet</p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {payments.map((p: any) => (
                    <div key={p.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                      <div>
                        <p className="text-sm font-medium">{MONTHS[(p.paymentMonth ?? 1) - 1]} {p.paymentYear}</p>
                        <p className="text-xs text-muted-foreground">
                          {p.paidAt ? `Paid ${format(new Date(p.paidAt), 'MMM d, yyyy')}` : "—"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">₦{(p.amount ?? 0).toLocaleString()}</span>
                        <Badge variant={statusVariant(p.status)} className="capitalize">{p.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

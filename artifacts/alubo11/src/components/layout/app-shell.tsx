import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useClerk, useUser } from "@clerk/react";
import { Menu, X, Home, CreditCard, History, User, LogOut, ShieldAlert, Users, FileText, Settings, Bell, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetMyProfile } from "@workspace/api-client-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [location, setLocation] = useLocation();
  const { signOut } = useClerk();
  const { user } = useUser();
  const { data: profile } = useGetMyProfile({
    query: { enabled: !!user } as any
  });

  const isAdmin = profile?.isAdmin;

  const memberNavigation = [
    { name: "Dashboard", href: "/dashboard", icon: Home },
    { name: "Pay Levy", href: "/pay", icon: CreditCard },
    { name: "Payment History", href: "/history", icon: History },
    { name: "Community", href: "/community", icon: Globe },
    { name: "Profile", href: "/profile", icon: User },
  ];

  const adminNavigation = [
    { name: "Admin Dashboard", href: "/admin", icon: ShieldAlert },
    { name: "Members", href: "/admin/members", icon: Users },
    { name: "Payments", href: "/admin/payments", icon: CreditCard },
    { name: "Debtors", href: "/admin/debtors", icon: FileText },
    { name: "Receipts", href: "/admin/receipts", icon: FileText },
    { name: "Notifications", href: "/admin/notifications", icon: Bell },
    { name: "Settings", href: "/admin/settings", icon: Settings },
  ];

  const navigation = isAdmin && location.startsWith("/admin") ? adminNavigation : memberNavigation;

  const handleSignOut = () => {
    signOut(() => setLocation("/"));
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <div className="min-h-screen bg-muted/30 flex">
      {/* Mobile sidebar */}
      <div className={`fixed inset-0 z-50 lg:hidden ${isSidebarOpen ? "block" : "hidden"}`}>
        <div className="fixed inset-0 bg-black/80" onClick={() => setIsSidebarOpen(false)} />
        <div className="fixed inset-y-0 left-0 w-64 bg-card border-r border-border p-6 shadow-xl flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <span className="text-lg font-serif font-bold text-foreground">Alubo 11 Portal</span>
            <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(false)}>
              <X className="h-5 w-5" />
            </Button>
          </div>
          <nav className="flex-1 space-y-2">
            {navigation.map((item) => {
              const isActive = location === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                    isActive 
                      ? "bg-primary text-primary-foreground font-medium" 
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
          
          {isAdmin && !location.startsWith("/admin") && (
            <div className="mt-auto mb-4">
              <Link href="/admin">
                <Button variant="outline" className="w-full justify-start gap-2">
                  <ShieldAlert className="h-4 w-4" />
                  Admin View
                </Button>
              </Link>
            </div>
          )}
          {isAdmin && location.startsWith("/admin") && (
            <div className="mt-auto mb-4">
              <Link href="/dashboard">
                <Button variant="outline" className="w-full justify-start gap-2">
                  <Home className="h-4 w-4" />
                  Member View
                </Button>
              </Link>
            </div>
          )}
          
          <div className="border-t border-border pt-4 mt-auto">
            <div className="flex items-center gap-3 mb-4 px-2">
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-primary/10 text-primary">
                  {profile ? getInitials(profile.fullName) : "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col">
                <span className="text-sm font-medium text-foreground truncate w-40">
                  {profile?.fullName || "Loading..."}
                </span>
                <span className="text-xs text-muted-foreground truncate w-40">
                  House {profile?.houseNumber || "..."}
                </span>
              </div>
            </div>
            <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={handleSignOut}>
              <LogOut className="h-5 w-5" />
              Sign out
            </Button>
          </div>
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col bg-card border-r border-border">
        <div className="flex h-16 shrink-0 items-center px-6 border-b border-border">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold font-serif text-lg">A</span>
            </div>
            <span className="text-lg font-serif font-bold text-foreground">Alubo 11</span>
          </Link>
        </div>
        <div className="flex flex-1 flex-col overflow-y-auto px-4 py-6">
          <nav className="flex-1 space-y-1">
            {navigation.map((item) => {
              const isActive = location === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
                    isActive 
                      ? "bg-primary text-primary-foreground font-medium shadow-sm" 
                      : "text-muted-foreground hover:bg-muted hover:text-foreground font-medium"
                  }`}
                >
                  <item.icon className={`h-5 w-5 ${isActive ? "text-primary-foreground" : "text-muted-foreground"}`} />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {isAdmin && !location.startsWith("/admin") && (
            <div className="mt-auto mb-6">
              <Link href="/admin">
                <Button variant="outline" className="w-full justify-start gap-2">
                  <ShieldAlert className="h-4 w-4" />
                  Switch to Admin View
                </Button>
              </Link>
            </div>
          )}
          {isAdmin && location.startsWith("/admin") && (
            <div className="mt-auto mb-6">
              <Link href="/dashboard">
                <Button variant="outline" className="w-full justify-start gap-2">
                  <Home className="h-4 w-4" />
                  Switch to Member View
                </Button>
              </Link>
            </div>
          )}

          <div className="border-t border-border pt-4 mt-auto">
            <div className="flex items-center gap-3 mb-4 px-2">
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-primary/10 text-primary font-medium">
                  {profile ? getInitials(profile.fullName) : "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col">
                <span className="text-sm font-medium text-foreground truncate w-36">
                  {profile?.fullName || "Loading..."}
                </span>
                <span className="text-xs text-muted-foreground truncate w-36">
                  House {profile?.houseNumber || "..."}
                </span>
              </div>
            </div>
            <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 flex-col lg:pl-64 w-full">
        <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-border bg-card/80 backdrop-blur-sm px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:hidden">
          <Button variant="ghost" size="icon" className="-m-2.5 p-2.5 lg:hidden" onClick={() => setIsSidebarOpen(true)}>
            <Menu className="h-6 w-6" />
          </Button>
          <div className="flex flex-1 justify-end gap-x-4 self-stretch lg:gap-x-6">
            {/* Mobile header content if needed */}
          </div>
        </header>

        <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}

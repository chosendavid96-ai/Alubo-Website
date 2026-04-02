import { useEffect, useRef } from "react";
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from "wouter";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser } from "@clerk/react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { useGetMyProfile } from "@workspace/api-client-react";
import Home from "./pages/home";
import Dashboard from "./pages/dashboard";
import PayPage from "./pages/pay";
import PaymentCallback from "./pages/payment-callback";
import History from "./pages/history";
import Receipt from "./pages/receipt";
import Profile from "./pages/profile";
import AdminDashboard from "./pages/admin/index";
import AdminMembers from "./pages/admin/members";
import AdminMemberDetail from "./pages/admin/member-detail";
import AdminPayments from "./pages/admin/payments";
import AdminDebtors from "./pages/admin/debtors";
import AdminReceipts from "./pages/admin/receipts";
import AdminNotifications from "./pages/admin/notifications";
import AdminSettings from "./pages/admin/settings";
import RegistrationGate from "./components/registration-gate";

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const queryClient = new QueryClient();

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY in .env file");
}

function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-muted/30">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-muted/30">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function AuthGuard({ children, adminOnly = false }: { children: React.ReactNode, adminOnly?: boolean }) {
  const { isLoaded, isSignedIn } = useUser();
  const { data: profile, isLoading: isProfileLoading } = useGetMyProfile({
    query: { enabled: isSignedIn, retry: false } as any
  });

  if (!isLoaded || (isSignedIn && isProfileLoading)) {
    return <div className="flex h-screen w-full items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  }

  if (!isSignedIn) {
    return <Redirect to="/sign-in" />;
  }

  if (adminOnly && profile && !profile.isAdmin) {
    return <Redirect to="/dashboard" />;
  }

  return <RegistrationGate>{children}</RegistrationGate>;
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/dashboard" />
      </Show>
      <Show when="signed-out">
        <Home />
      </Show>
    </>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <Switch>
          <Route path="/" component={HomeRedirect} />
          <Route path="/sign-in/*?" component={SignInPage} />
          <Route path="/sign-up/*?" component={SignUpPage} />

          <Route path="/dashboard">
            <AuthGuard><Dashboard /></AuthGuard>
          </Route>
          <Route path="/pay">
            <AuthGuard><PayPage /></AuthGuard>
          </Route>
          <Route path="/payment/callback">
            <AuthGuard><PaymentCallback /></AuthGuard>
          </Route>
          <Route path="/history">
            <AuthGuard><History /></AuthGuard>
          </Route>
          <Route path="/receipt/:paymentId">
            <AuthGuard><Receipt /></AuthGuard>
          </Route>
          <Route path="/profile">
            <AuthGuard><Profile /></AuthGuard>
          </Route>

          <Route path="/admin">
            <AuthGuard adminOnly><AdminDashboard /></AuthGuard>
          </Route>
          <Route path="/admin/members">
            <AuthGuard adminOnly><AdminMembers /></AuthGuard>
          </Route>
          <Route path="/admin/members/:id">
            <AuthGuard adminOnly><AdminMemberDetail /></AuthGuard>
          </Route>
          <Route path="/admin/payments">
            <AuthGuard adminOnly><AdminPayments /></AuthGuard>
          </Route>
          <Route path="/admin/debtors">
            <AuthGuard adminOnly><AdminDebtors /></AuthGuard>
          </Route>
          <Route path="/admin/receipts">
            <AuthGuard adminOnly><AdminReceipts /></AuthGuard>
          </Route>
          <Route path="/admin/notifications">
            <AuthGuard adminOnly><AdminNotifications /></AuthGuard>
          </Route>
          <Route path="/admin/settings">
            <AuthGuard adminOnly><AdminSettings /></AuthGuard>
          </Route>

          <Route component={NotFound} />
        </Switch>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <TooltipProvider>
      <WouterRouter base={basePath}>
        <ClerkProviderWithRoutes />
      </WouterRouter>
      <Toaster />
    </TooltipProvider>
  );
}

export default App;

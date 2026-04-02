import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <header className="absolute inset-x-0 top-0 z-50">
        <nav className="flex items-center justify-between p-6 lg:px-8" aria-label="Global">
          <div className="flex lg:flex-1">
            <Link href="/" className="-m-1.5 p-1.5 flex items-center gap-2">
              <div className="h-8 w-8 rounded bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold font-serif text-lg">A</span>
              </div>
              <span className="font-bold text-xl tracking-tight text-foreground">Alubo 11</span>
            </Link>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-4">
              <Link href="/sign-in" className="text-sm font-semibold leading-6 text-foreground hover:text-primary transition-colors">
                Member login
              </Link>
              <Link href="/sign-up">
                <Button>Sign up</Button>
              </Link>
            </div>
            <Link href="/admin/login" className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors">
              Admin login
            </Link>
          </div>
        </nav>
      </header>

      <main>
        <div className="relative isolate pt-14">
          <div className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80" aria-hidden="true">
            <div className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-primary to-accent opacity-20 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]" style={{ clipPath: 'polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)' }} />
          </div>
          
          <div className="py-24 sm:py-32 lg:pb-40">
            <div className="mx-auto max-w-7xl px-6 lg:px-8">
              <div className="mx-auto max-w-2xl text-center">
                <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-6xl font-serif">
                  Alubo 11 Community Portal
                </h1>
                <p className="mt-6 text-lg leading-8 text-muted-foreground">
                  The trusted, secure, and clear way for residents of Alubo 11 to manage their monthly community security levy. Simple payments, full transparency.
                </p>
                <div className="mt-10 flex items-center justify-center gap-x-6">
                  <Link href="/sign-up">
                    <Button size="lg" className="text-md px-8">Get Started</Button>
                  </Link>
                  <Link href="/about" className="text-sm font-semibold leading-6 text-foreground hover:text-primary transition-colors">
                    Learn more <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

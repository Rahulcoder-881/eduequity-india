import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useState, useEffect, lazy, Suspense } from "react";
import { Menu, X, Search, LogIn, LogOut, ChevronDown } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const InstitutionSearchDialog = lazy(() =>
  import("@/components/search/InstitutionSearchDialog").then((m) => ({
    default: m.InstitutionSearchDialog,
  })),
);
const AuthDialog = lazy(() =>
  import("@/components/auth/AuthDialog").then((m) => ({
    default: m.AuthDialog,
  })),
);
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const primaryLinks = [
  { href: "/overview", label: "Overview" },
  { href: "/research", label: "Research" },
  { href: "/case-studies", label: "Case Studies" },
  { href: "/colleges", label: "Colleges" },
  { href: "/exams", label: "Exams" },
];

const secondaryLinks = [
  { href: "/barriers", label: "Barriers", desc: "Socio-economic & systemic barriers" },
  { href: "/interventions", label: "Interventions", desc: "Grassroots & policy interventions" },
  { href: "/funding", label: "Funding", desc: "Budget allocation & CSR tracking" },
  { href: "/policy", label: "Policy", desc: "RTE Act & NEP 2020 initiatives" },
  { href: "/state-map", label: "State Map", desc: "Interactive state equity geo-explorer" },
];

const allMobileLinks = [
  ...primaryLinks,
  ...secondaryLinks,
];

export function Navbar() {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { user, isAuthenticated, isAuthModalOpen, openAuthModal, logout } = useAuth();

  const isSecondaryActive = secondaryLinks.some((l) => l.href === location);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "U";

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary focus:text-primary-foreground focus:text-sm focus:font-semibold focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-secondary"
      >
        Skip to main content
      </a>
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2 xl:gap-3">
          {/* Logo & UDISE+ Badge */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/"
              className="flex items-center gap-1.5 font-serif font-bold text-lg xl:text-xl tracking-tight text-primary shrink-0"
              onClick={() => setOpen(false)}
            >
              EduEquity<span className="text-secondary">India</span>
            </Link>
            <span className="hidden 2xl:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-primary/10 text-primary font-mono text-[10px] font-semibold uppercase tracking-wider border border-primary/15 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
              UDISE+ &amp; AISHE
            </span>
          </div>

          {/* Desktop nav: Primary links + Explore dropdown to prevent any collision */}
          <nav className="hidden xl:flex items-center gap-1.5 2xl:gap-3 mx-1 2xl:mx-2 min-w-0">
            {primaryLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-xs 2xl:text-sm font-medium transition-colors hover:text-primary pb-0.5 shrink-0 whitespace-nowrap px-1.5 ${
                  location === link.href
                    ? "text-primary border-b-2 border-primary font-semibold"
                    : "text-muted-foreground"
                }`}
              >
                {link.label}
              </Link>
            ))}

            {/* Explore dropdown for deep-dive equity analysis pages */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className={`flex items-center gap-1 text-xs 2xl:text-sm font-medium transition-colors hover:text-primary pb-0.5 shrink-0 whitespace-nowrap px-1.5 cursor-pointer focus:outline-none ${
                    isSecondaryActive
                      ? "text-primary border-b-2 border-primary font-semibold"
                      : "text-muted-foreground"
                  }`}
                  aria-label="More equity analysis tools"
                >
                  <span>Explore</span>
                  <ChevronDown className="w-3 h-3 opacity-70" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56 p-1.5 shadow-xl border-border bg-popover/98 backdrop-blur z-50">
                <DropdownMenuLabel className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground px-2 py-1">
                  Equity Analysis &amp; Data
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {secondaryLinks.map((link) => (
                  <DropdownMenuItem key={link.href} asChild>
                    <Link
                      href={link.href}
                      className={`flex flex-col gap-0.5 px-2.5 py-1.5 rounded-md cursor-pointer text-xs ${
                        location === link.href
                          ? "bg-primary/10 text-primary font-semibold"
                          : "text-foreground hover:bg-muted"
                      }`}
                    >
                      <span className="font-medium text-xs">{link.label}</span>
                      <span className="text-[11px] text-muted-foreground leading-tight">{link.desc}</span>
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-1.5 2xl:gap-2 shrink-0 ml-auto">
            {/* Search button — visible on all pages */}
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-border bg-muted/50 text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-muted transition-colors text-xs font-medium cursor-pointer shrink-0 whitespace-nowrap"
              aria-label="Search government colleges and universities"
            >
              <Search className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
              <span className="hidden sm:inline whitespace-nowrap select-none">Search colleges...</span>
              <kbd className="hidden sm:inline-flex items-center text-[10px] bg-background/80 border border-border/80 rounded px-1.5 py-0.5 font-mono text-muted-foreground shadow-xs shrink-0 select-none">
                ⌘K
              </kbd>
            </button>

            {/* Auth Button / Profile Menu */}
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="flex items-center gap-2 p-1 rounded-full hover:ring-2 hover:ring-primary/40 focus:outline-none transition-all cursor-pointer shrink-0"
                    aria-label="User profile menu"
                  >
                    <Avatar className="w-8 h-8 border border-primary/20 bg-primary/10 text-primary font-semibold text-xs">
                      <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60 p-2 shadow-lg">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-sm font-semibold leading-none text-foreground truncate">
                          {user?.name}
                        </p>
                        <Badge
                          variant="secondary"
                          className="text-[10px] uppercase font-mono px-1 py-0 shrink-0"
                        >
                          {user?.role}
                        </Badge>
                      </div>
                      <p className="text-xs leading-none text-muted-foreground truncate">{user?.email}</p>
                      {user?.organization && (
                        <p className="text-[11px] text-muted-foreground/80 truncate pt-0.5">
                          {user.organization}
                        </p>
                      )}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => logout()}
                    className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => openAuthModal("login")}
                className="flex items-center gap-1.5 h-9 px-2.5 sm:px-3 text-xs sm:text-sm font-medium border-border hover:bg-muted hover:border-primary/40 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>Sign In</span>
              </Button>
            )}

            <Link href="/get-involved" className="hidden sm:block shrink-0">
              <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90 font-semibold shadow-md h-9 px-3.5 2xl:px-4 text-xs 2xl:text-sm cursor-pointer shrink-0 whitespace-nowrap">
                Take Action
              </Button>
            </Link>

            {/* Mobile hamburger */}
            <button
              className="xl:hidden p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
              onClick={() => setOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {open && (
          <div className="xl:hidden border-t border-border bg-background/98 backdrop-blur">
            <nav className="container mx-auto px-4 py-4 flex flex-col gap-1">
              {/* Mobile Auth State Header */}
              {isAuthenticated ? (
                <div className="p-3 bg-muted/50 rounded-lg border border-border/80 mb-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-sm text-foreground">{user?.name}</span>
                    <Badge variant="secondary" className="text-[10px] font-mono capitalize">
                      {user?.role}
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground block truncate">{user?.email}</span>
                  {user?.organization && (
                    <span className="text-[11px] text-muted-foreground/80 block truncate mt-0.5">
                      {user.organization}
                    </span>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setOpen(false);
                      logout();
                    }}
                    className="mt-2 w-full justify-start text-xs text-destructive hover:text-destructive hover:bg-destructive/10 h-8 px-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 mr-1.5" /> Sign Out
                  </Button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setOpen(false);
                    openAuthModal("login");
                  }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold text-primary bg-primary/5 hover:bg-primary/10 transition-colors mb-2 text-left cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In or Register</span>
                </button>
              )}

              {allMobileLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    location === link.href
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {link.label}
                </Link>
              ))}

              {/* Search in mobile menu */}
              <button
                onClick={() => {
                  setOpen(false);
                  setSearchOpen(true);
                }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors text-left cursor-pointer"
              >
                <Search className="w-4 h-4" /> Search Colleges &amp; Universities
              </button>

              <div className="pt-2 border-t border-border mt-2">
                <Link href="/get-involved" onClick={() => setOpen(false)}>
                  <Button className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90 font-semibold cursor-pointer">
                    Take Action
                  </Button>
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Global search dialog — lazy-loaded on first open */}
      {searchOpen && (
        <Suspense fallback={null}>
          <InstitutionSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
        </Suspense>
      )}

      {/* Authentication Modal Dialog — lazy-loaded on first open */}
      {isAuthModalOpen && (
        <Suspense fallback={null}>
          <AuthDialog />
        </Suspense>
      )}
    </>
  );
}

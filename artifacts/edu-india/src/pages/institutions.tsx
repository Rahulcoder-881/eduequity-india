import { useState, useEffect, useCallback } from "react";
import { Link, useSearch, useLocation } from "wouter";
import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import type { Institution } from "@workspace/api-client-react";
import {
  INSTITUTION_TYPE_LABELS as TYPE_LABELS,
  INSTITUTION_TYPE_COLORS as TYPE_COLORS,
  INSTITUTION_TYPE_FILTER_GROUPS as TYPE_FILTER_GROUPS,
} from "@/lib/institution-meta";
import { safeExternalUrl } from "@/lib/safe-url";
import { useSavedColleges } from "@/hooks/use-saved-colleges";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Search,
  ExternalLink,
  MapPin,
  GraduationCap,
  BookOpen,
  X,
  Calendar,
  ChevronDown,
  Bookmark,
  BookmarkCheck,
  ArrowRight,
  SlidersHorizontal,
  Award,
  AlertCircle,
} from "lucide-react";

const NAAC_COLORS: Record<string, string> = {
  "A++": "text-emerald-800 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800",
  "A+": "text-green-800 bg-green-50 border-green-200 dark:bg-green-950/60 dark:text-green-200 dark:border-green-800",
  A: "text-lime-800 bg-lime-50 border-lime-200 dark:bg-lime-950/60 dark:text-lime-200 dark:border-lime-800",
  "B++": "text-amber-800 bg-amber-50 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800",
  "B+": "text-yellow-800 bg-yellow-50 border-yellow-200 dark:bg-yellow-950/60 dark:text-yellow-200 dark:border-yellow-800",
};

const QUICK_CHIPS = ["IIT", "AIIMS", "NIT", "MBBS", "MBA", "Law", "CSE Delhi", "B.Arch"];
const PAGE_SIZE = 18;

interface InstitutionsMeta {
  total: number;
  statesCount: number;
  nirfRankedCount: number;
  accreditedTopCount: number;
  states: { state: string; count: number }[];
  types: { type: string; count: number }[];
  naacGrades: { grade: string; count: number }[];
  source?: string;
  surveyYear?: string | null;
  lastImportedAt?: string | null;
}

function InstitutionCard({
  inst,
  saved,
  onToggleSave,
}: {
  inst: Institution;
  saved: boolean;
  onToggleSave: (id: string) => void;
}) {
  const officialHref = safeExternalUrl(inst.website);
  return (
    <article className="bg-card border border-border rounded-2xl p-5 hover:shadow-md hover:border-primary/35 transition-all flex flex-col h-full group">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
            <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${TYPE_COLORS[inst.type] ?? TYPE_COLORS.other}`}>
              {TYPE_LABELS[inst.type] ?? inst.type}
            </span>
            {inst.naacGrade && (
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${NAAC_COLORS[inst.naacGrade] ?? "bg-muted text-muted-foreground border-border"}`}>
                NAAC {inst.naacGrade}
              </span>
            )}
            {inst.nirfRank && (
              <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full border bg-primary/5 text-primary border-primary/20">
                NIRF #{inst.nirfRank}
              </span>
            )}
          </div>
          <h3 className="font-bold text-foreground leading-snug text-sm group-hover:text-primary transition-colors">
            <Link href={`/colleges/${encodeURIComponent(inst.id)}`} className="hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded">
              {inst.name}
            </Link>
          </h3>
          {inst.shortName && (
            <span className="text-xs text-muted-foreground font-medium">{inst.shortName}</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => onToggleSave(inst.id)}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${inst.name} from saved colleges` : `Save ${inst.name}`}
          className="p-1.5 rounded-lg border border-transparent hover:border-border hover:bg-muted text-muted-foreground hover:text-primary transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {saved ? <BookmarkCheck className="w-4 h-4 text-secondary" /> : <Bookmark className="w-4 h-4" />}
        </button>
      </div>

      {/* Meta row */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-secondary shrink-0" />
          {[inst.city, inst.state].filter(Boolean).join(", ")}
        </span>
        {typeof inst.established === "number" && inst.established > 0 && (
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            Est. {inst.established}
          </span>
        )}
      </div>

      {inst.description && (
        <p className="text-xs text-muted-foreground leading-relaxed mb-4 line-clamp-3">
          {inst.description}
        </p>
      )}

      {/* Courses preview */}
      {inst.courses && inst.courses.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {inst.courses.slice(0, 4).map((c) => (
            <span
              key={c}
              className="text-[11px] px-2 py-0.5 rounded-md bg-muted text-foreground/80 border border-border/60 inline-flex items-center gap-1"
            >
              <BookOpen className="w-2.5 h-2.5 opacity-60" />
              {c}
            </span>
          ))}
          {inst.courses.length > 4 && (
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
              +{inst.courses.length - 4} more
            </span>
          )}
        </div>
      )}

      {/* Footer actions */}
      <div className="flex items-center justify-between gap-2 pt-3 border-t border-border mt-auto">
        <Link
          href={`/colleges/${encodeURIComponent(inst.id)}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        >
          View Profile <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        {officialHref && (
          <a
            href={officialHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Website <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    </article>
  );
}

export default function Institutions() {
  const searchString = useSearch();
  const [, navigate] = useLocation();
  const params = new URLSearchParams(searchString);

  const [query, setQuery] = useState(params.get("q") ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(params.get("q") ?? "");
  const [typeFilter, setTypeFilter] = useState(params.get("type") ?? "all");
  const [stateFilter, setStateFilter] = useState(params.get("state") ?? "all");
  const [naacFilter, setNaacFilter] = useState(params.get("naac") ?? "all");
  const [nirfOnly, setNirfOnly] = useState(params.get("nirf") === "true");
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState(params.get("sort") ?? "relevance");

  const { savedIds, toggleSave, isSaved } = useSavedColleges();
  const { toast } = useToast();

  // Debounce search input for snappy UX without hammering the API
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 180);
    return () => clearTimeout(timer);
  }, [query]);

  // Keep URL query params shareable
  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedQuery) next.set("q", debouncedQuery);
    if (typeFilter !== "all") next.set("type", typeFilter);
    if (stateFilter !== "all") next.set("state", stateFilter);
    if (naacFilter !== "all") next.set("naac", naacFilter);
    if (nirfOnly) next.set("nirf", "true");
    if (sortBy !== "relevance") next.set("sort", sortBy);
    const qs = next.toString();
    const target = qs ? `/colleges?${qs}` : "/colleges";
    if (window.location.pathname + window.location.search !== target) {
      navigate(target, { replace: true });
    }
  }, [debouncedQuery, typeFilter, stateFilter, naacFilter, nirfOnly, sortBy, navigate]);

  // Tiny ~1 KB meta payload for instant filter counts & hero KPIs
  const { data: meta } = useQuery<InstitutionsMeta>({
    queryKey: ["institutions-meta"],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const res = await fetch("/api/institutions/meta");
      if (!res.ok) throw new Error("Failed to load directory metadata");
      return res.json() as Promise<InstitutionsMeta>;
    },
  });

  // Server-side filtered, sorted, paginated infinite query (PAGE_SIZE per page)
  const {
    data,
    isLoading,
    isFetching,
    isError,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery<{ items: Institution[]; total: number }>({
    queryKey: [
      "institutions-directory",
      debouncedQuery,
      typeFilter,
      stateFilter,
      naacFilter,
      nirfOnly,
      sortBy,
      savedOnly,
      savedOnly ? savedIds.join(",") : "",
    ],
    initialPageParam: 1,
    staleTime: 5 * 60 * 1000,
    queryFn: async ({ pageParam }) => {
      if (savedOnly && savedIds.length === 0) {
        return { items: [], total: 0 };
      }
      const sp = new URLSearchParams({
        page: String(pageParam),
        limit: String(PAGE_SIZE),
        sort: sortBy,
      });
      if (debouncedQuery) sp.set("q", debouncedQuery);
      if (typeFilter !== "all") sp.set("type", typeFilter);
      if (stateFilter !== "all") sp.set("state", stateFilter);
      if (naacFilter !== "all") sp.set("naac", naacFilter);
      if (nirfOnly) sp.set("nirfOnly", "true");
      if (savedOnly) sp.set("ids", savedIds.join(","));

      const res = await fetch(`/api/institutions?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed to load institutions");
      const totalHeader = res.headers.get("X-Total-Count");
      const pageItems = (await res.json()) as Institution[];
      const parsedTotal = totalHeader ? Number.parseInt(totalHeader, 10) : Number.NaN;
      return {
        items: pageItems,
        total: Number.isFinite(parsedTotal) ? parsedTotal : pageItems.length,
      };
    },
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.items.length === 0) return undefined;
      const loadedCount = allPages.reduce((sum, p) => sum + p.items.length, 0);
      return loadedCount < lastPage.total ? allPages.length + 1 : undefined;
    },
  });

  const typeCounts = new Map((meta?.types ?? []).map((t) => [t.type, t.count]));
  const items = data?.pages.flatMap((p) => p.items) ?? [];
  const totalMatches = data?.pages[0]?.total ?? 0;
  const hasMore = Boolean(hasNextPage);

  const handleToggleSave = useCallback(
    (id: string) => {
      const wasSaved = isSaved(id);
      toggleSave(id);
      toast({
        title: wasSaved ? "Removed from saved colleges" : "Saved to your shortlist",
      });
    },
    [isSaved, toggleSave, toast],
  );

  const clearAll = () => {
    setQuery("");
    setDebouncedQuery("");
    setTypeFilter("all");
    setStateFilter("all");
    setNaacFilter("all");
    setNirfOnly(false);
    setSavedOnly(false);
    setSortBy("relevance");
  };

  const hasActiveFilters =
    Boolean(query) ||
    typeFilter !== "all" ||
    stateFilter !== "all" ||
    naacFilter !== "all" ||
    nirfOnly ||
    savedOnly ||
    sortBy !== "relevance";

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Banner */}
      <section className="bg-primary text-primary-foreground py-12 md:py-16 border-b border-border">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="max-w-3xl mb-8">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-xs font-semibold uppercase tracking-wider mb-3">
              <GraduationCap className="w-3.5 h-3.5" /> Verified Public Directory
            </span>
            <h1 className="text-3xl md:text-5xl font-serif font-bold tracking-tight text-white mb-3">
              Government Colleges &amp; Universities
            </h1>
            <p className="text-sm md:text-base text-primary-foreground/85 leading-relaxed">
              Search IITs, NITs, IIMs, AIIMS, IIITs, NLUs, Central &amp; State Universities, and top public colleges by name, city, state, course, accreditation, or NIRF rank — and open rich profiles with matching entrance exams.
            </p>
          </div>

          {/* Live KPI strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-7 max-w-4xl">
            <KpiPill label="Institutions" value={meta?.total} />
            <KpiPill label="States & UTs" value={meta?.statesCount} />
            <KpiPill label="NAAC A++ / A+" value={meta?.accreditedTopCount} />
            <KpiPill label="NIRF Ranked" value={meta?.nirfRankedCount} />
          </div>

          {/* Primary Search Box */}
          <div className="max-w-3xl space-y-3">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-primary pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search colleges by name, city, state, course, or type"
                placeholder='Try "CSE Delhi", "MBBS", "MBA IIM", "B.Arch", or "IIT Madras"...'
                className="w-full pl-12 pr-10 py-3.5 rounded-xl border border-white/20 bg-white text-foreground placeholder:text-muted-foreground outline-none focus:ring-4 focus:ring-secondary/40 text-sm md:text-base shadow-lg transition-shadow"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search query"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-primary-foreground/70 mr-1">Popular searches:</span>
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQuery(chip)}
                  className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 max-w-7xl py-8 md:py-10">
        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Filter by institution type">
          {TYPE_FILTER_GROUPS.map((f) => {
            const count = f.key === "all" ? meta?.total : typeCounts.get(f.key);
            const active = !savedOnly && typeFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  setSavedOnly(false);
                  setTypeFilter(f.key);
                }}
                aria-pressed={active}
                className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all border inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                }`}
              >
                <span>{f.label}</span>
                {typeof count === "number" && (
                  <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${active ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            aria-pressed={savedOnly}
            className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all border inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              savedOnly
                ? "bg-secondary text-secondary-foreground border-secondary shadow-sm"
                : "bg-card text-muted-foreground border-border hover:border-secondary/60 hover:text-foreground"
            }`}
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span>Saved ({savedIds.length})</span>
          </button>
        </div>

        {/* Advanced Filter Bar */}
        <div className="flex flex-wrap items-center gap-3 mb-6 p-3.5 rounded-xl bg-card border border-border">
          <span className="text-xs font-semibold text-muted-foreground inline-flex items-center gap-1.5 mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Filters:
          </span>

          {/* State selector */}
          <div className="relative">
            <select
              aria-label="Filter by state or union territory"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="pl-3 pr-8 py-1.5 rounded-lg border border-border bg-background text-xs sm:text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring appearance-none hover:border-primary/40 cursor-pointer"
            >
              <option value="all">All States &amp; UTs</option>
              {(meta?.states ?? []).map((s) => (
                <option key={s.state} value={s.state}>
                  {s.state} ({s.count})
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
          </div>

          {/* NAAC selector */}
          <div className="relative">
            <select
              aria-label="Filter by NAAC grade"
              value={naacFilter}
              onChange={(e) => setNaacFilter(e.target.value)}
              className="pl-3 pr-8 py-1.5 rounded-lg border border-border bg-background text-xs sm:text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring appearance-none hover:border-primary/40 cursor-pointer"
            >
              <option value="all">All NAAC Grades</option>
              <option value="top">Top Accredited (A++ / A+)</option>
              <option value="any-accredited">Any NAAC Accredited</option>
              {(meta?.naacGrades ?? []).map((g) => (
                <option key={g.grade} value={g.grade}>
                  NAAC {g.grade} ({g.count})
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
          </div>

          {/* NIRF Ranked toggle */}
          <button
            type="button"
            onClick={() => setNirfOnly((v) => !v)}
            aria-pressed={nirfOnly}
            className={`px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              nirfOnly
                ? "bg-primary/10 text-primary border-primary/40"
                : "bg-background text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            NIRF Ranked Only
          </button>

          {/* Sort selector */}
          <div className="relative ml-auto">
            <select
              aria-label="Sort colleges"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="pl-3 pr-8 py-1.5 rounded-lg border border-border bg-background text-xs sm:text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring appearance-none hover:border-primary/40 cursor-pointer"
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="nirf">Sort: NIRF Rank</option>
              <option value="name">Sort: Name (A–Z)</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="newest">Sort: Newest First</option>
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* Live Result Count */}
        <div className="flex items-center justify-between flex-wrap gap-2 mb-5" aria-live="polite">
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground tabular-nums">{totalMatches}</strong>{" "}
            {totalMatches === 1 ? "institution" : "institutions"} found
            {debouncedQuery && <span> for &ldquo;<em>{debouncedQuery}</em>&rdquo;</span>}
            {isFetching && !isLoading && <span className="ml-2 text-xs text-primary">Updating…</span>}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAll}
              className="text-xs text-primary hover:underline underline-offset-2 inline-flex items-center gap-1 font-medium cursor-pointer"
            >
              <X className="w-3 h-3" /> Clear all filters
            </button>
          )}
        </div>

        {/* Grid */}
        {isError && items.length === 0 ? (
          <div role="alert" className="py-16 text-center rounded-2xl border border-destructive/30 bg-destructive/5 space-y-3">
            <AlertCircle className="w-8 h-8 text-destructive mx-auto" />
            <h2 className="font-bold text-foreground">Unable to load institutions</h2>
            <p className="text-xs text-muted-foreground">Please check your connection and try again.</p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {Array.from({ length: 9 }).map((_, i) => (
              <Skeleton key={i} className="h-60 rounded-2xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl border border-dashed border-border bg-card">
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mb-4">
              <GraduationCap className="w-7 h-7 text-muted-foreground" />
            </div>
            <h2 className="font-bold text-foreground mb-1">
              {savedOnly ? "No saved colleges yet" : "No institutions match these filters"}
            </h2>
            <p className="text-sm text-muted-foreground mb-4 max-w-sm">
              {savedOnly
                ? "Click the bookmark icon on any college card to shortlist institutions for comparison."
                : "Try removing a filter or searching by a broader term like a state or degree name."}
            </p>
            <Button variant="outline" size="sm" onClick={clearAll}>
              Show All Colleges
            </Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {items.map((inst) => (
                <InstitutionCard
                  key={inst.id}
                  inst={inst}
                  saved={isSaved(inst.id)}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>

            {isFetchNextPageError && (
              <div role="alert" className="mt-8 p-4 rounded-xl border border-destructive/30 bg-destructive/5 flex flex-col sm:flex-row items-center justify-center gap-3 text-center sm:text-left">
                <span className="inline-flex items-center gap-2 text-sm text-destructive font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  Failed to load more institutions. Your previously loaded colleges are still shown above.
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void fetchNextPage()}
                  disabled={isFetchingNextPage}
                >
                  Retry
                </Button>
              </div>
            )}

            {hasMore && !isFetchNextPageError && (
              <div className="flex justify-center mt-8">
                <button
                  type="button"
                  onClick={() => void fetchNextPage()}
                  disabled={isFetchingNextPage}
                  className="px-8 py-2.5 rounded-full border-2 border-primary text-primary font-semibold text-sm hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isFetchingNextPage ? "Loading…" : `Load more (${totalMatches - items.length} remaining)`}
                </button>
              </div>
            )}
          </>
        )}

        {/* Source attribution */}
        <p className="text-xs text-muted-foreground text-center mt-12 pt-6 border-t border-border">
          Data source:{" "}
          {meta?.source === "aishe-postgres" ? (
            <>
              AISHE Directory (Ministry of Education / open-source mirror)
              {meta.surveyYear ? ` · Survey ${meta.surveyYear}` : ""}
              {meta.lastImportedAt
                ? ` · Imported ${new Date(meta.lastImportedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`
                : ""}
            </>
          ) : (
            <>Curated verified directory (MoE, UGC, NIRF, NAAC)</>
          )}
          . For current admissions, fees, cutoffs, and accreditation status, always verify directly on the institution&apos;s official website.
        </p>
      </div>
    </div>
  );
}

function KpiPill({ label, value }: { label: string; value?: number }) {
  return (
    <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 backdrop-blur-xs">
      <span className="block font-serif text-2xl font-bold text-secondary tabular-nums">
        {typeof value === "number" ? value.toLocaleString("en-IN") : "—"}
      </span>
      <span className="text-[11px] uppercase tracking-wider text-primary-foreground/75 font-medium">{label}</span>
    </div>
  );
}

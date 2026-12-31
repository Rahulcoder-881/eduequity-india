import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { Institution } from "@workspace/api-client-react";
import { INSTITUTION_TYPE_LABELS, INSTITUTION_TYPE_COLORS } from "@/lib/institution-meta";
import { safeExternalUrl } from "@/lib/safe-url";
import { Search, ExternalLink, MapPin, GraduationCap, X } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InstitutionSearchDialog({ open, onOpenChange }: Props) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const [, navigate] = useLocation();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 180);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
      setDebouncedQuery("");
    }
  }, [open]);

  const limit = debouncedQuery ? 20 : 12;
  const { data, isFetching, isError } = useQuery<{ items: Institution[]; total: number }>({
    queryKey: ["institutions-search", debouncedQuery, limit],
    enabled: open,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const params = new URLSearchParams({ limit: String(limit), page: "1" });
      if (debouncedQuery) params.set("q", debouncedQuery);
      const res = await fetch(`/api/institutions?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to search institutions");
      const totalHeader = res.headers.get("X-Total-Count");
      const items = (await res.json()) as Institution[];
      return {
        items,
        total: totalHeader ? Number.parseInt(totalHeader, 10) : items.length,
      };
    },
  });

  const filtered = data?.items ?? [];
  const totalCount = data?.total ?? 0;

  const handleViewAll = () => {
    onOpenChange(false);
    navigate(`/colleges${query ? `?q=${encodeURIComponent(query)}` : ""}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden rounded-2xl">
        <DialogTitle className="sr-only">Search Government Colleges and Universities</DialogTitle>
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary/40">
          <Search className="w-5 h-5 text-primary shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, state, city, or type (IIT, NIT, AIIMS...)"
            aria-label="Search government colleges and universities"
            className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground outline-none text-base"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              aria-label="Clear search query"
              className="text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Results */}
        <div className="max-h-[440px] overflow-y-auto divide-y divide-border" aria-live="polite">
          {isError ? (
            <div className="py-12 text-center text-destructive text-sm">
              Unable to load institutions right now. Please try again.
            </div>
          ) : isFetching && filtered.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground text-sm">
              Searching institutions...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground text-sm">
              No institutions found for &ldquo;{query}&rdquo;
            </div>
          ) : (
            filtered.map((inst) => (
              <ResultRow key={inst.id} inst={inst} onClose={() => onOpenChange(false)} />
            ))
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/40">
          <span className="text-xs text-muted-foreground">
            {debouncedQuery
              ? `${totalCount.toLocaleString("en-IN")} matching institutions`
              : totalCount > 0
                ? `${totalCount.toLocaleString("en-IN")} institutions total`
                : "Search directory"}
          </span>
          <button
            onClick={handleViewAll}
            className="text-xs font-semibold text-primary hover:underline underline-offset-2 flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            View all with filters <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ResultRow({ inst, onClose }: { inst: Institution; onClose: () => void }) {
  const officialHref = safeExternalUrl(inst.website);
  return (
    <div className="flex items-start gap-3 px-4 py-3 hover:bg-muted/50 transition-colors group">
      <Link
        href={`/colleges/${encodeURIComponent(inst.id)}`}
        onClick={onClose}
        className="flex items-start gap-3 flex-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
      >
        <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
          <GraduationCap className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors truncate">
              {inst.shortName ? `${inst.shortName} — ` : ""}{inst.name}
            </span>
            {inst.naacGrade && (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full shrink-0">
                NAAC {inst.naacGrade}
              </span>
            )}
            {inst.nirfRank && (
              <span className="text-[11px] font-mono font-semibold text-primary bg-primary/5 border border-primary/20 px-1.5 py-0.5 rounded-full shrink-0">
                NIRF #{inst.nirfRank}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-0.5 flex-wrap">
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${INSTITUTION_TYPE_COLORS[inst.type] ?? INSTITUTION_TYPE_COLORS.other}`}>
              {INSTITUTION_TYPE_LABELS[inst.type] ?? inst.type}
            </span>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="w-3 h-3" />
              {[inst.city, inst.state].filter(Boolean).join(", ")}
            </span>
            {typeof inst.established === "number" && inst.established > 0 && (
              <span className="text-xs text-muted-foreground">Est. {inst.established}</span>
            )}
          </div>
        </div>
      </Link>
      {officialHref && (
        <a
          href={officialHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${inst.name} official website`}
          className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-muted shrink-0 mt-0.5 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}
    </div>
  );
}

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  BookOpen, Search, ExternalLink, Copy, Check, Filter,
  Sparkles, Award, Quote, Calendar, ArrowUpRight, FileText
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { safeExternalUrl } from "@/lib/safe-url";

interface ResearchPaper {
  id: string;
  category: string;
  categoryLabel: string;
  title: string;
  authors: string;
  journal: string;
  year: number;
  doi?: string;
  oaUrl: string;
  citations: number;
  isOpenAccess: boolean;
  abstract: string;
  keyFindings: string[];
  methodology: string;
}

interface CategoryOption {
  id: string;
  label: string;
  count: number;
}

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.05, duration: 0.45, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  }),
};

export default function ResearchPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState<"citations" | "newest">("citations");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<{
    total: number;
    papers: ResearchPaper[];
    categories: CategoryOption[];
  }>({
    queryKey: ["research-papers", selectedCategory, search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedCategory !== "all") params.append("category", selectedCategory);
      if (search) params.append("search", search);
      const res = await fetch(`/api/research/papers?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load papers");
      return res.json();
    },
  });

  const sortedPapers = useMemo(() => {
    if (!data?.papers) return [];
    const list = [...data.papers];
    if (sortBy === "citations") {
      return list.sort((a, b) => b.citations - a.citations);
    }
    return list.sort((a, b) => b.year - a.year);
  }, [data?.papers, sortBy]);

  const copyCitation = (paper: ResearchPaper) => {
    const citation = `${paper.authors} (${paper.year}). ${paper.title}. ${paper.journal}. ${paper.doi ? paper.doi : paper.oaUrl}`;
    navigator.clipboard.writeText(citation);
    setCopiedId(paper.id);
    toast({
      title: "Citation Copied",
      description: "APA citation copied to clipboard.",
    });
    setTimeout(() => setCopiedId(null), 2500);
  };

  const totalCitations = useMemo(() => {
    return (data?.papers || []).reduce((acc, p) => acc + (p.citations || 0), 0);
  }, [data?.papers]);

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* ── HEADER BANNER ────────────────────────────────────── */}
      <section className="bg-primary text-primary-foreground py-14 md:py-20 border-b border-border">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-xs font-semibold uppercase tracking-wider mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Open-Access Academic Literature</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-serif font-bold tracking-tight text-white mb-3">
                Research &amp; Policy Papers
              </h1>
              <p className="text-sm md:text-base text-primary-foreground/85 leading-relaxed">
                Empirical studies, randomized controlled trials, and policy evaluations on educational equity, caste representation, and learning outcomes in India — indexed via OpenAlex and open-source scientific databases.
              </p>
            </div>

            {/* Metric pill counter */}
            <div className="flex items-center gap-3 shrink-0 self-start md:self-auto">
              <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 text-center">
                <span className="block text-2xl md:text-3xl font-serif font-bold text-secondary tabular-nums">
                  {data?.total || 18}
                </span>
                <span className="text-[11px] uppercase tracking-wider text-white/80 font-mono">
                  Indexed Papers
                </span>
              </div>
              <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 text-center">
                <span className="block text-2xl md:text-3xl font-serif font-bold text-emerald-400 tabular-nums">
                  {totalCitations}+
                </span>
                <span className="text-[11px] uppercase tracking-wider text-white/80 font-mono">
                  Academic Citations
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SEARCH & CONTROLS BAR ────────────────────────────── */}
      <section className="sticky top-16 z-40 bg-background/95 backdrop-blur border-b border-border py-3 shadow-xs">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Search input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5 pointer-events-none" />
              <Input
                type="text"
                placeholder="Search by topic, author, journal, or keyword..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-xs sm:text-sm bg-card"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Sort toggle */}
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <span className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" /> Sort:
              </span>
              <div className="flex items-center bg-muted p-0.5 rounded-lg border border-border">
                <button
                  onClick={() => setSortBy("citations")}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
                    sortBy === "citations"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Most Cited
                </button>
                <button
                  onClick={() => setSortBy("newest")}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
                    sortBy === "newest"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Newest
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-2.5 pb-1 scrollbar-none">
            {data?.categories?.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 transition-all cursor-pointer border ${
                  selectedCategory === c.id
                    ? "bg-primary text-primary-foreground border-primary font-semibold shadow-xs"
                    : "bg-card hover:bg-muted text-muted-foreground hover:text-foreground border-border"
                }`}
              >
                {c.label}{" "}
                <span className={`text-[10px] ml-1 px-1.5 py-0.2 rounded-full font-mono ${
                  selectedCategory === c.id ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                }`}>
                  {c.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── PAPERS LIST ──────────────────────────────────────── */}
      <div className="container mx-auto px-4 max-w-7xl py-8 flex-1">
        {isError ? (
          <div role="alert" className="text-center py-16 border border-destructive/30 rounded-2xl bg-destructive/5">
            <BookOpen className="w-10 h-10 text-destructive mx-auto mb-3" />
            <h3 className="font-semibold text-lg text-foreground mb-1">Unable to load research papers</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto mb-4">
              Please check your connection and try again.
            </p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-6 rounded-2xl border border-border bg-card space-y-3">
                <div className="flex justify-between">
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <Skeleton className="h-5 w-16" />
                </div>
                <Skeleton className="h-7 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-16 w-full" />
              </div>
            ))}
          </div>
        ) : sortedPapers.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-2xl bg-card">
            <BookOpen className="w-12 h-12 text-muted-foreground/50 mx-auto mb-3" />
            <h3 className="font-semibold text-lg text-foreground mb-1">No research papers found</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto mb-4">
              Try adjusting your search terms or selecting a different category filter.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch("");
                setSelectedCategory("all");
              }}
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {sortedPapers.map((paper, i) => (
              <motion.article
                key={paper.id}
                custom={i}
                initial="hidden"
                animate="show"
                variants={fadeUp}
                className="flex flex-col justify-between p-6 rounded-2xl bg-card border border-border hover:border-primary/40 hover:shadow-md transition-all"
              >
                <div>
                  {/* Top metadata row */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <Badge variant="outline" className="text-[11px] font-mono border-primary/20 bg-primary/5 text-primary">
                      {paper.categoryLabel}
                    </Badge>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-full font-mono">
                        <Award className="w-3 h-3" />
                        {paper.citations} Citations
                      </span>
                      <span className="text-xs font-semibold text-muted-foreground font-mono flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {paper.year}
                      </span>
                    </div>
                  </div>

                  {/* Title */}
                  <h2 className="font-serif text-lg font-bold text-foreground leading-snug mb-2 hover:text-primary transition-colors">
                    <a href={safeExternalUrl(paper.oaUrl) ?? "#"} target="_blank" rel="noopener noreferrer" className="flex items-start gap-1 group">
                      <span>{paper.title}</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0 text-muted-foreground group-hover:text-primary transition-colors mt-0.5" />
                    </a>
                  </h2>

                  {/* Authors & Journal */}
                  <p className="text-xs text-foreground/80 font-medium mb-1">
                    {paper.authors}
                  </p>
                  <p className="text-xs text-muted-foreground italic mb-3">
                    {paper.journal}
                  </p>

                  {/* Abstract */}
                  <p className="text-xs text-muted-foreground leading-relaxed mb-4 line-clamp-4">
                    {paper.abstract}
                  </p>

                  {/* Key Findings */}
                  {paper.keyFindings && paper.keyFindings.length > 0 && (
                    <div className="p-3 rounded-lg bg-muted/50 border border-border mb-4 space-y-1.5">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-foreground block mb-1">
                        Key Empirical Findings:
                      </span>
                      {paper.keyFindings.map((finding, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs text-muted-foreground leading-tight">
                          <span className="text-secondary font-bold">✓</span>
                          <span>{finding}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Methodology tag */}
                  {paper.methodology && (
                    <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mb-3">
                      <span className="font-semibold text-foreground">Methodology:</span>
                      <span>{paper.methodology}</span>
                    </div>
                  )}
                </div>

                {/* Card footer actions */}
                <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <a
                      href={paper.oaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold transition"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Open Access Article</span>
                      <ExternalLink className="w-3 h-3 ml-0.5" />
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => copyCitation(paper)}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-medium px-2.5 py-1 rounded-md border border-border hover:bg-muted transition cursor-pointer"
                    title="Copy APA Citation"
                  >
                    {copiedId === paper.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-600 font-semibold">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Cite</span>
                      </>
                    )}
                  </button>
                </div>
              </motion.article>
            ))}
          </div>
        )}

        {/* ── OPEN SOURCE ATTRIBUTION FOOTER BANNER ───────────── */}
        <section className="mt-12 p-6 rounded-2xl bg-muted/40 border border-border text-center max-w-3xl mx-auto">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Quote className="w-4 h-4 text-secondary" />
            <span className="text-xs font-bold uppercase tracking-widest text-foreground font-mono">
              Open Science &amp; Data Attribution
            </span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            All research metadata, DOIs, and citation counts are aggregated via <strong>OpenAlex</strong> (CC0 metadata) and open-access peer-reviewed journals. Individual papers are licensed under their respective authors' open-access publication agreements (Creative Commons CC BY / CC BY-NC).
          </p>
        </section>
      </div>
    </div>
  );
}

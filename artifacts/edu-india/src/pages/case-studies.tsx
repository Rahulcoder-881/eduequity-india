import { useState, useMemo } from "react";
import { useListCaseStudies } from "@workspace/api-client-react";
import type { CaseStudy, InstitutionLink } from "@workspace/api-client-react";
import { safeExternalUrl } from "@/lib/safe-url";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  MapPin, Building2, Users, Coins, Clock, ExternalLink,
  Search, History, CheckCircle2, BookOpen, AlertCircle, Award, Compass,
  Sparkles
} from "lucide-react";

interface EraDefinition {
  id: string;
  label: string;
  range: string;
  description: string;
  matchFn: (study: CaseStudy) => boolean;
}

const eras: EraDefinition[] = [
  {
    id: "all",
    label: "All Eras (1947–2026)",
    range: "1947–Present",
    description: "Full post-independence timeline of 25 landmark educational equity case studies.",
    matchFn: () => true,
  },
  {
    id: "era1",
    label: "1947–1975: Early Nation Building",
    range: "1947–1975",
    description: "Foundational universities, satellite broadcasting trials, and early state midday meal programs.",
    matchFn: (s) => [1, 2, 3, 4].includes(s.id),
  },
  {
    id: "era2",
    label: "1976–1990: Infrastructure & Mobilization",
    range: "1976–1990",
    description: "Operation Blackboard, female teacher recruitment, and women's rural collectives.",
    matchFn: (s) => [5, 6, 7, 8].includes(s.id),
  },
  {
    id: "era3",
    label: "1991–2000: Decentralization & Grassroots",
    range: "1991–2000",
    description: "District Primary Education Programme, urban slum models, and child-centered remedial pedagogy.",
    matchFn: (s) => [9, 10, 11, 12].includes(s.id),
  },
  {
    id: "era4",
    label: "2001–2014: Universal Access & The RTE Right",
    range: "2001–2014",
    description: "Sarva Shiksha Abhiyan, residential KGBVs, the Right to Education Act, and Super 30.",
    matchFn: (s) => [13, 14, 15, 16, 17, 18].includes(s.id),
  },
  {
    id: "era5",
    label: "2015–Present: Tech, Impact Bonds & NEP 2020",
    range: "2015–Present",
    description: "Development impact bonds, state school transformations, PM eVidya, and PM SHRI schools.",
    matchFn: (s) => [19, 20, 21, 22, 23, 24, 25].includes(s.id),
  },
];

export default function CaseStudies() {
  const { data: caseStudies, isLoading, isError, refetch } = useListCaseStudies();
  const [selectedEra, setSelectedEra] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedStudy, setSelectedStudy] = useState<CaseStudy | null>(null);

  const filteredStudies = useMemo(() => {
    if (!caseStudies) return [];
    const activeEra = eras.find((e) => e.id === selectedEra) || eras[0];
    return caseStudies.filter((study) => {
      const inEra = activeEra.matchFn(study);
      if (!inEra) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        study.title.toLowerCase().includes(q) ||
        study.location.toLowerCase().includes(q) ||
        study.organization.toLowerCase().includes(q) ||
        study.model.toLowerCase().includes(q) ||
        study.targetGroup.toLowerCase().includes(q) ||
        study.outcomes.toLowerCase().includes(q)
      );
    });
  }, [caseStudies, selectedEra, search]);

  const activeEraObj = eras.find((e) => e.id === selectedEra) || eras[0];

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* ── HEADER BANNER ────────────────────────────────────── */}
      <section className="bg-primary text-primary-foreground py-14 md:py-20 border-b border-border">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-xs font-semibold uppercase tracking-wider mb-3">
                <History className="w-3.5 h-3.5" />
                79 Years of Educational Equity (1947–2026)
              </div>
              <h1 className="font-serif text-3xl md:text-5xl font-bold tracking-tight mb-4">
                Post-Independence Educational Case Studies
              </h1>
              <p className="text-primary-foreground/80 text-sm md:text-base leading-relaxed">
                Explore 25 landmark educational interventions across 5 transformative eras since 1947.
                From Kamaraj’s early noon meal experiment to satellite classrooms, universal school rights,
                and modern AI-assisted digital public education.
              </p>
            </div>

            {/* Quick Stats Pill */}
            <div className="flex md:flex-col gap-3 shrink-0">
              <div className="bg-primary-foreground/10 border border-primary-foreground/20 rounded-xl px-4 py-3 text-center">
                <span className="font-mono text-2xl md:text-3xl font-bold block text-secondary">25</span>
                <span className="text-[11px] uppercase tracking-wider text-primary-foreground/70 font-medium">
                  Landmark Studies
                </span>
              </div>
              <div className="bg-primary-foreground/10 border border-primary-foreground/20 rounded-xl px-4 py-3 text-center">
                <span className="font-mono text-2xl md:text-3xl font-bold block text-primary-foreground">5</span>
                <span className="text-[11px] uppercase tracking-wider text-primary-foreground/70 font-medium">
                  Historical Eras
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── MAIN CONTENT ─────────────────────────────────────── */}
      <div className="container mx-auto px-4 py-10 max-w-7xl flex-1">
        {/* ERA TIMELINE SELECTOR TABS */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-serif text-lg font-bold text-foreground flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-secondary" />
              Filter by Historical Era
            </h2>
            <span className="text-xs text-muted-foreground hidden sm:inline">
              Showing {filteredStudies.length} of {caseStudies?.length ?? 25} Case Studies
            </span>
          </div>

          {/* Desktop & Tablet Tabs */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
            {eras.map((era) => {
              const active = selectedEra === era.id;
              return (
                <button
                  key={era.id}
                  onClick={() => setSelectedEra(era.id)}
                  className={`flex flex-col text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? "bg-primary text-primary-foreground border-primary shadow-md ring-2 ring-primary/20"
                      : "bg-card text-foreground border-border hover:border-primary/40 hover:bg-muted/50"
                  }`}
                >
                  <span className={`text-[10px] font-mono font-semibold uppercase tracking-wider block mb-0.5 ${
                    active ? "text-secondary" : "text-muted-foreground"
                  }`}>
                    {era.range}
                  </span>
                  <span className="font-medium text-xs line-clamp-1 leading-snug">
                    {era.label.split(":")[1]?.trim() || era.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Era Description Banner */}
          <div className="mt-4 p-3.5 rounded-xl bg-muted/40 border border-border flex items-center justify-between text-xs text-muted-foreground">
            <div>
              <span className="font-semibold text-foreground mr-1.5">{activeEraObj.label}:</span>
              <span>{activeEraObj.description}</span>
            </div>
            {selectedEra !== "all" && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedEra("all")}
                className="text-xs h-7 text-primary shrink-0"
              >
                Clear Filter
              </Button>
            )}
          </div>
        </div>

        {/* SEARCH BAR */}
        <div className="relative mb-8">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by initiative name, location, organization, model, or keywords (e.g. midday meal, girls, satellite, RTE)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-11 bg-card border-border shadow-xs text-sm"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground cursor-pointer px-1.5 py-0.5"
            >
              Clear
            </button>
          )}
        </div>

        {/* CASE STUDIES CARDS GRID */}
        {isError ? (
          <div role="alert" className="text-center py-16 border border-destructive/30 rounded-2xl bg-destructive/5">
            <AlertCircle className="w-10 h-10 text-destructive mx-auto mb-3" />
            <h3 className="font-semibold text-base text-foreground mb-1">Unable to load case studies</h3>
            <p className="text-xs text-muted-foreground mb-4">Please check your connection and try again.</p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="border-border overflow-hidden">
                <Skeleton className="h-48 w-full rounded-none" />
                <CardContent className="p-6">
                  <Skeleton className="h-8 w-3/4 mb-4" />
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-5/6" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredStudies.length > 0 ? (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            {filteredStudies.map((study, idx) => (
              <motion.div
                key={study.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: (idx % 6) * 0.05 }}
              >
                <Card className="h-full flex flex-col hover:shadow-lg transition-all border-border overflow-hidden bg-card">
                  <div className="h-1.5 w-full bg-gradient-to-r from-primary via-secondary to-accent" />

                  <CardHeader className="pb-3 pt-5 px-6">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="text-[10px] font-mono border-secondary/40 text-secondary bg-secondary/5 font-semibold">
                          Case Study #{study.id}
                        </Badge>
                        {study.isArchival ? (
                          <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 font-medium">
                            Historical Archive
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 font-medium">
                            Live Portal
                          </Badge>
                        )}
                      </div>
                      <Badge variant="secondary" className="text-[11px] font-mono font-semibold">
                        {study.yearsActive}
                      </Badge>
                    </div>

                    <CardTitle className="font-serif text-xl font-bold leading-snug text-foreground">
                      {study.title}
                    </CardTitle>

                    {/* Organization Link */}
                    <a
                      href={study.organizationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-primary font-semibold hover:underline underline-offset-2 group w-fit mt-1"
                    >
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{study.organization}</span>
                      <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </a>
                  </CardHeader>

                  <CardContent className="flex-1 pb-4 px-6">
                    {/* Meta grid */}
                    <div className="grid grid-cols-2 gap-3 mb-4 p-3 rounded-xl bg-muted/30 border border-border text-xs">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-secondary mt-0.5 shrink-0" />
                        <div>
                          <span className="font-semibold text-foreground block text-[11px]">Location</span>
                          <span className="text-muted-foreground">{study.location}</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Users className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                        <div>
                          <span className="font-semibold text-foreground block text-[11px]">Target Group</span>
                          <span className="text-muted-foreground">{study.targetGroup}</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Clock className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                        <div>
                          <span className="font-semibold text-foreground block text-[11px]">Timeline</span>
                          <span className="text-muted-foreground font-mono">{study.yearsActive}</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Coins className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
                        <div>
                          <span className="font-semibold text-foreground block text-[11px]">Cost / Beneficiary</span>
                          <span className="text-muted-foreground">{study.costPerBeneficiary ?? "Government Budget"}</span>
                        </div>
                      </div>
                    </div>

                    {/* The Model */}
                    <div className="space-y-3">
                      <div>
                        <h4 className="font-semibold text-xs text-foreground uppercase tracking-wider mb-1">
                          Implementation Model
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">{study.model}</p>
                      </div>

                      {/* Outcomes */}
                      <div className="bg-primary/5 p-3 rounded-lg border border-primary/15">
                        <h4 className="font-semibold text-primary mb-1 text-xs flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-secondary shrink-0" />
                          Key Measurable Outcomes
                        </h4>
                        <p className="text-xs text-foreground/80 leading-relaxed font-medium">{study.outcomes}</p>
                      </div>
                    </div>
                  </CardContent>

                  <CardFooter className="flex flex-col items-start gap-3 border-t border-border pt-4 pb-5 px-6 mt-auto bg-muted/15">
                    {/* Action buttons: Read Brief + Visit Link */}
                    <div className="flex items-center justify-between w-full gap-2">
                      <Button
                        size="sm"
                        onClick={() => setSelectedStudy(study)}
                        className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold h-8 gap-1.5 shadow-sm cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Read In-Depth Case Brief</span>
                      </Button>

                      <a
                        href={study.organizationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary transition-colors border border-border px-2.5 py-1.5 rounded-lg bg-card hover:bg-muted"
                      >
                        <span>{study.isArchival ? "Open Archive" : "Visit Portal"}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    {/* Funding and Reference Links */}
                    {study.fundingLinks && study.fundingLinks.length > 0 && (
                      <div className="w-full pt-1">
                        <span className="text-[10px] text-muted-foreground font-semibold block mb-1">
                          Citations &amp; Resource Portals:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {study.fundingLinks.map((link: InstitutionLink, i: number) => {
                            const safeHref = safeExternalUrl(link.url);
                            if (!safeHref) return null;
                            return (
                            <a
                              key={i}
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md border border-border text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-card transition-colors"
                            >
                              <span>{link.name}</span>
                              <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-70" />
                            </a>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 border border-dashed border-border rounded-2xl bg-card">
            <History className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
            <h3 className="font-semibold text-base text-foreground mb-1">No case studies match your search</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Try adjusting your search terms or selecting a different historical era.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch("");
                setSelectedEra("all");
              }}
            >
              Reset Filters
            </Button>
          </div>
        )}
      </div>

      {/* ── IN-DEPTH CASE BRIEF MODAL DIALOG ──────────────────── */}
      <Dialog open={!!selectedStudy} onOpenChange={(open) => !open && setSelectedStudy(null)}>
        {selectedStudy && (
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-6 md:p-8">
            <DialogHeader className="border-b border-border pb-4">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge variant="outline" className="text-xs font-mono font-bold text-secondary border-secondary/40">
                  Case Study #{selectedStudy.id}
                </Badge>
                <Badge variant="secondary" className="text-xs font-mono">
                  {selectedStudy.yearsActive}
                </Badge>
                {selectedStudy.isArchival ? (
                  <Badge variant="outline" className="text-[11px] bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30">
                    🏛️ Historical Landmark (In-App Brief &amp; Archive)
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[11px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30">
                    ✓ Live Official Portal Active
                  </Badge>
                )}
              </div>
              <DialogTitle className="font-serif text-2xl font-bold text-foreground leading-tight">
                {selectedStudy.title}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-secondary shrink-0" />
                  {selectedStudy.location}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                  {selectedStudy.organization}
                </span>
              </DialogDescription>
            </DialogHeader>

            {/* In-depth content body */}
            <div className="space-y-5 pt-3">
              {/* Executive Summary */}
              {selectedStudy.inDepthBrief?.summary && (
                <div className="p-4 rounded-xl bg-primary/5 border border-primary/15 text-xs md:text-sm text-foreground/90 leading-relaxed font-medium">
                  {selectedStudy.inDepthBrief.summary}
                </div>
              )}

              {/* 4 Pillars of the Comprehensive Brief */}
              <div className="space-y-3.5">
                {/* 1. Historical Genesis */}
                <div className="p-4 rounded-xl border border-border bg-card">
                  <h4 className="font-serif text-sm font-bold text-foreground flex items-center gap-2 mb-2">
                    <History className="w-4 h-4 text-primary shrink-0" />
                    1. Historical Context &amp; Problem Statement
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {selectedStudy.inDepthBrief?.historicalContext ?? selectedStudy.model}
                  </p>
                </div>

                {/* 2. Implementation Architecture */}
                <div className="p-4 rounded-xl border border-border bg-card">
                  <h4 className="font-serif text-sm font-bold text-foreground flex items-center gap-2 mb-2">
                    <Compass className="w-4 h-4 text-secondary shrink-0" />
                    2. Ground Implementation &amp; Delivery Model
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {selectedStudy.inDepthBrief?.implementationModel ?? selectedStudy.model}
                  </p>
                </div>

                {/* 3. Challenges & Bottlenecks */}
                <div className="p-4 rounded-xl border border-border bg-card">
                  <h4 className="font-serif text-sm font-bold text-foreground flex items-center gap-2 mb-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    3. Key Challenges &amp; Friction Overcome
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {selectedStudy.inDepthBrief?.challengesFaced ?? "Overcame socio-economic resistance, funding logistics, and administrative inertia."}
                  </p>
                </div>

                {/* 4. Systemic Legacy */}
                <div className="p-4 rounded-xl border border-border bg-card">
                  <h4 className="font-serif text-sm font-bold text-foreground flex items-center gap-2 mb-2">
                    <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                    4. Systemic Legacy &amp; Policy Transformation
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {selectedStudy.inDepthBrief?.systemicLegacy ?? selectedStudy.outcomes}
                  </p>
                </div>
              </div>

              {/* Key Measurable Outcomes */}
              <div className="p-4 rounded-xl bg-secondary/10 border border-secondary/20">
                <h4 className="font-semibold text-secondary-foreground text-xs flex items-center gap-2 mb-1.5">
                  <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
                  Verified Measurable Outcomes
                </h4>
                <p className="text-xs text-foreground/90 font-medium leading-relaxed">
                  {selectedStudy.outcomes}
                </p>
              </div>

              {/* Verified True URLs & External Reference Links */}
              <div className="pt-3 border-t border-border">
                <h4 className="font-semibold text-xs text-foreground mb-2.5 flex items-center justify-between">
                  <span>Verified Official Portals &amp; Citations:</span>
                  <span className="text-[10px] text-muted-foreground font-normal">Click to visit external sources</span>
                </h4>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={selectedStudy.organizationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-sm"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Visit {selectedStudy.organization}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  {selectedStudy.fundingLinks?.map((link: InstitutionLink, i: number) => {
                    const safeHref = safeExternalUrl(link.url);
                    if (!safeHref) return null;
                    return (
                    <a
                      key={i}
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-border hover:border-primary/40 hover:bg-muted transition-colors text-foreground"
                    >
                      <span>{link.name}</span>
                      <ExternalLink className="w-3 h-3 text-muted-foreground" />
                    </a>
                    );
                  })}
                </div>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

import { useState } from "react";
import { Link, useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Exam, Institution } from "@workspace/api-client-react";
import { INSTITUTION_TYPE_LABELS, INSTITUTION_TYPE_COLORS } from "@/lib/institution-meta";
import { safeExternalUrl } from "@/lib/safe-url";
import { useSavedColleges } from "@/hooks/use-saved-colleges";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Award,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  GraduationCap,
  MapPin,
  Share2,
  ShieldCheck,
  Users,
  AlertCircle,
} from "lucide-react";

interface InstitutionProfileResponse {
  institution: Institution;
  acceptedExams: Exam[];
  relatedInstitutions: Institution[];
}

export default function InstitutionDetail() {
  const [matchColleges, paramsColleges] = useRoute("/colleges/:id");
  const [matchInstitutions, paramsInstitutions] = useRoute("/institutions/:id");
  const id = (matchColleges ? paramsColleges?.id : matchInstitutions ? paramsInstitutions?.id : "") ?? "";

  const { isSaved, toggleSave } = useSavedColleges();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery<InstitutionProfileResponse>({
    queryKey: ["institution-profile", id],
    enabled: Boolean(id),
    staleTime: 10 * 60 * 1000,
    retry: (failureCount, err) => {
      if (err instanceof Error && err.message === "NOT_FOUND") return false;
      return failureCount < 1;
    },
    queryFn: async () => {
      const res = await fetch(`/api/institutions/${encodeURIComponent(id)}`);
      if (res.status === 404) throw new Error("NOT_FOUND");
      if (!res.ok) throw new Error("LOAD_FAILED");
      return res.json() as Promise<InstitutionProfileResponse>;
    },
  });

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast({ title: "Profile link copied", description: "Share this college profile URL anywhere." });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Could not copy link", variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-10 max-w-6xl space-y-6">
        <Skeleton className="h-5 w-64" />
        <Skeleton className="h-56 w-full rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-40 rounded-2xl md:col-span-2" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    const isNotFound = error instanceof Error && error.message === "NOT_FOUND";
    return (
      <div className="container mx-auto px-4 py-20 max-w-lg text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-foreground">
          {isNotFound ? "College profile not found" : "Unable to load profile"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isNotFound
            ? "We could not find an institution matching this URL. It may have been renamed or removed."
            : "Please check your connection and try loading this profile again."}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link href="/colleges">
            <Button variant="outline" size="sm" className="gap-1.5">
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Directory
            </Button>
          </Link>
          {!isNotFound && (
            <Button size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          )}
        </div>
      </div>
    );
  }

  const { institution: inst, acceptedExams, relatedInstitutions } = data;
  const officialHref = safeExternalUrl(inst.website);
  const saved = isSaved(inst.id);
  const hasEstablished = typeof inst.established === "number" && inst.established > 0;
  const yearsOld = hasEstablished ? Math.max(0, new Date().getFullYear() - inst.established) : 0;
  const locationLabel = [inst.city, inst.state].filter(Boolean).join(", ");
  const typeLabel = INSTITUTION_TYPE_LABELS[inst.type] ?? inst.type;

  return (
    <div className="min-h-screen bg-background">
      {/* Breadcrumb + Hero */}
      <section className="bg-primary text-primary-foreground border-b border-border">
        <div className="container mx-auto px-4 max-w-6xl py-8 md:py-12">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-primary-foreground/70 mb-6 flex-wrap">
            <Link href="/" className="hover:text-secondary transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <Link href="/colleges" className="hover:text-secondary transition-colors">Colleges</Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <Link href={`/colleges?type=${encodeURIComponent(inst.type)}`} className="hover:text-secondary transition-colors">
              {typeLabel}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <span className="text-primary-foreground font-medium truncate max-w-[260px]">
              {inst.shortName ?? inst.name}
            </span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-secondary text-secondary-foreground border-0 font-semibold text-xs">
                  {typeLabel}
                </Badge>
                {inst.naacGrade && (
                  <Badge variant="outline" className="border-emerald-400/50 bg-emerald-500/15 text-emerald-200 text-xs font-mono">
                    <Award className="w-3 h-3 mr-1" /> NAAC {inst.naacGrade}
                  </Badge>
                )}
                {inst.nirfRank && (
                  <Badge variant="outline" className="border-white/30 bg-white/10 text-white text-xs font-mono">
                    NIRF #{inst.nirfRank}
                  </Badge>
                )}
                {inst.ugcRecognized && (
                  <Badge variant="outline" className="border-white/25 bg-white/10 text-primary-foreground/90 text-xs">
                    <ShieldCheck className="w-3 h-3 mr-1" /> UGC Recognized
                  </Badge>
                )}
              </div>

              <h1 className="font-serif text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                {inst.name}
              </h1>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-primary-foreground/80">
                {locationLabel && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-secondary shrink-0" />
                    {locationLabel}
                  </span>
                )}
                {hasEstablished && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-secondary shrink-0" />
                    Established {inst.established}
                    {yearsOld > 0 && <span className="text-primary-foreground/60">({yearsOld} yrs)</span>}
                  </span>
                )}
                {inst.affiliation && (
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-secondary shrink-0" />
                    {inst.affiliation}
                  </span>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {officialHref && (
                <a
                  href={officialHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/90 font-semibold text-sm shadow-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>Official Website</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  toggleSave(inst.id);
                  toast({
                    title: saved ? "Removed from saved colleges" : "Saved to shortlist",
                    description: inst.shortName ?? inst.name,
                  });
                }}
                aria-pressed={saved}
                className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white gap-1.5"
              >
                {saved ? <BookmarkCheck className="w-4 h-4 text-secondary" /> : <Bookmark className="w-4 h-4" />}
                <span>{saved ? "Saved" : "Save"}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => void handleShare()}
                aria-label="Copy link to this college profile"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-300" /> : <Share2 className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="container mx-auto px-4 max-w-6xl py-10 space-y-10">
        {/* Overview + Quick Facts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-6 shadow-xs space-y-5">
            <div>
              <h2 className="font-serif text-xl font-bold text-foreground mb-2">About {inst.shortName ?? inst.name}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {inst.description || "Detailed description is not listed yet for this institution."}
              </p>
            </div>

            {inst.courses && inst.courses.length > 0 && (
              <div className="pt-4 border-t border-border">
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground mb-3 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-secondary" />
                  Courses &amp; Programmes Offered ({inst.courses.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {inst.courses.map((course) => (
                    <Link
                      key={course}
                      href={`/colleges?q=${encodeURIComponent(course)}`}
                      className="px-3 py-1.5 rounded-lg bg-muted border border-border text-xs font-medium text-foreground hover:border-primary/40 hover:text-primary transition-colors"
                    >
                      {course}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside className="bg-card border border-border rounded-2xl p-6 shadow-xs h-fit">
            <h2 className="font-serif text-lg font-bold text-foreground mb-4">Quick Facts</h2>
            <dl className="divide-y divide-border text-sm">
              <FactRow label="Category" value={typeLabel} />
              <FactRow label="Location" value={locationLabel || "Not listed"} />
              <FactRow label="Established" value={hasEstablished ? String(inst.established) : "Not listed"} />
              <FactRow label="Affiliation" value={inst.affiliation || "Not listed"} />
              <FactRow label="UGC Status" value={inst.ugcRecognized ? "Recognized" : "Not listed"} />
              <FactRow label="NAAC Grade" value={inst.naacGrade ?? "Not listed"} />
              <FactRow label="NIRF Rank" value={inst.nirfRank ? `#${inst.nirfRank}` : "Not listed"} />
              {inst.courses && inst.courses.length > 0 && (
                <FactRow label="Listed Courses" value={String(inst.courses.length)} />
              )}
            </dl>
          </aside>
        </div>

        {/* Accepted Entrance Exams */}
        <section aria-labelledby="accepted-exams-heading" className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 id="accepted-exams-heading" className="font-serif text-2xl font-bold text-foreground">
                Relevant Entrance Examinations
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Major national exams typically accepted by {typeLabel} institutions. Always verify exact cutoffs on the official portal.
              </p>
            </div>
            <Link href="/exams" className="text-xs font-semibold text-primary hover:underline underline-offset-2">
              Browse all exams →
            </Link>
          </div>

          {acceptedExams.length === 0 ? (
            <div className="p-6 rounded-2xl border border-dashed border-border bg-card text-sm text-muted-foreground">
              No centralized national exam is mapped to this institution category. Check the official website for admissions criteria.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {acceptedExams.map((exam) => {
                const examHref = safeExternalUrl(exam.officialWebsite);
                return (
                  <div
                    key={exam.id}
                    className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3 hover:border-primary/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">
                          {exam.level.toUpperCase()} · {exam.mode}
                        </span>
                        <h3 className="font-bold text-base text-foreground mt-2">{exam.shortName}</h3>
                        <p className="text-xs text-muted-foreground">{exam.name}</p>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-xs text-muted-foreground mt-auto pt-2 border-t border-border">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-secondary shrink-0" />
                        <span>Exam window: <strong className="text-foreground">{exam.examDate}</strong></span>
                      </div>
                      {exam.totalSeats && (
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-accent shrink-0" />
                          <span>Approx. seats: <strong className="text-foreground">{exam.totalSeats.toLocaleString("en-IN")}</strong></span>
                        </div>
                      )}
                    </div>
                    {examHref && (
                      <a
                        href={examHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline underline-offset-2 pt-1"
                      >
                        Official Exam Portal <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Related Institutions */}
        {relatedInstitutions.length > 0 && (
          <section aria-labelledby="related-heading" className="space-y-4">
            <h2 id="related-heading" className="font-serif text-2xl font-bold text-foreground">
              Similar &amp; Nearby Institutions
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedInstitutions.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/colleges/${encodeURIComponent(rel.id)}`}
                  className="bg-card border border-border rounded-2xl p-4 hover:border-primary/40 hover:shadow-sm transition-all flex flex-col gap-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${INSTITUTION_TYPE_COLORS[rel.type] ?? INSTITUTION_TYPE_COLORS.other}`}>
                      {INSTITUTION_TYPE_LABELS[rel.type] ?? rel.type}
                    </span>
                    {rel.nirfRank && (
                      <span className="text-[11px] font-mono font-semibold text-primary bg-primary/5 border border-primary/20 px-2 py-0.5 rounded-full">
                        NIRF #{rel.nirfRank}
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-2">
                    {rel.name}
                  </h3>
                  <span className="text-xs text-muted-foreground inline-flex items-center gap-1 mt-auto">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {rel.city}, {rel.state}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Verification Note */}
        <div className="p-4 rounded-xl bg-muted/50 border border-border text-xs text-muted-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <GraduationCap className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              Curated snapshot referencing Ministry of Education, UGC, NAAC, and NIRF records. Verify current fees, seat matrices, reservation quotas, and deadlines directly on the institution&apos;s official portal.
            </span>
          </div>
          <Link href="/colleges" className="font-semibold text-primary hover:underline underline-offset-2 shrink-0">
            ← Back to all colleges
          </Link>
        </div>
      </div>
    </div>
  );
}

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-2.5 flex items-start justify-between gap-3">
      <dt className="text-muted-foreground shrink-0">{label}</dt>
      <dd className="font-medium text-foreground text-right">{value}</dd>
    </div>
  );
}

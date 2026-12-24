import { useState } from "react";
import { useGetStatsSummary } from "@workspace/api-client-react";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  ArrowRight, BookOpen, Users, TrendingUp, TrendingDown, ShieldCheck, ExternalLink,
  School, GraduationCap, Search, BarChart3, Laptop, Landmark,
  FileText, Heart, Globe, Calendar, ChevronRight, Wifi, Utensils,
  AlertTriangle, Bus, CheckCircle2,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

const govPortals = [
  {
    icon: <Search className="w-5 h-5" />,
    name: "Know Your School",
    desc: "Search any government school by name, district, or pin code across India",
    url: "https://kys.udiseplus.gov.in",
    color: "text-primary bg-primary/10",
  },
  {
    icon: <BarChart3 className="w-5 h-5" />,
    name: "School Report Cards",
    desc: "NCERT's state-wise report cards with infrastructure and quality data",
    url: "https://schoolreportcards.in",
    color: "text-secondary bg-secondary/10",
  },
  {
    icon: <School className="w-5 h-5" />,
    name: "UDISE+ Data Portal",
    desc: "National unified district information system for education statistics",
    url: "https://udiseplus.gov.in",
    color: "text-accent bg-accent/10",
  },
  {
    icon: <GraduationCap className="w-5 h-5" />,
    name: "National Scholarship Portal",
    desc: "Apply for central and state government scholarships for students",
    url: "https://scholarships.gov.in",
    color: "text-primary bg-primary/10",
  },
  {
    icon: <Laptop className="w-5 h-5" />,
    name: "DIKSHA Platform",
    desc: "Free digital learning content for all NCERT grades and subjects",
    url: "https://diksha.gov.in",
    color: "text-secondary bg-secondary/10",
  },
  {
    icon: <Landmark className="w-5 h-5" />,
    name: "Samagra Shiksha Portal",
    desc: "India's integrated school education scheme — grants, data, and programs",
    url: "https://samagrashiksha.in",
    color: "text-accent bg-accent/10",
  },
];

const latestReports = [
  {
    title: "ASER 2024",
    subtitle: "Annual Status of Education Report",
    date: "January 2025",
    publisher: "Pratham Education Foundation",
    summary: "73.8% of Grade 5 children can now read Grade 2 text — strongest recovery since 2012. But government school children remain 12–15 pp behind private school peers in learning outcomes.",
    tag: "Learning Outcomes",
    tagColor: "bg-secondary/10 text-secondary",
    url: "https://asercentre.org/aser-2024/",
    highlight: "73.8% Grade 5 reading recovery",
  },
  {
    title: "UDISE+ 2024-25",
    subtitle: "Unified District Information System for Education",
    date: "August 2025",
    publisher: "Ministry of Education, India",
    summary: "63.5% of schools now have internet access, up from 53.9% in 2023-24. Primary-stage dropout is 0.3%, while upper-primary and secondary retention remain the larger equity challenges. 24.69 crore students are enrolled.",
    tag: "Infrastructure & Enrollment",
    tagColor: "bg-primary/10 text-primary",
    url: "https://udiseplus.gov.in",
    highlight: "63.5% schools with internet",
  },
  {
    title: "NEP 2020 Progress",
    subtitle: "5-Year Implementation Review",
    date: "August 2025",
    publisher: "Ministry of Education",
    summary: "The 2025 national review marked five years of NEP 2020 implementation, with PM SHRI schools, foundational learning, multilingual content, and assessment reform as major workstreams. The 6% GDP education-spending target remains unmet.",
    tag: "Policy Implementation",
    tagColor: "bg-accent/10 text-accent",
    url: "https://www.education.gov.in/nep2020",
    highlight: "Five years of NEP implementation",
  },
  {
    title: "World Bank India Report 2024",
    subtitle: "Education for Development: India Country Brief",
    date: "April 2024",
    publisher: "World Bank Group",
    summary: "India has achieved near-universal primary enrollment but faces a 'learning crisis' — 57% of Grade 8 students cannot perform basic division. Recommends accelerated investment in teacher training.",
    tag: "International Assessment",
    tagColor: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
    url: "https://www.worldbank.org/en/country/india/overview",
    highlight: "57% Grade 8 numeracy gap",
  },
  {
    title: "NFHS-5 Education Findings",
    subtitle: "National Family Health Survey 5",
    date: "2023",
    publisher: "Ministry of Health & Family Welfare",
    summary: "School attendance for girls aged 6–17 rose to 79.3% from 70.3% in NFHS-4. SC/ST dropout rates remain highest. Rural–urban education gap narrowed but persists across all levels.",
    tag: "Equity & Gender",
    tagColor: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
    url: "https://www.mohfw.gov.in/",
    highlight: "79.3% girls' attendance",
  },
  {
    title: "Budget 2026-27 Education Analysis",
    subtitle: "Union Budget Education Allocation Brief",
    date: "February 2026",
    publisher: "Ministry of Education / Ministry of Finance",
    summary: "The Ministry of Education allocation reached ₹1,39,289.48 crore for 2026–27, an 8.27% increase over the previous budget estimate. The package also proposes five university townships and one girls' hostel in every district.",
    tag: "Funding & Budget",
    tagColor: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    url: "https://www.indiabudget.gov.in",
    highlight: "₹1,39,289 crore education allocation",
  },
];

const featuredNgos = [
  {
    name: "Pratham Education Foundation",
    tagline: "Teaching at the Right Level — reaching 40 million children annually",
    focus: "Foundational literacy & numeracy",
    reach: "25+ states",
    donateUrl: "https://www.pratham.org/get-involved/donate/",
    learnUrl: "https://www.pratham.org",
    color: "border-secondary/40 hover:border-secondary",
    badge: "bg-secondary/10 text-secondary",
  },
  {
    name: "Educate Girls",
    tagline: "Community-led enrolment and retention of girls in rural India",
    focus: "Girls' education, Rajasthan / MP / UP",
    reach: "14,000+ villages",
    donateUrl: "https://www.educategirls.ngo/donate",
    learnUrl: "https://www.educategirls.ngo",
    color: "border-rose-300/60 hover:border-rose-400",
    badge: "bg-rose-100 text-rose-700",
  },
  {
    name: "Teach For India",
    tagline: "Placing top graduates as fellows in under-resourced government schools",
    focus: "Urban government schools",
    reach: "8 cities, 500+ fellows",
    donateUrl: "https://www.teachforindia.org/donate",
    learnUrl: "https://www.teachforindia.org",
    color: "border-accent/40 hover:border-accent",
    badge: "bg-accent/10 text-accent",
  },
  {
    name: "Nanhi Kali",
    tagline: "Sponsor a girl child's education — 5 lakh girls across 11 states",
    focus: "Girl child sponsorship",
    reach: "11 states, 500k+ girls",
    donateUrl: "https://www.nanhikali.org/sponsor-nanhikali-as-an-individual",
    learnUrl: "https://www.nanhikali.org",
    color: "border-violet-300/60 hover:border-violet-400",
    badge: "bg-violet-100 text-violet-700",
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.55, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  }),
};

export default function Home() {
  const { data: stats, isLoading } = useGetStatsSummary();
  const [activeCohortFilter, setActiveCohortFilter] = useState<"all" | "developing" | "tribal" | "priority">("all");

  const cohortData = {
    all: {
      st: { rate: "21.4%", gap: "+6.8%", progress: 71.3 },
      sc: { rate: "18.9%", gap: "+4.3%", progress: 63.0 },
      rural: { rate: "16.2%", gap: "+1.6%", progress: 54.0 },
      girls: { rate: "15.8%", gap: "+1.2%", progress: 52.6 },
      egi: "1.47",
      trend: "-0.18 Points (Closing)",
    },
    developing: {
      st: { rate: "24.2%", gap: "+9.6%", progress: 80.6 },
      sc: { rate: "21.1%", gap: "+6.5%", progress: 70.3 },
      rural: { rate: "18.8%", gap: "+4.2%", progress: 62.7 },
      girls: { rate: "19.4%", gap: "+4.8%", progress: 64.6 },
      egi: "1.62",
      trend: "-0.11 Points (Closing)",
    },
    tribal: {
      st: { rate: "26.8%", gap: "+12.2%", progress: 89.3 },
      sc: { rate: "20.4%", gap: "+5.8%", progress: 68.0 },
      rural: { rate: "19.5%", gap: "+4.9%", progress: 65.0 },
      girls: { rate: "22.3%", gap: "+7.7%", progress: 74.3 },
      egi: "1.74",
      trend: "-0.09 Points (Closing)",
    },
    priority: {
      st: { rate: "23.5%", gap: "+8.9%", progress: 78.3 },
      sc: { rate: "22.0%", gap: "+7.4%", progress: 73.3 },
      rural: { rate: "18.2%", gap: "+3.6%", progress: 60.7 },
      girls: { rate: "18.9%", gap: "+4.3%", progress: 63.0 },
      egi: "1.58",
      trend: "-0.14 Points (Closing)",
    },
  };

  const currentCohort = cohortData[activeCohortFilter];

  return (
    <div className="flex flex-col min-h-screen">
      {/* ── STITCH HERO SECTION ────────────────────────────────── */}
      <section className="relative w-full overflow-hidden bg-primary text-primary-foreground">
        {/* Subtle geometric Indian floral / chakra watermark pattern from Stitch */}
        <div className="absolute inset-0 pointer-events-none opacity-10 flex items-center justify-end -mr-24 -mt-24 select-none">
          <svg className="w-[720px] h-[720px] text-primary-foreground" fill="none" stroke="currentColor" viewBox="0 0 400 400">
            <circle cx="200" cy="200" r="180" strokeDasharray="4 6" strokeWidth="1.5" />
            <circle cx="200" cy="200" r="140" strokeWidth="1" />
            <circle cx="200" cy="200" r="100" strokeDasharray="2 4" strokeWidth="1.5" />
            <circle cx="200" cy="200" r="60" strokeWidth="1" />
            <g strokeWidth="1">
              <line x1="20" x2="380" y1="200" y2="200" />
              <line x1="200" x2="200" y1="20" y2="380" />
              <line x1="72.7" x2="327.3" y1="72.7" y2="327.3" />
              <line x1="72.7" x2="327.3" y1="327.3" y2="72.7" />
              <line x1="34" x2="366" y1="130" y2="270" />
              <line x1="34" x2="366" y1="270" y2="130" />
              <line x1="130" x2="270" y1="34" y2="366" />
              <line x1="270" x2="130" y1="34" y2="366" />
            </g>
            <path d="M 200,60 C 230,120 230,120 200,140 C 170,120 170,120 200,60 Z" fill="currentColor" fillOpacity="0.2" />
            <path d="M 200,340 C 230,280 230,280 200,260 C 170,280 170,280 200,340 Z" fill="currentColor" fillOpacity="0.2" />
            <path d="M 60,200 C 120,230 120,230 140,200 C 120,170 120,170 60,200 Z" fill="currentColor" fillOpacity="0.2" />
            <path d="M 340,200 C 280,230 280,230 260,200 C 280,170 280,170 340,200 Z" fill="currentColor" fillOpacity="0.2" />
          </svg>
        </div>

        {/* Hero Content Container */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 z-10">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-10">
            <div className="flex-1 max-w-3xl">
              {/* Eyebrow Pill */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary text-secondary-foreground shadow-sm mb-4">
                <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                <span className="font-mono text-xs tracking-wider uppercase font-semibold">
                  National Initiative for Educational Equity &amp; Inclusion
                </span>
              </div>

              {/* Main Hero Heading in Plus Jakarta Sans */}
              <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl text-primary-foreground tracking-tight font-bold mb-4 leading-[1.15]">
                Every child’s right to{" "}
                <span className="text-secondary underline decoration-secondary/50">learn</span>{" "}
                is India’s path to{" "}
                <span className="text-emerald-400">progress</span>.
              </h1>

              {/* Subtitle */}
              <p className="text-base sm:text-lg text-primary-foreground/80 max-w-2xl mb-8 leading-relaxed">
                Easy information on school facilities, student dropout rates, and government support for every community across India.
              </p>

              {/* Quick Action Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/overview">
                  <Button className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/90 font-semibold shadow-md cursor-pointer h-11 text-sm">
                    <FileText className="w-4 h-4" />
                    <span>Explore National Data</span>
                  </Button>
                </Link>

                <Link href="/state-map">
                  <Button variant="outline" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white border-white/20 font-semibold shadow-sm cursor-pointer h-11 text-sm">
                    <ArrowRight className="w-4 h-4 text-secondary" />
                    <span>Compare States &amp; Regions</span>
                  </Button>
                </Link>

                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 text-white font-mono text-xs backdrop-blur-md border border-white/10">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-white/70">Source:</span>
                  <span className="font-semibold text-white">All India | UDISE+ &amp; AISHE 2024-25</span>
                </div>
              </div>
            </div>

            {/* Quick Summary Ribbon Emblem Badge */}
            <div className="hidden xl:flex flex-col items-center justify-center p-6 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 shadow-xl text-center max-w-xs w-full">
              <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center mb-3 text-secondary-foreground shadow-md">
                <School className="w-7 h-7" />
              </div>
              <span className="font-serif text-lg font-bold text-white">UDISE+ 2024</span>
              <span className="text-xs text-white/80 mt-1 leading-snug">
                Records for 14.8 Lakh Schools &amp; 26.5 Crore Students
              </span>
              <div className="mt-4 w-full py-2 px-3 rounded-lg bg-white/15 flex items-center justify-between text-white text-xs">
                <span className="text-white/80">NEP 2020 Target</span>
                <span className="font-bold text-secondary">100% GER by 2030</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STITCH KEY SCHOOL FACTS (4-Column Grid) ─────────────── */}
      <section className="py-12 md:py-16 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl md:text-3xl font-bold text-foreground">
                Key School Facts Across India
              </h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                Official verified numbers from the Ministry of Education &amp; UDISE+ 2024-25
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground bg-muted px-3 py-1 rounded-full font-mono self-start sm:self-auto border border-border">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary" /> Updated Q3 FY 2024-25
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Card 1: Primary GER */}
            <div className="flex flex-col justify-between p-5 rounded-xl bg-card border border-border shadow-xs hover:shadow-md transition-shadow">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">
                    Primary School Enrollment (Classes 1–5)
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 text-xs font-bold font-mono">
                    <TrendingUp className="w-3 h-3" /> +1.8% YoY
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="font-serif text-4xl font-bold text-foreground tracking-tight tabular-nums">
                    92.4%
                  </span>
                  <span className="text-xs text-muted-foreground">overall</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2 mb-2 overflow-hidden">
                  <div className="bg-secondary h-2 rounded-full transition-all duration-700" style={{ width: "92.4%" }} />
                </div>
              </div>
              <div className="pt-2 text-muted-foreground text-xs border-t border-border/50">
                <span className="font-semibold text-foreground">Gender Parity Index: 1.02</span>
                <p className="text-muted-foreground mt-0.5 text-[11px]">
                  Percentage of eligible children enrolled in primary education
                </p>
              </div>
            </div>

            {/* Card 2: Secondary Dropout Rate */}
            <div className="flex flex-col justify-between p-5 rounded-xl bg-card border border-border shadow-xs hover:shadow-md transition-shadow">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">
                    High School Dropout Rate (Classes 9–10)
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 text-xs font-bold font-mono">
                    <TrendingDown className="w-3 h-3" /> -2.1% YoY
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="font-serif text-4xl font-bold text-secondary tracking-tight tabular-nums">
                    14.6%
                  </span>
                  <span className="text-xs text-muted-foreground">Classes 9-10</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2 mb-2 overflow-hidden">
                  <div className="bg-secondary h-2 rounded-full transition-all duration-700" style={{ width: "14.6%" }} />
                </div>
              </div>
              <div className="pt-2 text-muted-foreground text-xs border-t border-border/50">
                <span className="font-semibold text-destructive">Key Challenge:</span>
                <p className="text-muted-foreground mt-0.5 text-[11px]">
                  The largest dropout spike occurs during transition from Class 8 to Class 9.
                </p>
              </div>
            </div>

            {/* Card 3: Schools with Internet */}
            <div className="flex flex-col justify-between p-5 rounded-xl bg-card border border-border shadow-xs hover:shadow-md transition-shadow">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">
                    Schools with Internet &amp; Computers
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold font-mono">
                    <Wifi className="w-3 h-3" /> +8.4% YoY
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="font-serif text-4xl font-bold text-foreground tracking-tight tabular-nums">
                    63.5%
                  </span>
                  <span className="text-xs text-muted-foreground">working labs</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2 mb-2 overflow-hidden">
                  <div className="bg-primary h-2 rounded-full transition-all duration-700" style={{ width: "63.5%" }} />
                </div>
              </div>
              <div className="pt-2 text-muted-foreground text-xs border-t border-border/50">
                <div className="flex justify-between font-semibold text-foreground text-[11px]">
                  <span>Rural: 49.2%</span>
                  <span>Urban: 88.6%</span>
                </div>
                <p className="text-muted-foreground mt-0.5 text-[11px]">
                  39.4% rural–urban digital equity gap persists
                </p>
              </div>
            </div>

            {/* Card 4: Free School Meals */}
            <div className="flex flex-col justify-between p-5 rounded-xl bg-card border border-border shadow-xs hover:shadow-md transition-shadow">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">
                    Free School Meals (PM POSHAN)
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 text-xs font-bold font-mono">
                    <Utensils className="w-3 h-3" /> +3.2%
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="font-serif text-4xl font-bold text-foreground tracking-tight tabular-nums">
                    84.1%
                  </span>
                  <span className="text-xs text-muted-foreground">coverage</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2 mb-2 overflow-hidden">
                  <div className="bg-secondary h-2 rounded-full transition-all duration-700" style={{ width: "84.1%" }} />
                </div>
              </div>
              <div className="pt-2 text-muted-foreground text-xs border-t border-border/50">
                <span className="font-semibold text-foreground">11.8 Crore Students Fed Daily</span>
                <p className="text-muted-foreground mt-0.5 text-[11px]">
                  Enabled across 11.20 Lakh government &amp; aided schools
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STITCH DEMOGRAPHIC DROPOUT DISPARITY BREAKDOWN ──────── */}
      <section className="py-12 md:py-16 bg-muted/30 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-mono text-xs mb-2 font-semibold">
                <BarChart3 className="w-3.5 h-3.5 text-secondary" />
                <span>UDISE+ &amp; ASER Integrated Longitudinal Matrix</span>
              </div>
              <h2 className="font-serif text-2xl md:text-3xl font-bold text-foreground tracking-tight">
                School Dropout Rates by Student Group
              </h2>
              <p className="text-sm text-muted-foreground max-w-2xl mt-1">
                Comparing secondary dropout rates in Classes 9–10 across vulnerable cohorts to prioritize intervention delivery.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-background rounded-xl border border-border overflow-x-auto self-start lg:self-center">
              <button
                type="button"
                onClick={() => setActiveCohortFilter("all")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  activeCohortFilter === "all"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All India
              </button>
              <button
                type="button"
                onClick={() => setActiveCohortFilter("developing")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  activeCohortFilter === "developing"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Developing Districts
              </button>
              <button
                type="button"
                onClick={() => setActiveCohortFilter("tribal")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  activeCohortFilter === "tribal"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Tribal Areas
              </button>
              <button
                type="button"
                onClick={() => setActiveCohortFilter("priority")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  activeCohortFilter === "priority"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Priority Districts
              </button>
            </div>
          </div>

          {/* Comparative Layout Grid: Left Breakdown Bars, Right Insight Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Breakdown Chart Area (8 cols) */}
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-card border border-border text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-0.5 bg-primary" />
                  <span>National Secondary Baseline: <strong className="text-foreground">14.6%</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                  <span>High Criticality Threshold: &gt;18.0%</span>
                </div>
              </div>

              {/* Row 1: ST */}
              <div className="p-4 rounded-xl bg-card border border-border shadow-xs hover:border-primary/40 transition">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-foreground">Tribal Communities (ST)</span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 text-[10px] font-bold font-mono">
                      Highest Disparity
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-lg font-bold text-secondary tabular-nums">
                      {currentCohort.st.rate}
                    </span>
                    <span className="text-xs text-destructive font-semibold font-mono">
                      ({currentCohort.st.gap} vs Nat'l Avg)
                    </span>
                  </div>
                </div>
                <div className="relative w-full bg-muted rounded-full h-3 overflow-hidden mb-2">
                  <div className="absolute top-0 bottom-0 left-[48.6%] w-0.5 bg-primary z-10" title="National Average 14.6%" />
                  <div
                    className="bg-secondary h-full rounded-full transition-all duration-500"
                    style={{ width: `${currentCohort.st.progress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-secondary shrink-0" />
                  <span><strong>Main Drivers:</strong> Language barriers, seasonal agrarian migration, and high school distance (&gt;5km).</span>
                </p>
              </div>

              {/* Row 2: SC */}
              <div className="p-4 rounded-xl bg-card border border-border shadow-xs hover:border-primary/40 transition">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-foreground">Scheduled Castes (SC)</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-bold font-mono">
                      Priority Focus
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-lg font-bold text-secondary tabular-nums">
                      {currentCohort.sc.rate}
                    </span>
                    <span className="text-xs text-destructive font-semibold font-mono">
                      ({currentCohort.sc.gap} vs Nat'l Avg)
                    </span>
                  </div>
                </div>
                <div className="relative w-full bg-muted rounded-full h-3 overflow-hidden mb-2">
                  <div className="absolute top-0 bottom-0 left-[48.6%] w-0.5 bg-primary z-10" />
                  <div
                    className="bg-secondary/80 h-full rounded-full transition-all duration-500"
                    style={{ width: `${currentCohort.sc.progress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-secondary shrink-0" />
                  <span><strong>Main Drivers:</strong> Economic pressure to contribute to household income and secondary fee burdens.</span>
                </p>
              </div>

              {/* Row 3: Rural Habitats */}
              <div className="p-4 rounded-xl bg-card border border-border shadow-xs hover:border-primary/40 transition">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-foreground">Rural Habitats &amp; Villages</span>
                    <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[10px] font-semibold">
                      Widespread
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-lg font-bold text-foreground tabular-nums">
                      {currentCohort.rural.rate}
                    </span>
                    <span className="text-xs text-muted-foreground font-semibold font-mono">
                      ({currentCohort.rural.gap} vs Nat'l Avg)
                    </span>
                  </div>
                </div>
                <div className="relative w-full bg-muted rounded-full h-3 overflow-hidden mb-2">
                  <div className="absolute top-0 bottom-0 left-[48.6%] w-0.5 bg-primary z-10" />
                  <div
                    className="bg-primary/70 h-full rounded-full transition-all duration-500"
                    style={{ width: `${currentCohort.rural.progress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Bus className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span><strong>Main Drivers:</strong> Lack of regular public transit routes and seasonal harvesting commitments.</span>
                </p>
              </div>

              {/* Row 4: Girls */}
              <div className="p-4 rounded-xl bg-card border border-border shadow-xs hover:border-primary/40 transition">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-foreground">Adolescent Girls (Classes 9–10)</span>
                    <span className="px-2 py-0.5 rounded-full bg-secondary/15 text-secondary text-[10px] font-bold font-mono">
                      Rural Spike: 23.1%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-lg font-bold text-foreground tabular-nums">
                      {currentCohort.girls.rate}
                    </span>
                    <span className="text-xs text-muted-foreground font-semibold font-mono">
                      ({currentCohort.girls.gap} vs Nat'l Avg)
                    </span>
                  </div>
                </div>
                <div className="relative w-full bg-muted rounded-full h-3 overflow-hidden mb-2">
                  <div className="absolute top-0 bottom-0 left-[48.6%] w-0.5 bg-primary z-10" />
                  <div
                    className="bg-secondary h-full rounded-full transition-all duration-500"
                    style={{ width: `${currentCohort.girls.progress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-secondary shrink-0" />
                  <span><strong>Main Drivers:</strong> Deficits in separate sanitized toilet facilities, travel safety, and domestic caretaking duties.</span>
                </p>
              </div>
            </div>

            {/* Analytical Insight Callout Box (4 cols) */}
            <div className="lg:col-span-4 flex flex-col justify-between p-6 rounded-2xl bg-card border border-border shadow-sm h-full">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] uppercase font-bold tracking-wider text-muted-foreground">
                    Analytical Metric
                  </span>
                  <Badge variant="outline" className="text-[10px] font-bold font-mono">
                    NITI Aayog
                  </Badge>
                </div>
                <h3 className="font-serif text-xl font-bold text-foreground mb-1">
                  Opportunity Gap Index
                </h3>
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="font-serif text-5xl font-bold text-primary tracking-tight tabular-nums">
                    {currentCohort.egi}
                  </span>
                  <span className="text-xs text-muted-foreground">ST/SC to General Ratio</span>
                </div>
                <div className="w-full bg-muted p-3 rounded-lg mb-4 border border-border">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>3-Year Longitudinal Trend</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                      {currentCohort.trend}
                    </span>
                  </div>
                  <svg className="w-full h-10 text-secondary" fill="none" viewBox="0 0 200 40">
                    <path d="M 0 32 Q 50 28, 100 22 T 200 10" stroke="currentColor" strokeLinecap="round" strokeWidth="2.5" />
                    <circle className="fill-secondary" cx="200" cy="10" r="3.5" />
                    <circle className="fill-primary" cx="100" cy="22" r="2.5" />
                    <circle className="fill-muted-foreground" cx="0" cy="32" r="2.5" />
                  </svg>
                </div>
                <div className="space-y-2 text-xs text-muted-foreground leading-relaxed">
                  <p>
                    <strong className="text-foreground">Policy finding:</strong> Targeted scholarship disbursement, bicycle provision, and Kasturba Gandhi Balika Vidyalayas (KGBV) have enabled a <strong className="text-foreground">4.2%</strong> net retention gain among adolescent girls.
                  </p>
                </div>
              </div>
              <div className="pt-6 mt-4 border-t border-border">
                <Link href="/barriers">
                  <Button className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer text-xs">
                    <span>Explore Root Equity Barriers</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STITCH DIAGNOSTIC MATRIX: CHALLENGES & INTERVENTIONS ── */}
      <section className="py-12 md:py-16 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-secondary" />
                <span className="text-xs uppercase font-bold tracking-wider text-secondary">
                  Diagnostic Matrix
                </span>
              </div>
              <h2 className="font-serif text-2xl md:text-3xl font-bold text-foreground">
                Challenges Faced by Students &amp; How Government Helps
              </h2>
              <p className="text-sm text-muted-foreground">
                Grassroots equity barriers mapped directly to verified central and state policy schemes
              </p>
            </div>
            <Link href="/interventions" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline self-start sm:self-auto">
              View All 10 Interventions <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Barrier Card 1 */}
            <div className="flex flex-col justify-between p-5 rounded-xl bg-card border border-border shadow-xs hover:shadow-md transition">
              <div>
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-3">
                  <Bus className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-base font-bold text-foreground mb-1">
                  Distance &amp; Safe Travel
                </h3>
                <div className="p-2 rounded bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 mb-2.5 text-xs font-semibold font-mono">
                  28% of villages lack high schools within 5 km
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Hazardous or costly daily commutes prevent students from continuing school after Class 8.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-border">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                  Verified Intervention
                </span>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <CheckCircle2 className="w-3.5 h-3.5 text-secondary shrink-0" />
                  <span>Free Bicycles &amp; Transport Vouchers</span>
                </div>
              </div>
            </div>

            {/* Barrier Card 2 */}
            <div className="flex flex-col justify-between p-5 rounded-xl bg-card border border-border shadow-xs hover:shadow-md transition">
              <div>
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-3">
                  <Wifi className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-base font-bold text-foreground mb-1">
                  Computers &amp; Internet
                </h3>
                <div className="p-2 rounded bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 mb-2.5 text-xs font-semibold font-mono">
                  Only 37% of tribal schools have computer labs
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Students lack access to digital textbooks, STEM laboratories, and interactive learning media.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-border">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                  Verified Intervention
                </span>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <CheckCircle2 className="w-3.5 h-3.5 text-secondary shrink-0" />
                  <span>PM e-VIDYA &amp; BharatNet Fiber</span>
                </div>
              </div>
            </div>

            {/* Barrier Card 3 */}
            <div className="flex flex-col justify-between p-5 rounded-xl bg-card border border-border shadow-xs hover:shadow-md transition">
              <div>
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-3">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-base font-bold text-foreground mb-1">
                  Family Financial Hardship
                </h3>
                <div className="p-2 rounded bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 mb-2.5 text-xs font-semibold font-mono">
                  62% dropouts cite need to support household
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Acute economic distress forces secondary students into unorganized daily-wage labor.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-border">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                  Verified Intervention
                </span>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <CheckCircle2 className="w-3.5 h-3.5 text-secondary shrink-0" />
                  <span>Direct Scholarships &amp; Uniform Grants</span>
                </div>
              </div>
            </div>

            {/* Barrier Card 4 */}
            <div className="flex flex-col justify-between p-5 rounded-xl bg-card border border-border shadow-xs hover:shadow-md transition">
              <div>
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-3">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-base font-bold text-foreground mb-1">
                  Girls' Sanitation &amp; Safety
                </h3>
                <div className="p-2 rounded bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 mb-2.5 text-xs font-semibold font-mono">
                  14.2% schools lack dedicated girls' toilets
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Inadequate sanitation amenities and menstrual hygiene deficits drive female absenteeism.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-border">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                  Verified Intervention
                </span>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <CheckCircle2 className="w-3.5 h-3.5 text-secondary shrink-0" />
                  <span>Swachh Vidyalaya &amp; Jal Jeevan Mission</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── LATEST REPORTS & EVIDENCE ─────────────────────────── */}
      <section className="py-12 md:py-16 bg-muted/20 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-secondary mb-1 block">Research &amp; Reports</span>
              <h2 className="text-2xl md:text-3xl font-serif font-bold text-foreground">Latest Policy Publications</h2>
              <p className="text-muted-foreground mt-1 max-w-xl text-sm">
                Empirical publications from ASER, UDISE+, World Bank, and the Ministry of Education.
              </p>
            </div>
            <Link href="/research" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline underline-offset-2 shrink-0">
              Explore open research archive (18 papers) <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {latestReports.map((r, i) => (
              <motion.a
                key={r.title}
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                custom={i}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-40px" }}
                variants={fadeUp}
                className="group flex flex-col p-5 rounded-xl bg-card border border-border hover:border-primary/40 hover:shadow-md transition-all card-lift"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className={`text-xs font-semibold px-2.5 py-1 rounded-full ${r.tagColor}`}>{r.tag}</div>
                  <ExternalLink className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-0.5" />
                </div>
                <h3 className="font-bold text-foreground text-base group-hover:text-primary transition-colors">{r.title}</h3>
                <p className="text-xs text-muted-foreground mb-2">{r.subtitle}</p>
                <p className="text-sm text-muted-foreground leading-relaxed flex-1 line-clamp-3">{r.summary}</p>
                <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="w-3.5 h-3.5" />
                    {r.date}
                  </div>
                  <div className="text-xs font-semibold text-secondary bg-secondary/10 px-2.5 py-0.5 rounded-full">
                    {r.highlight}
                  </div>
                </div>
              </motion.a>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURED CIVIL SOCIETY NGOS ───────────────────────── */}
      <section className="py-12 md:py-16 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-secondary mb-1 block">Civil Society</span>
              <h2 className="text-2xl md:text-3xl font-serif font-bold text-foreground">Featured Education NGOs</h2>
              <p className="text-muted-foreground mt-1 max-w-xl text-sm">
                High-impact non-profit organizations delivering interventions at the grassroots level.
              </p>
            </div>
            <Link href="/get-involved" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline underline-offset-2 shrink-0">
              Full NGO directory <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {featuredNgos.map((ngo, i) => (
              <motion.div
                key={ngo.name}
                custom={i}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-40px" }}
                variants={fadeUp}
                className={`p-6 rounded-2xl bg-card border transition-all card-lift ${ngo.color}`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h3 className="font-bold text-foreground text-base">{ngo.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{ngo.tagline}</p>
                  </div>
                  <Badge className={`shrink-0 text-xs ${ngo.badge} border-0`}>{ngo.reach}</Badge>
                </div>
                <p className="text-xs text-muted-foreground mb-4 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" /> {ngo.focus}
                </p>
                <div className="flex gap-2">
                  <a
                    href={ngo.donateUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-center text-sm font-semibold py-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/90 transition-colors"
                  >
                    Donate
                  </a>
                  <a
                    href={ngo.learnUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-center text-sm font-medium py-2 rounded-lg border border-border hover:bg-muted transition-colors text-foreground"
                  >
                    Learn More
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── OFFICIAL GOVERNMENT PORTALS ───────────────────────── */}
      <section className="py-12 md:py-16 bg-muted/20 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-secondary mb-1 block">Official Resources</span>
              <h2 className="text-2xl md:text-3xl font-serif font-bold text-foreground">Government Education Portals</h2>
              <p className="text-muted-foreground mt-1 max-w-xl text-sm">
                Direct portals for national infrastructure, scholarships, and digital classrooms maintained by the Ministry of Education.
              </p>
            </div>
            <a
              href="https://www.education.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline underline-offset-2 shrink-0"
            >
              Ministry of Education <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {govPortals.map((portal, i) => (
              <motion.a
                key={portal.name}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                custom={i}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-40px" }}
                variants={fadeUp}
                className="group flex items-start gap-4 p-5 rounded-xl bg-card border border-border hover:border-primary/40 hover:shadow-md transition-all card-lift"
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${portal.color}`}>
                  {portal.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-foreground text-sm group-hover:text-primary transition-colors">{portal.name}</h3>
                    <ExternalLink className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{portal.desc}</p>
                </div>
              </motion.a>
            ))}
          </div>
        </div>
      </section>

      {/* ── NAVIGATE THE RESEARCH FRAMEWORK ───────────────────── */}
      <section className="py-12 md:py-16 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-secondary mb-1 block">Deep Dive</span>
            <h2 className="text-2xl md:text-3xl font-serif font-bold text-foreground mb-2">Explore the Research Modules</h2>
            <p className="text-muted-foreground max-w-xl mx-auto text-sm">
              Navigate our research framework — from root causes of inequality to evidence-backed solutions and state-level policy scorecards.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6">
            {[
              {
                href: "/barriers",
                icon: <ShieldCheck className="w-6 h-6" />,
                iconBg: "bg-destructive/10 text-destructive",
                title: "Identify Barriers",
                desc: "14 evidence-based barriers spanning economic, social, geographic, infrastructure, and policy dimensions.",
                badge: "14 barriers",
              },
              {
                href: "/interventions",
                icon: <TrendingUp className="w-6 h-6" />,
                iconBg: "bg-accent/10 text-accent",
                title: "Evidence-Based Interventions",
                desc: "Rigorously evaluated models across foundational literacy, vocational skills, and retention programs.",
                badge: "10 interventions",
              },
              {
                href: "/case-studies",
                icon: <BookOpen className="w-6 h-6" />,
                iconBg: "bg-primary/10 text-primary",
                title: "Field Case Studies",
                desc: "Grassroots success stories from across Indian states detailing implementation models and per-student costs.",
                badge: "10 case studies",
              },
              {
                href: "/policy",
                icon: <Users className="w-6 h-6" />,
                iconBg: "bg-secondary/20 text-secondary",
                title: "Policy Roadmap",
                desc: "Six major policy reforms and a phased implementation plan aligned with SDG-4 and NEP 2020 benchmarks.",
                badge: "6 reforms",
              },
              {
                href: "/funding",
                icon: <FileText className="w-6 h-6" />,
                iconBg: "bg-accent/10 text-accent",
                title: "Funding Mechanisms",
                desc: "Government schemes, CSR mandates, development impact bonds, and international funding allocations.",
                badge: "6 mechanisms",
              },
              {
                href: "/get-involved",
                icon: <Heart className="w-6 h-6" />,
                iconBg: "bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300",
                title: "Donate & Get Involved",
                desc: "Direct donation links to 12 verified NGOs, volunteer opportunities, and civic advocacy programs.",
                badge: "12 NGOs",
              },
            ].map((card, i) => (
              <motion.div
                key={card.href}
                custom={i}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-40px" }}
                variants={fadeUp}
              >
                <Link href={card.href}>
                  <div className="group p-6 rounded-2xl bg-card border border-border hover:border-primary/50 hover:shadow-md transition-all cursor-pointer h-full card-lift">
                    <div className="flex items-start gap-4 mb-3">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform ${card.iconBg}`}>
                        {card.icon}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors">{card.title}</h3>
                          <ArrowRight className="w-4 h-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-primary shrink-0" />
                        </div>
                        <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-md">{card.badge}</span>
                      </div>
                    </div>
                    <p className="text-muted-foreground text-xs leading-relaxed">{card.desc}</p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

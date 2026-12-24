import { Router, type IRouter, type Request, type Response } from "express";

export interface ResearchPaper {
  id: string;
  category: "foundational_learning" | "caste_equity" | "gender_retention" | "policy_rte" | "nutrition_welfare" | "digital_equity";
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

export const researchPapers: ResearchPaper[] = [
  {
    id: "W2528774751",
    category: "foundational_learning",
    categoryLabel: "Foundational Learning & TaRL",
    title: "Mainstreaming an Effective Intervention: Evidence from Randomized Evaluations of “Teaching at the Right Level” in India",
    authors: "Abhijit Banerjee, Rukmini Banerji, James Berry, Esther Duflo, Harini Kannan, Shobhini Mukerji, Marc Shotland, Michael Walton",
    journal: "National Bureau of Economic Research (NBER) / Journal of Development Economics",
    year: 2016,
    doi: "https://doi.org/10.3386/w22746",
    oaUrl: "https://doi.org/10.3386/w22746",
    citations: 283,
    isOpenAccess: true,
    abstract: "Presents randomized controlled trials across Haryana and Bihar evaluating Pratham's 'Teaching at the Right Level' (TaRL) model. When regular government teachers implemented grouped learning during dedicated instructional hours, primary students achieved statistically significant gains in foundational reading and arithmetic.",
    keyFindings: [
      "Dedicated one-hour daily grouped instruction produced 0.15σ to 0.22σ improvements in reading comprehension.",
      "Reorganizing instruction by proficiency level rather than age or grade effectively addressed heterogeneous classroom distribution.",
      "Government teacher-led implementation achieved sustainability when supported by dedicated block-level mentors."
    ],
    methodology: "Multi-state randomized controlled trial (RCT) spanning 400+ government elementary schools."
  },
  {
    id: "W2967256444",
    category: "foundational_learning",
    categoryLabel: "Foundational Learning & TaRL",
    title: "Improving reading and arithmetic outcomes at scale: Teaching at the Right Level (TaRL), Pratham’s approach to teaching and learning",
    authors: "Samyukta Lakhsman",
    journal: "Revue internationale d’éducation de Sèvres",
    year: 2019,
    doi: "https://doi.org/10.4000/ries.7470",
    oaUrl: "https://doi.org/10.4000/ries.7470",
    citations: 43,
    isOpenAccess: true,
    abstract: "Documents the institutional scale-up of TaRL pedagogical methodology across state education systems in India, showing how formative continuous assessment tools enable teachers to target foundational literacy deficits before children advance to upper grades.",
    keyFindings: [
      "Simple 1-on-1 assessment cards allow teachers to assess baseline reading within 2 minutes per child.",
      "Children who were non-readers achieved word-level fluency within 30 to 50 days of targeted camp sessions.",
      "Demonstrates high cost-effectiveness for state-level budget integration."
    ],
    methodology: "Systematic program review and longitudinal student assessment data across 25+ Indian states."
  },
  {
    id: "W4413254951",
    category: "foundational_learning",
    categoryLabel: "Foundational Learning & TaRL",
    title: "Teaching at the Right Level: Approaches and Implementations to Improve Secondary School Student Learning Outcomes",
    authors: "Khulaifiyah Khulaifiyah, Arimuliani Ahmad, Muhammad Iqbal",
    journal: "Journal of English Language and Education",
    year: 2025,
    doi: "https://doi.org/10.31004/jele.v10i3.788",
    oaUrl: "https://doi.org/10.31004/jele.v10i3.788",
    citations: 1,
    isOpenAccess: true,
    abstract: "Examines the application of differentiated instructional techniques in post-primary contexts, evaluating remedial pedagogical frameworks for secondary school learners who entered with significant language and literacy gaps.",
    keyFindings: [
      "Secondary school remediation requires structured tiered content modules to prevent adolescent disengagement.",
      "Blended diagnostic testing reduced secondary failure rates in standardized examinations."
    ],
    methodology: "Classroom empirical evaluation with pre- and post-intervention assessment metrics."
  },
  {
    id: "W3202145518",
    category: "caste_equity",
    categoryLabel: "Caste & Social Equity",
    title: "Explaining caste-based digital divide in India",
    authors: "R. Vaidehi, A. Bheemeshwar Reddy, Sudatta Banerjee",
    journal: "Telematics and Informatics",
    year: 2021,
    doi: "https://doi.org/10.1016/j.tele.2021.101719",
    oaUrl: "https://doi.org/10.1016/j.tele.2021.101719",
    citations: 124,
    isOpenAccess: true,
    abstract: "Decomposes the determinants of digital access disparities between Scheduled Caste/Scheduled Tribe households and non-marginalized peers using national household surveys. Highlights structural constraints in smartphone ownership, broadband penetration, and online learning continuity.",
    keyFindings: [
      "Over 65% of the caste digital gap is explained by household wealth and parental educational attainment differentials.",
      "Access to electricity and digital hardware remains acutely uneven in tribal belts of eastern and central India.",
      "Recommends free device distribution and zero-rated educational data access for disadvantaged students."
    ],
    methodology: "Oaxaca-Blinder decomposition using national sample survey (NSS) household data."
  },
  {
    id: "W1986319403",
    category: "caste_equity",
    categoryLabel: "Caste & Social Equity",
    title: "Gender inequality in education and employment in the scheduled castes and tribes of India",
    authors: "Dana S. Dunn",
    journal: "Population Research and Policy Review",
    year: 1993,
    doi: "https://doi.org/10.1007/bf01074509",
    oaUrl: "https://doi.org/10.1007/bf01074509",
    citations: 64,
    isOpenAccess: true,
    abstract: "Groundbreaking longitudinal analysis examining the dual marginalization of Dalit and Adivasi women in Indian education. Explores historical disparities in school enrollment, post-matric scholarship uptake, and occupational mobility.",
    keyFindings: [
      "Intersection of caste and gender produces compounded disadvantage, with tribal female literacy lagging by over 30 percentage points.",
      "Residential school mandates and direct financial incentives significantly altered parent investment decisions."
    ],
    methodology: "Demographic survey analysis and historical cohort comparisons."
  },
  {
    id: "W3153913706",
    category: "caste_equity",
    categoryLabel: "Caste & Social Equity",
    title: "Caste and Reservation in India: Empirical Trends in Access to Higher Education",
    authors: "Soma Mandal",
    journal: "International Journal of English Literature and Social Sciences",
    year: 2021,
    doi: "https://doi.org/10.22161/ijels.62.38",
    oaUrl: "https://doi.org/10.22161/ijels.62.38",
    citations: 4,
    isOpenAccess: true,
    abstract: "Analyzes the impact of affirmative action reservations in central universities, IITs, and medical institutions on social mobility for first-generation Scheduled Caste and Scheduled Tribe college students.",
    keyFindings: [
      "Affirmative action has increased SC/ST representation in tertiary institutions from 9% to over 22% over two decades.",
      "Post-admission psychosocial support and English bridge courses are critical to reducing undergraduate dropouts."
    ],
    methodology: "Policy evaluation utilizing AISHE university enrollment data sets."
  },
  {
    id: "W2890096301",
    category: "gender_retention",
    categoryLabel: "Gender Parity & Retention",
    title: "Education, poverty and “purity” in the context of adolescent girls’ secondary school retention and dropout: A qualitative study from Karnataka",
    authors: "Satyanarayana Ramanaik, Martine Collumbien, Ravi Prakash, Parinita Bhattacharjee, Raghavendra Thalinja, B. M. Ramesh, Lori Heise, Charlotte Watts",
    journal: "PLoS ONE",
    year: 2018,
    doi: "https://doi.org/10.1371/journal.pone.0202470",
    oaUrl: "https://doi.org/10.1371/journal.pone.0202470",
    citations: 68,
    isOpenAccess: true,
    abstract: "Explores the sociocultural norms governing adolescent girls’ secondary schooling in rural Karnataka. Unpacks how puberty, fears of sexual safety during daily travel, early marriage expectations, and household domestic duties force early withdrawal from high school.",
    keyFindings: [
      "Commute distances exceeding 3 km without reliable public transit are a primary trigger for parental withdrawal of adolescent girls.",
      "Dedicated school sanitation with running water directly correlates with regular attendance during menstruation.",
      "Community elder mobilization and bicycle schemes substantially reduce dropout risk at Grade 8."
    ],
    methodology: "Qualitative in-depth interviews and focus group discussions across 14 rural village clusters."
  },
  {
    id: "W4396648802",
    category: "gender_retention",
    categoryLabel: "Gender Parity & Retention",
    title: "Understanding the Dropout Crisis: Girls’ Education in India and The Impact of Girls’ Dropout on Education in India",
    authors: "Seema Yadav",
    journal: "Learning Community: International Journal of Educational and Social Development",
    year: 2023,
    doi: "https://doi.org/10.30954/2231-458x.01.2023.3",
    oaUrl: "https://doi.org/10.30954/2231-458x.01.2023.3",
    citations: 5,
    isOpenAccess: true,
    abstract: "Comprehensive assessment of secondary educational leakage points for female students across Northern Indian states, synthesizing NFHS-5 and UDISE+ empirical registries.",
    keyFindings: [
      "Upper-primary to secondary transition shows an 11% dropout spike among girls from agrarian households.",
      "Direct conditional cash transfers for senior secondary completion reduce early child marriage by 24%."
    ],
    methodology: "Empirical registry analysis and comparative state performance metrics."
  },
  {
    id: "W7160991397",
    category: "gender_retention",
    categoryLabel: "Gender Parity & Retention",
    title: "Impact of School Infrastructure & Digital Facilities on the Dropout Rate in Secondary Schools in India",
    authors: "Jangyash Kumar Rout, A. Senthil Kumar",
    journal: "International Journal of Versatile Research and Analysis",
    year: 2026,
    doi: "https://doi.org/10.56975/ijvra.v4i5.706060",
    oaUrl: "https://doi.org/10.56975/ijvra.v4i5.706060",
    citations: 0,
    isOpenAccess: true,
    abstract: "Recent empirical study utilizing state-level educational telemetry to model the relationship between physical facilities (functional toilets, boundary walls, smart classrooms) and female retention rates.",
    keyFindings: [
      "Schools with functional boundary walls and dedicated female security guards achieved a 4.8% lower female dropout rate.",
      "Provision of smartboards increased student engagement and weekly attendance regularity."
    ],
    methodology: "Multivariate regression model analyzing 12,000+ secondary schools."
  },
  {
    id: "W3037694026",
    category: "policy_rte",
    categoryLabel: "RTE Act & Quota Policies",
    title: "Can social integration in schools be mandated: Evidence from the Right to Education Act in India",
    authors: "Radhika Joshi",
    journal: "International Journal of Educational Development",
    year: 2020,
    doi: "https://doi.org/10.1016/j.ijedudev.2020.102228",
    oaUrl: "https://doi.org/10.1016/j.ijedudev.2020.102228",
    citations: 14,
    isOpenAccess: true,
    abstract: "Evaluates Section 12(1)(c) of the Right of Children to Free and Compulsory Education (RTE) Act, 2009, which reserves 25% of entry-level seats in private unaided schools for economically weaker sections (EWS) and disadvantaged groups.",
    keyFindings: [
      "Non-quota students in integrated classrooms exhibited higher prosocial behavior and reduced caste discrimination scores.",
      "EWS quota students demonstrated equal or superior academic growth when schools provided non-discriminatory peer environments.",
      "State reimbursement delays to private schools remain the primary impediment to quota seat expansion."
    ],
    methodology: "Cross-sectional survey and behavioral economic lab-in-the-field experiments."
  },
  {
    id: "W4312062999",
    category: "policy_rte",
    categoryLabel: "RTE Act & Quota Policies",
    title: "Discrimination against private-school students under a special quota for the underprivileged: a case in India",
    authors: "Atul Kumar, Vinaydeep Brar, Chetan Chaudhari",
    journal: "Asia Pacific Education Review",
    year: 2022,
    doi: "https://doi.org/10.1007/s12564-022-09815-z",
    oaUrl: "https://doi.org/10.1007/s12564-022-09815-z",
    citations: 31,
    isOpenAccess: true,
    abstract: "Examines subtle institutional and peer discrimination faced by EWS quota students admitted to elite private schools under the RTE Act. Analyzes classroom seating, extracurricular exclusion, and teacher bias.",
    keyFindings: [
      "Implicit teacher biases frequently resulted in remedial labeling for EWS quota beneficiaries.",
      "Anonymous lottery allocation systems succeeded in eliminating parental gatekeeping at elite private academies."
    ],
    methodology: "Mixed-methods case study spanning 30 private schools across Maharashtra and Delhi."
  },
  {
    id: "W7133308873",
    category: "policy_rte",
    categoryLabel: "RTE Act & Quota Policies",
    title: "Implementation Gaps in EWS Quota Policies in Private Schools: A National Review",
    authors: "Meghna Verma",
    journal: "Exploresearch",
    year: 2026,
    doi: "https://doi.org/10.62823/exre/2026/03/01.155",
    oaUrl: "https://doi.org/10.62823/exre/2026/03/01.155",
    citations: 0,
    isOpenAccess: true,
    abstract: "Comprehensive review of state-level digital admission portals for RTE 12(1)(c) admissions, detailing documentation burdens (income and domicile certificates) that disproportionately exclude unlettered families.",
    keyFindings: [
      "Over 42% of eligible urban poor families were unable to complete digital portal verification without NGO mediation.",
      "Recommends automated Aadhaar and ration-card linkages for single-window EWS verification."
    ],
    methodology: "Policy diagnostic review of state portal implementation telemetry."
  },
  {
    id: "W2015805475",
    category: "nutrition_welfare",
    categoryLabel: "Nutrition & Mid-Day Meal Impact",
    title: "School Meals as a Safety Net: An Evaluation of the Midday Meal Scheme in India",
    authors: "Abhijeet Singh, Albert Francis Park, Stefan Dercon",
    journal: "Economic Development and Cultural Change",
    year: 2013,
    doi: "https://doi.org/10.1086/674097",
    oaUrl: "https://doi.org/10.1086/674097",
    citations: 206,
    isOpenAccess: true,
    abstract: "Landmark evaluation assessing the nutritional insurance function of India’s Midday Meal Scheme (PM POSHAN) during periods of climate shock and agricultural drought in Andhra Pradesh and Telangana.",
    keyFindings: [
      "Midday meal provision acts as a vital buffer against acute child malnutrition during rural drought years.",
      "Protected anthropometric z-scores for primary-aged children from agricultural laborer households.",
      "Daily school attendance improved by 10.5% in schools offering hot-cooked lunches."
    ],
    methodology: "Longitudinal panel survey tracking 3,000+ children over an 8-year developmental window."
  },
  {
    id: "W3122982413",
    category: "nutrition_welfare",
    categoryLabel: "Nutrition & Mid-Day Meal Impact",
    title: "School Feeding and Learning Achievement: Evidence from India’s Midday Meal Program",
    authors: "Tanika Chakraborty, Rajshri Jayaraman",
    journal: "Journal of Development Economics",
    year: 2016,
    doi: "https://doi.org/10.2139/ssrn.2819367",
    oaUrl: "https://doi.org/10.2139/ssrn.2819367",
    citations: 180,
    isOpenAccess: true,
    abstract: "Analyzes the cognitive and test-score returns of prolonged midday meal exposure among elementary school students, exploiting staggered state-level rollout of Supreme Court meal mandates.",
    keyFindings: [
      "Children exposed to hot meals from Grade 1 scored 0.18σ higher in standardized mathematics assessments.",
      "Caloric supplementation directly mitigated classroom hunger and cognitive fatigue during afternoon study hours.",
      "Effects were pronounced among Scheduled Caste and Scheduled Tribe beneficiaries."
    ],
    methodology: "Difference-in-differences econometric analysis combining NSS and school examination scores."
  },
  {
    id: "W3126135979",
    category: "nutrition_welfare",
    categoryLabel: "Nutrition & Mid-Day Meal Impact",
    title: "The Impact of School Lunches on Primary School Enrollment: Evidence from India’s Midday Meal Scheme",
    authors: "Rajshri Jayaraman, Dora Simroth",
    journal: "Scandinavian Journal of Economics",
    year: 2015,
    doi: "https://doi.org/10.1111/sjoe.12116",
    oaUrl: "https://doi.org/10.1111/sjoe.12116",
    citations: 81,
    isOpenAccess: true,
    abstract: "Demonstrates that the introduction of free cooked lunches in government primary schools produced immediate, substantial surges in Grade 1 enrollment, particularly among girls from agrarian households.",
    keyFindings: [
      "Primary enrollment jumped by an average of 6.8% upon midday meal introduction.",
      "Female enrollment responded more sensitively to free food provisions than male enrollment.",
      "Proves school feeding is among the highest-return social safety nets in developing countries."
    ],
    methodology: "Econometric panel evaluation of nationwide district-level enrollment files."
  },
  {
    id: "W3202012450",
    category: "digital_equity",
    categoryLabel: "Digital Divide & EdTech",
    title: "Digital divide framework: online learning in developing countries during the COVID-19 lockdown",
    authors: "Anuradha Mathrani, Tarushikha Sarvesh, Rahila Umer",
    journal: "Globalisation, Societies and Education",
    year: 2021,
    doi: "https://doi.org/10.1080/14767724.2021.1981253",
    oaUrl: "https://doi.org/10.1080/14767724.2021.1981253",
    citations: 325,
    isOpenAccess: true,
    abstract: "Constructs a comprehensive multi-dimensional framework analyzing how remote digital instruction during school closures exacerbated learning poverty across rural and low-income Indian demographics.",
    keyFindings: [
      "Over 70% of rural students had zero access to live online classes due to shared single-smartphone households.",
      "Mothers' digital literacy was the strongest determinant of whether children continued studying at home.",
      "Highlights urgent necessity of community television broadcast and low-bandwidth audio alternatives."
    ],
    methodology: "Survey framework and qualitative fieldwork covering urban slum and rural settlements."
  },
  {
    id: "W4365142339",
    category: "digital_equity",
    categoryLabel: "Digital Divide & EdTech",
    title: "Examining the emergence of digital society and the digital divide in India: A comparative evaluation between urban and rural areas",
    authors: "Mahmudul Hasan Laskar",
    journal: "Frontiers in Sociology",
    year: 2023,
    doi: "https://doi.org/10.3389/fsoc.2023.1145221",
    oaUrl: "https://doi.org/10.3389/fsoc.2023.1145221",
    citations: 129,
    isOpenAccess: true,
    abstract: "Investigates how rapid mobile telecommunication growth in India has failed to dissolve deep-seated educational inequalities, detailing infrastructural deficits in rural government school ICT laboratories.",
    keyFindings: [
      "While 4G signals cover 95% of inhabited villages, only 38% of village schools maintain reliable daily electricity connections.",
      "Government computer hardware frequently sits idle without designated computer teachers or power inverters."
    ],
    methodology: "Secondary analysis of Telecom Regulatory Authority of India (TRAI) and UDISE+ registries."
  },
  {
    id: "W7123559867",
    category: "digital_equity",
    categoryLabel: "Digital Divide & EdTech",
    title: "Digital Divide and Educational Equity: Challenges and Solutions for Post-Pandemic India",
    authors: "Mamta Rani, Mamta Chaudhary",
    journal: "Zenodo (CERN European Organization for Nuclear Research)",
    year: 2025,
    doi: "https://doi.org/10.5281/zenodo.18234423",
    oaUrl: "https://doi.org/10.5281/zenodo.18234423",
    citations: 0,
    isOpenAccess: true,
    abstract: "Assesses the post-pandemic recovery landscape for elementary schools, evaluating hybrid instructional initiatives like DIKSHA and PM eVidya across Hindi-heartland states.",
    keyFindings: [
      "Integration of localized vernacular audio stories proved 3x more effective than PDF worksheets for rural learners.",
      "Recommends community solar-powered digital resource hubs at panchayat libraries."
    ],
    methodology: "Case analysis of open education platforms and state e-governance audits."
  }
];

const ALLOWED_CATEGORIES = new Set([
  "all",
  "foundational_learning",
  "caste_equity",
  "gender_retention",
  "policy_rte",
  "nutrition_welfare",
  "digital_equity",
]);
const MAX_SEARCH_LENGTH = 200;

const router: IRouter = Router();

router.get("/research/papers", (req: Request, res: Response) => {
  const { category, search } = req.query;

  let filtered = [...researchPapers];

  if (typeof category === "string" && category !== "all") {
    if (!ALLOWED_CATEGORIES.has(category)) {
      res.status(400).json({ error: "Invalid category filter." });
      return;
    }
    filtered = filtered.filter((p) => p.category === category);
  }

  if (typeof search === "string" && search.trim() !== "") {
    if (search.length > MAX_SEARCH_LENGTH) {
      res.status(400).json({ error: `Search query cannot exceed ${MAX_SEARCH_LENGTH} characters.` });
      return;
    }
    const q = search.trim().toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.authors.toLowerCase().includes(q) ||
        p.journal.toLowerCase().includes(q) ||
        p.abstract.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q)
    );
  }

  res.json({
    total: filtered.length,
    papers: filtered,
    categories: [
      { id: "all", label: "All Papers", count: researchPapers.length },
      { id: "foundational_learning", label: "Foundational Learning & TaRL", count: researchPapers.filter(p => p.category === "foundational_learning").length },
      { id: "caste_equity", label: "Caste & Social Equity", count: researchPapers.filter(p => p.category === "caste_equity").length },
      { id: "gender_retention", label: "Gender Parity & Retention", count: researchPapers.filter(p => p.category === "gender_retention").length },
      { id: "policy_rte", label: "RTE Act & Quota Policies", count: researchPapers.filter(p => p.category === "policy_rte").length },
      { id: "nutrition_welfare", label: "Nutrition & Midday Meals", count: researchPapers.filter(p => p.category === "nutrition_welfare").length },
      { id: "digital_equity", label: "Digital Divide & EdTech", count: researchPapers.filter(p => p.category === "digital_equity").length },
    ]
  });
});

export default router;

import type { CoverKind } from "@/lib/ascii-covers";

export const RESUME_URL = "/Nicole_Lee_Resume";

// Site sections, in nav order.
export const sections = [
  { label: "Experience", href: "/experience" },
  // Hidden for now. To restore: uncomment this and rename src/app/_leadership back to src/app/leadership.
  // { label: "Leadership", href: "/leadership" },
  { label: "Projects", href: "/projects" },
  { label: "Awards", href: "/awards" },
  { label: "Blog", href: "/blog" },
  { label: "Playground", href: "/playground" },
];
export const skills = [
  "Java","Python","Go","C/C++","TypeScript","Rust","SQL",
  "React","Next.js","Node","FastAPI","PostgreSQL","Redis",
  "AWS","Docker","PyTorch","TensorFlow","OpenCV",
];

export const experience = [
  {
    date: "May – Aug '26",
    role: "Software Engineer Intern",
    co: "Apple ",
    link: "https://www.apple.com/",
    summary: "MCP evaluation & optimization platform",
    desc: [
      "Built a full MCP evaluation platform across hundreds of MCP servers, generating 200+ schema-aware ground truth queries per run and automating live tool calls to cut per-eval time 18x (6+ hrs → 20 mins).",
      "Architected a fault-tolerant tracing proxy intercepting live MCP traffic with response normalization and persistent PostgreSQL state, collapsing 100+ correlated failures into <10 root causes and cutting triage 40%.",
      "Engineered hybrid scoring with deterministic tool-call/JSON diffing + LLM-as-judges; extracted traces + A/B runs to analyze routing failures and recommend tool description/routing changes optimizing accuracy, latency & cost.",
    ],
  },
  {
    date: "Aug – Dec '25",
    role: "Forward Deployed Engineer Intern",
    co: "Wedge (YC S25)",
    link: "https://www.wedge.ai/",
    summary: "Clinician analytics platform for LA General Medical Center",
    desc: [
      "Built a clinician analytics platform for LA General Medical Center (600-bed Level I trauma center) using React, TypeScript, and GraphQL, surfacing EHR and scheduling across 30K+ annual discharges to improve bed turnover.",
      "Architected 20+ reusable frontend components and REST data pipelines for FHIR/HL7 EHR data, adding client-side caching, conflict detection, and utilization scoring to support low-latency analytics under concurrent workloads.",
    ],
  },
  {
    date: "Jun – Aug '25",
    role: "Software Engineer Intern",
    co: "Anchor Logics",
    link: "https://anchorlogics.com/",
    summary: "Real-time IoT telemetry & computer vision for ALS/Parkinson's patients",
    desc: [
      "Led 5 engineers to ship a real-time telemetry platform that analyzes 3D IMU data streamed from IoT vests used by 50+ ALS/Parkinson's patients, surfacing data visualizations, timeline scrubbers, and playback controls.",
      "Built CV and data infrastructure with YOLOv12, OpenPose, DeepSORT, AWS S3, Redis, and PostgreSQL, improving keypoint consistency 25%, cutting occlusion loss 35%, and supporting 2,000+ models with sub-100ms retrieval.",
    ],
  },
  {
    date: "Aug '24 – Present",
    role: "Director",
    co: "Cal Hacks",
    link: "https://calhacks.io/",
    summary: "Engineering & sponsorships for the largest collegiate hackathon",
    desc: [
      "Built and deployed 3 production websites including live hacker portal, judging system, and public site (React, TypeScript, Supabase, PostgreSQL) and published an iOS app (C, Swift), serving 4,000+ hackers and 60+ sponsors.",
      "Built an automated sponsorship pipeline reaching 2,000+ companies and 14,000+ contacts, raising $1,250,000+.",
    ],
  },
  {
    date: "Apr – Jun '25",
    role: "Software Engineer Intern",
    co: "DigPath",
    link: "https://www.digpath.ai/",
    summary: "Pathology cell segmentation & serverless analytics",
    desc: [
      "Deployed a SageMaker + Meta SAM cell segmentation pipeline with GPU-accelerated inference across 500+ whole-slide pathology images (70GB dataset); reduced manual annotation turnaround from days to under 2 hours per case.",
      "Optimized a serverless platform (AWS Amplify, Lambda, DynamoDB) tracking pathology image ingestion, storage, and case volume.",
    ],
  },
  {
    date: "Aug '24 – Feb '25",
    role: "ML Researcher",
    co: "University of California, San Francisco",
    link: "https://neuroailab.ucsf.edu/blog/2025/11/12/mac-rag-system",
    summary: "MAC RAG: retrieval-augmented generation over neurodegenerative disease research",
    desc: [
      "Built MAC RAG, a retrieval-augmented generation system grounding GPT-4 Turbo answers in 2,000+ neurodegenerative disease papers from UCSF's Memory and Aging Center faculty, with full citations (author, year, journal, PMID) for every response.",
      "Engineered the retrieval pipeline: overlapping 1,000-character chunking, 384-dim all-MiniLM-L6-v2 sentence embeddings, and exact nearest-neighbor search over a FAISS index, tuning top-k retrieval (k=10) for answer quality.",
      "Deployed a Gradio interface on Hugging Face Spaces surfacing answers alongside supporting passages, used by clinicians at a Clinical Pathology Conference to reference diagnostic criteria and treatment approaches.",
    ],
  },
  {
    date: "Nov '25 – Present",
    role: "Teaching Assistant",
    co: "UC Berkeley, Full Stack Development",
    link: "https://fullstackdecal.com/",
    summary: "Teaching full stack web development to 100+ students",
    desc: [
      "Lead lectures, curriculum delivery, and office hours for 100+ students per semester across frontend (React, Next.js, UI/UX), backend (Node.js, Express, Flask, Django, REST APIs, authentication), databases (MongoDB, SQL, ORMs, Firebase), and DevOps.",
    ],
  },
  {
    date: "Aug '22 – '23",
    role: "Bioinformatics Intern",
    co: "HKU School of Biomedical Sciences",
    summary: "COVID-19 epidemiological modeling, cancer genomics & Nanopore sequencing",
    desc: [
      "Developed an R-based time-series analysis pipeline cross-correlating community mobility data with COVID-19 case and hospital admission trends across 20K+ data points, quantifying lagged relationships between mobility shifts and transmission during the pandemic.",
      "Supported cancer genomics research in Dr Jason Wong's lab, assisting with Oxford Nanopore long-read sequencing workflows, from library preparation to basecalling and downstream variant analysis.",
      "Led an independent DNA extraction and sequencing study (2023), carrying samples through extraction, quality control, Nanopore sequencing and computational analysis, and co-designed a hands-on wet-lab curriculum for the School of Biomedical Sciences.",
    ],
  },
  {
    date: "",
    role: "Primary Researcher",
    co: "HK PolyU Junior Researcher Mentorship Program",
    summary: "E-habits and cardiovascular health of secondary school students",
    desc: [
      "Evaluated the e-habits and cardiovascular health of secondary school students in a cardiovascular exercise lab, using an ergometer, plethysmography and questionnaires.",
    ],
  },
  // {
  //   date: "Aug '22",
  //   role: "Medical Shadowing",
  //   co: "Sharp Eye Clinic",
  //   summary: "Semi-private ophthalmology clinic",
  //   desc: [
  //     "Shadowed Dr Kenneth Yau in a semi-private ophthalmology clinic and observed cataract surgeries in the surgical unit.",
  //     "Received interview training and insight into medical issues affecting low-income patients.",
  //   ],
  // },
  // {
  //   date: "Aug '22",
  //   role: "Medical Shadowing",
  //   co: "Premier Medical Centre",
  //   summary: "Paediatric cardiology unit",
  //   desc: [
  //     "Shadowed Dr Maurice Leung in the paediatric cardiology unit.",
  //   ],
  // },
];

export type Leadership = {
  date: string;
  role: string;
  co: string;
  summary: string;
  desc: string[];
  // Gallery filter group, from the "Relevance" column of the activities list.
  category: string;
  // Individual titles held within the organisation, most senior first.
  roles?: { title: string; date: string }[];
  link?: string;
  // Optional cover photo in /public, e.g. "/leadership/teensinai.jpg"; a generated texture is used otherwise.
  image?: string;
};

export const leadership: Leadership[] = [
  {
    date: "Aug '24 – Present",
    role: "Director",
    co: "Cal Hacks",
    category: "Technology",
    link: "https://calhacks.io/",
    roles: [
      { title: "Internal Vice President", date: "Fall '26 – Present" },
      { title: "Tech Director", date: "Fall '26 – Present" },
      { title: "Sponsorship Director", date: "Fall '24 – Present" },
      { title: "Hacker Experience & Inclusion Lead", date: "Fall '24 – Fall '25" },
    ],
    summary: "Engineering & sponsorships for the largest collegiate hackathon",
    desc: [
      "Built and deployed 3 production websites including live hacker portal, judging system, and public site (React, TypeScript, Supabase, PostgreSQL) and published an iOS app (C, Swift), serving 4,000+ hackers and 60+ sponsors.",
      "Built an automated sponsorship pipeline reaching 2,000+ companies and 14,000+ contacts, raising $1,250,000+.",
    ],
  },
  {
    date: "",
    role: "Campus Leader",
    co: "Notion @ UC Berkeley",
    category: "Community",
    summary: "",
    desc: [],
  },
  {
    date: "Jan '21 – Present",
    role: "Founder & President",
    co: "TeensinAI Hong Kong",
    category: "Technology",
    summary: "Youngest lead organiser in the global #GirlsinAI hackathon campaigns",
    desc: [
      "Youngest lead organiser at 14 in the global #GirlsinAI 2021, #AdaHack2021, #GirlsinAI2022 and #GirlsinAI2023 hackathon campaigns; hosted 3 hackathons with 300 participants, 8 companies and 50+ mentors.",
      "Oversaw 20 executive team members across 11 departments.",
      "Raised $10,000+ for STEM programs and social service events as a winner of the Kids4Kids Young Entrepreneurship competition and HKIS Dream Fund.",
      "Spoke at 12 events; featured in De Telegraaf and by the UNWEF.",
    ],
  },
  {
    date: "Jul '22 – Present",
    role: "Vice President",
    co: "Hong Kong Outstanding Students' Association",
    category: "Social Service",
    summary: "Raised $200,000+ for youth and social service programs",
    desc: [
      "Fundraised over $200,000 in 2022–23.",
      "Ran Youth Summit 2023 (100+ participants), Children's Cancer Foundation visits, the Social Service Series, the DSE/IB Study Abroad Series, the Annual Themed Luncheon and a mentorship program.",
    ],
  },
  {
    date: "Nov '25 – Present",
    role: "Teaching Assistant",
    co: "UC Berkeley Full Stack Web Development",
    category: "Teaching",
    link: "https://fullstackdecal.com/",
    summary: "Teaching full stack web development to 100+ students",
    desc: [
      "Lead lectures, curriculum delivery, and office hours for 100+ students per semester across frontend (React, Next.js, UI/UX), backend (Node.js, Express, Flask, Django, REST APIs, authentication), databases (MongoDB, SQL, ORMs, Firebase), and DevOps.",
    ],
  },
  {
    date: "",
    role: "Industry Developer",
    co: "Web Development at Berkeley",
    category: "Technology",
    summary: "",
    desc: [],
  },
  {
    date: "",
    role: "Project Chair",
    co: "Bioengineering Honors Society",
    category: "Bioengineering",
    summary: "",
    desc: [],
  },
  {
    date: "Jun '21 – Present",
    role: "Head of Communications & Outreach",
    co: "Fresh Dose Hong Kong",
    category: "Medicine",
    summary: "Biomedical advocacy and community health education",
    desc: [
      "Ran first-aid workshops with several charities.",
      "Managed internal communications and research documents, and published social media posts on medical issues for the community.",
      "Researched and advocated biomedical topics such as organ donation and epigenetics; featured twice on RTHK 3 Common Room Radio.",
    ],
  },
  {
    date: "Aug '18 – Present",
    role: "Deputy Secretary General",
    co: "Model United Nations",
    category: "Social Issues",
    summary: "Chaired 7 conferences and delegated at 20",
    desc: [
      "Deputy Secretary General of WISMUN 2022: organised my school's first in-person conference (100+ delegates).",
      "Executive Committee member (Press Director) at ISMUN 2023, organising Hong Kong's largest MUN conference (400+ attendees).",
      "Head Chair: GSISMUN 2022, DBSMUN 2022, ICSMUN 2022, WISMUN 2023.",
      "Deputy Chair: ISMUN 2022, AISMUN 2021, HKMUN 2023.",
    ],
  },
  {
    date: "Feb '20 – Present",
    role: "Director of Chapters",
    co: "Inter-School Social Issues Association",
    category: "Social Issues",
    summary: "Led 10+ school ambassadors",
    desc: [
      "Director of Chapters (2022–23), overseeing 10+ school ambassadors.",
      "Social Media Manager (2021–22), producing weekly posts.",
      "Writer, Podcaster and Graphic Designer (2020–21).",
    ],
  },
  {
    date: "Jan '20 – Aug '22",
    role: "Hong Kong Regional Ambassador",
    co: "Technovation Girls Challenge",
    category: "Technology",
    summary: "Regional ambassador and 2020 quarterfinalist",
    desc: [
      "Hong Kong Regional Ambassador in 2021 and 2022.",
      "Quarterfinalist in the 2020 Technovation Girls Challenge as founder of Rewhere.",
    ],
  },
  {
    date: "Jun '21 – Jun '22",
    role: "Executive Director of Outreach",
    co: "GirlsinSTEM International",
    category: "Technology",
    summary: "Led a global team of 200 project managers and ambassadors",
    desc: [
      "Oversaw a team of 200 girls, including global project managers and ambassadors.",
      "Partnered with organisations, NGOs and professionals around the world; delegated tasks and hosted monthly meetings.",
    ],
  },
  {
    date: "Mar '22 – Present",
    role: "Co-Founder",
    co: "MedEd HK (West Island School)",
    category: "Medicine",
    summary: "Medical and biomedical society",
    desc: [
      "Co-founded the school's medical and biomedical society and served as its student leader.",
      "Researched, discussed and taught medical topics to students.",
    ],
  },
  {
    date: "'18 – '23",
    role: "House Captain",
    co: "West Island School",
    category: "School",
    summary: "Student leadership roles",
    desc: [
      "House Captain (2022–23).",
      "Pre-16 Student Leader (2021–22).",
      "Senior Digital Leader (2019–20) and Student Ambassador (2018–20).",
      "Student leader for Model United Nations and MedEd HK; core organising member of the ESF Computer Conference.",
    ],
  },
  {
    date: "Jan '21 – Present",
    role: "Chapter Leader",
    co: "Inquisitive Minds Hong Kong",
    category: "Social Service",
    summary: "Tutoring underprivileged children",
    desc: [
      "Led the West Island School chapter.",
      "Tutored English and Mathematics for underprivileged children in Hong Kong.",
    ],
  },
  {
    date: "Feb '22 – Present",
    role: "Researcher",
    co: "Because Mental Health",
    category: "Medicine",
    summary: "Mental health advocacy",
    desc: [
      "Advocated for mental health in the Hong Kong community with a registered Hong Kong charity.",
    ],
  },
  {
    date: "Aug '17 – Jun '20",
    role: "School Ambassador",
    co: "Society for the Relief of Disabled Children",
    category: "Social Service",
    summary: "Fundraising and hospital support",
    desc: [
      "Organised and volunteered at fundraising events.",
      "Delivered medical equipment and toys to the Duchess of Kent Children's Hospital and helped with administration.",
    ],
  },
];

export type Award = {
  title: string;
  // Omitted when the title already names the organisation.
  issuer?: string;
  date?: string;
  // Filter group, from the "Type" column of the activities list.
  category: string;
  note?: string;
  // Award's website; the title links here in a new tab.
  href?: string;
};

export const awards: Award[] = [
  {
    title: "Hong Kong Scholar",
    href: "https://hkses.edb.gov.hk/en/index.html",
    issuer: "HK Scholarship for Excellence Scheme",
    date: "",
    category: "Scholarship",
    note: "$155,000 merit scholarship awarded to top 0.2% students in Hong Kong for overseas higher education",
  },
  {
    title: "Student of the Year, Grand Prize Finalist",
    href: "https://www.scmplearn.com/our-events/the-student-of-the-year-awards",
    issuer: "South China Morning Post",
    // date: "May '23",
    category: "Social Service",
    note: "hong kong's most prestigious student award: one of 12 finalists chosen citywide for grand prize",
  },
  {
    title: "Hong Kong Outstanding Students' Award 2020–21, Finalist",
    href: "https://www.hkosa.org/",
    issuer: "Youth Arch Foundation",
    // date: "Jan '22",
    category: "Social Service",
    note: "hong kong's highest honors, recognizing leadership, service and academic excellence",
  },
  {
    title: "Young Entrepreneurs Project Award",
    issuer: "Kids4Kids HK",
    // date: "Jan '23",
    category: "Social Service",
    note: "awarded $3,000 seed funding for startup",
  },
  // {
  //   title: "SDG Champion",
  //   issuer: "Kids 4 SDGs",
  //   date: "",
  //   category: "Social Service",
  // },
  // {
  //   title: "ESF Inter-School Psychology Competition, Gold Award",
  //   date: "Oct '22",
  //   category: "Medicine",
  // },
  {
    title: "Canadian Computing Competition, Gold Certificate of Distinction",
    issuer: "University of Waterloo",
    // date: "Feb '22",
    category: "Technology",
  },
  // {
  //   title: "UK Biology Challenge, Bronze Award",
  //   date: "Jun '21",
  //   category: "Medicine",
  // },
  // {
  //   title: "Certificate of Merit",
  //   issuer: "Hong Kong Academy for the Talented",
  //   date: "May '21",
  //   category: "Medicine",
  // },
  {
    title: "Young Founders' Summit Asia, Finalist",
    issuer: "Smarter Me SG",
    // date: "Oct '20",
    category: "Technology",
  },
  {
    title: "Technovation Girls Challenge, Semi-Finalist",
    // date: "Jun '20",
    category: "Technology",
  },
  // {
  //   title: "Entrepreneurship Day, Semi-Finalist",
  //   issuer: "HKTDC",
  //   date: "'20",
  //   category: "Technology",
  // },
  // {
  //   title: "Global Goals Competition, Semi-Finalist",
  //   issuer: "Global Social Leaders",
  //   date: "'20",
  //   category: "Start-up",
  // },
  // {
  //   title: "Tiger Global Case Competition, Renesas Project",
  //   date: "'20",
  //   category: "Start-up",
  // },
  // {
  //   title: "Student of the Year",
  //   issuer: "West Island School",
  //   date: "'19",
  //   category: "School",
  // },
  // {
  //   title: "High Honours",
  //   issuer: "Johns Hopkins Center for Talented Youth",
  //   date: "'18",
  //   category: "School",
  // },
];

export type Project = {
  name: string;
  event: string;
  // Short "what is it" points, shown in a callout at the top of the popup.
  summary?: string[];
  // In depth: what I built, shown under "What I did".
  desc: string[];
  stack: string;
  link?: string;
  // Optional cover photo in /public; a generated texture is used otherwise.
  image?: string;
  // Optional case study shown in the popup instead of desc (see src/components/case-studies).
  caseStudy?: "aster" | "codemri" | "pokerlab";
  // Optional award shown as a badge on the cover, e.g. "1st Place, HackMIT".
  award?: string;
  // Extra screenshots in /public, shown under "What I did".
  images?: string[];
  // ASCII-art cover (see src/lib/ascii-covers.ts), used when there's no image.
  ascii?: CoverKind;
};

export const projects: Project[] = [
  {
    name: "Hackathons @ Berkeley",
    event: "Cal Hacks",
    link: "https://github.com/calhacks",
    image: "/projects/hackathons-cover.jpg",
    summary: [
      "The iOS app, operations platform and sponsorship pipeline behind Cal Hacks.",
    ],
    desc: [
      "Shipped the official iOS app (React Native, 10K+ installs) with a 3D venue map (React Three Fiber, Gaussian splatting) embedded across 3 surfaces; GPU-profiled it to cut draw calls 74% and triangles 84% via instancing and render-on-demand.",
      "Built the Hive operations platform (Next.js) for 4,000+ hackers and 652 projects, with hardware checkout (5,000+ orders) and souvenir shop (3,500+ units) on transactional Postgres RPCs with row locking, 1-hr stock holds, and partial fulfillment.",
      "Built an automated sponsorship outreach pipeline reaching 14,000+ contacts at 2,000+ companies, raising $1,250,000+.",
    ],
    stack: "React Native, React Three Fiber, Next.js, Postgres",
  },
  {
    name: "PokerLab",
    event: "Personal Project",
    link: "https://github.com/nicoleleehy1/pokerlab",
    image: "/projects/pokerlab.jpg",
    caseStudy: "pokerlab",
    summary: [
      "An iOS app that teaches game-theory-optimal poker.",
      "Works out the best play on the phone itself, in real time, with a solver engine I wrote in Swift.",
    ],
    desc: [
      "Built a native iOS game-theory-optimal poker tutor powered by a custom Swift solver engine (hand evaluator, Monte Carlo equity engine, CFR/DCFR solvers and Metal GPU kernels) that computes Nash equilibria on device in real time.",
      "Wrote a hand evaluator running 216M evaluations/s on a single core (4,000x faster than brute force), verified against textbook counts on all 133M seven-card hands.",
      "Cut push/fold Nash solves from 2.3 s to 79 ms (29.6x) with SIMD and Metal compute kernels, with GPU and CPU strategies agreeing within 0.01%.",
      "Solves full-range rivers in under 0.3 s (46–279 ms) using under 7 MB of memory; showed DCFR reaches equilibrium in 4.5x fewer iterations than CFR+, backed by 124 engine and 12 UI tests.",
    ],
    stack: "Swift, SwiftUI, Metal, SwiftData, CloudKit",
  },
  {
    name: "Aster",
    event: "Personal Project",
    link: "https://aster-ruby.vercel.app/",
    caseStudy: "aster",
    image: "/projects/aster-cover.jpg",
    summary: [
      "A decision record for drug discovery.",
      "Chooses which compounds to assay next from a few dozen measurements.",
      "Records why each was picked, so it can be checked against the result later.",
    ],
    desc: [
      "Goal: a record of experimental decisions for any assay and any endpoint. A campaign declares its endpoint, unit and direction, and every round stores the full ranked slate — including the candidates that were rejected — with the acquisition policy, locks and exclusions in force, so a decisions API can read any pick back joined to its basis at the time and to its result.",
      "Approach: machine learning and active learning rather than deep learning. Chirality-aware Morgan fingerprints (radius 2, 2,048 bits) with standardized ridge regression, ranked greedily by predicted activity and refit each round from a starting set of 32 to 64 measured compounds.",
      "Model-guided selection found 36.0 hits vs 8.7 for random picking on SARS-CoV-2 main protease (about 4x on that target), winning all 10 paired runs; backed by 6,000+ pre-registered, paired retrospective replays across 10 protein targets.",
      "Showed simple Morgan fingerprints + ridge regression beat the pretrained CheMeleon encoder, frozen and fine-tuned (18.67 vs 15.50 top-decile compounds per 40 picks on held-out targets).",
      "Ran an evidence study across 9 targets and 864 paired cases: precise external measurements raised discovery by up to +2.80 per 40 picks, while literature-grade value noise (0.68 log units) reversed the gain to −0.99, which is why published data stays out of the ranking and sits beside the decision instead.",
      "Docked candidates with AutoDock Vina into the dopamine transporter cryo-EM structure (PDB 8Y2G), with 4 of 5 redocks under 2 Å RMSD.",
      "Main finding: five separate attempts to make the model smarter all failed — a pretrained encoder frozen and fine-tuned, uncertainty-driven acquisition, batch diversity, and appending published measurements. The retest explained why: at a few dozen labels what binds is signal per label against the noise that label carries, so anything that adds noise loses. That is the case for recording decisions rather than chasing model sophistication.",
      "Limits stated alongside it: everything is retrospective on public benchmark data with no prospective lab result, the headline evidence result was null, its noise analysis was decided after the main result was seen, the exact-value gains are an upper bound, and there is no temporal holdout yet because these datasets carry no measurement dates.",
    ],
    stack: "Python, RDKit, scikit-learn, AutoDock Vina, FastAPI, SQLite, Next.js, Mol*",
  },
  {
    name: "CodeMRI",
    event: "HackMIT 2026",
    link: "https://github.com/nicoleleehy1/CodeMRI",
    image: "/projects/codemri-cover.jpg",
    caseStudy: "codemri",
    summary: [
      "A static-analysis tool and context compiler for coding agents.",
      "Maps a repo into architecture and symbol graphs, so an agent only reads the code a change touches.",
    ],
    desc: [
      "A static-analysis + context compiler for coding agents, parsing repository-wide ASTs into persistent architecture and symbol graphs with call/import dependencies, source navigation, and change-impact analysis.",
      "Compiles change-scoped context packs sized to a real token budget, listing what was left out, and enabling graph-guided code modifications.",
    ],
    stack: "Python, TypeScript, Tree-sitter, FastAPI",
  },
  {
    name: "After You",
    event: "LA Hacks",
    link: "https://github.com/nicoleleehy1/Baymax-Cafe",
    image: "/projects/after-you-cover.jpg",
    summary: [
      "A 3D café where a Baymax-inspired robot delivers drinks around people.",
      "When the polite choice is unclear, he asks you, and your answer changes how he moves later.",
    ],
    desc: [
      "Built a robot planner that rejects unsafe paths first, then ranks the safe ones with a preference model learned from your answers.",
    ],
    images: ["/projects/after-you/considering.jpg", "/projects/after-you/building.jpg"],
    stack: "TypeScript, React, Three.js, React Three Fiber, Zustand, Web Workers",
  },
  {
    name: "Flusk",
    event: "Personal Project",
    link: "https://web-production-5c042.up.railway.app/",
    image: "/projects/flusk-cover.jpg",
    images: ["/projects/flusk/stats.jpg", "/projects/flusk/table.jpg", "/projects/flusk/operations.jpg"],
    summary: [
      "A key-value storage engine in Java, built on an LSM tree.",
      "Served over a small REST API.",
    ],
    // TODO(nicole): add detail on what you did (design choices, compaction strategy, any benchmarks).
    desc: [
      "A Java LSM-tree storage engine with a full write path (WAL, MemTable, SSTable, 4-tier compaction with tombstone GC, Bloom filters and sparse indexing), exposed through 7 REST endpoints for low-latency reads/writes.",
    ],
    stack: "Java 17, Maven, Guava, Snappy, JUnit 5, Railway",
  },
  {
    name: "Stoich",
    event: "Personal Project",
    link: "https://stoich.vercel.app/",
    image: "/projects/stoich-cover.jpg",
    images: ["/projects/stoich/home.jpg", "/projects/stoich/lab.jpg"],
    summary: [
      "A research tool for reading chemistry papers.",
      "Shows each reaction as a linked graph, equation, mechanism and 3D structure.",
    ],
    // TODO(nicole): add detail on what you did (the LLM pipeline, how hallucinations were measured).
    desc: [
      "A chemistry research tool built on a multi-LLM pipeline and cross-paper vector search, reducing atom-index hallucinations from 67% to under 15%; renders synchronized reaction graphs, equation and mechanism views, annotations, and 3D molecular structures.",
    ],
    stack: "Next.js, TypeScript, MongoDB Atlas, RDKit-JS, 3Dmol.js, D3.js",
  },
  {
    name: "Synapse AI",
    event: "HackMIT 2025",
    link: "https://github.com/nicoleleehy1/synapse",
    image: "/projects/synapse-cover.jpg",
    images: ["/projects/synapse/graph.jpg", "/projects/synapse/table.jpg"],
    summary: [
      "A study tool that turns PDFs into interactive knowledge graphs.",
      "Built at HackMIT 2025.",
    ],
    desc: [
      "Built an NLP pipeline parsing PDFs into structured knowledge graphs, extracting 200+ concept nodes and typed relationships per document into a Neo4j graph database.",
      "Engineered a React + D3.js frontend rendering 8 synchronized visualization modes (force-directed graph, kanban, timeline, mind map, etc.) with real-time bidirectional edits across all views.",
      "Integrated SM-2 spaced repetition scheduling with LLM-generated flashcards and cloze deletions via Anthropic API, and Exa.ai for semantic web search enrichment.",
    ],
    stack: "Python, TypeScript, React, Neo4j, Anthropic API, spaCy, D3.js",
  },
  {
    name: "Mechanistic Interpretability",
    event: "Personal Project",
    summary: ["Investigating how neural networks work on the inside.", "In progress."],
    // TODO(nicole): describe the research (models, methods, findings) once there's something to show.
    desc: [],
    stack: "Python, PyTorch",
    ascii: "field",
  },
  // {
  //   name: "ASL Live Translator",
  //   event: "TreeHacks 2025",
  //   ascii: "field",
  //   summary: [
  //     "Reads ASL letters from a webcam and turns them into speech and captions.",
  //     "Built at TreeHacks 2025 for nonverbal users.",
  //   ],
  //   // TODO(nicole): replace with what you built (model, how letters become words, your part of the team).
  //   desc: [
  //     "Real-time ASL letter recognition converting sign language to speech and live captions for nonverbal users.",
  //   ],
  //   stack: "Python, React, OpenCV, MediaPipe, TensorFlow.js",
  // },
  // {
  //   name: "Insurmate",
  //   event: "Bolt Hacks 2025",
  //   summary: [
  //     "An AI insurance agent that reads policy documents and answers questions about coverage.",
  //     "Built at Bolt Hacks 2025.",
  //   ],
  //   // TODO(nicole): replace with what you built.
  //   desc: [
  //     "AI insurance agent — document parsing, policy comparison, and natural language Q&A over coverage details.",
  //   ],
  //   stack: "React, TensorFlow.js, LangChain",
  // },
  // {
  //   name: "Webinet",
  //   event: "Young Founders' Summit Asia 2020",
  //   award: "Semi-Finalist, YFS Asia",
  //   summary: [
  //     "An app that collects university webinars and courses for students.",
  //     "Semi-finalist at Young Founders' Summit Asia 2020.",
  //   ],
  //   // TODO(nicole): replace with what you did.
  //   desc: [
  //     "An app that surfaces university webinars and courses so students can grow through e-learning, in support of accessible quality education for all (SDG 4).",
  //   ],
  //   stack: "Mobile App, EdTech, SDG 4",
  // },
];

// Archived essays converted from Google Docs; each body is src/content/writings/<slug>.html.
// New posts are .mdx files in that folder and don't need an entry here.
export const essays = [
  // {
  //   slug: "puer-tea-lipase",
  //   title: "how does the change in concentrations (0.00%, 3.00%, 9.00%, 12.00%, 15.00%, 18.00%) of pu’er tea affect the mean rate of lipase-catalysed triglyceride hydrolysis (min⁻¹) at 37°c as determined by the rate of decrease in ph of milk (sourced by bos taurus) before and after incubation with lipase (sourced by sus domesticus) and pu’er tea for 90 minutes?",
  //   kind: "Biology Internal Assessment",
  //   question: undefined,
  // },
  {
    slug: "burnout-epigenetics",
    title: "the interaction between environmental stressors and predisposed genes in explaining the etiology of burnout stress syndrome",
    kind: "Extended Essay, World Studies (Biology & Psychology)",
    question: "How do environmental stressors affect the epigenetic mechanisms acting on the Serotonin Transporter Gene and Glucocorticoid Receptor Gene on the etiology of Burnout Stress Syndrome in Scandinavian physicians?",
    // ASCII version of Nicole's DNA / synapse / cortisol illustration (src/lib/ascii-burnout.ts)
    cover: "burnout",
  },
];

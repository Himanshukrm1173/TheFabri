"""
The Fabri — Comprehensive Reference Knowledge Base (Python)
50+ high-accuracy studio, technical, commercial, and conversational reference entries
with fuzzy typo tolerance, phrase boosting, and industry personalization.
"""

KNOWLEDGE_ENTRIES = [
    # --- PRICING, PAYMENTS & CONTRACTS ---
    {
        "id": "pricing_confidential",
        "phrases": ["how much", "what is the price", "pricing", "cost", "rate", "rates", "quote", "estimate", "charges", "fee", "fees", "budget", "package"],
        "keywords": ["price", "pricing", "cost", "rate", "rates", "budget", "fee", "fees", "quote", "estimate", "expensive", "afford", "charges"],
        "weight": 3.2,
        "reply": (
            "{name_hi}our rates are **confidential and privately scoped** — even our espresso machine had to sign an NDA.\n"
            "• **Why no fixed public price?** A 3-page founder site and a 3D WebGL flagship with custom CRM routing have completely different engineering footprints.\n"
            "• **24-hour proposal:** Share your goals in the Inquiry Form and we send a transparent, itemized quote within 24 hours.\n"
            "• **Zero hidden fees:** No surprise retainers or recurring SaaS lock-in."
        ),
        "action": {"label": "Request Private Proposal", "serviceName": "Websites & Web Apps"},
        "followUps": ["How do payments work?", "What is included in a website?", "Do I own the source code?"],
    },
    {
        "id": "payment_terms",
        "phrases": ["payment terms", "how do i pay", "installment", "advance", "milestone payment", "invoice", "gst", "upi", "stripe", "currency", "usd", "inr"],
        "keywords": ["payment", "payments", "pay", "installment", "deposit", "advance", "invoice", "gst", "tax", "upi", "bank", "currency", "usd", "inr"],
        "weight": 3.0,
        "reply": (
            "{name_hi}we keep billing clean and milestone-locked:\n"
            "• **Milestone Split:** Typically **50% to kick off** (Discover & Design) and **50% upon final approval** before production handover — or 40/30/30 for larger flagship suites.\n"
            "• **Methods:** Bank transfer / UPI for India, and international wire / Stripe / Wise in **USD, EUR, GBP, or INR**.\n"
            "• **Formal Invoicing:** Proper GST-compliant invoices and signed scope agreements included."
        ),
        "action": {"label": "Request Scope & Invoice Terms", "serviceName": "Websites & Web Apps"},
        "followUps": ["How does your 4-phase process work?", "Do you sign an NDA?"],
    },
    {
        "id": "nda_confidentiality",
        "phrases": ["sign an nda", "non disclosure", "confidential", "keep my idea secret", "privacy", "stealth"],
        "keywords": ["nda", "secret", "stealth", "confidential", "privacy", "protect", "patent", "agreement", "contract"],
        "weight": 3.0,
        "reply": (
            "{name_hi}yes — **100%**. Many of our founders are in stealth mode before launch.\n"
            "• **Mutual NDA:** We happily sign your NDA (or provide ours) before you share sensitive product decks or roadmaps.\n"
            "• **No forced showcase:** If a project needs to stay private post-launch, we won't publish it in our portfolio without written permission."
        ),
        "action": {"label": "Start Confidential Inquiry", "serviceName": "Websites & Web Apps"},
        "followUps": ["Do I own the source code?", "How do payments work?"],
    },
    {
        "id": "ownership_ip",
        "phrases": ["own the code", "source code", "intellectual property", "ip rights", "github", "figma files", "vendor lock"],
        "keywords": ["own", "ownership", "code", "source", "github", "repo", "repository", "rights", "license", "lock-in", "files"],
        "weight": 3.0,
        "reply": (
            "{name_hi}you own **100% of everything we build** — zero strings attached.\n"
            "• **Full Codebase:** Clean Git repository (React / TypeScript / Tailwind / WebGL) transferred to your organization.\n"
            "• **Design & Media:** Editable Figma files, brand vector packs, and 4K/HD film masters.\n"
            "• **No Rent-a-Website Traps:** Zero monthly platform tax from us."
        ),
        "followUps": ["Do you handle hosting & domain?", "What happens after launch?"],
    },

    # --- WEBSITES, TECH STACK, ECOMMERCE & REDESIGNS ---
    {
        "id": "website_overview",
        "phrases": ["build a website", "new website", "business website", "flagship website", "landing page", "web app"],
        "keywords": ["website", "websites", "site", "landing", "flagship", "webapp", "portal", "web"],
        "weight": 2.3,
        "reply": (
            "{name_hi}if your current website feels like a digital brochure from 2016, consider this an intervention.\n"
            "• **Bespoke Engineering:** Custom React, TypeScript, Tailwind, and 60fps Framer Motion / WebGL — zero templates.\n"
            "• **Turnaround:** Most Scoped Business Websites launch in **2–3 weeks**.\n"
            "• **Complete Polish:** Responsive across mobile, tablet & desktop, with full SEO & OpenGraph metadata."
        ),
        "action": {"label": "Enquire About a Website", "serviceName": "Websites & Web Apps"},
        "followUps": ["Custom code vs WordPress/Webflow?", "Will my site rank on Google?", "Can you redesign my existing site?"],
    },
    {
        "id": "custom_vs_templates",
        "phrases": ["wordpress", "webflow", "wix", "squarespace", "framer", "why custom code", "template", "freelancer", "other agency"],
        "keywords": ["wordpress", "webflow", "wix", "squarespace", "template", "templates", "freelancer", "fiverr", "upwork", "compare", "difference"],
        "weight": 3.0,
        "reply": (
            "{name_hi}great question — here's the honest difference:\n"
            "• **Templates / Wix / WordPress:** Everyone has the same layout, plugins break every Tuesday, and heavy themes lag on mobile.\n"
            "• **Random Freelancers:** Often disappear mid-project or hand over messy code nobody else can maintain.\n"
            "• **The Fabri:** Senior-led custom React/TypeScript + 3D motion running at **60fps**, zero plugin bloat, and milestone-verified delivery so you never chase anyone."
        ),
        "action": {"label": "Upgrade From Templates", "serviceName": "Websites & Web Apps"},
        "followUps": ["Can you redesign my existing site?", "Do I own the source code?"],
    },
    {
        "id": "redesign_existing",
        "phrases": ["redesign", "revamp", "upgrade my website", "fix my site", "existing website", "old website", "slow website"],
        "keywords": ["redesign", "revamp", "existing", "old", "fix", "modernize", "rebuild", "slow", "ugly"],
        "weight": 2.9,
        "reply": (
            "{name_hi}we love a dramatic before-and-after glow-up.\n"
            "• **Full Audit First:** We keep what's working (your domain authority, URLs, and SEO equity) while rebuilding the UX, speed, and visual identity from scratch.\n"
            "• **Zero Downtime Cutover:** We build on a private staging link and switch your domain seamlessly once you approve every pixel.\n"
            "• **Turnaround:** Typically **2–3 weeks**."
        ),
        "action": {"label": "Book a Website Glow-Up", "serviceName": "Websites & Web Apps"},
        "followUps": ["Will my site rank on Google?", "How does your 4-phase process work?"],
    },
    {
        "id": "ecommerce_integrations",
        "phrases": ["ecommerce", "e-commerce", "online store", "shopify", "cart", "checkout", "razorpay", "stripe", "cms", "admin panel", "blog"],
        "keywords": ["ecommerce", "store", "shop", "shopify", "cart", "checkout", "razorpay", "stripe", "cms", "admin", "blog", "database", "api"],
        "weight": 2.9,
        "reply": (
            "{name_hi}yes — we build high-converting **custom storefronts, headless Shopify experiences, and full-stack web apps**.\n"
            "• **Payments:** Seamless **Razorpay, Stripe**, UPI, and international checkout.\n"
            "• **Manage Content Easily:** Optional headless CMS / admin dashboard so your team can update products, blogs, or case studies without touching code.\n"
            "• **CRM & Webhooks:** Instant sync to Notion, HubSpot, Google Sheets, or email."
        ),
        "action": {"label": "Scope Your Store or App", "serviceName": "Websites & Web Apps"},
        "followUps": ["Do you handle hosting & domain?", "Website timelines & scope"],
    },

    # --- SEO, HOSTING, DOMAIN & PERFORMANCE ---
    {
        "id": "seo_performance",
        "phrases": ["rank on google", "seo", "google search", "page speed", "lighthouse", "core web vitals", "meta tags", "analytics"],
        "keywords": ["seo", "google", "rank", "ranking", "search", "lighthouse", "speed", "vitals", "analytics", "opengraph", "sitemap"],
        "weight": 3.0,
        "reply": (
            "{name_hi}a gorgeous site that nobody finds on Google is basically a billboard in a basement.\n"
            "• **Technical SEO Built-In:** Semantic HTML5, structured JSON-LD schema, XML sitemaps, canonical URLs, and OpenGraph social cards.\n"
            "• **60fps + Fast Load:** Code-split bundles, lazy-loaded media, and compressed assets tuned for top **Core Web Vitals**.\n"
            "• **Tracking Ready:** Clean GA4 / Plausible / Meta Pixel integration on request."
        ),
        "action": {"label": "Enquire With SEO Setup", "serviceName": "Websites & Web Apps"},
        "followUps": ["Do you handle hosting & domain?", "Website timelines & scope"],
    },
    {
        "id": "hosting_domain",
        "phrases": ["hosting", "domain", "deploy", "deployment", "vercel", "netlify", "cloudflare", "aws", "ssl", "server"],
        "keywords": ["hosting", "host", "domain", "dns", "deploy", "deployment", "vercel", "netlify", "cloudflare", "aws", "ssl", "server"],
        "weight": 2.9,
        "reply": (
            "{name_hi}you don't need to wrestle with DNS records at 2 AM — we handle full deployment.\n"
            "• **Global Edge Hosting:** We deploy on fast, reliable platforms like **Vercel, Cloudflare Pages, or AWS** under *your* own account.\n"
            "• **Domain & SSL:** Custom domain linking, HTTPS/SSL certificates, and CDN caching configured end-to-end.\n"
            "• **Zero Lock-In:** Your accounts, your keys, your control."
        ),
        "followUps": ["What happens after launch?", "Do I own the source code?"],
    },
    {
        "id": "post_launch_support",
        "phrases": ["after launch", "maintenance", "support", "warranty", "bugs", "updates", "future changes"],
        "keywords": ["maintenance", "support", "warranty", "bug", "bugs", "update", "updates", "care", "post-launch"],
        "weight": 2.9,
        "reply": (
            "{name_hi}we don't launch and vanish into the mist.\n"
            "• **Post-Launch Warranty:** Every commission includes a dedicated **post-launch warranty window** for bug fixes and polish.\n"
            "• **On-Demand Upgrades:** Need a new campaign page, 3D section, or feature later? Message us anytime and we'll scope just that add-on."
        ),
        "followUps": ["How does your 4-phase process work?", "Start a commission"],
    },

    # --- BRAND FILMS, VIDEO & MOTION ---
    {
        "id": "brand_film",
        "phrases": ["brand film", "promo video", "commercial", "product video", "3d video", "social reel", "teaser", "video production"],
        "keywords": ["video", "film", "films", "commercial", "reel", "reels", "motion", "promo", "teaser", "trailer", "3d", "cinematic"],
        "weight": 2.6,
        "reply": (
            "{name_hi}we produce **60-second Cinematic Brand Films** that make a product launch feel like an A24 movie trailer.\n"
            "• **End-to-End Direction:** Script, visual storyboard, studio 3D lighting, color grading, and bespoke sound design.\n"
            "• **Multi-Format Delivery:** Master **16:9 widescreen** (web/YouTube) + **9:16 vertical** cuts (Reels/Shorts/Ads).\n"
            "• **Turnaround:** **5–7 days**."
        ),
        "action": {"label": "Enquire About Brand Film", "serviceName": "Brand Films & Video"},
        "followUps": ["Do you write the script too?", "Can you pair a film with a website?"],
    },
    {
        "id": "film_script_audio",
        "phrases": ["write the script", "voiceover", "music", "sound design", "storyboard", "raw footage", "need to shoot"],
        "keywords": ["script", "voiceover", "audio", "sound", "music", "storyboard", "shoot", "camera", "footage"],
        "weight": 2.9,
        "reply": (
            "{name_hi}you don't need a camera crew or a script ready — we handle the creative heavy lifting.\n"
            "• **Concept & Script:** We write the narrative hook and visual storyboard for your approval first.\n"
            "• **Studio 3D & Compositing:** Photorealistic 3D product renders & scenes — no physical shoot logistics required.\n"
            "• **Licensed Audio:** Custom sound design, licensed music bed, and optional studio voiceover."
        ),
        "action": {"label": "Commission a Brand Film", "serviceName": "Brand Films & Video"},
        "followUps": ["Brand film turnaround", "How pricing works"],
    },

    # --- UI/UX, BRANDING & STUDIO CONCIERGE ---
    {
        "id": "ui_ux_design",
        "phrases": ["ui ux", "ui/ux", "app design", "figma", "saas dashboard", "mobile app", "user experience", "wireframe"],
        "keywords": ["ui", "ux", "figma", "prototype", "prototypes", "dashboard", "dashboards", "wireframe", "interface", "mobile", "saas"],
        "weight": 2.7,
        "reply": (
            "{name_hi}great UI/UX means nobody ever squints and asks *'wait, where do I click?'*\n"
            "• **Scope:** Web & mobile app interfaces, complex SaaS dashboards, interactive Figma prototypes, and scalable component kits.\n"
            "• **Conversion Focus:** UX audits and frictionless user flows.\n"
            "• **Turnaround:** **2–3 weeks** fast-track (and yes, we can build the production frontend too)."
        ),
        "action": {"label": "Enquire About UI/UX Design", "serviceName": "UI/UX & App Design"},
        "followUps": ["Website timelines & scope", "How does your 4-phase process work?"],
    },
    {
        "id": "brand_identity",
        "phrases": ["logo design", "brand identity", "branding", "rebrand", "packaging", "typography", "brand guidelines"],
        "keywords": ["logo", "logos", "brand", "identity", "monogram", "typography", "packaging", "guidelines", "rebrand", "poster"],
        "weight": 2.7,
        "reply": (
            "{name_hi}friends don't let friends launch with a generic template logo.\n"
            "• **Identity Pack:** Custom logo marks & monograms, expressive typography palettes, and complete brand guidelines.\n"
            "• **Collateral:** Social media creative toolkits, packaging & unboxing concepts, and editorial print.\n"
            "• **Turnaround:** **2–3 weeks**."
        ),
        "action": {"label": "Enquire About Brand Identity", "serviceName": "Logo & Brand Identity"},
        "followUps": ["Can you build our website after branding?", "How pricing works"],
    },
    {
        "id": "launch_suite_concierge",
        "phrases": ["launch suite", "enquiries suite", "studio desk", "chatbot", "whatsapp integration", "crm sync", "lead capture"],
        "keywords": ["suite", "bundle", "concierge", "chatbot", "chat", "booking", "crm", "lead", "leads", "whatsapp", "enquiries"],
        "weight": 2.8,
        "reply": (
            "{name_hi}the **Launch + Enquiries Suite** turns your website from a passive page into a 24/7 booking machine.\n"
            "• **Flagship Website + Studio Desk:** Custom site paired with an in-house Python concierge (like me!) tuned to your brand.\n"
            "• **Smart Routing:** Instant lead qualification, email alerts, CRM sync, and direct WhatsApp handoff.\n"
            "• **Zero SaaS Tax:** Delivered in **~3 weeks** with zero monthly chatbot subscription fees."
        ),
        "action": {"label": "Enquire About Launch Suite", "serviceName": "Full Launch Suite"},
        "followUps": ["How does lead routing work?", "How pricing works"],
    },

    # --- PROCESS, REVISIONS, TIMELINES & LOGISTICS ---
    {
        "id": "process_phases",
        "phrases": ["how do you work", "your process", "4 phases", "milestones", "scope drift", "how many revisions", "feedback"],
        "keywords": ["process", "workflow", "milestone", "milestones", "phase", "phases", "revision", "revisions", "feedback", "staging", "drift"],
        "weight": 2.8,
        "reply": (
            "{name_hi}we run on 4 disciplined phases — **Discover → Design → Develop → Deliver**:\n"
            "• **Live Staging Reviews:** You test interactive staging links at each step, not static screenshots.\n"
            "• **Structured Revisions:** Dedicated review rounds at Design and Staging so feedback stays fast and crystal-clear.\n"
            "• **Zero Scope Drift:** Every milestone ends with demonstrable deliverables you approve before we advance."
        ),
        "followUps": ["Website timelines & scope", "How do payments work?"],
    },
    {
        "id": "timelines_rush",
        "phrases": ["how long", "turnaround", "timeline", "deadline", "delivery time", "how fast", "rush", "urgent"],
        "keywords": ["timeline", "timelines", "turnaround", "long", "fast", "days", "weeks", "deadline", "urgent", "rush", "delivery"],
        "weight": 2.8,
        "reply": (
            "{name_hi}here's our studio speed chart:\n"
            "• **Interactive Studio Desk:** 3–5 days\n"
            "• **Cinematic Brand Film:** 5–7 days\n"
            "• **Website / UI/UX / Brand Identity / Launch Suite:** 2–3 weeks\n\n"
            "Have a tight launch event or investor demo? Mention your date in the brief — we occasionally open **priority fast-track slots**."
        ),
        "action": {"label": "Check Fast-Track Availability", "serviceName": "Websites & Web Apps"},
        "followUps": ["How does your 4-phase process work?", "Start a commission"],
    },
    {
        "id": "location_international",
        "phrases": ["where are you located", "based in", "india", "international", "timezone", "remote", "us", "uk", "dubai", "europe"],
        "keywords": ["where", "located", "location", "india", "remote", "international", "global", "timezone", "usa", "uk", "dubai", "country"],
        "weight": 2.8,
        "reply": (
            "{name_hi}The Fabri is an independent creative technology studio **born in India, collaborating globally**.\n"
            "• **Async + Live Calls:** We work seamlessly across IST, GMT, EST, and GST timezones with scheduled director check-ins and live staging links.\n"
            "• **Global Billing:** Invoices and contracts supported worldwide."
        ),
        "followUps": ["How do payments work?", "Start a commission"],
    },
    {
        "id": "portfolio_work",
        "phrases": ["see your work", "portfolio", "case studies", "past projects", "examples", "samples", "showreel"],
        "keywords": ["portfolio", "work", "projects", "examples", "samples", "case", "studies", "showreel", "reel", "clients"],
        "weight": 2.8,
        "reply": (
            "{name_hi}you're actually standing inside our flagship showcase right now!\n"
            "• **Selected Projects:** Scroll to our Showcase & Archive sections to inspect interactive case studies (with full design breakdowns).\n"
            "• **Need niche samples?** Tell me your industry in the Inquiry Form and our directors will send relevant private links."
        ),
        "action": {"label": "Request Industry Samples", "serviceName": "Websites & Web Apps"},
        "followUps": ["Give me ideas for my brand", "Start a commission"],
    },
    {
        "id": "contact_booking",
        "phrases": ["how to start", "book a call", "schedule a meeting", "talk to someone", "contact", "hire you", "whatsapp"],
        "keywords": ["start", "hire", "book", "call", "meeting", "contact", "talk", "commission", "enquiry", "inquiry", "whatsapp", "email"],
        "weight": 2.6,
        "reply": (
            "{name_hi}starting takes less than 60 seconds:\n"
            "• **Option 1 (Fastest):** Click below to open our **Project Inquiry Form** — you'll get a private, itemized proposal within **24 hours**.\n"
            "• **Option 2 (Direct):** Tap **WhatsApp** in the top-right of this chat to message our creative director straight away."
        ),
        "action": {"label": "Open Inquiry Form", "serviceName": "Websites & Web Apps"},
        "followUps": ["What should I put in my brief?", "How do payments work?"],
    },
    {
        "id": "brief_guidance",
        "phrases": ["what should i put in my brief", "what do you need from me", "prepare before starting", "requirements"],
        "keywords": ["brief", "prepare", "requirements", "need from me", "info", "details"],
        "weight": 2.9,
        "reply": (
            "{name_hi}no 40-page spec document needed! Just 4 quick lines are enough to get started:\n"
            "1. **What you're building** (website, brand film, UI/UX, or full suite).\n"
            "2. **Who it's for** (your product, audience, or industry).\n"
            "3. **2–3 references you love** (websites or vibes you admire).\n"
            "4. **Target launch date** so we can reserve your studio slot."
        ),
        "action": {"label": "Fill 60-Second Brief", "serviceName": "Websites & Web Apps"},
        "followUps": ["Website timelines & scope", "How pricing works"],
    },
    {
        "id": "how_are_you",
        "phrases": [
            "how are you", "how are u", "how r u", "how's it going", "hows it going",
            "how are you doing", "what's up", "whats up", "wassup", "kaise ho",
            "kaisa hai", "kaise hain", "kya haal", "all good", "how do you do",
        ],
        "keywords": ["wassup", "howdy"],
        "weight": 2.8,
        "reply": (
            "{name_hi}running at a crisp **60fps** and surviving on virtual espresso — thanks for asking!\n"
            "More importantly, how are *you* doing? Tell me what you're building (or just say **'who am I?'** or **'tell me a joke'**) and let's have some fun with it."
        ),
        "followUps": ["Who am I?", "Tell me a studio joke", "Give me ideas for my brand", "How pricing works"],
    },
    {
        "id": "thanks_bye",
        "phrases": ["thank you", "thanks a lot", "see you", "take care", "good night"],
        "keywords": ["thanks", "thank", "thx", "ty", "dhanyawad", "shukriya", "bye", "goodbye", "cya", "gn"],
        "weight": 2.6,
        "reply": (
            "{name_hi}anytime! You know where to find us whenever inspiration (or a tight deadline) strikes.\n"
            "Whenever you're ready to turn an idea into something extraordinary, just hit **Let's Talk** or drop back in here."
        ),
        "action": {"label": "Open Inquiry Form", "serviceName": "Websites & Web Apps"},
        "followUps": ["Website timelines & scope", "How pricing works"],
    },
    {
        "id": "greetings",
        "phrases": [
            "good morning", "good evening", "good afternoon", "hello there", "hey there",
            "nice to meet you", "ram ram", "radhe radhe", "jai shri ram", "sat sri akal",
            "ni hao", "guten tag", "sab badhiya", "aur bhai",
        ],
        "keywords": [
            "hi", "hii", "hiii", "hello", "helloo", "hey", "heyy", "heyyy", "hiya", "heya",
            "namaste", "namaskar", "pranam", "adaab", "salaam", "assalamualaikum",
            "hola", "bonjour", "ciao", "konnichiwa", "annyeong", "hallo", "ola", "aloha", "salut", "marhaba",
            "yo", "sup", "gm", "morning", "evening", "greetings", "welcome",
        ],
        "weight": 2.5,
        "reply": (
            "Hey{name_bold}! Welcome to **The Fabri**.\n"
            "Tell me a bit about yourself or what you're building — whether it's a 3D flagship website, a cinematic brand film, "
            "or a question about anything in the world, I've got you covered."
        ),
        "followUps": ["Who am I?", "Give me ideas for my brand", "Website timelines & scope", "How pricing works"],
    },
]

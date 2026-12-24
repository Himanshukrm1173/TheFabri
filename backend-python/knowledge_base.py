"""
The Fabri — Comprehensive Reference Knowledge Base (Python)
50+ high-accuracy studio, technical, commercial, and conversational reference entries
with fuzzy typo tolerance, phrase boosting, and industry personalization.
"""

KNOWLEDGE_ENTRIES = [
    # --- PRICING, PAYMENTS & CONTRACTS ---
    {
        "id": "custom_pricing",
        "phrases": ["how much", "what is the price", "pricing", "cost", "rate", "rates", "quote", "estimate", "charges", "fee", "fees", "budget", "package"],
        "keywords": ["price", "pricing", "cost", "rate", "rates", "budget", "fee", "fees", "quote", "estimate", "expensive", "afford", "charges"],
        "weight": 3.2,
        "reply": "Tell us what you need, and we’ll prepare a personalised quote with a clear scope and timeline.",
        "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
        "followUps": ["How do payments work?", "What is included in a website?", "Do I own the source code?"],
    },
    {
        "id": "payment_terms",
        "phrases": ["payment terms", "how do i pay", "installment", "advance", "milestone payment", "invoice", "gst", "upi", "stripe", "currency", "usd", "inr"],
        "keywords": ["payment", "payments", "pay", "installment", "deposit", "advance", "invoice", "gst", "tax", "upi", "bank", "currency", "usd", "inr"],
        "weight": 3.0,
        "reply": "We’ll agree on the scope, payment schedule and costs with you before the project starts.",
        "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
        "followUps": ["How does your 4-phase process work?", "Do you sign an NDA?"],
    },
    {
        "id": "nda_confidentiality",
        "phrases": ["sign an nda", "non disclosure", "confidential", "keep my idea secret", "privacy", "stealth"],
        "keywords": ["nda", "secret", "stealth", "confidential", "privacy", "protect", "patent", "agreement", "contract"],
        "weight": 3.0,
        "reply": (
            "{name_hi}you can request a mutual NDA before sharing sensitive project details."
        ),
        "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
        "followUps": ["Do I own the source code?", "How do payments work?"],
    },
    {
        "id": "ownership_ip",
        "phrases": ["own the code", "source code", "intellectual property", "ip rights", "github", "figma files", "vendor lock"],
        "keywords": ["own", "ownership", "code", "source", "github", "repo", "repository", "rights", "license", "lock-in", "files"],
        "weight": 3.0,
        "reply": (
            "{name_hi}we confirm ownership, source files, usage rights, and any ongoing costs in your quote."
        ),
        "followUps": ["Do you handle hosting & domain?", "What happens after launch?"],
    },

    # --- WEBSITES, TECH STACK, ECOMMERCE & REDESIGNS ---
    {
        "id": "website_overview",
        "phrases": ["build a website", "new website", "business website", "flagship website", "landing page", "web app"],
        "keywords": ["website", "websites", "site", "landing", "flagship", "webapp", "portal", "web"],
        "weight": 2.3,
        "reply": "We build websites and web apps. Typical delivery is within 1 week for simple websites and 1–2 weeks for custom websites. We’ll confirm the timeline for complex projects during enquiry.",
        "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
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
            "• **The Fabri:** Custom React/TypeScript, 3D motion, and clear milestones."
        ),
        "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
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
            "• **Launch:** We build on a private staging link and switch your domain seamlessly once you approve every pixel.\n"
            "• **Turnaround:** A custom website redesign typically takes **1–2 weeks**."
        ),
        "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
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
        "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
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
            "• **Optimised for Speed:** Code-split bundles, lazy-loaded media, and compressed assets tuned for top **Core Web Vitals**.\n"
            "• **Tracking Ready:** Clean GA4 / Plausible / Meta Pixel integration on request."
        ),
        "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
        "followUps": ["Do you handle hosting & domain?", "Website timelines & scope"],
    },
    {
        "id": "hosting_domain",
        "phrases": ["hosting", "domain", "deploy", "deployment", "vercel", "netlify", "cloudflare", "aws", "ssl", "server"],
        "keywords": ["hosting", "host", "domain", "dns", "deploy", "deployment", "vercel", "netlify", "cloudflare", "aws", "ssl", "server"],
        "weight": 2.9,
        "reply": "We’ll discuss hosting options and any separate domain costs with you during enquiry.",
        "followUps": ["What happens after launch?", "Do I own the source code?"],
    },
    {
        "id": "post_launch_support",
        "phrases": ["after launch", "maintenance", "support", "warranty", "bugs", "updates", "future changes"],
        "keywords": ["maintenance", "support", "warranty", "bug", "bugs", "update", "updates", "care", "post-launch"],
        "weight": 2.9,
        "reply": "Tell us what you’d like us to maintain after launch. We’ll agree on support and any ongoing costs with you.",
        "followUps": ["How does your 4-phase process work?", "Start a Project"],
    },

    # --- AI VIDEOS & MOTION ---
    {
        "id": "brand_film",
        "phrases": ["ai video", "ai videos", "brand film", "promo video", "commercial", "product video", "3d video", "social reel", "teaser", "video production"],
        "keywords": ["video", "videos", "film", "films", "commercial", "reel", "reels", "motion", "promo", "teaser", "trailer", "3d", "cinematic"],
        "weight": 2.6,
        "reply": "We create AI videos for product promotions, advertisements, social media and brand campaigns. Typical delivery is within 1 week.",
        "action": {"label": "Make Inquiry", "serviceName": "AI Videos"},
        "followUps": ["Do you write the script too?", "Can you pair an AI video with a website?"],
    },
    {
        "id": "film_script_audio",
        "phrases": ["write the script", "voiceover", "music", "sound design", "storyboard", "raw footage", "need to shoot"],
        "keywords": ["script", "voiceover", "audio", "sound", "music", "storyboard", "shoot", "camera", "footage"],
        "weight": 2.9,
        "reply": "Tell us about the script, voice, music or editing you need for your AI video and we’ll confirm the scope in your quote.",
        "action": {"label": "Make Inquiry", "serviceName": "AI Videos"},
        "followUps": ["AI video turnaround", "How pricing works"],
    },

    # --- UI/UX, BRANDING & STUDIO CONCIERGE ---
    {
        "id": "ui_ux_design",
        "phrases": ["ui ux", "ui/ux", "app design", "figma", "saas dashboard", "mobile app", "user experience", "wireframe"],
        "keywords": ["ui", "ux", "figma", "prototype", "prototypes", "dashboard", "dashboards", "wireframe", "interface", "mobile", "saas"],
        "weight": 2.7,
        "reply": "We design clean, easy-to-use interfaces for websites and mobile apps.",
        "action": {"label": "Make Inquiry", "serviceName": "UI/UX & App Design"},
        "followUps": ["Website timelines & scope", "How does your 4-phase process work?"],
    },
    {
        "id": "brand_identity",
        "phrases": ["logo design", "brand identity", "branding", "rebrand", "packaging", "typography", "brand guidelines"],
        "keywords": ["logo", "logos", "brand", "identity", "monogram", "typography", "packaging", "guidelines", "rebrand", "poster"],
        "weight": 2.7,
        "reply": "We design logos, colour palettes and visual guides to keep your brand consistent.",
        "action": {"label": "Make Inquiry", "serviceName": "Logo & Brand Identity"},
        "followUps": ["Can you build our website after branding?", "How pricing works"],
    },
    {
        "id": "business_automation",
        "phrases": ["business automation", "booking system", "appointment reminders", "google sheets", "lead capture"],
        "keywords": ["automation", "automate", "booking", "leads", "reminders", "enquiries"],
        "weight": 2.8,
        "reply": "We can automate bookings, enquiries, reminders, email notifications and Google Sheets updates. What would you like to automate?",
        "action": {"label": "Make Inquiry", "serviceName": "Business Automation"},
        "followUps": ["What should I put in my brief?", "How pricing works"],
    },

    # --- PROCESS, REVISIONS, TIMELINES & LOGISTICS ---
    {
        "id": "process_phases",
        "phrases": ["how do you work", "your process", "4 phases", "milestones", "scope drift", "how many revisions", "feedback"],
        "keywords": ["process", "workflow", "milestone", "milestones", "phase", "phases", "revision", "revisions", "feedback", "staging", "drift"],
        "weight": 2.8,
        "reply": "Every project starts with understanding your business. We plan, design, build and refine your experience, keeping you involved at every stage.",
        "followUps": ["Website timelines & scope", "How do payments work?"],
    },
    {
        "id": "timelines_rush",
        "phrases": ["how long", "turnaround", "timeline", "deadline", "delivery time", "how fast", "rush", "urgent"],
        "keywords": ["timeline", "timelines", "turnaround", "long", "fast", "days", "weeks", "deadline", "urgent", "rush", "delivery"],
        "weight": 2.8,
        "reply": "Typical delivery\n• AI video: Within 1 week\n• Simple website: Within 1 week\n• Custom website: 1–2 weeks\nWe’ll confirm the timeline for complex projects during enquiry.",
        "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
        "followUps": ["How does your 4-phase process work?", "Start a Project"],
    },
    {
        "id": "location_international",
        "phrases": ["where are you located", "based in", "india", "international", "timezone", "remote", "us", "uk", "dubai", "europe"],
        "keywords": ["where", "located", "location", "india", "remote", "international", "global", "timezone", "usa", "uk", "dubai", "country"],
        "weight": 2.8,
        "reply": "We’re based in India and work with clients worldwide.",
        "followUps": ["How do payments work?", "Start a Project"],
    },
    {
        "id": "portfolio_work",
        "phrases": ["see your work", "customers do you have", "how many clients", "client count", "your clients", "websites you built", "portfolio", "case studies", "past projects", "examples", "samples", "showreel"],
        "keywords": ["portfolio", "work", "projects", "examples", "samples", "case", "studies", "showreel", "reel", "clients", "customers"],
        "weight": 2.8,
        "reply": (
            "Visit the websites we built for +2 Shri Krishna High School, Chewara and Peblo in the Our Work Speaks section."
        ),
        "followUps": ["Give me ideas for my brand", "Start a Project"],
    },
    {
        "id": "contact_booking",
        "phrases": ["how to start", "book a call", "schedule a meeting", "talk to someone", "contact", "hire you", "whatsapp"],
        "keywords": ["start", "hire", "book", "call", "meeting", "contact", "talk", "commission", "enquiry", "inquiry", "whatsapp", "email"],
        "weight": 2.6,
        "reply": "Use Make Inquiry to share your brief or message us on WhatsApp. We’ll respond within 24 hours, including weekends.",
        "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
        "followUps": ["What should I put in my brief?", "How do payments work?"],
    },
    {
        "id": "brief_guidance",
        "phrases": ["what should i put in my brief", "what do you need from me", "prepare before starting", "requirements"],
        "keywords": ["brief", "prepare", "requirements", "need from me", "info", "details"],
        "weight": 2.9,
        "reply": "Share what you’d like us to create, who it’s for and any preferred delivery date. If you need business automation, describe the task you’d like to simplify.",
        "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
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
            "{name_hi}surviving on virtual espresso — thanks for asking!\n"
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
        "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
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
        "reply": "Welcome to The Fabri. Ask us about websites, AI images, AI videos, design, business automation or personalised gifts.",
        "followUps": ["Who am I?", "Give me ideas for my brand", "Website timelines & scope", "How pricing works"],
    },
]

# THE FABRI — Premium Digital Creative Agency Platform

> **"We Don't Just Create. We Make It Matter."**

**THE FABRI** is a world-class digital creative studio engineering flagship web experiences, cinematic AI video productions, responsive brand systems, and intelligent automated workflows.

---

## Visual & Creative Highlights

- **Hero Experience Matching Official Artwork**:
  - Four-pointed star emblem (`✦`) + minimalist brand mark.
  - Floating glass capsule navigation with active indicators & "Let's Talk →".
  - Status badge: `● Creative Studio • Since 2026`.
  - Editorial typography: Geometric sans-serif paired with custom italic serif in deep burgundy/wine red (`#881A22`).
  - Interactive 3D glass refractive infinity loop sculpture.
  - Interactive slider (`01 / 03`) with vertical track progress and slide transitions.
  - Sub-hero **Services Ticker Ribbon**: "Our Services ————" | Web Development | UI/UX Design | AI & Automation | Graphics & Design | Video Production.
  - **Work Preview Row**: "Crafting digital experiences that last." with 3 high-concept preview cards (`Cosmic Peak`, `Obsidian Device`, `Crimson Sun`).
- **Interactive Capabilities (Asymmetric Bento Grid)**:
  - Website Development (React / Next.js / TypeScript / WebGL)
  - AI Video Production (Cinematic diffusion, 4K commercials, social reels)
  - UI/UX Design (Figma systems, micro-interactions, SaaS interfaces)
  - Graphic & Brand Design (Logos, monograms, editorial publications)
  - AI Automation & Chatbots (Autonomous inquiry handlers, CRM sync)
- **Selected Work Portfolio**:
  - Filterable by `All Work`, `Websites`, `AI Videos`, `Graphics`, `UI/UX`, `Branding`.
  - Rich Case Study modal with client goals, deliverables, tech stack, and measurable impact metrics.
- **Methodology (01 Discover, 02 Design, 03 Develop, 04 Deliver)**:
  - Interactive horizontal timeline with guaranteed outputs and milestone breakdown.
- **Transparent Pricing & Packages**:
  - Scoped Business Website (₹20,000 / $250)
  - AI Chatbot & Lead Automation (₹5,000 / $65)
  - Scoped 60s AI Video Promo (₹6,000 / $75)
  - Full Launch + Enquiries Suite (₹23,000 / $290)
  - Instant currency toggle between INR (₹) and USD ($).
- **Interactive Studio AI Assistant**:
  - Floating drawer capable of answering client questions, quoting timelines, and pre-filling project briefs.
- **Client Project Inquiry Engine**:
  - Interactive budget chips, service selector, and live validation connected to the backend API.

---

## Architecture Overview

```
The Fabri2/
├── frontend/                   # React 19 + TypeScript + Vite + Tailwind CSS + Framer Motion
│   ├── src/
│   │   ├── components/         # Navbar, Hero, ServicesBento, Portfolio, Process, About, etc.
│   │   ├── data/               # Projects, Services, Pricing data
│   │   ├── types/              # TypeScript interfaces
│   │   ├── App.tsx             # Main application orchestrator
│   │   └── main.tsx            # Entry point
│   └── public/assets/          # Real video reels, WebP imagery, SVGs, and visual assets
│
├── backend/                    # Node.js + Express + MongoDB (MERN Stack)
│   ├── src/
│   │   ├── models/             # Mongoose schemas (Inquiry, etc.)
│   │   ├── routes/             # REST routes (/api/inquiries, /api/portfolio, /api/chat)
│   │   └── index.js            # Express server (Port 5050)
│   └── package.json
│
└── backend-springboot/         # Spring Boot 3 Enterprise API (Java 17+)
    ├── src/main/java/com/thefabri/
    │   ├── config/             # CORS and security configurations
    │   ├── controller/         # InquiryController, PortfolioController, ChatController, HealthController
    │   ├── model/              # Domain models and DTOs
    │   ├── repository/         # Spring Data MongoDB repositories
    │   └── service/            # Business logic and fallback persistence
    ├── pom.xml                 # Maven configuration
    └── Dockerfile              # Production container build
```

---

## Quick Start

### 1. Run Frontend (React + Vite)

From the project root, start Vite and open the local site:

```bash
npm run dev -- --open
```

The default address is `http://localhost:3000/`. In VS Code, you can also
select **Open Fabri in browser** under **Run and Debug**. Use Vite to preview
the site because the React entry point requires TypeScript and JSX processing.

### 2. Run MERN Backend (Node.js + Express)
```bash
npm run dev:backend
# Accessible at http://localhost:5050
# Health check: http://localhost:5050/api/health
```

### 3. Run Spring Boot Backend (Java 17+)
```bash
cd backend-springboot
mvn clean spring-boot:run
# Accessible at http://localhost:8080
# Health check: http://localhost:8080/api/health
```

---

## Live Services Status

- **Frontend App**: `http://localhost:3000`
- **MERN API**: `http://localhost:5050`
- **Spring Boot API**: Ready to run on `http://localhost:8080` (or Docker)

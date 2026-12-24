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
- **Studio services** — Websites & Web Apps, AI Videos, AI Images, UI/UX & App Design, Logo & Brand Identity and Business Automation. Each card expands to show examples and opens the enquiry form with the service selected.
- **Our Work Speaks** — Links to +2 Shri Krishna High School, Chewara and Peblo.
- **Custom pricing** — The studio prepares a quote for each project. Typical delivery is within a week for simple websites and AI videos, and 1–2 weeks for custom websites. Confirm complex timelines during enquiry.
- **The Fabri Assistant** — Visitors can ask about services and open an enquiry or the separate personal gifts catalogue.
- **Contact** — Both forms open a WhatsApp draft for the visitor to review and send. A separate server request stores the enquiry. Customer email and preferred delivery date are optional.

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

## The Fabri Gifts

Open `/gifts/` on the same origin as the studio. A link such as
`/gifts/?occasion=proposal` preselects an occasion. Professional AI images use
custom quotes. The personal gift catalogue and order API share the INR values
in `backend/src/gift-prices.json`.

## Enquiries and email notifications

Run `npm run build` and `npm test` at the repository root. The production entry
point is `npm start`. In development, run the Node backend on port 5050 for
Vite’s proxy. Route both `POST /api/inquiries` and `POST /api/gift-orders` to
that backend on the same origin. A static preview alone cannot save enquiries.

Only a successful MongoDB write produces a receipt. Review records through
authorised database access. The WhatsApp draft includes the form details.
The visitor must send it in WhatsApp. Neither form processes payments or
uploads files. The team handles gift previews, advances and refunds directly.

See [backend setup](backend/README.md) for private database and SMTP settings.
Keep the notification recipient and sender credentials in server-side secrets.
A receipt confirms storage. It does not establish email or WhatsApp delivery.

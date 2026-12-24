#!/usr/bin/env python3
"""
The Fabri — In-House Python AI Server
Answers BOTH The Fabri studio/enquiry questions AND general world questions
using:
  1. Studio Knowledge Base + Customer Memory + Witty ChatGPT Persona
  2. Safe AST Math Evaluator & Live Date/Time
  3. Optional Local/Cloud LLM (Ollama / Gemini / OpenAI if configured)
  4. Live Wikipedia + DuckDuckGo Instant Answer Lookup for any world topic
"""

import ast
from difflib import SequenceMatcher
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import operator
import os
import random
import re
import urllib.parse
import urllib.request
from datetime import datetime, timezone

from knowledge_base import KNOWLEDGE_ENTRIES

PORT = int(os.environ.get("AI_PORT", "8050"))

SYSTEM_PROMPT = (
    "You are The Fabri Assistant — an ultra-sharp, witty, ChatGPT-style AI assistant "
    "for The Fabri, India's creative technology studio crafting flagship 3D/WebGL websites, "
    "AI videos, AI images, UI/UX, brand identities and business automation. "
    "You can answer ANY question in the world (science, history, coding, math, culture, general knowledge) "
    "with clarity, short structured formatting, and charming wit — AND handle all studio enquiries. "
    "Typical delivery estimates are within 1 week for AI videos, 1 week for simple websites and 1–2 weeks for custom websites. Confirm complex project timelines during enquiry. Offer a personalised quote with scope and timeline. Discuss WhatsApp automation only on specific enquiry. The portfolio only lists +2 Shri Krishna High School, Chewara and Peblo. Do not give client counts or invent results, awards, prices, or guarantees."
)

INDUSTRY_VIBES = [
    (
        ["coffee", "cafe", "roastery", "bakery", "food", "restaurant", "tea", "beverage"],
        "a **caffeine-fueled empire**",
        "Imagine a 3D product reveal where steam literally curls off the cup as visitors scroll — paired with an AI video that makes people smell the roast through their screen.",
    ),
    (
        ["fashion", "clothing", "apparel", "streetwear", "jewelry", "luxury", "perfume", "watch", "skincare", "beauty"],
        "a **high-taste luxury label**",
        "Luxury shouldn't look like a noisy discount store. We'd pair editorial serif typography, smooth lookbook transitions, and a moody AI video so your drops feel museum-grade.",
    ),
    (
        ["saas", "tech", "software", "startup", "ai", "fintech", "app", "platform", "cloud", "crypto", "dev"],
        "a **category-defining tech product**",
        "We combine interactive WebGL product storytelling, razor-sharp UI/UX, and an AI video for your launch.",
    ),
    (
        ["real estate", "architecture", "interior", "property", "villa", "studio", "construction"],
        "an **architectural powerhouse**",
        "Flat PDFs don't sell flagship spaces. We build spatial scroll experiences, tactile gallery modals, and AI videos with 3D views that sell the feeling before the site visit.",
    ),
    (
        ["fitness", "gym", "wellness", "clinic", "doctor", "health", "yoga", "salon", "spa"],
        "a **modern wellness brand**",
        "Calm, trustworthy, and effortless to book. We pair serene quiet-luxury UI with a simple booking and enquiry system.",
    ),
    (
        ["music", "artist", "creator", "podcast", "youtube", "film", "photography", "gaming", "esports"],
        "a **cultural force**",
        "Your digital home should hit just as hard as your work. Think kinetic typography, custom motion reels, and zero cookie-cutter link-in-bio energy.",
    ),
]

# Safe AST operators for math evaluation
_SAFE_OPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
    ast.USub: operator.neg,
    ast.UAdd: operator.pos,
}
_SAFE_FUNCS = {
    "sqrt": math.sqrt,
    "abs": abs,
    "round": round,
    "sin": math.sin,
    "cos": math.cos,
    "tan": math.tan,
    "log": math.log10,
    "ln": math.log,
}
_SAFE_CONSTS = {"pi": math.pi, "e": math.e}


def _eval_ast(node):
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return node.value
    if isinstance(node, ast.Name) and node.id in _SAFE_CONSTS:
        return _SAFE_CONSTS[node.id]
    if isinstance(node, ast.BinOp) and type(node.op) in _SAFE_OPS:
        return _SAFE_OPS[type(node.op)](_eval_ast(node.left), _eval_ast(node.right))
    if isinstance(node, ast.UnaryOp) and type(node.op) in _SAFE_OPS:
        return _SAFE_OPS[type(node.op)](_eval_ast(node.operand))
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id in _SAFE_FUNCS:
        args = [_eval_ast(a) for a in node.args]
        return _SAFE_FUNCS[node.func.id](*args)
    raise ValueError("Unsupported expression")


def try_math_eval(message: str):
    """Evaluate mathematical questions like 'what is 245 * 18?' or 'sqrt(144) + 10'."""
    lower = message.lower().strip()
    cleaned = re.sub(r"^(?:what is|whats|what's|calculate|compute|solve|eval)\s+", "", lower)
    cleaned = cleaned.replace("^", "**").replace("×", "*").replace("÷", "/").rstrip("?.! ")
    if not re.search(r"\d", cleaned):
        return None
    if not re.fullmatch(r"[0-9\s\+\-\*\/\%\(\)\.\,a-zA-Z]+", cleaned):
        return None
    # Must contain at least one operator or math function
    if not (re.search(r"[\+\-\*\/\%]", cleaned) or any(fn in cleaned for fn in _SAFE_FUNCS)):
        return None
    try:
        tree = ast.parse(cleaned, mode="eval")
        val = _eval_ast(tree.body)
        if isinstance(val, float) and val.is_integer():
            val = int(val)
        elif isinstance(val, float):
            val = round(val, 6)
        return str(val)
    except Exception:
        return None


def extract_search_topic(message: str) -> str:
    """Strip conversational prefixes to get the clean encyclopedia/world-knowledge topic."""
    s = message.strip().rstrip("?!. ")
    patterns = [
        r"^(?:can you\s+|please\s+)?(?:tell me about|tell me|explain|define|what is the|what is a|what is an|what is|what are|whats|what's|who is the|who is|who was|who were|where is|when was|how does|how do|meaning of)\s+",
    ]
    for p in patterns:
        s = re.sub(p, "", s, flags=re.IGNORECASE).strip()
    return s


def lookup_world_knowledge(query: str):
    """Query Wikipedia REST Summary + DuckDuckGo Instant Answer for any world topic."""
    topic = extract_search_topic(query)
    if not topic or len(topic) < 2:
        return None

    headers = {"User-Agent": "TheFabriStudioAI/1.0 (https://thefabri.studio)"}

    # 1. Try Wikipedia Search -> Summary
    try:
        search_url = (
            "https://en.wikipedia.org/w/api.php?action=opensearch&limit=1&namespace=0&format=json&search="
            + urllib.parse.quote(topic)
        )
        req = urllib.request.Request(search_url, headers=headers)
        with urllib.request.urlopen(req, timeout=4) as resp:
            search_data = json.loads(resp.read().decode("utf-8"))
            titles = search_data[1] if len(search_data) > 1 else []
            if titles:
                best_title = titles[0].replace(" ", "_")
                sum_url = "https://en.wikipedia.org/api/rest_v1/page/summary/" + urllib.parse.quote(best_title)
                sreq = urllib.request.Request(sum_url, headers=headers)
                with urllib.request.urlopen(sreq, timeout=4) as sresp:
                    sdata = json.loads(sresp.read().decode("utf-8"))
                    extract = sdata.get("extract", "").strip()
                    title = sdata.get("title", topic)
                    if extract and len(extract) > 30 and sdata.get("type") != "disambiguation":
                        # Trim to 2-3 crisp sentences
                        sentences = re.split(r"(?<=[.!?])\s+", extract)
                        concise = " ".join(sentences[:3])
                        return {"title": title, "summary": concise, "source": "Wikipedia"}
    except Exception:
        pass

    # 2. Fallback: DuckDuckGo Instant Answer API
    try:
        ddg_url = (
            "https://api.duckduckgo.com/?q="
            + urllib.parse.quote(topic)
            + "&format=json&no_html=1&skip_disambig=1"
        )
        req = urllib.request.Request(ddg_url, headers=headers)
        with urllib.request.urlopen(req, timeout=4) as resp:
            ddata = json.loads(resp.read().decode("utf-8"))
            abstract = (ddata.get("AbstractText") or ddata.get("Answer") or "").strip()
            heading = ddata.get("Heading") or topic
            if abstract:
                return {"title": heading, "summary": abstract, "source": "DuckDuckGo"}
    except Exception:
        pass

    return None


def extract_user_profile(message: str, history: list, memory: dict = None) -> dict:
    """Extract & merge learned name, business/role, goals, preferences, and explicit facts."""
    mem = memory if isinstance(memory, dict) else {}
    profile = {
        "name": mem.get("name"),
        "business": mem.get("business"),
        "goal": mem.get("goal"),
        "preference": mem.get("preference"),
        "facts": list(mem.get("facts") or [])[-8:],
        "industry_label": None,
        "industry_pitch": None,
    }
    all_user_texts = [
        str(item.get("text", ""))
        for item in history
        if isinstance(item, dict) and item.get("sender") == "user"
    ] + [message]

    joined = " ".join(all_user_texts + ([profile["business"]] if profile["business"] else [])).lower()

    for keywords, label, pitch in INDUSTRY_VIBES:
        if any(re.search(rf"\b{re.escape(kw)}\b", joined) for kw in keywords):
            profile["industry_label"] = label
            profile["industry_pitch"] = pitch
            break

    for txt in all_user_texts:
        name_match = re.search(
            r"\b(?:my name is|call me|i am|i'm|im)\s+([A-Z][a-z]{1,18}|[a-z]{2,15})\b",
            txt,
            re.IGNORECASE,
        )
        if name_match:
            candidate = name_match.group(1).strip()
            blocked = {
                "a", "an", "the", "looking", "trying", "building", "making", "here",
                "asking", "testing", "interested", "broke", "rich", "tired", "hungry",
                "confused", "happy", "ready", "batman", "founder", "developer", "student",
                "designer", "owner", "ceo", "just", "not", "very", "so", "really", "bored",
                "stressed", "excited", "new", "good", "fine", "great",
            }
            if candidate.lower() not in blocked:
                profile["name"] = candidate.capitalize()

        biz_match = re.search(
            r"\b(?:i run|we run|i own|i have|building|launching|my brand is|our company is|i'm a|i am a|im a|we are a)\s+(?:a\s+|an\s+|called\s+)?([a-zA-Z0-9\s\-&]{3,36}?)(?:[.,!?]|$|\s+and\s+|\s+for\s+|\s+with\s+)",
            txt,
            re.IGNORECASE,
        )
        if biz_match:
            phrase = biz_match.group(1).strip()
            if len(phrase) >= 3:
                profile["business"] = phrase

        goal_match = re.search(r"\b(?:i want|we want|i need|we need|looking for)\s+(?:a\s+|an\s+|to\s+)?([^.!?]{4,60})", txt, re.IGNORECASE)
        if goal_match:
            profile["goal"] = goal_match.group(1).strip()

        pref_match = re.search(r"\b(?:i like|i prefer|we prefer|our style is|make it)\s+([^.!?]{3,50})", txt, re.IGNORECASE)
        if pref_match:
            profile["preference"] = pref_match.group(1).strip()

        rem_match = re.search(r"\b(?:remember that|remember|note that|keep in mind)\s+([^.!?]{4,90})", txt, re.IGNORECASE)
        if rem_match:
            fact = rem_match.group(1).strip()
            if fact not in profile["facts"]:
                profile["facts"] = (profile["facts"] + [fact])[-8:]

    return profile


def score_entry(entry: dict, text: str, words: list) -> float:
    """Score a studio knowledge entry using phrase matches, exact word matches, and fuzzy typo tolerance."""
    score = 0.0
    weight = entry.get("weight", 1.0)

    for phrase in entry.get("phrases", []):
        if phrase in text:
            score += 4.2 * weight

    for kw in entry.get("keywords", []):
        if re.search(rf"\b{re.escape(kw)}\b", text):
            score += 1.6 * weight
        elif len(kw) >= 4:
            for w in words:
                if len(w) >= 4 and abs(len(w) - len(kw)) <= 2:
                    if SequenceMatcher(None, w, kw).ratio() >= 0.84:
                        score += 1.2 * weight
                        break

    return score


def generate_python_ai_reply(message: str, history: list, memory: dict = None) -> dict:
    clean = message.strip()
    lower = clean.lower()
    profile = extract_user_profile(clean, history, memory)
    name = profile["name"]
    name_hi = f"{name}, " if name else ""
    name_bold = f" **{name}**" if name else ""
    biz = profile["business"]

    # Explicit "remember that..." learning confirmation
    if re.search(r"\b(remember that|note that|keep in mind)\b", lower):
        return {
            "reply": f"Got it, {name_hi}locked into my memory! I'll use that in our chat from now on.",
            "learned": {k: profile[k] for k in ("name", "business", "goal", "preference", "facts")},
            "followUps": ["What do you know about me?", "Give me ideas for my brand", "How pricing works"],
        }

    # Explicit memory recall ("what do you know about me?", "summarize our chat")
    if re.search(r"\b(what do you know about me|what did i tell you|summarize our chat|remember me)\b", lower):
        bullets = []
        if profile["name"]:
            bullets.append(f"• **Name:** {profile['name']}")
        if profile["business"]:
            bullets.append(f"• **Business / Role:** {profile['business']}")
        if profile["goal"]:
            bullets.append(f"• **Goal:** {profile['goal']}")
        if profile["preference"]:
            bullets.append(f"• **Preference:** {profile['preference']}")
        for f in profile["facts"]:
            bullets.append(f"• **Note:** {f}")
        if bullets:
            return {
                "reply": "Here's what I've learned from our chat so far:\n" + "\n".join(bullets) + "\n\nWant me to scope your next step using this?",
                "learned": {k: profile[k] for k in ("name", "business", "goal", "preference", "facts")},
                "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
                "followUps": ["Give me ideas for my brand", "Website timelines & scope", "How pricing works"],
            }

    # 0A. Math calculations ("what is 245 * 18?", "sqrt(144)")
    math_ans = try_math_eval(clean)
    if math_ans is not None:
        return {
            "reply": f"{name_hi}that comes out to **{math_ans}**.\n(Got another one, or want to calculate a project timeline?)",
            "followUps": ["Who am I?", "Website timelines & scope", "How pricing works"],
        }

    # 0B. Live Date / Time
    if re.search(r"\b(what time|current time|what day|today's date|todays date|what date|what year)\b", lower):
        now = datetime.now()
        return {
            "reply": f"{name_hi}right now it's **{now.strftime('%A, %B %d, %Y at %I:%M %p')}**.\nPerfect time to launch something unforgettable, if you ask me.",
            "followUps": ["Website timelines & scope", "Start a Project"],
        }

    is_followup = (
        len(clean.split()) <= 5
        and not re.search(r"\b(pricing|prices?|costs?|quotes?|how much|portfolio|clients|customers|your work|websites?|sites?|videos?|timelines?|turnaround|delivery time|how long|how fast)\b", lower)
        and bool(re.search(r"\b(more|details|explain|why|how|yes|sure|ok|that|this|it|compare)\b", lower))
    )
    context_blob = lower
    if is_followup and history:
        recent = " ".join(str(h.get("text", "")).lower() for h in history[-2:] if isinstance(h, dict))
        context_blob = f"{lower} {recent}"

    words = re.findall(r"[a-z0-9\-]+", context_blob)

    # 1. Customer asking about themselves ("who am I", "roast me", "about me")
    if re.search(r"\b(who am i|about me|about myself|roast me|what do you think of me|describe me|guess who)\b", lower):
        if profile["industry_label"] and name:
            reply = (
                f"Here's my ChatGPT-grade diagnosis on you, **{name}**:\n"
                f"• You're building {profile['industry_label']} — and you refuse to look average.\n"
                f"• You probably have 29 tabs open right now comparing websites.\n"
                f"• {profile['industry_pitch']}\n\n"
                "A simple website typically takes 1 week and a custom website takes 1–2 weeks."
            )
        elif name or biz:
            who = f"**{name}**" if name else "an ambitious builder"
            what = f" running **{biz}**" if biz else ""
            reply = (
                f"Let's see — you're {who}{what}, which tells me three things:\n"
                "• **High standards:** You didn't settle for a dusty template.\n"
                "• **Zero patience for lag:** You're testing how smooth this site feels right now.\n"
                "• **Main character energy:** You want a brand presence people actually remember.\n\n"
                "Tell me your target launch date and I'll map out your exact studio game plan."
            )
        else:
            reply = (
                "Psychic reading incoming:\n"
                "• You have dangerously good taste (you're here, after all).\n"
                "• You're sipping something caffeinated while silently judging web animations.\n"
                "• You want a digital flagship that makes people say *'wait, who built this?'*\n\n"
                "Drop your name and what you're building — I'll give you a tailored blueprint!"
            )
        return {
            "reply": reply,
            "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
            "followUps": ["Give me ideas for my brand", "Website timelines & scope", "How pricing works"],
        }

    # 2. Superhero / celebrity / playful alter-egos
    if re.search(r"\b(batman|iron man|spiderman|elon|steve jobs|tony stark|god|king|queen)\b", lower) and not re.search(r"\b(who is|what is|about)\b", lower):
        return {
            "reply": (
                f"{name_hi}even Wayne Enterprises and Stark Industries needed a clean frontend.\n"
                "• **Secret-level craft:** Dark-mode 3D WebGL flagships & AI videos.\n"
                "• **Turnaround:** Within 1 week for AI videos, 1 week for simple websites and 1–2 weeks for custom websites.\n"
                "• **Privacy:** Yes, we sign NDAs — Batcave secrets stay in the Batcave."
            ),
            "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
            "followUps": ["AI video turnaround", "Website timelines & scope", "How pricing works"],
        }

    # 3. Budget / broke / student / discount humor
    if re.search(r"\b(broke|no money|cheap|free|discount|student|tight budget)\b", lower):
        return {
            "reply": (
                f"{name_hi}respect the honesty — startup ramen mode is real!\n"
                "While we can't trade a flagship 3D site for exposure or Maggi noodles, here's how we keep it smart:\n"
                "• **Custom Pricing:** Tell us what you need for a quote with a clear scope and timeline.\n"
                "• **Modular start:** Start with an AI video (within 1 week) or a simple website (within 1 week), then scale.\n\n"
                "Share your realistic goal in an enquiry and our directors will suggest the leanest path."
            ),
            "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
            "followUps": ["AI video turnaround", "How pricing works"],
        }

    # 4. "Give me ideas" / "What should I build?"
    if re.search(r"\b(idea|ideas|suggest|recommend|what should i build|help me decide|confused|not sure)\b", lower):
        if profile["industry_pitch"]:
            reply = (
                f"For {profile['industry_label']}, here's what would genuinely print attention right now:\n"
                f"• **The Hook:** {profile['industry_pitch']}\n"
                "• **The Conversion Engine:** A booking desk where visitors can ask questions and send enquiries.\n\n"
                "Want me to turn this into a launch plan?"
            )
        else:
            reply = (
                f"{name_hi}here's the 3-step cheat sheet to picking the right move:\n"
                "• **Need instant hype & ads?** Start with an **AI video** (within 1 week).\n"
                "• **Need credibility & conversions?** Choose a **simple website** (1 week) or **custom website** (1–2 weeks).\n"
                "• **Repetitive tasks?** Ask about booking systems, reminders or other business automation.\n\n"
                "Tell me what industry you're in and I'll customise this!"
            )
        return {
            "reply": reply,
            "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
            "followUps": ["Website timelines & scope", "AI video turnaround", "Business Automation"],
        }

    # 5. Classic client memes
    if re.search(r"\b(make the logo bigger|make it pop)\b", lower):
        return {
            "reply": (
                f"{name_hi}\"make the logo bigger\" just gave our art director a mild eye twitch — luckily our espresso budget covers therapy.\n"
                "• **Need speed?** We typically deliver AI videos within **1 week**.\n"
                "• **Need a full site?** A simple website takes **1 week** and a custom website takes **1–2 weeks**."
            ),
            "action": {"label": "Make Inquiry", "serviceName": "AI Videos"},
            "followUps": ["AI video turnaround", "Website timelines & scope"],
        }

    # 6. Jokes & banter
    if re.search(r"\b(joke|funny|laugh|entertain|bored|meme)\b", lower):
        jokes = [
            "Why did the founder fire their old agency?\nBecause the **'Loading...'** spinner had more screen time than their actual product.",
            "How many designers does it take to change a lightbulb?\nNone — they just dim the room, add a 3D marble statue, and call it **'Quiet Luxury.'**",
            "Client: *'Can we launch tomorrow?'*\nUs: *'Sure, if you want a website that just says Hello World in Comic Sans.'* (Allow 1 week for a simple website or 1–2 weeks for a custom website.)",
        ]
        return {
            "reply": f"{name_hi}{random.choice(jokes)}\n\nReady to build something your competitors won't laugh at?",
            "followUps": ["Roast me", "Give me ideas for my brand", "Start a Project"],
        }

    # 7. Meta / "Are you AI / ChatGPT / Python?"
    if re.search(r"\b(are you ai|are you a bot|chatgpt|robot|human|python|how are you built)\b", lower) and not re.search(r"\b(what is python|who invented)\b", lower):
        return {
            "reply": (
                f"{name_hi}I'm The Fabri's **in-house Python AI** — think ChatGPT after three double espressos and an art-direction degree.\n"
                "• I can answer **general world questions**, math, and tech topics.\n"
                "• I remember your brand context across the chat.\n"
                "• And I scope websites, 3D motion, AI videos, SEO, and timelines in seconds."
            ),
            "followUps": ["Who am I?", "What is quantum computing?", "How pricing works"],
        }

    # 8. Customer just introduced themselves or their business
    if (name or biz) and re.search(r"\b(my name is|call me|i am|i'm|im|i run|we run|launching|building)\b", lower) and len(clean.split()) <= 16:
        who = f"**{name}**" if name else "friend"
        what = f" for **{biz}**" if biz else ""
        extra = f"\n\n{profile['industry_pitch']}" if profile["industry_pitch"] else ""
        return {
            "reply": (
                f"Nice to meet you, {who}! Crafting something standout{what} is literally our favorite excuse to skip sleep.{extra}\n\n"
                "What's on your radar first — a **3D/interactive website**, an **AI video**, **AI images** or **Business Automation**?"
            ),
            "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
            "followUps": ["Who am I?", "Website timelines & scope", "How pricing works"],
        }

    # 9. Multi-service combo detection (website + AI video)
    wants_web = any(re.search(rf"\b{kw}\b", context_blob) for kw in ["website", "web", "site", "landing", "3d", "webgl"])
    wants_film = any(re.search(rf"\b{kw}\b", context_blob) for kw in ["video", "videos", "film", "commercial", "reel", "motion"])
    if wants_web and wants_film:
        return {
            "reply": (
                f"{name_hi}we can build your website and create an AI video for it.\n"
                "• **AI video (within 1 week):** Product videos, adverts or social media reels.\n"
                "• **Website:** 1 week for a simple website or 1–2 weeks for a custom website featuring your AI video.\n"
                "• **Custom Pricing:** We can quote both together."
            ),
            "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
            "followUps": ["How pricing works", "How does your 4-phase process work?"],
        }

    # 10. Score Studio Knowledge Base Entries
    best_entry = None
    best_score = 0.0
    for entry in KNOWLEDGE_ENTRIES:
        sc = score_entry(entry, context_blob, words)
        if sc > best_score:
            best_score = sc
            best_entry = entry

    if best_entry and best_score >= 2.2:
        reply_text = best_entry["reply"].format(name_hi=name_hi, name_bold=name_bold)
        return {
            "reply": reply_text,
            "action": best_entry.get("action"),
            "followUps": best_entry.get("followUps", []),
        }

    # 11. World Knowledge Engine (Wikipedia + DuckDuckGo Instant Answer)
    world = lookup_world_knowledge(clean)
    if world:
        return {
            "reply": (
                f"**{world['title']}**\n"
                f"{world['summary']}\n\n"
                f"*Need to turn an idea around {world['title']} into a website, AI video, or brand? Just say the word.*"
            ),
            "followUps": ["Ask another world question", "Give me ideas for my brand", "How pricing works"],
        }

    # 12. Low-threshold studio match if world lookup found nothing
    if best_entry and best_score >= 1.2:
        reply_text = best_entry["reply"].format(name_hi=name_hi, name_bold=name_bold)
        return {
            "reply": reply_text,
            "action": best_entry.get("action"),
            "followUps": best_entry.get("followUps", []),
        }

    # 13. Smart open-ended fallback
    snippet = clean[:70] + ("…" if len(clean) > 70 else "")
    return {
        "reply": (
            f"{name_hi}interesting angle on *\"{snippet}\"* — I like how your brain works.\n"
            "You can ask me **anything in the world** (science, history, math, coding, famous people) OR ask about **The Fabri** (websites, 3D motion, AI videos, pricing, timelines, NDAs).\n\n"
            "Try asking something specific or tap a topic below!"
        ),
        "action": {"label": "Make Inquiry", "serviceName": "Websites & Web Apps"},
        "followUps": ["What is quantum computing?", "Give me ideas for my brand", "How pricing works"],
    }


def try_external_llm(message: str, history: list):
    """Optional hook for Ollama (local), Gemini, or OpenAI if configured."""
    # 1. Local Ollama (http://127.0.0.1:11434) if running
    ollama_url = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434/api/chat")
    try:
        ollama_payload = {
            "model": os.environ.get("OLLAMA_MODEL", "llama3.2"),
            "stream": False,
            "messages": [{"role": "system", "content": SYSTEM_PROMPT}]
            + [
                {
                    "role": "user" if h.get("sender") == "user" else "assistant",
                    "content": str(h.get("text", "")),
                }
                for h in history[-6:]
                if isinstance(h, dict)
            ]
            + [{"role": "user", "content": message}],
        }
        oreq = urllib.request.Request(
            ollama_url,
            data=json.dumps(ollama_payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(oreq, timeout=2.5) as oresp:
            odata = json.loads(oresp.read().decode("utf-8"))
            otext = odata.get("message", {}).get("content", "").strip()
            if otext:
                return {"reply": otext, "engine": "python-ollama"}
    except Exception:
        pass

    # 2. OpenAI API if OPENAI_API_KEY is set
    api_key = os.environ.get("OPENAI_API_KEY")
    if api_key:
        try:
            payload = {
                "model": os.environ.get("OPENAI_MODEL", "gpt-4o-mini"),
                "messages": [{"role": "system", "content": SYSTEM_PROMPT}]
                + [
                    {
                        "role": "user" if h.get("sender") == "user" else "assistant",
                        "content": str(h.get("text", "")),
                    }
                    for h in history[-6:]
                    if isinstance(h, dict)
                ]
                + [{"role": "user", "content": message}],
                "temperature": 0.8,
                "max_tokens": 300,
            }
            req = urllib.request.Request(
                "https://api.openai.com/v1/chat/completions",
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {api_key}",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                text = data["choices"][0]["message"]["content"].strip()
                return {"reply": text, "engine": "python-openai"}
        except Exception:
            pass

    return None


class FabriAIHandler(BaseHTTPRequestHandler):
    def _send_json(self, status: int, body: dict):
        raw = json.dumps(body).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self):
        self._send_json(200, {"ok": True})

    def do_GET(self):
        if self.path in ("/health", "/api/chat/health"):
            self._send_json(
                200,
                {
                    "status": "healthy",
                    "service": "The Fabri Python AI Engine",
                    "entries": len(KNOWLEDGE_ENTRIES),
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                },
            )
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        if self.path not in ("/api/chat", "/chat"):
            self._send_json(404, {"error": "Not found"})
            return

        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            payload = json.loads(raw.decode("utf-8"))
        except json.JSONDecodeError:
            self._send_json(400, {"error": "Invalid JSON"})
            return

        message = str(payload.get("message", "")).strip()
        history = payload.get("history", [])
        memory = payload.get("memory", {})
        if not isinstance(history, list):
            history = []

        if not message:
            self._send_json(400, {"error": "Message content is required."})
            return

        llm_result = try_external_llm(message, history)
        if llm_result:
            self._send_json(
                200,
                {
                    "success": True,
                    **llm_result,
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                },
            )
            return

        result = generate_python_ai_reply(message, history, memory)
        self._send_json(
            200,
            {
                "success": True,
                **result,
                "engine": "python-inhouse-ai",
                "timestamp": datetime.now(timezone.utc).isoformat(),
            },
        )

    def log_message(self, format, *args):
        pass


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), FabriAIHandler)
    print(f"✓ The Fabri Python AI Server running on http://127.0.0.1:{PORT}")
    server.serve_forever()

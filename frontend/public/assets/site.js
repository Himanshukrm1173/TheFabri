"use strict";

const navToggle = document.querySelector(".menu-toggle");
navToggle.addEventListener("click", () => {
  navToggle.setAttribute("aria-expanded", String(navToggle.getAttribute("aria-expanded") === "false"));
});
document.querySelectorAll("[data-year]").forEach(el => {
  el.textContent = new Date().getFullYear();
});

const contact = window.FABRI_CONTACT || {};
const contactMethods = [];
if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email || "")) {
  contactMethods.push(["mailto:" + contact.email, contact.email]);
}
if (/^\d{8,15}$/.test(contact.whatsapp || "")) {
  contactMethods.push(["https://wa.me/" + contact.whatsapp, "Message us on WhatsApp"]);
}
if (contactMethods.length) {
  document.querySelectorAll("[data-contact-links]").forEach(box => {
    box.replaceChildren(...contactMethods.map(([url, label]) => {
      const a = document.createElement("a");
      a.href = url;
      a.textContent = label;
      return a;
    }));
  });
}

const enquiry = document.querySelector("#enquiry");
if (enquiry) {
  const selected = new URLSearchParams(location.search).get("offer");
  const offerField = enquiry.elements.offer;
  if ([...offerField.options].some(option => option.value === selected)) {
    offerField.value = selected;
  }
  const timeline = enquiry.elements.timeline;
  const syncEnquiryMode = () => {
    const requestingCall = offerField.value === enquiry.dataset.demoOffer;
    enquiry.querySelector("[data-enquiry-heading]").textContent = requestingCall ? "Request a demo call" : "Project enquiry";
    enquiry.querySelector("[data-call-note]").hidden = !requestingCall;
    enquiry.querySelector("[data-time-label]").textContent = requestingCall ? "Preferred date, time and time zone" : "Timeline";
    enquiry.querySelector("[data-time-optional]").hidden = requestingCall;
    enquiry.querySelector("[data-submit-label]").textContent = requestingCall ? "Request demo call" : "Send enquiry";
    timeline.placeholder = requestingCall ? "e.g. Tuesday, 4 pm IST" : "e.g. Launching in four weeks";
    timeline.required = requestingCall;
  };
  offerField.addEventListener("change", syncEnquiryMode);
  syncEnquiryMode();
  enquiry.addEventListener("submit", async event => {
    event.preventDefault();
    const status = enquiry.querySelector(".form-status");
    if (["localhost", "127.0.0.1", "[::1]", ""].includes(location.hostname)) {
      status.textContent = "This local preview can check the form. Submit on the live site to send an enquiry.";
      return;
    }
    const submit = enquiry.querySelector('[type="submit"]');
    const formData = new URLSearchParams(new FormData(enquiry));
    submit.disabled = true;
    status.textContent = "Sending your enquiry…";
    try {
      const response = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString()
      });
      if (!response.ok) throw new Error("Submission could not be confirmed");
      location.assign("thanks.html");
    } catch {
      status.textContent = "We couldn’t send that enquiry. Your brief is still here. Try again shortly.";
    } finally {
      submit.disabled = false;
    }
  });
}

const admissions = document.querySelector("[data-admissions]");
if (admissions) {
  const responses = {
    courses: "The fictional institute offers Foundation and Entrance Prep. A live assistant would show the batches and dates your team has approved.",
    eligibility: "For this concept, Foundation is for Classes 9–10 and Entrance Prep is for Classes 11–12. Your team would set the actual eligibility rules.",
    callback: "A live assistant could capture your preferred time and contact details and pass them to admissions. This example ends here."
  };
  const log = admissions.querySelector(".mini-log");
  admissions.querySelectorAll("[data-example]").forEach(button => {
    button.addEventListener("click", () => {
      const question = document.createElement("strong");
      question.textContent = button.textContent;
      const answer = document.createElement("p");
      answer.textContent = responses[button.dataset.example];
      log.replaceChildren(question, answer);
    });
  });
}

const packageLink = ["Compare packages", "pricing.html#packages"];
const individualLink = ["See individual prices", "pricing.html#individual"];
function enquiryLink(offer) {
  return ["Send a project enquiry", "contact.html" + (offer ? "?offer=" + encodeURIComponent(offer) : "")];
}

const topics = [
  { id: "demo-call", match: /(?:book|schedule|request).{0,22}(?:call|demo)|demo call|discovery call/,
    reply: "You can request a 20-minute demo call. Suggest a time and include your time zone, and we’ll confirm by email.", link: ["Book a demo call", "contact.html?offer=20-minute%20demo%20call#enquiry"] },
  { id: "business", match: /business launch|starter bundle|starter package/,
    reply: "Business Launch combines a starter website, logo, contact form, and domain and hosting setup. We quote it once we agree the pages, assets and hosting needs.", link: enquiryLink("Business Launch") },
  { id: "launch", match: /launch\s*(?:\+|and|with)\s*enquir|\b23[,. ]?000\b|\b23k\b|website (?:and|with|plus|\+) (?:a )?(?:ai )?(?:chat)?bot|site with (?:a )?(?:chat)?bot|website chatbot bundle/,
    reply: "Launch + Enquiries is ₹23,000. It includes a business website, website FAQ chatbot with enquiry capture, logo and one agreed product design deliverable. Hosting renewals, platform usage, extra channels and maintenance can add recurring costs.", link: enquiryLink("Launch + Enquiries") },
  { id: "product", match: /product launch|launch my product|launch a product|launch campaign/,
    reply: "Product Launch combines a product landing page, product graphics, one scoped AI promo video and launch branding. We quote the bundle around your product and campaign.", link: enquiryLink("Product Launch") },
  { id: "complete", match: /complete brand|full brand launch|all services|everything together/,
    reply: "Complete Brand Launch can include a website and FAQ chatbot, brand identity, promotional video, and launch graphics or packaging design. We agree on the deliverables and quote them together.", link: enquiryLink("Complete Brand Launch") },
  { id: "care", match: /maintenance|monthly care|monthly content|ongoing support|after launch/,
    reply: "Monthly Care & Content covers an agreed amount of website maintenance, chatbot updates and creative work such as graphics, thumbnails or video. The fee depends on the quantity and support you need.", link: enquiryLink("Monthly Care & Content") },
  { id: "hosting", match: /hosting|domain|renewal|recurring|running costs|subscriptions?/,
    reply: "We can set up your domain and hosting and agree who owns the accounts. Registration, renewals, hosting, chatbot platform or AI usage and channel charges are listed separately in your quote.", link: ["Website scope", "websites.html"] },
  { id: "integration", match: /whatsapp|instagram|crm|integrat|booking|language|multilingual|botpenguin/,
    reply: "We can assess integrations such as WhatsApp, booking and CRM handoff. They need a separate scope because they can require channel approval, subscriptions or per-message charges. The exact platform is chosen for each project.", link: ["Explore chatbots", "chatbots.html"] },
  { id: "packaging", match: /packaging|label design|product design|mockup|print/,
    reply: "We can quote a product asset, mockup, label or packaging artwork. The ₹23,000 Launch + Enquiries package includes one agreed product design deliverable. Define which item and formats you need. Printing and manufacturing are separate.", link: enquiryLink("Product & Packaging Design") },
  { id: "logo", match: /logo|brand identity|branding/,
    reply: "You can request a logo and brand identity separately. We’ll quote based on concepts, usage and files needed. Logo design is also included in several bundles, including Launch + Enquiries.", link: enquiryLink("Logo & Brand Identity") },
  { id: "graphics", match: /thumbnail|graphics|social design|social media|design/,
    reply: "We create thumbnails, campaign graphics and social assets individually or in an agreed quantity. Share the formats, number of assets and any brand guidelines so we can quote them.", link: enquiryLink("Thumbnails & Graphics") },
  { id: "video", match: /video|promo|reel|60\s*(?:seconds?|sec)|one.minute|\b6[,. ]?000\b|\b6k\b/,
    reply: "A scoped 60-second AI promotional video is ₹6,000. We agree one concept and confirm the script, style, assets, audio, revisions and delivery format in the brief. Shorter reels and extra variants can be quoted separately.", link: enquiryLink("60-second AI Video") },
  { id: "bot", match: /chat\s*bot|\bbot\b|faq|lead capture|handoff|\b5[,. ]?000\b|\b5k\b/,
    reply: "A scoped website FAQ chatbot setup is ₹5,000. It uses approved business information and can collect enquiries or point visitors to a person. Platform and usage costs, custom integrations and extra channels are quoted separately.", link: enquiryLink("Website FAQ Chatbot") },
  { id: "website", match: /website|\bsite\b|landing page|web design|web development|\b20[,. ]?000\b|\b20k\b|ecommerce|online store/,
    reply: "A scoped business website is ₹20,000. We confirm the pages, supplied content, mobile design and enquiry flow before starting. Ecommerce, large catalogues and custom functionality need a separate quote.", link: enquiryLink("Website") },
  { id: "individual", match: /individual|standalone|separately|single service/,
    reply: "Individual services include a website for ₹20,000, website FAQ chatbot setup for ₹5,000 and a scoped 60-second AI video for ₹6,000. Logos, thumbnails, graphics and product or packaging design are custom quotes.", link: individualLink },
  { id: "packages", match: /package|bundle|compar|recommend|which offer|which service/,
    reply: "Business Launch covers the basics. Launch + Enquiries is ₹23,000 and adds a website FAQ chatbot, logo and scoped product design to your website. Product Launch pairs a landing page with assets and an AI promo. Complete Brand Launch combines web, bot, branding and video. Monthly Care & Content covers ongoing work.", link: packageLink },
  { id: "process", match: /timeline|how long|turnaround|payment|advance|deposit|revisions?|delivery|process|start|lead time|refund|tax/,
    reply: "Share your goal, timing and available assets. We’ll agree the price, deliverables, revisions, external costs, payment terms and estimated timeline before starting. Mention any fixed deadline in your brief.", link: enquiryLink() },
  { id: "work", match: /portfolio|sample|examples?|\bdemo\b|case stud|past work/,
    reply: "Work & Demos has six working website concepts, twelve short concept films with thumbnails and twelve original concept logos. There is also a sample enquiry assistant.", link: ["View concepts", "work.html"] },
  { id: "contact", match: /contact|human|email|phone|talk|book|hire|order|buy|enquire|enquiry|quote/,
    reply: "Use the project enquiry form to tell us your goal, preferred service, timeline and email. The studio can then confirm scope and a quote.", link: enquiryLink() },
];

const launch = document.querySelector("#chat-launch");
const panel = document.querySelector("#chat-panel");
const chatLog = panel.querySelector(".chat-body");
const quick = panel.querySelector(".chat-quick");
const message = panel.querySelector("#message");
let lastTopic = null;
function showMessage(text, user = false, action = null) {
  const box = document.createElement("div");
  box.className = user ? "chat-message is-user" : "chat-message";
  const p = document.createElement("p");
  p.textContent = text;
  box.append(p);
  if (action) {
    const a = document.createElement("a");
    a.textContent = action[0] + " ↗";
    a.href = action[1];
    box.append(a);
  }
  chatLog.append(box);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function respond(raw) {
  const text = raw.toLowerCase().trim().replace(/\s+/g, " ");
  showMessage(raw, true);

  const mainOffers = [topics.find(x => x.id === "website"), topics.find(x => x.id === "bot"), topics.find(x => x.id === "video")];
  const mentioned = mainOffers.filter(offer => offer.match.test(text));
  const bundle = topics.find(x => x.id === "launch");
  const cost = /price|cost|pricing|budget|how much|charge|rate|quote/;
  const followUp = /^(?:and |what about )?(?:how much(?: is it)?|what(?:'s| is) (?:the |its )?(?:cost|price)|price|cost|what(?:'s| is) included|what do i get|tell me more)\??$/;

  if (/^(?:hi|hello|hey|namaste)[!. ]*$/.test(text)) {
    showMessage("Hi! I can help with websites, chatbots, video, design, pricing or finding a package. What are you working on?");
    return;
  }
  if (/^(?:thanks|thank you|great|ok|okay)[!. ]*$/.test(text)) {
    showMessage("Glad to help. You can share a brief with the studio whenever you’re ready.", false, enquiryLink());
    return;
  }

  let match = topics.find(topic => topic.match.test(text));
  if (/^(?:what(?: is|'s) )?(?:your )?(?:email|email address|phone|phone number|whatsapp number)\??$/.test(text)) {
    match = topics.find(topic => topic.id === "contact");
  }
  if (followUp.test(text) && lastTopic) match = lastTopic;
  if (cost.test(text) && mentioned.length === 1 && !["launch","hosting","integration","care","product","business","complete","packaging","logo","graphics"].includes(match?.id)) {
    match = mentioned[0];
  }
  const namedWebsiteBot = /website (?:faq )?chatbot|chatbot (?:for|on) (?:my |a |our )?website/;
  if (namedWebsiteBot.test(text) && match?.id === "bot") {
    lastTopic = match;
    showMessage(match.reply, false, match.link);
    return;
  }
  if (mentioned.length > 1 && match?.id !== "launch" && cost.test(text)) {
    showMessage(mentioned.map(offer => offer.reply.split(". ")[0] + ".").join("\n\n") + "\n\nLaunch + Enquiries combines a business website, FAQ chatbot, logo and one agreed product design for ₹23,000.", false, individualLink);
    return;
  }
  if (bundle.match.test(text) && !/renewal|running cost|monthly fee|hosting fee/.test(text)) match = bundle;
  if (match) {
    lastTopic = match;
    showMessage(match.reply, false, match.link);
    return;
  }
  if (cost.test(text)) {
    showMessage("Website ₹20,000 · Website FAQ chatbot setup ₹5,000 · 60-second AI video ₹6,000 · Launch + Enquiries ₹23,000. Other packages and creative work are quoted to scope.", false, individualLink);
    return;
  }
  showMessage("I can answer questions about The Fabri’s services, packages and project process. For a specific requirement, send the studio a brief so we can confirm what fits.", false, enquiryLink());
}

function toggleChat(open) {
  launch.setAttribute("aria-expanded", String(open));
  panel.hidden = !open;
  if (open) {
    chatLog.scrollTop = chatLog.scrollHeight;
    message.focus({ preventScroll: true });
  } else {
    launch.focus({ preventScroll: true });
  }
}
showMessage("Hi, I’m Fabri Assistant. Ask me about a service, compare prices or find a package for your project.");
["Show packages", "Website pricing", "Chatbot setup", "60-second video", "Talk to the studio"].forEach(prompt => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = prompt;
  button.addEventListener("click", () => respond(prompt === "Talk to the studio" ? "How can I contact the studio?" : prompt));
  quick.append(button);
});
launch.addEventListener("click", () => toggleChat(panel.hidden));
panel.querySelector(".close-chat").addEventListener("click", () => toggleChat(false));
panel.addEventListener("keydown", event => {
  if (event.key === "Escape") toggleChat(false);
});
panel.querySelector(".chat-form").addEventListener("submit", event => {
  event.preventDefault();
  const value = message.value.trim();
  if (value) respond(value);
  message.value = "";
  message.focus();
});

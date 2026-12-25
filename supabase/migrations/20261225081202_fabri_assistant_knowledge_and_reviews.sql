-- Public responses go through the server. Neither table is exposed to the Data API.
create table fabri_private.assistant_knowledge (
  key text primary key check(length(key) between 1 and 100),
  entry jsonb not null check(jsonb_typeof(entry)='object' and octet_length(entry::text) <= 20000),
  revision int not null default 1 check(revision>0),
  updated_at timestamptz not null default now()
);
create table fabri_private.assistant_chats (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check(token_hash ~ '^[a-f0-9]{64}$'),
  consent_version int not null check(consent_version=1),
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revoked boolean not null default false,
  needs_review boolean not null default false,
  turns jsonb not null check(jsonb_typeof(turns)='array' and jsonb_array_length(turns)<=60),
  check(not revoked or turns='[]'::jsonb)
);
create index assistant_chats_recent on fabri_private.assistant_chats(updated_at desc,id) where not revoked;
create index assistant_chats_expiry on fabri_private.assistant_chats(started_at);
revoke all on fabri_private.assistant_chats,fabri_private.assistant_knowledge from public,anon,authenticated,service_role;
alter table fabri_private.assistant_knowledge enable row level security;
alter table fabri_private.assistant_chats enable row level security;
grant select, insert on fabri_private.assistant_knowledge,fabri_private.assistant_chats to fabri_runtime;
grant update(entry,revision,updated_at) on fabri_private.assistant_knowledge to fabri_runtime;
grant update(turns,revoked,needs_review,updated_at) on fabri_private.assistant_chats to fabri_runtime;
create policy assistant_backend on fabri_private.assistant_knowledge to fabri_runtime using(true) with check(true);
create policy assistant_backend on fabri_private.assistant_chats to fabri_runtime using(true) with check(true);

-- Erase expired conversations even when the studio Mac is asleep.
create extension if not exists pg_cron;
select cron.schedule('fabri-expire-shared-chats','14 * * * *',
  $$delete from fabri_private.assistant_chats where started_at <= now() - interval '90 days'$$);

-- Initial public answers, snapshotted from the offline guide.
insert into fabri_private.assistant_knowledge(key,entry) select key,value from jsonb_each($fabri$
{
  "greeting": {
    "answers": [
      "Hey there! 👋 I'm The Fabri Assistant. Got an idea in mind? I can help you explore our services, understand pricing and find the right solution for your project. What would you like to create today?"
    ]
  },
  "service.Websites & Web Apps": {
    "answers": [
      "We build business websites, landing pages, online shops and web apps. What should visitors be able to do on your site?",
      "हम बिज़नेस वेबसाइट, लैंडिंग पेज, ऑनलाइन स्टोर और वेब ऐप बनाते हैं। आप अपनी साइट पर क्या सुविधाएँ चाहते हैं?",
      "Hum business websites, landing pages, online stores aur web apps banate hain. Aapko apni site par kya features chahiye?"
    ]
  },
  "service.AI Videos": {
    "answers": [
      "We create AI videos for product promotions, advertisements, social media and brand campaigns.",
      "हम उत्पादों के प्रचार, विज्ञापनों और सोशल मीडिया के लिए एआई वीडियो बनाते हैं। आपका वीडियो किसके लिए है?",
      "Hum product promotions, ads aur social media ke liye AI videos banate hain. Aapka video kis audience ke liye hai?"
    ]
  },
  "service.AI Images": {
    "answers": [
      "We create AI images for products, fashion, food, advertisements and social media. Professional AI images are quoted separately from The Fabri Gifts.",
      "हम प्रोडक्ट, फ़ैशन, खाने और सोशल मीडिया के लिए एआई तस्वीरें बनाते हैं। व्यावसायिक तस्वीरों की कीमत The Fabri Gifts से अलग है।",
      "Hum products, fashion, food aur social media ke liye AI images banate hain. Business images ki pricing The Fabri Gifts se alag hai."
    ]
  },
  "service.UI/UX & App Design": {
    "answers": [
      "We design clean, easy-to-use interfaces for websites and mobile apps. We can also create wireframes and clickable prototypes.",
      "हम वेबसाइट और मोबाइल ऐप के लिए स्क्रीन, यूज़र फ़्लो और इंटरैक्टिव प्रोटोटाइप डिज़ाइन करते हैं।",
      "Hum websites aur mobile apps ke liye screens, user flows aur clickable prototypes design karte hain."
    ]
  },
  "service.Logo & Brand Identity": {
    "answers": [
      "We design logos, colour palettes and visual guides to keep your brand consistent.",
      "हम आपके ब्रांड के लिए लोगो, रंग, फ़ॉन्ट और विज़ुअल गाइड तैयार करते हैं।",
      "Hum aapke brand ke liye logo, colours, fonts aur visual guidelines design karte hain."
    ]
  },
  "service.Business Automation": {
    "answers": [
      "We can automate bookings, enquiries, reminders, email notifications and Google Sheets updates. What would you like to automate?",
      "हम बुकिंग, पूछताछ, रिमाइंडर, ईमेल और Google Sheets के काम आसान बना सकते हैं। आप कौन सा काम अपने आप करवाना चाहते हैं?",
      "Hum bookings, enquiries, reminders, emails aur Google Sheets updates automate kar sakte hain. Aap kaunsa kaam automate karna chahte hain?"
    ]
  },
  "topic.overview": {
    "answers": [
      "We build websites and web apps, create AI images and videos, design interfaces and brand identities, and automate routine tasks. What are you working on?",
      "हम वेबसाइट और वेब ऐप बनाते हैं, एआई तस्वीरें और वीडियो तैयार करते हैं, ऐप और ब्रांड डिज़ाइन करते हैं और रोज़मर्रा के काम ऑटोमेट करते हैं। आपको किस काम में मदद चाहिए?",
      "Hum websites aur web apps banate hain, AI images aur videos create karte hain, UI/UX aur branding design karte hain aur routine tasks automate karte hain. Aapko kis cheez mein help chahiye?"
    ]
  },
  "topic.about": {
    "answers": [
      "The Fabri is an independent creative and technology studio based in India. We work with businesses, brands and creators worldwide.",
      "The Fabri भारत में स्थित एक स्वतंत्र क्रिएटिव और टेक्नोलॉजी स्टूडियो है। हम दुनिया भर के व्यवसायों, ब्रांड और क्रिएटर्स के साथ काम करते हैं।",
      "The Fabri India mein based ek independent creative aur technology studio hai. Hum duniya bhar ke businesses, brands aur creators ke saath kaam karte hain."
    ]
  },
  "topic.founders": {
    "answers": [
      "Himanshu Kumar founded The Fabri in 2026 with co-founder Anmol Mishra.",
      "The Fabri की शुरुआत 2026 में संस्थापक हिमांशु कुमार और सह-संस्थापक अनमोल मिश्रा ने की थी।",
      "The Fabri ki shuruaat 2026 mein hui thi. Himanshu Kumar founder hain aur Anmol Mishra co-founder hain."
    ]
  },
  "topic.portfolio": {
    "answers": [
      "Our three client websites are +2 Shri Krishna High School in Chewara, Peblo’s promotional website and YEAHCHUTTI’s travel planner. We didn’t build Peblo’s learning platform. Our AI image and video concepts are self-initiated examples.",
      "हमारे तीन क्लाइंट प्रोजेक्ट हैं चेवाड़ा का +2 श्री कृष्ण उच्च विद्यालय, Peblo की प्रचार वेबसाइट और YEAHCHUTTI का ट्रिप प्लानर। Peblo का लर्निंग प्लेटफ़ॉर्म हमने नहीं बनाया। एआई तस्वीरें और वीडियो हमारे अपने नमूने हैं।",
      "Hamare teen client websites hain – Chewara ka +2 Shri Krishna High School, Peblo ki promotional website aur YEAHCHUTTI ka trip planner. Peblo ka learning platform humne nahi banaya. AI images aur videos hamare khud ke concept projects hain."
    ]
  },
  "topic.terms": {
    "answers": [
      "We’ll agree your payment, cancellation and change terms with you privately in the quotation before you pay. Share your scope so the team can confirm the details.",
      "भुगतान, बदलाव और रद्द करने की शर्तें भुगतान से पहले आपके निजी कोटेशन में तय होंगी। प्रोजेक्ट की जानकारी भेजें ताकि टीम आपको पूरी बात समझा सके।",
      "Payment, changes aur cancellation ke terms payment se pehle aapke private quotation mein agree honge. Project details bhejiye, team aapse discuss karegi."
    ]
  },
  "topic.price": {
    "answers": [
      "We quote each project individually. Before payment, you’ll know what’s included, the cost, any extras and the delivery timeline. What would you like us to create?",
      "हर प्रोजेक्ट की कीमत उसकी ज़रूरतों पर तय होती है। भुगतान से पहले हम काम, कुल कीमत, अतिरिक्त खर्च और समय की जानकारी देंगे। आप क्या बनवाना चाहते हैं?",
      "Har project ka quote aapki requirements par depend karta hai. Payment se pehle scope, total cost, extra charges aur delivery timeline clear honge. Aap kya banwana chahte hain?"
    ]
  },
  "topic.urgent": {
    "answers": [
      "What’s your deadline and what needs to be ready by then? The team will check feasibility, pricing and delivery before accepting an urgent project.",
      "आपको क्या और कब तक चाहिए? ज़रूरी प्रोजेक्ट लेने से पहले टीम जाँच करेगी कि काम तय समय में हो सकता है या नहीं, और कीमत व डिलीवरी की पुष्टि करेगी।",
      "Aapko kya aur kab tak chahiye? Urgent project accept karne se pehle team feasibility, pricing aur delivery confirm karegi."
    ]
  },
  "topic.support": {
    "answers": [
      "After your website goes live, we offer 30 days of complimentary technical support for bugs and issues within the original scope. We discuss maintenance and new features separately.",
      "वेबसाइट लॉन्च होने के बाद पहले 30 दिन तय काम से जुड़ी तकनीकी समस्याओं के लिए सहायता मुफ़्त है। नई सुविधाओं और रखरखाव पर अलग से चर्चा होती है।",
      "Website launch ke baad 30 din tak original scope ke bugs aur technical issues ke liye free support milta hai. Maintenance aur naye features alag se discuss hote hain."
    ]
  },
  "topic.process": {
    "answers": [
      "We discover what you need, plan the scope and quote, create the work and deliver it after review. We keep you informed and ask for feedback at key milestones.",
      "हम आपकी ज़रूरत समझते हैं, योजना और कोटेशन तैयार करते हैं, काम बनाते हैं और समीक्षा के बाद सौंपते हैं। अहम पड़ावों पर आपकी राय लेते हैं।",
      "Pehle hum aapki requirements samajhte hain, phir plan aur quote banate hain, kaam create karte hain aur review ke baad deliver karte hain. Key milestones par aapka feedback lete hain."
    ]
  },
  "topic.contact": {
    "answers": [
      "Use Make Inquiry to share your brief or message us on WhatsApp. We’ll respond within 24 hours, including weekends.",
      "आप WhatsApp पर संदेश भेज सकते हैं या फ़ॉर्म भर सकते हैं। हम शनिवार और रविवार सहित 24 घंटे के अंदर जवाब देते हैं।",
      "Aap WhatsApp par message ya form se enquiry bhej sakte hain. Hum weekends par bhi 24 hours ke andar reply karte hain."
    ]
  },
  "topic.whatsappAutomation": {
    "answers": [
      "We discuss WhatsApp automation by specific enquiry. Tell us how you use WhatsApp today and what you’d like to automate.",
      "WhatsApp ऑटोमेशन के लिए टीम को आपकी ज़रूरत अलग से समझनी होगी। आप क्या ऑटोमेट करना चाहते हैं?",
      "WhatsApp automation sirf specific enquiry par discuss hota hai. Aap kaunsa workflow automate karna chahte hain?"
    ]
  },
  "topic.app": {
    "answers": [
      "We offer mobile app UI/UX design and prototypes. The team would need to review any request for full app development before confirming it.",
      "हम मोबाइल ऐप के लिए डिज़ाइन और प्रोटोटाइप बनाते हैं। पूरा ऐप बनाने की पुष्टि टीम आपकी ज़रूरत समझने के बाद ही कर सकती है।",
      "Hum mobile app UI/UX aur prototypes design karte hain. Full app development ka request team review karne ke baad hi confirm kar sakti hai."
    ]
  },
  "topic.review": {
    "answers": [
      "The team would need to review that before I can confirm it. Share your requirements on WhatsApp or review a draft in the enquiry form.",
      "इसकी पुष्टि टीम से करवानी होगी। अपनी ज़रूरतें WhatsApp पर भेजें या फ़ॉर्म में ड्राफ़्ट देखकर पूछताछ करें।",
      "Iski confirmation ke liye team review zaroori hai. Apni requirements WhatsApp par bhejiye ya form mein draft review kijiye."
    ]
  },
  "topic.redirect": {
    "answers": [
      "I’m here to help with The Fabri’s services and creative ideas for your business. Do you have a project in mind?",
      "मैं The Fabri की सेवाओं और आपके व्यवसाय के लिए क्रिएटिव सुझावों में मदद कर सकता हूँ। क्या आप किसी प्रोजेक्ट पर काम कर रहे हैं?",
      "Main The Fabri ki services aur aapke business ke creative ideas mein help kar sakta hoon. Kya aapke paas koi project idea hai?"
    ]
  },
  "topic.drafts": {
    "answers": [
      "I can prepare a draft from our chat. Open Make Inquiry to review, edit and submit it yourself. Nothing has been sent.",
      "मैं हमारी बातचीत से एक ड्राफ़्ट तैयार कर सकता हूँ। फ़ॉर्म में उसे जाँचें, बदलें और ख़ुद भेजें। अभी कुछ नहीं भेजा गया है।",
      "Main chat se ek draft bana sakta hoon. Make Inquiry mein review aur edit karke aap khud submit kar sakte hain. Abhi kuch send nahi hua hai."
    ]
  },
  "topic.feedback": {
    "answers": [
      "The founders report positive feedback from the clients they’ve worked with. We’re also working on new projects. You can explore three verified client websites in Our Work Speaks.",
      "संस्थापकों के मुताबिक ग्राहकों से अच्छी प्रतिक्रिया मिली है। नए प्रोजेक्ट पर भी काम चल रहा है। आप Our Work Speaks में तीन असली क्लाइंट वेबसाइट देख सकते हैं।",
      "Founders ke mutabik clients ka feedback achha raha hai. Naye projects par bhi kaam chal raha hai. Our Work Speaks mein teen client websites dekh sakte hain."
    ]
  },
  "timing.website": {
    "answers": [
      "Simple websites are usually ready within 1 week and custom websites take 1–2 weeks.",
      "साधारण वेबसाइट आमतौर पर एक हफ़्ते में और कस्टम वेबसाइट 1–2 हफ़्तों में बनती है।",
      "Simple websites usually 1 week ke andar aur custom websites 1–2 weeks mein banti hain."
    ]
  },
  "timing.video": {
    "answers": [
      "AI videos are usually ready within 1 week.",
      "एआई वीडियो आमतौर पर एक हफ़्ते में तैयार होते हैं।",
      "AI videos usually 1 week ke andar ready hote hain."
    ]
  },
  "timing.custom": {
    "answers": [
      "We’ll confirm the timeline for this service during enquiry, based on your requirements.",
      "इस काम की समयसीमा पूछताछ के दौरान आपकी ज़रूरत के अनुसार बताई जाएगी।",
      "Is service ki timeline aapki requirements ke hisaab se enquiry par confirm hogi."
    ]
  },
  "timing.starts": {
    "answers": [
      "Timing starts once we have your advance and all required materials. We confirm complex timelines during enquiry.",
      "समय की गिनती अग्रिम भुगतान और सारी ज़रूरी सामग्री मिलने पर शुरू होती है। जटिल काम का समय पूछताछ पर तय होगा।",
      "Timeline advance aur saari required materials milne ke baad start hoti hai. Complex projects ki timeline enquiry par confirm hogi."
    ]
  },
  "idea.food": {
    "answers": [
      "For a café or restaurant, start with a close-up of your signature dish. Cut to the preparation, then finish with a clear invitation to order or visit.",
      "कैफ़े या रेस्तराँ के लिए अपने सबसे ख़ास व्यंजन की झलक दिखाएँ। फिर उसे बनते हुए दिखाएँ और आख़िर में ऑर्डर करने या आने का निमंत्रण दें।",
      "Café ya restaurant ke liye apni signature dish ke close-up se start kijiye. Phir preparation dikhaiye aur end mein order ya visit ka option rakhiye."
    ]
  },
  "idea.product": {
    "answers": [
      "Open with an unexpected close-up, reveal the whole product in use, then show the one benefit you want people to remember.",
      "किसी दिलचस्प बारीकी से शुरुआत करें, फिर पूरा प्रोडक्ट इस्तेमाल होते हुए दिखाएँ और अंत में उसकी एक ख़ासियत पर ज़ोर दें।",
      "Ek interesting close-up se start kijiye, phir product ko use mein dikhaiye aur end mein uska sabse important benefit highlight kijiye."
    ]
  },
  "idea.still": {
    "answers": [
      "Try a matching set of images with a clean product shot, a detail shot and a scene showing the product in everyday use.",
      "एक ही शैली में तीन तस्वीरें आज़माएँ। एक में पूरा उत्पाद, दूसरी में एक ख़ास बारीकी और तीसरी में उसका रोज़मर्रा का इस्तेमाल दिखाएँ।",
      "Ek matching image set try kijiye – clean product shot, ek detail shot aur ek everyday-use scene."
    ]
  },
  "idea.conversion": {
    "answers": [
      "Build the page around one customer goal. Place a clear benefit at the top, show a real example and offer one next step, such as requesting a quote.",
      "पेज पर एक लक्ष्य रखें। सबसे ऊपर ग्राहक का फ़ायदा बताएँ, एक असली उदाहरण दिखाएँ और अगला कदम आसान रखें, जैसे कोटेशन माँगना।",
      "Page ka ek clear goal rakhiye. Upar customer ka benefit, phir real example aur end mein ek action rakhiye, jaise quote request karna."
    ]
  },
  "idea.booking": {
    "answers": [
      "Consider a short booking form that shows available times. Follow it with a confirmation and a reminder, with an easy way to reschedule.",
      "उपलब्ध समय दिखाने वाला छोटा बुकिंग फ़ॉर्म रखें। पुष्टि और रिमाइंडर के साथ समय बदलने का आसान विकल्प दें।",
      "Ek short booking form mein available slots dikhaiye. Confirmation aur reminder ke saath reschedule ka easy option rakhiye."
    ]
  },
  "idea.leads": {
    "answers": [
      "Start with the most repetitive task. For example, send each new enquiry to a shared sheet and flag the ones that still need a reply.",
      "सबसे ज़्यादा दोहराए जाने वाले काम से शुरू करें। जैसे हर पूछताछ को साझा शीट में जोड़ें और जिनका जवाब बाकी है उन्हें अलग दिखाएँ।",
      "Sabse repetitive task se shuru kijiye. Har enquiry ko shared sheet mein add karke pending replies ko flag kar sakte hain."
    ]
  },
  "idea.identity": {
    "answers": [
      "Pick three words for your brand’s personality. Try two logo directions and compare how each looks on a phone screen, packaging and a social post.",
      "अपने ब्रांड के लिए तीन ख़ास शब्द चुनें। दो तरह के लोगो को फ़ोन, पैकेजिंग और सोशल मीडिया पोस्ट पर देखकर तुलना करें।",
      "Brand ko describe karne ke liye teen words chuniye. Do logo options ko phone screen, packaging aur social post par compare kijiye."
    ]
  },
  "idea.interface": {
    "answers": [
      "Choose the most important task in the app. Sketch the shortest path to complete it and test a clickable prototype before committing to the full design.",
      "ऐप का सबसे ज़रूरी काम चुनें और उसे कम से कम चरणों में पूरा करने का तरीका बनाएँ। फिर क्लिक करने योग्य नमूना आज़माएँ।",
      "App ka main task chuniye, uska shortest user flow banaiye aur full design se pehle clickable prototype test kijiye."
    ]
  },
  "idea.combined": {
    "answers": [
      "Try pairing a short teaser with a dedicated landing page. Use the same headline and imagery in both, and give visitors one clear way to enquire.",
      "छोटे टीज़र के साथ एक लैंडिंग पेज आज़माएँ। दोनों में एक जैसी हेडलाइन और तस्वीरें रखें और पूछताछ का एक आसान तरीका दें।",
      "Ek short teaser ko dedicated landing page ke saath pair kijiye. Dono mein same headline aur visual style rakhiye, aur enquiry ka easy option dijiye."
    ]
  },
  "gift.image": {
    "answers": [
      "One personalised AI image with their name and your message.",
      "एक एआई तस्वीर, उनके नाम और आपके संदेश के साथ।",
      "Ek personalised AI image, unke naam aur aapke message ke saath."
    ],
    "name": "Little Surprise",
    "time": "Within 6 hours",
    "details": [
      "One personalised AI image",
      "Their name and your message"
    ],
    "price": 49
  },
  "gift.video": {
    "answers": [
      "One personalised AI image and a 10–15 second AI video.",
      "एक एआई तस्वीर और 10–15 सेकंड का एआई वीडियो।",
      "Ek personalised AI image aur 10–15 second ka AI video."
    ],
    "name": "Sweet Memories",
    "time": "Within 24 hours",
    "details": [
      "One personalised AI image",
      "One AI video, 10–15 seconds long"
    ],
    "price": 199
  },
  "gift.custom-video": {
    "answers": [
      "One AI image and a custom-edited HD video up to 30 seconds, with up to five photos, AI animation, music, transitions, names and messages.",
      "एक एआई तस्वीर और 30 सेकंड तक का एडिट किया हुआ HD वीडियो। इसमें पाँच तक फ़ोटो, एआई एनिमेशन, संगीत, ट्रांज़िशन, नाम और संदेश शामिल हैं।",
      "Ek AI image aur 30 second tak ka custom-edited HD video, 5 tak photos, AI animation, music, transitions, naam aur messages ke saath."
    ],
    "name": "Made Just for You",
    "time": "Within 48 hours",
    "details": [
      "One personalised AI image",
      "A custom-edited HD video up to 30 seconds",
      "AI animation and up to five of your photos",
      "Music, transitions, names and messages"
    ],
    "price": 499
  },
  "gift.greeting": {
    "answers": [
      "A greeting website with your photo and message.",
      "आपकी फ़ोटो और संदेश वाली ग्रीटिंग वेबसाइट।",
      "Aapki photo aur message wali greeting website."
    ],
    "name": "Simple Greeting",
    "time": "Within 24 hours",
    "details": [
      "A personal greeting page",
      "Your photo and message"
    ],
    "price": 299
  },
  "gift.interactive": {
    "answers": [
      "A website that reveals your photos and a personal wish with a tap.",
      "एक टैप पर आपकी फ़ोटो और शुभकामना दिखाने वाली वेबसाइट।",
      "Ek tap par photos aur aapki wish dikhane wali website."
    ],
    "name": "Interactive Surprise",
    "time": "Within 48 hours",
    "details": [
      "A tap-to-reveal surprise",
      "Photos and a personal wish"
    ],
    "price": 499
  },
  "gift.proposal-site": {
    "answers": [
      "A proposal website that tells your story in photos and reveals your question.",
      "फ़ोटो में आपकी कहानी और अन्त में आपका सवाल दिखाने वाली प्रपोज़ल वेबसाइट।",
      "Photos mein aapki story aur end mein aapka sawaal dikhane wali proposal website."
    ],
    "name": "Romantic Proposal",
    "time": "Within 48 hours",
    "details": [
      "Your story in photos",
      "A special reveal for your question"
    ],
    "price": 699
  },
  "gift.custom-site": {
    "answers": [
      "A gift website designed around your idea. We agree on the details and price first.",
      "आपके विचार पर बनी वेबसाइट। काम और कीमत पहले तय करेंगे।",
      "Aapke idea par gift website. Details aur price pehle confirm karenge."
    ],
    "name": "Fully Customised",
    "time": "3–5 days",
    "details": [
      "A site designed around your idea",
      "We agree on the details and price with you first"
    ],
    "price": 999
  },
  "policy.contact": {
    "answers": [
      "You can message The Fabri Gifts on WhatsApp 24/7. We’ll reply as soon as possible.",
      "The Fabri Gifts को WhatsApp पर कभी भी संदेश भेजें। हम जल्द से जल्द जवाब देंगे।",
      "The Fabri Gifts ko WhatsApp par kabhi bhi message kijiye. Hum jald se jald reply karenge."
    ]
  },
  "policy.delivery": {
    "answers": [
      "Delivery {time} after we receive the 50% advance and all required details and photos.",
      "50% एडवांस और सभी ज़रूरी जानकारी व फ़ोटो मिलने के बाद डिलीवरी {time}।",
      "50% advance aur saari zaroori details aur photos milne ke baad delivery {time}."
    ]
  },
  "policy.payment": {
    "answers": [
      "Pay 50% in advance. You’ll see a watermarked preview or a temporary website link. Approve it and pay the balance before final delivery, or decline it for a full refund of your advance.",
      "पहले 50% दें। हम वॉटरमार्क वाला प्रीव्यू या अस्थायी लिंक भेजेंगे। पसन्द आने पर डिलीवरी से पहले बाकी रकम दें। पसन्द न आने पर पूरा एडवांस वापस मिलेगा।",
      "Pehle 50% advance. Watermarked preview ya temporary link dekhiye. Pasand aaye toh delivery se pehle baaki 50% dijiye, warna poora advance refund hoga."
    ]
  },
  "policy.hosting": {
    "answers": [
      "Gift websites include hosting and a shareable link. A custom domain costs extra and we’ll quote it separately.",
      "गिफ्ट वेबसाइट में होस्टिंग और शेयर करने का लिंक शामिल है। कस्टम डोमेन का खर्च अलग है।",
      "Gift website mein hosting aur shareable link included hain. Custom domain ka charge alag hai."
    ]
  }
}
$fabri$::jsonb) on conflict(key) do nothing;

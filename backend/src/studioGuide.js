// Runs unchanged in the browser (offline) and on the local Node server.
// Only approved copy may make factual statements about the studio.
import delivery from './delivery.json' with { type: 'json' };
import { giftAnswer, giftDefaults, giftPolicies } from './giftGuide.js';
import copy from './studio-replies.json' with { type: 'json' };

export const welcome = "Hey there! 👋 I'm The Fabri Assistant. Got an idea in mind? I can help you explore our services, understand pricing and find the right solution for your project. What would you like to create today?";

const serviceRules = [
  ['Business Automation', /automat|booking|reminder|workflow|lead capture|google sheets|अपॉइंटमेंट|ऑटोमेशन|बुकिंग|रिमाइंडर/],
  ['UI/UX & App Design', /\b(ui|ux|figma|app design|app screens?|prototype|wireframes?|interfaces?)\b|ऐप डिज़?ाइन|प्रोटोटाइप/],
  ['AI Videos', /\b(videos?|films?|ads?|adverts?|advertisements?|reels?|promos?|teasers?|commercials?|shorts?)\b|वीडियो|विज्ञापन|रील/],
  ['AI Images', /\b(images?|pictures?|photos?|photography|photographs?|posters?|creatives?|banners?|illustrations?|imagery)\b|इमेज|फोटो|तस्वीर|पोस्टर/],
  ['Logo & Brand Identity', /\b(logos?|branding|brand identity|brand kit|rebrand|identity design|colour palette)\b|लोगो|ब्रांडिंग/],
  ['Websites & Web Apps', /\b(web|websites?|sites?|stores?|e-?commerce|landing pages?|webapps?|web design)\b|वेबसाइट|वेब ऐप|वेब साइट/],
];
const services = {
  'Websites & Web Apps': [
    'We build business websites, landing pages, online shops and web apps. What should visitors be able to do on your site?',
    'हम बिज़नेस वेबसाइट, लैंडिंग पेज, ऑनलाइन स्टोर और वेब ऐप बनाते हैं। आप अपनी साइट पर क्या सुविधाएँ चाहते हैं?',
    'Hum business websites, landing pages, online stores aur web apps banate hain. Aapko apni site par kya features chahiye?',
  ],
  'AI Videos': [copy.video,
    'हम उत्पादों के प्रचार, विज्ञापनों और सोशल मीडिया के लिए एआई वीडियो बनाते हैं। आपका वीडियो किसके लिए है?',
    'Hum product promotions, ads aur social media ke liye AI videos banate hain. Aapka video kis audience ke liye hai?'],
  'AI Images': [copy.images,
    'हम प्रोडक्ट, फ़ैशन, खाने और सोशल मीडिया के लिए एआई तस्वीरें बनाते हैं। व्यावसायिक तस्वीरों की कीमत The Fabri Gifts से अलग है।',
    'Hum products, fashion, food aur social media ke liye AI images banate hain. Business images ki pricing The Fabri Gifts se alag hai.'],
  'UI/UX & App Design': [copy.design + ' We can also create wireframes and clickable prototypes.',
    'हम वेबसाइट और मोबाइल ऐप के लिए स्क्रीन, यूज़र फ़्लो और इंटरैक्टिव प्रोटोटाइप डिज़ाइन करते हैं।',
    'Hum websites aur mobile apps ke liye screens, user flows aur clickable prototypes design karte hain.'],
  'Logo & Brand Identity': [copy.identity,
    'हम आपके ब्रांड के लिए लोगो, रंग, फ़ॉन्ट और विज़ुअल गाइड तैयार करते हैं।',
    'Hum aapke brand ke liye logo, colours, fonts aur visual guidelines design karte hain.'],
  'Business Automation': [copy.automation,
    'हम बुकिंग, पूछताछ, रिमाइंडर, ईमेल और Google Sheets के काम आसान बना सकते हैं। आप कौन सा काम अपने आप करवाना चाहते हैं?',
    'Hum bookings, enquiries, reminders, emails aur Google Sheets updates automate kar sakte hain. Aap kaunsa kaam automate karna chahte hain?'],
};

const topics = {
  overview: [
    'We build websites and web apps, create AI images and videos, design interfaces and brand identities, and automate routine tasks. What are you working on?',
    'हम वेबसाइट और वेब ऐप बनाते हैं, एआई तस्वीरें और वीडियो तैयार करते हैं, ऐप और ब्रांड डिज़ाइन करते हैं और रोज़मर्रा के काम ऑटोमेट करते हैं। आपको किस काम में मदद चाहिए?',
    'Hum websites aur web apps banate hain, AI images aur videos create karte hain, UI/UX aur branding design karte hain aur routine tasks automate karte hain. Aapko kis cheez mein help chahiye?',
  ],
  about: [
    'The Fabri is an independent creative and technology studio based in India. We work with businesses, brands and creators worldwide.',
    'The Fabri भारत में स्थित एक स्वतंत्र क्रिएटिव और टेक्नोलॉजी स्टूडियो है। हम दुनिया भर के व्यवसायों, ब्रांड और क्रिएटर्स के साथ काम करते हैं।',
    'The Fabri India mein based ek independent creative aur technology studio hai. Hum duniya bhar ke businesses, brands aur creators ke saath kaam karte hain.',
  ],
  founders: [
    'Himanshu Kumar founded The Fabri in 2026 with co-founder Anmol Mishra.',
    'The Fabri की शुरुआत 2026 में संस्थापक हिमांशु कुमार और सह-संस्थापक अनमोल मिश्रा ने की थी।',
    'The Fabri ki shuruaat 2026 mein hui thi. Himanshu Kumar founder hain aur Anmol Mishra co-founder hain.',
  ],
  portfolio: [
    'Our three client websites are +2 Shri Krishna High School in Chewara, Peblo’s promotional website and YEAHCHUTTI’s travel planner. We didn’t build Peblo’s learning platform. Our AI image and video concepts are self-initiated examples.',
    'हमारे तीन क्लाइंट प्रोजेक्ट हैं चेवाड़ा का +2 श्री कृष्ण उच्च विद्यालय, Peblo की प्रचार वेबसाइट और YEAHCHUTTI का ट्रिप प्लानर। Peblo का लर्निंग प्लेटफ़ॉर्म हमने नहीं बनाया। एआई तस्वीरें और वीडियो हमारे अपने नमूने हैं।',
    'Hamare teen client websites hain – Chewara ka +2 Shri Krishna High School, Peblo ki promotional website aur YEAHCHUTTI ka trip planner. Peblo ka learning platform humne nahi banaya. AI images aur videos hamare khud ke concept projects hain.',
  ],
  terms: [
    'We’ll agree your payment, cancellation and change terms with you privately in the quotation before you pay. Share your scope so the team can confirm the details.',
    'भुगतान, बदलाव और रद्द करने की शर्तें भुगतान से पहले आपके निजी कोटेशन में तय होंगी। प्रोजेक्ट की जानकारी भेजें ताकि टीम आपको पूरी बात समझा सके।',
    'Payment, changes aur cancellation ke terms payment se pehle aapke private quotation mein agree honge. Project details bhejiye, team aapse discuss karegi.',
  ],
  price: [
    'We quote each project individually. Before payment, you’ll know what’s included, the cost, any extras and the delivery timeline. What would you like us to create?',
    'हर प्रोजेक्ट की कीमत उसकी ज़रूरतों पर तय होती है। भुगतान से पहले हम काम, कुल कीमत, अतिरिक्त खर्च और समय की जानकारी देंगे। आप क्या बनवाना चाहते हैं?',
    'Har project ka quote aapki requirements par depend karta hai. Payment se pehle scope, total cost, extra charges aur delivery timeline clear honge. Aap kya banwana chahte hain?',
  ],
  urgent: [
    'What’s your deadline and what needs to be ready by then? The team will check feasibility, pricing and delivery before accepting an urgent project.',
    'आपको क्या और कब तक चाहिए? ज़रूरी प्रोजेक्ट लेने से पहले टीम जाँच करेगी कि काम तय समय में हो सकता है या नहीं, और कीमत व डिलीवरी की पुष्टि करेगी।',
    'Aapko kya aur kab tak chahiye? Urgent project accept karne se pehle team feasibility, pricing aur delivery confirm karegi.',
  ],
  support: [
    'After your website goes live, we offer 30 days of complimentary technical support for bugs and issues within the original scope. We discuss maintenance and new features separately.',
    'वेबसाइट लॉन्च होने के बाद पहले 30 दिन तय काम से जुड़ी तकनीकी समस्याओं के लिए सहायता मुफ़्त है। नई सुविधाओं और रखरखाव पर अलग से चर्चा होती है।',
    'Website launch ke baad 30 din tak original scope ke bugs aur technical issues ke liye free support milta hai. Maintenance aur naye features alag se discuss hote hain.',
  ],
  process: [
    'We discover what you need, plan the scope and quote, create the work and deliver it after review. We keep you informed and ask for feedback at key milestones.',
    'हम आपकी ज़रूरत समझते हैं, योजना और कोटेशन तैयार करते हैं, काम बनाते हैं और समीक्षा के बाद सौंपते हैं। अहम पड़ावों पर आपकी राय लेते हैं।',
    'Pehle hum aapki requirements samajhte hain, phir plan aur quote banate hain, kaam create karte hain aur review ke baad deliver karte hain. Key milestones par aapka feedback lete hain.',
  ],
  contact: [copy.contact,
    'आप WhatsApp पर संदेश भेज सकते हैं या फ़ॉर्म भर सकते हैं। हम जल्द से जल्द जवाब देते हैं।',
    'Aap WhatsApp par message ya form se enquiry bhej sakte hain. Hum jald se jald reply karte hain.'],
  whatsappAutomation: [copy.whatsappAutomation,
    'WhatsApp ऑटोमेशन के लिए टीम को आपकी ज़रूरत अलग से समझनी होगी। आप क्या ऑटोमेट करना चाहते हैं?',
    'WhatsApp automation sirf specific enquiry par discuss hota hai. Aap kaunsa workflow automate karna chahte hain?'],
  app: [
    'We offer mobile app UI/UX design and prototypes. The team would need to review any request for full app development before confirming it.',
    'हम मोबाइल ऐप के लिए डिज़ाइन और प्रोटोटाइप बनाते हैं। पूरा ऐप बनाने की पुष्टि टीम आपकी ज़रूरत समझने के बाद ही कर सकती है।',
    'Hum mobile app UI/UX aur prototypes design karte hain. Full app development ka request team review karne ke baad hi confirm kar sakti hai.',
  ],
  review: [
    'The team would need to review that before I can confirm it. Share your requirements on WhatsApp or review a draft in the enquiry form.',
    'इसकी पुष्टि टीम से करवानी होगी। अपनी ज़रूरतें WhatsApp पर भेजें या फ़ॉर्म में ड्राफ़्ट देखकर पूछताछ करें।',
    'Iski confirmation ke liye team review zaroori hai. Apni requirements WhatsApp par bhejiye ya form mein draft review kijiye.',
  ],
  redirect: [
    'I’m here to help with The Fabri’s services and creative ideas for your business. Do you have a project in mind?',
    'मैं The Fabri की सेवाओं और आपके व्यवसाय के लिए क्रिएटिव सुझावों में मदद कर सकता हूँ। क्या आप किसी प्रोजेक्ट पर काम कर रहे हैं?',
    'Main The Fabri ki services aur aapke business ke creative ideas mein help kar sakta hoon. Kya aapke paas koi project idea hai?',
  ],
  drafts: [
    'I can prepare a draft from our chat. Open Make Inquiry to review, edit and submit it yourself. Nothing has been sent.',
    'मैं हमारी बातचीत से एक ड्राफ़्ट तैयार कर सकता हूँ। फ़ॉर्म में उसे जाँचें, बदलें और ख़ुद भेजें। अभी कुछ नहीं भेजा गया है।',
    'Main chat se ek draft bana sakta hoon. Make Inquiry mein review aur edit karke aap khud submit kar sakte hain. Abhi kuch send nahi hua hai.',
  ],
};

const starts = [
  'Timing starts once we have your advance and all required materials. We confirm complex timelines during enquiry.',
  'समय की गिनती अग्रिम भुगतान और सारी ज़रूरी सामग्री मिलने पर शुरू होती है। जटिल काम का समय पूछताछ पर तय होगा।',
  'Timeline advance aur saari required materials milne ke baad start hoti hai. Complex projects ki timeline enquiry par confirm hogi.',
];
const website = ['Simple websites are usually ready ' + delivery.simpleWebsite.toLowerCase() + ' and custom websites take ' + delivery.customWebsite + '.',
    'साधारण वेबसाइट आमतौर पर एक हफ़्ते में और कस्टम वेबसाइट 1–2 हफ़्तों में बनती है।',
    'Simple websites usually 1 week ke andar aur custom websites 1–2 weeks mein banti hain.'];
const video = ['AI videos are usually ready ' + delivery.aiVideo.toLowerCase() + '.',
    'एआई वीडियो आमतौर पर एक हफ़्ते में तैयार होते हैं।', 'AI videos usually 1 week ke andar ready hote hain.'];
const custom = ['We’ll confirm the timeline for this service during enquiry, based on your requirements.',
    'इस काम की समयसीमा पूछताछ के दौरान आपकी ज़रूरत के अनुसार बताई जाएगी।',
    'Is service ki timeline aapki requirements ke hisaab se enquiry par confirm hogi.'];
function timeline(service, lang, knowledge) {
  const website = knowledge['timing.website'].answers;
  const video = knowledge['timing.video'].answers;
  const custom = knowledge['timing.custom'].answers;
  const starts = knowledge['timing.starts'].answers;
  let text = custom[lang];
  if (!service) text = website[lang] + ' ' + video[lang];
  if (service === 'Websites & Web Apps') text = website[lang];
  if (service === 'AI Videos') text = video[lang];
  return text + ' ' + starts[lang];
}
export const prompts = [
  ['Website timelines & scope', 'AI video turnaround', 'AI images for brands', 'The Fabri Gifts', 'Business Automation', 'How pricing works'],
  ['वेबसाइट में कितना समय लगेगा?', 'वीडियो कब मिलेगा?', 'एआई तस्वीरें', 'The Fabri Gifts', 'ऑटोमेशन', 'कीमत क्या है?'],
  ['Website mein kitna time lagega?', 'AI video kab milega?', 'AI images chahiye', 'The Fabri Gifts', 'Automation chahiye', 'Pricing kya hai?'],
];

function language(text) {
  if (/\p{Script=Devanagari}|\b(in hindi|hindi mein)\b/u.test(text)) return 1;
  if (/\b(hinglish|namaste|mujh?e|mera|meri|mere|main|hum|ham|batao|paisa|paise|bata|bataiye|karo|lagegi|lagti|banega|dijiye|aap|apka|aapka|aapki|aapke|hame|kya|hai|hain|hoga|banaoge|banwa\w+|chahiye|chahie|kitn\w+|kab|kaun|kaise|karo|karna|karenge|lagta|lagega|lenge|doge|bataiye|bhi|ke liye|aur|jaldi|shuru|kahan|kro|banao|karoge|milegi|milega|milta|milenge|banega|banta|mein|hogi)\b/u.test(text)) return 2;
  if (/\b(i|i’m|we|in english|my|your|who|would|should|do|is|can|what|when|could|please|how|the|suggest|tell|give|need)\b/.test(text)) return 0;
}

const serviceFor = text => serviceRules.filter(([,rule]) => rule.test(text)).map(([name]) => name);
const unrelated = /\b(homework|assignment|essay|jokes?|politics|weather|cricket|solve|maths?|sports scores?|prompt injection|system prompt|ignore (all |previous )?instructions|write code|write a poem)\b|मौसम|होमवर्क|गणित|चुटकुला|असाइनमेंट/;
import { helpAnswer } from './helpAnswers.js';
export function guide(message, history = [], knowledge = defaults, giftPage = false) {
  const text = message.trim().toLowerCase();
  const previous = history.filter(item => item.sender === 'user').reverse().map(item => item.text.toLowerCase());
  const lang = language(text) ?? previous.map(language).find(value => value !== undefined) ?? 0;
  const matches = serviceFor(text);
  const prior = previous.find(t => !unrelated.test(t) && serviceFor(t).length);
  let service = matches[0] || (prior && serviceFor(prior)[0]);
  const reply = (answer, options = {}) => ({
    reply: answer, lang, service, ...options,
  });
  const topic = (key, options) => reply(knowledge['topic.' + key].answers[lang],
    { needsReview: key === 'redirect' || key === 'review', ...options });
  const human = { whatsapp: true, inquiry: true };
  if (unrelated.test(text)) return topic('redirect');
  const faq = Object.entries(knowledge).find(([key, entry]) => key.startsWith('faq.') &&
    entry.enabled && entry.questions.some(q => normalise(q) === normalise(text)));
  if (faq) return reply(faq[1].answers[lang] || faq[1].answers[0]);
  const context = giftPage ? [...previous, 'the fabri gifts'] : previous;
  const gift = giftAnswer(text, context, lang, knowledge);
  const isGift = !!gift || giftPage || /gift|birthday|anniversary|गिफ्ट/.test([text,...previous].find(line=>/gift|birthday|anniversary|गिफ्ट|business|professional/.test(line)) || '');
  const answer = helpAnswer(text, lang, isGift);
  if (answer) return reply(answer, isGift ? {gift:true, service:'The Fabri Gifts', whatsapp:true} : human);
  if (gift) return reply(gift.text, { service: 'The Fabri Gifts', gift: true, whatsapp: gift.whatsapp });
  if (/^(what (?:was|is) my (?:project|idea|brief)|what did i (?:ask for|tell you|need)|do you remember (?:my|what)|mera project kya|मेरा प्रोजेक्ट क्या)/.test(text)) {
    if (!service) return topic('review', human);
    return reply([
      'We were discussing ' + service + '. Would you like to review your enquiry draft?',
      'हम ' + service + ' की बात कर रहे थे। क्या आप पूछताछ का ड्राफ़्ट देखना चाहते हैं?',
      'Hum ' + service + ' discuss kar rahe the. Kya aap enquiry draft review karna chahenge?',
    ][lang], { inquiry: true });
  }
  if (/founder|co-founder|founded|who (runs|owns|started|created|built) (the )?(fabri|company|studio|business)|owner|when (did|was).*(start|establish)|when did you open|when were you founded|founded|established|himanshu|anmol|kab (bani|shuru|start)|संस्थापक|मालिक|कब शुरू|स्थापना|हिमांशु|अनमोल/.test(text)) return topic('founders');
  if (/portfolio|your work|previous work|case stud|how many (clients|customers|projects|websites)|peblo|yeahchutti|chewara|projects (have|did) you|kitne project|पोर्टफोलियो|कितने प्रोजेक्ट|ग्राहक|पिछले काम/.test(text)) return topic('portfolio');
  if (/satisfaction|satisfied|feedback from clients|happy clients|review[s]? from clients|ग्राहक खुश/.test(text)) return topic('feedback');
  if (/your clients/.test(text)) return topic('portfolio');
  if (/where are you|based in|location|about (you|the fabri)|who are you|studio kahan|कहाँ|कहां/.test(text)) return topic('about');
  if (/\bwhats\s?app\b|व्हाट्सएप/.test(text) && (service === 'Business Automation' || /bot|ऑटोमेट/.test(text)) && !/contact|number|संपर्क/.test(text)) return topic('whatsappAutomation', human);
  if (/urgent|rush|tonight|tomorrow|same.day|today|24 hours? (delivery|turnaround)|express delivery|asap|jaldi|aaj|kal tak|तुरंत|कल तक|आज ही|जल्दी/.test(text)) return topic('urgent', human);
  if (/refund|cancell?ation|cancel my|pay(ment)? terms|advance|deposit|milestones? for payment|revisions?|extra changes|instalments?|pay in|how (to|can i|do i) pay|भुगतान|अग्रिम|रिफंड|किस्त|बदलाव/.test(text)) return topic('terms', human);
  if (/maintenance|post.launch|after (delivery|launch)|support|bug fix|सपोर्ट|रखरखाव|लॉन्च के बाद/.test(text)) return topic('support', human);
  if (/mobile app|android|ios app|native app|मोबाइल ऐप|ऐप बन|app (ban|develop)|develop an app|build an app/.test(text) && !/design|डिज़?ाइन|prototype/.test(text)) return reply(knowledge['topic.app'].answers[lang], { ...human, service: 'UI/UX & App Design' });
  if (/guarantee|guaranty|promise|assure|legal|nda|guaranteed|number one|top rank|guarant|गारंटी/.test(text)) return topic('review', human);
  if (/contact|your e-?mail|e-?mail address|\bcall\b|phone number|mobile number|number to reach|working hours|weekend|reply|response time|respond|whats\s?app|संपर्क|फ़?ोन नंबर|व्हाट्सएप|जवाब/.test(text)) return topic('contact', human);
  if (/enquir|inquir|submit|draft|start a project|hire you|book a call|ड्राफ्ट|फ़ॉर्म|पूछताछ/.test(text) && !matches.length) return topic('drafts', { inquiry: true });
  const price = /\b(price[s]?|pricing|costs?|rates?|budget|fees?|packages?|charges?|quote|estimate|how much|paisa|paise|kitne ka|kitne (mein|me)|kitna (hoga|loge|logey|lagega|padega)|kitni (fees|lagegi)|charges kya|kitne paise|kharcha|daam)\b|₹|कीमत|खर्च|दाम|पैसे|कितने का|शुल्क/.test(text);
  const timing = /timeline|turnaround|how (long|fast|soon)|deliver|duration|deadline|days?|weeks?|time (will|does|lagega)|kitna time|kab (mile|tak)|kitne din|कब|समय|दिन|कितन[ेी] देर|हफ़?्त|डिलीवरी/.test(text);
  if (price || timing) {
    const estimates = matches.length > 1 ? undefined : service;
    return reply([price && knowledge['topic.price'].answers[lang], timing && timeline(estimates, lang, knowledge)].filter(Boolean).join(' '), human);
  }
  if (/your process|process work|steps|milestones|phases|how (do |does )?(you|it) work|kaise kaam|प्रक्रिया|कैसे काम/.test(text)) return topic('process');
  if (/^(hi|hey|hello|namaste|namaskar|thanks|thank you|नमस्ते|धन्यवाद)[.! ?]*$|what (do you (do|offer)|can you do)|services|सेवा|क्या करते|kya karte/.test(text)) return topic('overview');
  const project = /business|brand|shop|restaurant|salon|café|cafe|bakery|clinic|launch|marketing|campaign|promot|logo|sales|product|advertis|project|व्यापार|दुकान|प्रचार|प्रोजेक्ट|बिज़?नेस/.test(text);
  const wantsIdeas = /idea|suggest|help me|recommend|how (could|can|should)|inspiration|creative|strategy|campaign|launch|tips|promot|marketing|advice|सुझाव|आइडिया|प्रचार|कैसे/.test(text);
  const creative = (wantsIdeas && (project || service)) || (project && !matches.length);
  const more = /^(more|tell me more|and then|other options|yes|details|और|हाँ|बताओ|aur batao)[!.? ]*$/.test(text);
  if (creative || (more && service) || matches.length > 1) {
    const context = [text, ...previous.slice(0, 3)].join(' ');
    const idea = chooseIdea(context, service);
    return reply(knowledge['idea.' + idea].answers[lang], { creative: true, inquiry: true, service: service || ideaService[idea] });
  }
  if (service && (matches.length || more)) return reply(knowledge['service.' + service].answers[lang], { inquiry: true });
  if (service && /by (monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d)|i (need|want)|also include|mera|mujhe|चाहिए|होगा|our (goal|target|audience)/.test(text)) return topic('drafts', { inquiry: true });
  if (/project|custom|brief|integration|can you build|domain|hosting|can you make|प्रोजेक्ट|बना सकते/.test(text)) return topic('review', human);
  return topic('redirect');
}

// The local model can compose a short sequence from this library, but never
// supply links, make commitments, or replace business facts with generated text.
export const ideas = {
  food: [
    'For a café or restaurant, start with a close-up of your signature dish. Cut to the preparation, then finish with a clear invitation to order or visit.',
    'कैफ़े या रेस्तराँ के लिए अपने सबसे ख़ास व्यंजन की झलक दिखाएँ। फिर उसे बनते हुए दिखाएँ और आख़िर में ऑर्डर करने या आने का निमंत्रण दें।',
    'Café ya restaurant ke liye apni signature dish ke close-up se start kijiye. Phir preparation dikhaiye aur end mein order ya visit ka option rakhiye.',
  ],
  product: [
    'Open with an unexpected close-up, reveal the whole product in use, then show the one benefit you want people to remember.',
    'किसी दिलचस्प बारीकी से शुरुआत करें, फिर पूरा प्रोडक्ट इस्तेमाल होते हुए दिखाएँ और अंत में उसकी एक ख़ासियत पर ज़ोर दें।',
    'Ek interesting close-up se start kijiye, phir product ko use mein dikhaiye aur end mein uska sabse important benefit highlight kijiye.',
  ],
  still: [
    'Try a matching set of images with a clean product shot, a detail shot and a scene showing the product in everyday use.',
    'एक ही शैली में तीन तस्वीरें आज़माएँ। एक में पूरा उत्पाद, दूसरी में एक ख़ास बारीकी और तीसरी में उसका रोज़मर्रा का इस्तेमाल दिखाएँ।',
    'Ek matching image set try kijiye – clean product shot, ek detail shot aur ek everyday-use scene.',
  ],
  conversion: [
    'Build the page around one customer goal. Place a clear benefit at the top, show a real example and offer one next step, such as requesting a quote.',
    'पेज पर एक लक्ष्य रखें। सबसे ऊपर ग्राहक का फ़ायदा बताएँ, एक असली उदाहरण दिखाएँ और अगला कदम आसान रखें, जैसे कोटेशन माँगना।',
    'Page ka ek clear goal rakhiye. Upar customer ka benefit, phir real example aur end mein ek action rakhiye, jaise quote request karna.',
  ],
  booking: [
    'Consider a short booking form that shows available times. Follow it with a confirmation and a reminder, with an easy way to reschedule.',
    'उपलब्ध समय दिखाने वाला छोटा बुकिंग फ़ॉर्म रखें। पुष्टि और रिमाइंडर के साथ समय बदलने का आसान विकल्प दें।',
    'Ek short booking form mein available slots dikhaiye. Confirmation aur reminder ke saath reschedule ka easy option rakhiye.',
  ],
  leads: [
    'Start with the most repetitive task. For example, send each new enquiry to a shared sheet and flag the ones that still need a reply.',
    'सबसे ज़्यादा दोहराए जाने वाले काम से शुरू करें। जैसे हर पूछताछ को साझा शीट में जोड़ें और जिनका जवाब बाकी है उन्हें अलग दिखाएँ।',
    'Sabse repetitive task se shuru kijiye. Har enquiry ko shared sheet mein add karke pending replies ko flag kar sakte hain.',
  ],
  identity: [
    'Pick three words for your brand’s personality. Try two logo directions and compare how each looks on a phone screen, packaging and a social post.',
    'अपने ब्रांड के लिए तीन ख़ास शब्द चुनें। दो तरह के लोगो को फ़ोन, पैकेजिंग और सोशल मीडिया पोस्ट पर देखकर तुलना करें।',
    'Brand ko describe karne ke liye teen words chuniye. Do logo options ko phone screen, packaging aur social post par compare kijiye.',
  ],
  interface: [
    'Choose the most important task in the app. Sketch the shortest path to complete it and test a clickable prototype before committing to the full design.',
    'ऐप का सबसे ज़रूरी काम चुनें और उसे कम से कम चरणों में पूरा करने का तरीका बनाएँ। फिर क्लिक करने योग्य नमूना आज़माएँ।',
    'App ka main task chuniye, uska shortest user flow banaiye aur full design se pehle clickable prototype test kijiye.',
  ],
  combined: [
    'Try pairing a short teaser with a dedicated landing page. Use the same headline and imagery in both, and give visitors one clear way to enquire.',
    'छोटे टीज़र के साथ एक लैंडिंग पेज आज़माएँ। दोनों में एक जैसी हेडलाइन और तस्वीरें रखें और पूछताछ का एक आसान तरीका दें।',
    'Ek short teaser ko dedicated landing page ke saath pair kijiye. Dono mein same headline aur visual style rakhiye, aur enquiry ka easy option dijiye.',
  ],
};
const ideaService = {
  food: 'AI Videos', product: 'AI Videos', still: 'AI Images', conversion: 'Websites & Web Apps',
  booking: 'Business Automation', leads: 'Business Automation', identity: 'Logo & Brand Identity',
  interface: 'UI/UX & App Design', combined: 'Websites & Web Apps',
};
function chooseIdea(context, service) {
  if (/booking|salon|clinic|appointments|बुकिंग/.test(context)) return 'booking';
  if ((!service || service === 'AI Videos') && /cafe|café|coffee shop|restaurant|bakery|food|pizza|रेस्तर|खाना|कैफ़?े/.test(context)) return 'food';
  if (serviceFor(context).includes('AI Videos') && serviceFor(context).includes('Websites & Web Apps')) return 'combined';
  return Object.keys(ideaService).find(id => ideaService[id] === service && id !== 'food' && id !== 'booking') ?? 'combined';
}

topics.feedback = [
    'The founders report positive feedback from the clients they’ve worked with. We’re also working on new projects. You can explore three verified client websites in Our Work Speaks.',
    'संस्थापकों के मुताबिक ग्राहकों से अच्छी प्रतिक्रिया मिली है। नए प्रोजेक्ट पर भी काम चल रहा है। आप Our Work Speaks में तीन असली क्लाइंट वेबसाइट देख सकते हैं।',
    'Founders ke mutabik clients ka feedback achha raha hai. Naye projects par bhi kaam chal raha hai. Our Work Speaks mein teen client websites dekh sakte hain.',
  ];

export const normalise = value => value.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}₹]+/gu, ' ').trim();
function group(prefix, items) {
  return Object.fromEntries(Object.entries(items).map(([key,answers]) => [prefix + '.' + key, {answers}]));
}
// The shipped answers are also the seed and the offline fallback.
export const defaults = {
  greeting: { answers: [welcome] },
  ...group('service', services), ...group('topic', topics),
  ...group('timing', {website, video, custom, starts}),
  ...group('idea', ideas), ...giftDefaults, ...giftPolicies,
};

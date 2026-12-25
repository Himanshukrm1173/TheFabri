// The browser and API both derive the active gift from recent customer turns.
// No extra user profile, storage or model request is needed.
import prices from './gift-prices.json' with { type: 'json' };
import packages from './gift-packages.json' with { type: 'json' };

const gift = /\b(gifts?|gifting|birthdays?|anniversar(?:y|ies)|new year|farewell|graduation|valentines?|romantic proposal|propos(?:e|ing)|festive greetings?|friendship day|gf|bf|girlfriend|boyfriend|wife|husband|tohfa)\b|जन्मदिन|तोहफ़?ा|गिफ्ट|उपहार|सालगिरह|गर्लफ्रेंड/;
const business = /\b(business|commercial|professional|brand[s]?|marketing|product[s]?|ads?|advertising|campaign|shop|company|corporate|logo|automation|store|ecommerce|portfolio|founder[s]?|ui|ux|app design|web apps?)\b|व्यवसाय|बिज़?नेस|ब्रांड|विज्ञापन|लोगो|ऑटोमेशन/;
const site = /\b(websites?|sites?|web pages?|webpages?|web)\b|वेबसाइट|वेब साइट/;
const video = /\b(videos?|clips?|reels?|films?)\b|वीडियो/;
const image = /\b(images?|pictures?|photos?|poster|pic)\b|फोटो|तस्वीर|इमेज/;
const timing = /deliver|timeline|how (long|soon|fast)|turnaround|\b(when|time|hours?|days?|kab|jaldi|aaj|kal|urgent|today|tomorrow)\b|कब|समय|डिलीवरी|जल्दी/;
const contact = /contact|reply|respond|whats\s?app|phone number|working hours|जवाब|संपर्क|व्हाट्सएप/;
const payment = /\b(pay|payment|advance|deposit|refunds?|preview)\b|भुगतान|अग्रिम|रिफंड/;
const followUp = /\b(price|pricing|cost|rate|charge|charges|budget|packages?|options?|plan|more|details|include\w*|get|make|made|create|ideas?|suggest|how much|what about|what else|how do i order|customise|customize|name|message|wish|photo|hosting|domain|kitn\w*|kya|mile\w*|batao|aur)\b|कीमत|क्या|कितन|पैसे|मिलेगा|दाम|और/;
const descriptions = {
  image: ['One personalised AI image with their name and your message.', 'एक एआई तस्वीर, उनके नाम और आपके संदेश के साथ।', 'Ek personalised AI image, unke naam aur aapke message ke saath.'],
  video: ['One personalised AI image and a 10–15 second AI video.', 'एक एआई तस्वीर और 10–15 सेकंड का एआई वीडियो।', 'Ek personalised AI image aur 10–15 second ka AI video.'],
  'custom-video': ['One AI image and a custom-edited HD video up to 30 seconds, with up to five photos, AI animation, music, transitions, names and messages.', 'एक एआई तस्वीर और 30 सेकंड तक का एडिट किया हुआ HD वीडियो। इसमें पाँच तक फ़ोटो, एआई एनिमेशन, संगीत, ट्रांज़िशन, नाम और संदेश शामिल हैं।', 'Ek AI image aur 30 second tak ka custom-edited HD video, 5 tak photos, AI animation, music, transitions, naam aur messages ke saath.'],
  greeting: ['A greeting website with your photo and message.', 'आपकी फ़ोटो और संदेश वाली ग्रीटिंग वेबसाइट।', 'Aapki photo aur message wali greeting website.'],
  interactive: ['A website that reveals your photos and a personal wish with a tap.', 'एक टैप पर आपकी फ़ोटो और शुभकामना दिखाने वाली वेबसाइट।', 'Ek tap par photos aur aapki wish dikhane wali website.'],
  'proposal-site': ['A proposal website that tells your story in photos and reveals your question.', 'फ़ोटो में आपकी कहानी और अन्त में आपका सवाल दिखाने वाली प्रपोज़ल वेबसाइट।', 'Photos mein aapki story aur end mein aapka sawaal dikhane wali proposal website.'],
  'custom-site': ['A gift website designed around your idea. We agree on the details and price first.', 'आपके विचार पर बनी वेबसाइट। काम और कीमत पहले तय करेंगे।', 'Aapke idea par gift website. Details aur price pehle confirm karenge.'],
};

export const giftDefaults = Object.fromEntries(Object.keys(prices).map(id =>
  ['gift.' + id, {answers:descriptions[id], ...packages[id], price:prices[id]}]));

export const giftPolicies = {
  'policy.contact': { answers: [
    'You can message The Fabri Gifts on WhatsApp 24/7. We’ll reply as soon as possible.',
    'The Fabri Gifts को WhatsApp पर कभी भी संदेश भेजें। हम जल्द से जल्द जवाब देंगे।',
    'The Fabri Gifts ko WhatsApp par kabhi bhi message kijiye. Hum jald se jald reply karenge.'] },
  'policy.delivery': { answers: [
    'Delivery {time} after we receive the 50% advance and all required details and photos.',
    '50% एडवांस और सभी ज़रूरी जानकारी व फ़ोटो मिलने के बाद डिलीवरी {time}।',
    '50% advance aur saari zaroori details aur photos milne ke baad delivery {time}.'] },
  'policy.payment': { answers: [
    'Pay 50% in advance. You’ll see a watermarked preview or a temporary website link. Approve it and pay the balance before final delivery, or decline it for a full refund of your advance.',
    'पहले 50% दें। हम वॉटरमार्क वाला प्रीव्यू या अस्थायी लिंक भेजेंगे। पसन्द आने पर डिलीवरी से पहले बाकी रकम दें। पसन्द न आने पर पूरा एडवांस वापस मिलेगा।',
    'Pehle 50% advance. Watermarked preview ya temporary link dekhiye. Pasand aaye toh delivery se pehle baaki 50% dijiye, warna poora advance refund hoga.'] },
  'policy.hosting': { answers: [
    'Gift websites include hosting and a shareable link. A custom domain costs extra and we’ll quote it separately.',
    'गिफ्ट वेबसाइट में होस्टिंग और शेयर करने का लिंक शामिल है। कस्टम डोमेन का खर्च अलग है।',
    'Gift website mein hosting aur shareable link included hain. Custom domain ka charge alag hai.'] },
};

export function giftAnswer(text, previous, lang, entries = giftDefaults) {
  const packages = Object.fromEntries(Object.keys(giftDefaults).map(key => [key.slice(5), entries[key] || giftDefaults[key]]));
  const prices = Object.fromEntries(Object.entries(packages).map(([id,item]) => [id,item.price]));
  const ids = Object.keys(prices);
  const named = text => ids.find(id =>
    (id !== 'custom-site' || gift.test(text)) && text.includes(packages[id].name.toLowerCase()));
  const amounts = text => {
    const digits = text.replace(/[०-९]/g, n => String(n.charCodeAt(0) - 0x966));
    return [...digits.matchAll(/(?<![\d.,])\d+(?!\d|[.,]\d)/g)]
      .map(m => Number(m[0])).filter(value => Object.values(prices).includes(value));
  };

  function contextFor(text, previous) {
    // A new professional request ends the personal-gift conversation.
    const turns = [];
    for (const line of [text, ...previous]) {
      if (business.test(line)) return [];
      turns.push(line);
      if (gift.test(line) || named(line)) return turns;
    }
    // A currency-labelled package can also be the opening question.
    return turns.some(t => amounts(t).length && /₹|\brs\.?\s*\d|rupees?|रुपये/.test(t)) ? turns : [];
  }

  function packageIds(turns) {
    const [text] = turns;
    const format = turns.find(t => site.test(t) || video.test(t));
    const selected = amounts(text);
    if (selected.length) {
      const matching = ids.filter(id => selected.includes(prices[id]));
      const sites = ['greeting','interactive','proposal-site','custom-site'];
      return matching.filter(id => {
        if (!format || site.test(format) === video.test(format)) return true;
        const preferred = other => sites.includes(other) === site.test(format);
        return preferred(id) || !matching.some(other => prices[other] === prices[id] && preferred(other));
      });
    }
    if (named(text)) return [named(text)];
    if (site.test(text) && /proposal|propose/.test(text)) return ['proposal-site'];
    if (site.test(text)) return ['greeting', 'interactive', 'proposal-site', 'custom-site'];
    if (video.test(text) && !/includ|with (it|this)|bhi|भी/.test(text)) return ['video', 'custom-video'];
    const prior = turns.slice(1).find(t => amounts(t).length || named(t) || video.test(t) || site.test(t));
    if (prior) return packageIds(turns.slice(turns.indexOf(prior, 1)));
    return ['image'];
  }

  const turns = contextFor(text, previous);
  if (!turns.length) return;
  const say = (en, hi, mix) => [en, hi, mix][lang];
  if (contact.test(text)) return { whatsapp: true, text: (entries['policy.contact']?.answers || giftPolicies['policy.contact'].answers)[lang] };
  if (payment.test(text)) return { text: (entries['policy.payment']?.answers || giftPolicies['policy.payment'].answers)[lang] };
  if (/hosting|domain|डोमेन|होस्टिंग/.test(text)) return { text: (entries['policy.hosting']?.answers || giftPolicies['policy.hosting'].answers)[lang] };
  if (![gift, site, video, image, timing, followUp].some(rule => rule.test(text)) && !amounts(text).length && !named(text)) return;

  const girlfriend = turns.some(t => /\b(gf|girlfriend)\b|गर्लफ्रेंड/.test(t));
  if (gift.test(text) && !/birthday|anniversary|farewell|new year|graduation|proposal|जन्मदिन|सालगिरह/.test(text) && !named(text) && !amounts(text).length && ![video, image, site, timing].some(rule => rule.test(text))) {
    const intro = girlfriend ? say('For your girlfriend, you could make a card about a favourite memory. ',
      'गर्लफ्रेंड के लिए किसी प्यारी याद का कार्ड बना सकते हैं। ', 'Girlfriend ke liye kisi favourite memory ka card bana sakte ho. ') : '';
    return { text: intro + ['image','video'].map(id => '₹' + prices[id] + ' — ' + packages[id].answers[lang]).join('\n') +
      '\n' + say('What’s the occasion?', 'किस मौके के लिए चाहिए?', 'Kis occasion ke liye chahiye?') };
  }
  const choices = packageIds(turns);
  const lines = choices.map(id => {
    const from = id === 'custom-site' ? say('from ', 'शुरुआत ', 'from ') : '';
    return packages[id].name + ' · ' + from + '₹' + prices[id] + ' — ' + packages[id].answers[lang];
  });
  if (choices.length === 1 && choices[0] === 'image') {
    if (video.test(text)) lines.push(say('Video is separate. ', 'वीडियो अलग है। ', 'Video alag hai. ') +
      '₹' + prices.video + ' — ' + packages.video.answers[lang]);
    else if (!timing.test(text) && girlfriend) lines.push(say(
      'For your girlfriend, you could turn a favourite memory into an illustrated card with her name and a line only she’d understand.',
      'अपनी गर्लफ्रेंड के लिए किसी प्यारी याद का कार्ड बनवा सकते हैं, उस पर उनका नाम और आप दोनों की कोई ख़ास बात लिखवा सकते हैं।',
      'Apni girlfriend ke liye kisi favourite memory ka card banwa sakte ho, uske naam aur ek inside joke ke saath.'));
  }
  if (choices.length === 1 || timing.test(text)) {
    const times = [...new Set(choices.map(id => packages[id].time))];
    const delivery = times.map(time => {
      const hours = time.match(/\d+/)?.[0];
      return time.endsWith('hours') ? say(time.toLowerCase(), hours + ' घंटे के अंदर', hours + ' hours ke andar') : say(time, time.replace('days','दिन'), time.replace('days','din'));
    });
    const estimate = delivery.length === 1 ? delivery[0] : choices.map(id => packages[id].name + ' – ' + delivery[times.indexOf(packages[id].time)]).join(', ');
    const template = (entries['policy.delivery'] || giftPolicies['policy.delivery']).answers[lang];
    lines.push(template.replace('{time}', () => estimate));
  }
  return { text: lines.join('\n\n') };
}

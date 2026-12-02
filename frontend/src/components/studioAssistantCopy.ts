import { clipPrice, fullAdPrice, packages, starterWebsitePrice } from '../data/approvedOffers';

export interface StudioBrief {
  project: string;
  timeline: string;
  budget: string;
  contact: string;
}

export interface StudioAnswer {
  text: string;
  service?: string;
}

export function answerStudioQuestion(question: string): StudioAnswer {
  const q = question.toLowerCase().replace(/&/g, 'and');
  const mention = (...words: string[]) => words.some((word) => q.includes(word));
  const matchingPackage = packages.find(({ name }) => q.includes(name.toLowerCase().replace(/&/g, 'and')));
  if (matchingPackage) return { text: matchingPackage.name + ': ' + matchingPackage.features.join('; ') + '. We quote this after hearing your brief.', service: matchingPackage.name };
  if (mention('video', 'clip', 'reel', 'product ad', 'वीडियो', 'क्लिप', 'ऐड')) {
    const detail = mention('full', 'script', 'campaign', 'product ad', 'longer', 'पूरा', 'स्क्रिप्ट');
    return {
      text: detail
        ? 'A full AI Product Ad starts at ' + fullAdPrice + ' after enquiry. We agree the script, edit, and versions in your quote. If you only need a 10-second motion clip from one product photo, that starts at ' + clipPrice + '.'
        : 'AI videos start at ' + clipPrice + ' for a 10-second motion clip made from one product photo. We scope full ads separately after enquiry.',
      service: 'AI Videos',
    };
  }
  if (mention('package', 'bundle', 'पैकेज', 'पैकेजेज')) return {
    text: 'We offer Product Launch, Business Launch, Complete Brand Launch, and Monthly Care & Content. All four are quoted after enquiry. If you tell me what you’re launching, I can suggest a starting point.',
  };
  if (mention('chatbot', 'bot ', 'faq', 'चैटबॉट', 'चैटबोट')) return {
    text: 'We build website chatbots that answer FAQs, suggest a relevant service, and help visitors prepare an enquiry. This assistant is a local preview; it does not send messages or store your contact. We quote a client chatbot after you tell us what it needs to do.',
    service: 'Chatbots',
  };
  if (mention('starter', 'website', 'web site', 'landing page', 'वेबसाइट', 'वेब साइट')) return {
    text: 'A standalone Starter Website starts at ' + starterWebsitePrice + ' for one page with up to four sections. You can use one of our layouts or bring your own at the same starting price. We write the copy and include three revision rounds. Expected delivery is 1–2 weeks after scope and materials are agreed. Domain and hosting are yours to choose and pay for. Custom multi-page websites are quoted separately.',
    service: 'Starter Website',
  };
  if (mention('maintenance', 'updates', 'care', 'maintain')) return { text: 'Monthly Care & Content covers website maintenance, chatbot FAQ updates, and agreed creative work. We quote after enquiry.', service: 'Monthly Care & Content' };
  if (mention('launch', 'starting a business', 'नया बिज़नेस', 'लॉन्च')) return {
    text: 'Launching a product? Start with Product Launch. Starting a business? Business Launch gives you a starter website and logo. If you need a website, identity, AI video, and chatbot together, consider Complete Brand Launch. All are quoted after enquiry.',
  };
  if (mention('whatsapp', 'human', 'contact', 'book', 'start', 'व्हाट्सऐप', 'बात')) return {
    text: 'I can help prepare a project brief here, or you can use the site’s Contact section to talk to the team. This preview does not send your details automatically.',
  };
  return {
    text: 'The Fabri builds websites, creates AI videos, and makes website chatbots. Tell me if you’re starting a business, launching a product, or updating an existing site, and I’ll point you to the right place.',
  };
}

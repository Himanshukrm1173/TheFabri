export const pages = {faq:'FAQ', support:'Support', terms:'Terms & Conditions', privacy:'Privacy Policy'}
export type Page = keyof typeof pages
export const titles: Record<Page, [string,string]> = {
  faq:['How can we','help?'], support:['Talk to','our team.'], terms:['Terms &','conditions.'], privacy:['Your','privacy.']
}
export const pathFor = (page:Page,gift:boolean) => (gift ? '/gifts/' : '/') + page + '/'
export const brand = (gift:boolean) => gift ? 'The Fabri Gifts' : 'The Fabri'
export const email = 'hello@thefabri.online'
export type Item = [id:string, category:string, question:string, answer:string, related?:string]
import prices from '../../../backend/src/gift-prices.json'
export function articles(page:Page,gift:boolean,startingPrice=Math.min(...Object.values(prices))):Item[] {
  const days = gift ? 30 : 90
  const job = gift ? 'gift' : 'project'
  const refund = gift
    ? 'If you decline the watermarked preview or temporary website preview before final approval, we refund your advance in full.'
    : 'Before work starts, we refund your payment less any approved, non-refundable third-party costs. After work starts we also deduct the agreed value of work completed.'
  const timing = gift
    ? 'Each gift option lists its expected turnaround. The clock starts once we have your advance, photos and message. Tell us your occasion date before ordering.'
    : 'We confirm a start date and delivery schedule in your quote. Work begins once we have the agreed advance, materials and access.'
  const ownership = 'After full payment, you own the custom final work we can transfer. Source files are included when agreed. Third-party licences still apply.'
  const sharing = 'We only showcase your work or personal photos with your explicit permission. We respect confidentiality agreements and you can ask us to remove a showcase.'
  const maintenance = 'For 30 days after delivery, we help with technical issues, using your product, minor in-scope changes and hosting questions at no extra charge.'
  const care = 'Choose one year, two years or a custom term. Plans can cover bug fixes, security updates, backups, performance checks, minor edits, domains and hosting. We quote the agreed services separately.'
  const deletion = 'Our standard retention period for '+job+' files, photos and videos is '+days+' days from delivery. We automatically delete managed working copies at the end of that period. We ask permission before extending it. You can request earlier deletion through Support. Separately held copies must be removed by our team or the relevant provider.'
  const ai = 'When a personal photo needs third-party AI processing, we explain the proposed use and ask permission first. Ask which tools we use or request a non-AI option where feasible.'
  if(page==='faq') return [
    ['start','Getting started',gift?'What can I give someone?':'What can The Fabri create for me?',gift?'Turn a favourite memory into a portrait, a short film or a surprise website. Pick an occasion to see the available gifts.':'We build websites and web apps, create AI images and videos, design interfaces and brand identities, and automate business tasks.'],
    ['consultation','Getting started',gift?'What do I need to send?':'Can we talk before I commit?',gift?'Start with the occasion, your idea and the date. We’ll confirm which photos or messages we need. Only send material you have permission to use.':'Yes. We discuss your goals and prepare a quote for free by WhatsApp, phone or video. We agree on any paid research or detailed planning in advance.'],
    ['pricing','Pricing',gift?'How much does a gift cost?':'What if I have a small budget?',gift?'Our digital gifts start at ₹'+startingPrice.toLocaleString('en-IN')+'. Check the selected package for its price and inclusions. A custom domain costs extra.':'Tell us what you want to achieve and your budget. We quote each project individually and can suggest a smaller scope.','terms#payment'],
    ['sample','Getting started',gift?'Will I see the gift before delivery?':'Can I see a free sample?',gift?'Yes. Review a watermarked preview or a temporary site before paying the balance.':'Yes. Ask for a complimentary concept for your project. We can also show references and relevant work.','terms#preview'],
    ['timeline','Delivery','When will my '+job+' be ready?',timing+' Ask about paid rush delivery if you need it sooner.','terms#delivery'],
    ['changes','Delivery',gift?'Can I change the message or design?':'Can I follow progress and request changes?',gift?'Tell us during the preview. We’ll confirm any extra cost or change of date before making a larger change.':'Yes. Ask for an update, screenshots, a video or a preview link. We welcome feedback and discuss any changes to cost or timing first.','terms#changes'],
    ['refunds','Payments','Can I cancel and get a refund?',refund,'terms#refunds'],
    ['privacy','Privacy',gift?'Will you share our photos?':'Will you show my work publicly?',sharing,'privacy#showcase'],
    ['aftercare','Support',gift?'What if my gift link stops working?':'What happens after delivery?',gift?'Send the link issue and your optional order reference to Support. Please leave out private photos and passwords.':maintenance,'support#request']
  ]
  if(page==='terms') return [
    ['agreement','Getting started','What we agree before work begins','The Fabri is an independent studio run by two founders in Noida, India, with specialists as needed. '+(gift?'The Fabri Gifts is our personalised digital gift service. ':'We review briefs from individuals, teams and agencies worldwide. ')+'An enquiry or callback is not a confirmed order. We confirm scope, deliverables, schedule, price, payment method and acceptance with you in writing. International enquiries receive equal consideration, subject to agreed communication and payment arrangements.'],
    ['preview','Getting started',gift?'Your gift preview':'Complimentary samples',gift?'We share a watermarked image or video, or a temporary website link, before final handover. Previews are for review only.':'We offer a sample concept for your project. Samples may be watermarked or low resolution. Additional concepts or revisions may cost extra. Samples do not include editable files or commercial rights.'],
    ['payment','Payments','Prices, payments and receipts',(gift?'Your selected package sets the starting scope. Gift websites include hosting and a shareable link for the agreed term. Custom domains cost extra.':'We share a personalised quotation with its validity period. Domain, hosting, API, subscription and licence costs are generally separate. You may buy them directly or ask us to arrange them.')+' We seek approval for additional costs. We agree on the advance and milestones privately. We confirm payments by WhatsApp or email, issue a receipt for each successful payment and a final invoice on completion.'],
    ['delivery','Delivery','Timing and final handover',timing+' Late materials, feedback or payments may shift delivery. We flag delays proactively. After a reasonable payment grace period we may pause work. Rush delivery depends on availability and a fee agreed in advance. Unless agreed otherwise, approve the preview and clear the balance before final delivery or launch.'],
    ['changes','Delivery','Changes and approvals','We welcome feedback and fix our mistakes at no cost. Minor adjustments may be included. We confirm the revision scope privately. Before any paid addition or major redesign, we agree on the new price and timeline with you.'],
    ['refunds','Cancellations','Cancellations and refunds',refund+(gift?' For other cancellations, we refund payments before work starts and deduct agreed work already completed afterwards. Approved non-refundable external costs may apply.':'')+' Once approved and delivered, change-of-mind refunds generally do not apply. Contact Support for exceptions or problems. Your applicable consumer rights remain unaffected.','support#request'],
    ['incomplete','Cancellations','If we cannot finish','If nothing usable was delivered, we offer a full refund. Otherwise we hand over usable completed work and refund the unfinished portion. We may offer a different solution or schedule if you agree.'],
    ['rights','Ownership','Files and usage rights',ownership+' We retain our reusable code, tools and techniques. Commercial use is subject to applicable rights and licences, including those of AI tools. Use only material you have authority to share. '+sharing,'privacy#showcase'],
    ['support','Support','Help after delivery',maintenance+' '+care,'support#request']
  ]
  if(page==='privacy') return [
    ['collection','Your data','What we collect','The Fabri in Noida, India handles enquiries for both brands. We collect the details you choose to submit, such as your name, phone, contact preference, email, brief, delivery date or support reference. A callback needs only your number. Hosting services may process IP address and request logs.'],
    ['analytics','Your data','Optional analytics','With your permission, The Fabri and The Fabri Gifts share a random ID saved in your browser for 90 days. We measure visits, selected services and gifts, clicks and successful enquiries. These events exclude form text, chats, contact details and full URLs. If you decline, we remember your choice and keep visitor tracking off. You can change your choice in the footer. We respect Do Not Track and Global Privacy Control. We count saved requests and pages served separately from visitor tracking. The page counter stores only the date, site and total. We clear analytics events and daily counts after 90 days.'],
    ['purpose','Your data','Why we use it','We use these details to respond, prepare quotes, fulfil your '+job+', handle payments and provide support. Access is restricted to authorised team members and providers needed for that work. We do not sell your information or use it for unrelated advertising.'],
    ['photos','Photos & AI','Photos, videos and AI tools',ai+' We use your files for the agreed work. We do not train our own AI models on your materials without explicit consent. Please obtain permission from people pictured and a guardian for children.','support#request'],
    ['showcase','Photos & AI','Portfolio and confidentiality',sharing,'support#request'],
    ['providers','Your data','Service providers and WhatsApp','Our hosting, database, media, email and AI providers may process data where they operate. External fonts may receive connection details. Opening a WhatsApp draft passes its contents to WhatsApp. You decide whether to send it. WhatsApp and linked services have their own policies.'],
    ['chat','Assistant','Your conversations','Conversations you choose to share with our AI assistant are handled confidentially and may be retained for up to 90 days to improve our services and customer support. Sharing is optional. When available, use Delete shared copy in the same tab or contact us. We do not use chats for unrelated marketing.'],
    ['storage','Assistant','What stays on your device','You can save enquiry references and requested dates on this device. Remove them under Saved enquiries in Quick contact. Remember Me stores recent messages in this browser. Turn it off or clear history to remove them. We also use local preferences such as sound and appearance. Clearing browser data may remove these settings.'],
    ['retention','Your choices','How long we keep files',deletion+' This period concerns working files. It excludes live sites we agree to host and records needed for payments, support, disputes or legal obligations. Backup and provider deletion schedules may differ.'],
    ['contact','Your choices','Access, correction and deletion','To request access, correction, removal, withdrawal of consent or a review of a concern, contact The Fabri through Support. We may verify your identity and explain any records we must retain. Withdrawing permission can affect unfinished work.','support#request']
  ]
  return [
    ['progress','Orders','How do I check progress?','Use the request form above. Add your reference if you have it. We can share updates, screenshots, walkthroughs or a live preview where appropriate.'],
    ['problem','Orders',gift?'My gift link won’t open. What should I do?':'How do I report a technical issue?','Describe what you expected, what happened and which device you used. Never send passwords, one-time codes or payment details.'],
    ['maintenance','Aftercare','What support is included?',maintenance],
    ['plans','Aftercare','Can you maintain my website?',care],
    ['refunds','Orders','How can I request a refund?',refund+' Use the form above to request a review.','terms#refunds'],
    ['deletion','Privacy','Can I ask for my files to be deleted?',deletion,'privacy#retention']
  ]
}

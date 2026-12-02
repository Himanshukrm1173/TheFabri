import React, { useEffect, useState } from 'react';
import { Hero, defaultHeroSlideIndex, heroSlides } from './Hero';
import { ArrowUpRight, Menu, X, Sparkles, PanelsTopLeft, Clapperboard, MessageSquare } from 'lucide-react';
import './fabri-v2-preview.css';

const navigation = [['work', 'Work'], ['services', 'Services'], ['packages', 'Packages'], ['contact', 'Contact']] as const;
const projects = [
  { name: 'School Website', title: 'A school website that keeps families informed', description: 'Students can check notices online. Parents can meet the teachers, explore the gallery and labs, and send an admission enquiry from the school website.' },
  { name: 'Agency Website', title: 'A simpler website that explains what the agency does', description: 'We built a site that explains the agency’s services in plain language. Visitors can explore its YouTube content and reach out through a simple enquiry form.' },
];
const services = [
  { name: 'Websites', detail: 'From a one-page Starter to a custom multi-page website. Choose one of our layouts or bring your own. We’ll meet with you, write the copy, and build the site.', action: 'Tell Us About Your Website' },
  { name: 'AI Videos', detail: 'Give your product a short motion clip made from a product photo. For a scripted ad or a campaign with multiple versions, tell us what you’re launching.', rate: 'From ₹999', action: 'Ask About AI Videos' },
  { name: 'Chatbots', detail: 'Give your visitors a place to ask questions, find the right service, and tell you about their project.', action: 'Try Our Chatbot' },
];
const packages = [
  { name: 'Product Launch', detail: 'A product landing page, product graphics, a scoped AI promo video, and launch branding.' },
  { name: 'Business Launch', detail: 'A starter website, logo, contact form, and help setting up your domain and hosting.' },
  { name: 'Complete Brand Launch', detail: 'A website, FAQ chatbot, brand identity, AI promo video, and launch graphics.' },
  { name: 'Monthly Care & Content', detail: 'Website maintenance, chatbot FAQ updates, and agreed monthly creative work.' },
];

const serviceIcons = [PanelsTopLeft, Clapperboard, MessageSquare];

function FabriPreviewNav({ dark, onTalk, onJump }: { dark: boolean; onTalk: () => void; onJump: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const first = React.useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    first.current?.focus();
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  return (
    <header className={'fv2-nav ' + (dark ? 'fv2-nav-dark' : '')}>
      <a href="#preview-top" className="fv2-mark" onClick={() => setOpen(false)}><Sparkles size={18} aria-hidden="true" /> The Fabri</a>
      <div className="fv2-nav-actions">
        <button className="fv2-talk" type="button" onClick={() => { setOpen(false); onTalk(); }}>Let’s Talk <ArrowUpRight size={15} aria-hidden="true" /></button>
        <button ref={trigger} className="fv2-explore" type="button" aria-expanded={open} aria-controls="fabri-explore" onClick={() => setOpen(!open)}>
          <span>Explore</span><span className="fv2-menu-icon">{open ? <X size={17} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}</span>
        </button>
      </div>
      <nav id="fabri-explore" aria-label="Explore The Fabri" className="fv2-menu" hidden={!open}>
        {navigation.map(([id, name], index) =>
          <button key={id} ref={index === 0 ? first : undefined} type="button" onClick={() => { setOpen(false); onJump(id); }}>
            <small>0{index + 1}</small><span>{name}</span><ArrowUpRight size={18} aria-hidden="true" />
          </button>)}
      </nav>
    </header>
  );
}

const wrap = 'mx-auto max-w-7xl px-6 md:px-10';
const outline = 'inline-flex min-h-11 items-center rounded-full border border-current px-5 py-2 text-sm font-semibold hover:opacity-75';
const label = 'text-xs font-semibold uppercase tracking-[.23em] opacity-65';
const heading = 'mt-3 text-4xl font-semibold tracking-tight sm:text-5xl';

export function FabriV2Preview() {
  const [dark, setDark] = useState(heroSlides[defaultHeroSlideIndex].mode === 'dark');
  const [interest, setInterest] = useState('');
  const [demoNotice, setDemoNotice] = useState(false);

  useEffect(() => { document.documentElement.classList.toggle('dark', dark); }, [dark]);

  function jump(id: string, focus = false) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const section = document.getElementById(id);
    section?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    if (focus) section?.focus({ preventScroll: true });
  }
  function contact(name: string) {
    setInterest(name);
    jump('contact');
  }
  const card = dark ? 'border-white/20 bg-white/[.035]' : 'border-black/15 bg-white/65';

  return (
    <div id="preview-top" className={dark ? 'min-h-screen bg-[#0D0D0D] text-[#F4F3EF]' : 'min-h-screen bg-[#F4F3EF] text-[#111111]'}>
      <FabriPreviewNav dark={dark} onTalk={() => jump('contact', true)} onJump={(id) => jump(id, true)} />
      <main>
        <Hero isDarkMode={dark} onHeroSlideChange={(mode) => setDark(mode === 'dark')}
          onExploreWork={() => jump('services')} primaryCtaLabel="Explore Our Services" instantCopy />
        <section aria-labelledby="intro-heading" className={wrap + ' fv2-intro py-16 sm:py-24'}>
          <div className="fv2-editorial"><p className={label}>01 / Independent creative studio</p>
          <h2 id="intro-heading" className={heading}>What The Fabri Does</h2>
          <p className="mt-5 max-w-3xl text-xl leading-relaxed sm:text-2xl">We build custom websites, create AI videos, and design visuals for your launch.</p>
          <p className="mt-3 max-w-xl leading-relaxed opacity-80">We also build website chatbots that answer questions and help people get in touch.</p></div>
        </section>
        <section id="work" tabIndex={-1} aria-labelledby="work-heading" className={wrap + ' scroll-mt-24 pb-20 sm:pb-24'}>
          <p className={label}>Selected Work</p>
          <h2 id="work-heading" className={heading}>Featured Projects</h2>
          <p className="mt-4 opacity-80">Explore what we’ve built. We’ll add more projects as they go live.</p>
          <div className="fv2-work-grid mt-8 grid gap-4 md:grid-cols-2">
            {projects.map((p, index) => <article key={p.name} className={`fv2-case fv2-case-${index + 1} rounded-[1.75rem] border p-7 sm:p-9 ${card}`}>
              <p className={label}>{index === 0 ? '01 / ' : '02 / '}{p.name}</p>
              <div aria-hidden="true" className="fv2-case-art"><span /><span /><span /></div>
              <h3 className="mt-6 max-w-md text-2xl font-semibold tracking-tight sm:text-4xl">{p.title}</h3>
              <p className="mt-4 max-w-md leading-relaxed opacity-80">{p.description}</p>
              <ul className="fv2-proof" aria-label="Project highlights">
                {(index === 0 ? ['Online notice board', 'Teachers and labs', 'Admission enquiries'] : ['Clear services', 'YouTube content', 'Enquiry form']).map((item) => <li key={item}>{item}</li>)}
              </ul>
              <p className="mt-5 text-xs opacity-70">Live link pending confirmation</p>
            </article>)}
          </div>
        </section>
        <section id="services" tabIndex={-1} aria-labelledby="services-heading" className={wrap + ' scroll-mt-24 pb-20 sm:pb-24'}>
          <h2 id="services-heading" className={heading}>Services</h2>
          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            {services.map((s, index) => { const Icon = serviceIcons[index]; return <article key={s.name} className={'fv2-service flex flex-col items-start rounded-[1.75rem] border p-7 ' + card}>
              <Icon size={30} className="mb-8 opacity-75" aria-hidden="true" /><h3 className="text-2xl font-semibold">{s.name}</h3>
              {s.rate && <p className="mt-3 font-semibold">{s.rate}</p>}
              <p className="mb-6 mt-4 flex-1 leading-relaxed opacity-80">{s.detail}</p>
              <button className={outline} type="button" onClick={() => s.name === 'Chatbots' ? setDemoNotice(!demoNotice) : contact(s.name)}>{s.action}</button>
              {s.name === 'Chatbots' && demoNotice && <p role="status" className="mt-3 text-sm">The live chatbot is not connected in this homepage preview.</p>}
            </article>; })}
          </div>
        </section>
        <section id="packages" tabIndex={-1} aria-labelledby="packages-heading" className={wrap + ' scroll-mt-24 pb-20 sm:pb-24'}>
          <h2 id="packages-heading" className={heading}>Packages</h2>
          <p className="mt-4 opacity-80">Tell us what you’re working on. We’ll agree on what’s included and send a quote.</p>
          <div className="fv2-package-list mt-8">
            {packages.map((p, index) => <article key={p.name} className="fv2-package">
              <p className={label}>0{index + 1}</p>
              <div><h3 className="text-2xl font-semibold">{p.name}</h3>
              <p className="mt-2 leading-relaxed opacity-80">{p.detail}</p></div>
              <button type="button" className={outline + ' justify-self-start'} onClick={() => contact(p.name)}>Enquire <span className="sr-only">about {p.name}</span></button>
            </article>)}
          </div>
        </section>
        <section id="contact" tabIndex={-1} aria-labelledby="contact-heading" className={wrap + ' scroll-mt-24 pb-20 sm:pb-24'}>
          <div className={'rounded-[1.75rem] border p-7 sm:p-12 ' + card}>
            <p className={label}>Contact</p>
            <h2 id="contact-heading" className={heading}>Tell Us About Your Project</h2>
            <p className="mt-5 max-w-2xl leading-relaxed opacity-80">Tell us what you want to build and when you need it. We’ll work out the right next step together.</p>
            {interest && <p role="status" className="mt-3 font-semibold">Selected: {interest}</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" disabled className={outline + ' fv2-primary cursor-not-allowed'}>Tell Us About Your Project</button>
              <button type="button" disabled className={outline + ' cursor-not-allowed opacity-55'}>Chat on WhatsApp</button>
            </div>
            <p className="mt-4 text-xs opacity-65">Layout preview only. Enquiry delivery and WhatsApp are not connected here.</p>
          </div>
        </section>
      </main>
      <footer className={wrap + ' border-t border-current/10 py-8 text-sm opacity-70'}>The Fabri · Local design preview</footer>
    </div>
  );
}

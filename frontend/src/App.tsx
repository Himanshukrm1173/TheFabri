import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Hero, pureCinemaRedSlideIndex } from './components/Hero';
import { looks, NextLook, type Look } from './components/ThemeControls';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ServicesTicker } from './components/ServicesTicker';
import { ServicesBento } from './components/ServicesBento';
import { Portfolio } from './components/Portfolio';
import { Process } from './components/Process';
import { About } from './components/About';
import { WhyChooseUs } from './components/WhyChooseUs';
import { PricingSection } from './components/PricingSection';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { ContactScreen } from './components/ContactScreen';
import { ShowreelModal } from './components/ShowreelModal';
import { CaseStudyModal } from './components/CaseStudyModal';
import { StudioAssistant, type StudioBrief } from './components/StudioAssistant';
import { whatsappUrl } from './data/contactSettings';
import { projectsData } from './data/projects';
import { Project } from './types';
import { X, Moon, Sun, Sparkles } from 'lucide-react';
import { initCardSoundListener } from './utils/audio';
import { LusionFluidCanvas } from './components/LusionFluidCanvas';

export function App() {
  const [lookId, setLookId] = useState<Look>('cinema');
  const [showOriginalCinema, setShowOriginalCinema] = useState(false);
  const [reveal, setReveal] = useState(false);
  const reduceMotion = useReducedMotion();
  const currentLook = looks.find(look => look.id === lookId) ?? looks[0];
  const isDarkMode = currentLook.dark;
  const alternateLook = lookId === 'paper' || lookId === 'color' ? lookId : undefined;

  const selectLook = (look: Look) => {
    setShowOriginalCinema(false);
    setLookId(look);
  };

  const enterPaper = () => {
    if (reduceMotion) {
      selectLook('paper');
      window.scrollTo(0, 0);
      return;
    }
    setReveal(true);
  };
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [talkTrigger, setTalkTrigger] = useState<HTMLButtonElement | null>(null);
  const [showreelOpen, setShowreelOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(() => new URLSearchParams(window.location.search).get('chat') === '1');
  const [prefilledService, setPrefilledService] = useState('');
  const [projectBrief, setProjectBrief] = useState<StudioBrief>();

  const handleHeroSlideChange = (_mode: 'light' | 'dark', index: number) => {
    if (index === pureCinemaRedSlideIndex) {
      setLookId('cinema');
      setShowOriginalCinema(true);
      setReveal(false);
      return;
    }
    selectLook(index === 0 ? 'white' : index === 1 ? 'cinema' : 'obsidian');
  };

  // Sync with HTML class
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Global tactile sound effect listener for all cards
  useEffect(() => {
    const cleanup = initCardSoundListener();
    return cleanup;
  }, []);

  const handleOpenProject = (projectId: string) => {
    const found = projectsData.find((p) => p.id === projectId);
    if (found) {
      setSelectedProject(found);
    }
  };

  const handleCloseCaseStudy = () => {
    setSelectedProject(null);
  };

  const scrollToContact = (service?: string) => {
    if (service) setPrefilledService(service);
    const elem = document.getElementById('contact');
    if (elem) elem.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };

  const scrollToWork = () => {
    const elem = document.getElementById('work');
    if (elem) elem.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToServices = () => {
    const elem = document.getElementById('services');
    if (elem) elem.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div data-fabri-look={lookId} data-original-cinema={showOriginalCinema ? '' : undefined}
      className={`min-h-screen transition-colors duration-700 ease-in-out font-sans relative ${
      isDarkMode 
        ? 'bg-[#0D0D0D] text-[#F4F3EF] selection:bg-fabri-paper selection:text-fabri-ink'
        : 'bg-[#F4F3EF] text-[#111111] selection:bg-[#7B1427] selection:text-white'
    }`}>
      {/* Global Lusion Fluid & Constellation Background (behind all sections except Hero) */}
      {!reduceMotion && <LusionFluidCanvas isDarkMode={isDarkMode} />}

      {/* Floating Glass Navigation */}
      <Navbar
        isDarkMode={isDarkMode}
        darkHero={showOriginalCinema}
        activeLook={lookId}
        onSelectLook={selectLook}
        onOpenTalk={setTalkTrigger}
        onOpenAssistant={() => setAssistantOpen(true)}
      />

      <a className="sr-only fixed left-4 top-4 z-[100] rounded bg-fabri-paper p-3 text-fabri-ink focus:not-sr-only focus:fixed" href="#main-content">Skip to main content</a>
      <main id="main-content" tabIndex={-1} className="relative z-10">
        {/* 1. Hero Section */}
        <Hero
          isDarkMode={isDarkMode}
          onHeroSlideChange={handleHeroSlideChange}
          onExploreWork={scrollToServices}
          primaryCtaLabel="Explore Our Services"
          instantCopy
          selectedSlide={showOriginalCinema ? pureCinemaRedSlideIndex : currentLook.slide}
          alternateLook={alternateLook}
          onWatchShowreel={() => setShowreelOpen(true)}
        />

        {/* 2. Services Ticker Ribbon Bar */}
        <ServicesTicker
          isDarkMode={isDarkMode}
          onSelectService={(serviceId) => scrollToServices()}
        />

        {/* 5. Selected Work / Portfolio Filterable Gallery */}
        <Portfolio
          isDarkMode={isDarkMode}
          onOpenProjectModal={handleOpenProject}
          onOpenVideoModal={(src, title) => setShowreelOpen(true)}
        />

        {/* 4. Services Showcase Bento Grid */}
        <ServicesBento
          isDarkMode={isDarkMode}
          onSelectService={(serviceTitle) => serviceTitle === 'Chatbots' ? setAssistantOpen(true) : scrollToContact(serviceTitle)}
        />

        {/* 6. Creative Process */}
        <Process isDarkMode={isDarkMode} />

        {/* 7. About The Fabri */}
        <About isDarkMode={isDarkMode} onStartProject={() => scrollToContact()} />

        {/* 8. Why Choose Us */}
        <WhyChooseUs isDarkMode={isDarkMode} />

        {/* 9. Transparent Pricing & Scoped Packages */}
        <PricingSection
          isDarkMode={isDarkMode}
          onSelectPlan={(planName) => scrollToContact(planName)}
        />

        {/* 10. Contact Inquiry Form */}
        <Contact isDarkMode={isDarkMode} initialService={prefilledService} initialBrief={projectBrief} />
      </main>

      {/* Luxury Studio Footer */}
      <Footer isDarkMode={isDarkMode} onOpenTalk={setTalkTrigger} />
      <ContactScreen open={talkTrigger !== null} trigger={talkTrigger} onClose={() => setTalkTrigger(null)} onBrief={() => {
        setTalkTrigger(null);
        requestAnimationFrame(() => {
          document.getElementById('contact')?.focus({ preventScroll: true });
          scrollToContact();
        });
      }} />
      {lookId === 'cinema' && <NextLook onEnter={enterPaper} />}
      {(!showOriginalCinema || reveal) && <AnimatePresence>
        {reveal && <motion.div key="paper-reveal" className="fabri-look-reveal" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} onAnimationComplete={() => {
            if (!reveal) return;
            selectLook('paper');
            window.scrollTo(0, 0);
            setReveal(false);
          }} aria-hidden="true" />}
      </AnimatePresence>}

      {/* Interactive Modals */}
      <ShowreelModal
        isOpen={showreelOpen}
        onClose={() => setShowreelOpen(false)}
        videoSrc="/assets/studio-reel.mp4"
        title="THE FABRI — Studio Concept Reel 2026"
      />

      <CaseStudyModal
        project={selectedProject}
        onClose={handleCloseCaseStudy}
        onCommission={(name) => scrollToContact(name)}
      />

      <StudioAssistant
        isOpen={assistantOpen}
        onOpen={() => setAssistantOpen(true)}
        onClose={() => setAssistantOpen(false)}
        whatsappUrl={whatsappUrl}
        onReviewBrief={(brief, service) => {
          setProjectBrief(brief);
          setAssistantOpen(false);
          scrollToContact(service);
        }}
        onSelectService={(srv) => scrollToContact(srv)}
      />
    </div>
  );
}

export default App;

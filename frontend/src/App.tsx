import { track } from './utils/events'
import { AppNav } from './components/AppNav'
import { manageSectionRendering } from './utils/sectionRendering'
import { StudioEdit } from './components/StudioEdit'
import { motionReduced, useStudioMotion } from './utils/motion'
import React, { useState, useEffect, useLayoutEffect } from 'react';
import { motion, MotionConfig, useScroll, useSpring } from 'framer-motion';
import { Reach } from './help/Reach'
import { usePortfolio, type Project } from './data/projects';
import { GiftPromo } from './components/gifts/GiftPromo';
import { Navbar } from './components/Navbar';
import { Hero, heroSlides } from './components/Hero';
import { ServicesTicker } from './components/ServicesTicker';
import { WorkPreview } from './components/WorkPreview';
import { ServicesBento } from './components/ServicesBento';
import { StudioShowcase } from './components/StudioShowcase';
import { Process } from './components/Process';
import { About } from './components/About';
import { WhyChooseUs } from './components/WhyChooseUs';
import { PricingSection } from './components/PricingSection';
import { InquiryModal } from './components/InquiryModal';
import { Footer } from './components/Footer';
import { AssistantLauncher } from './components/AssistantLauncher';
import { StudioAssistant } from './components/DeferredAssistant';
import { X, Moon, Sun, Sparkles } from 'lucide-react';
import { initCardSoundListener, playSceneSound } from './utils/audio';
import { triggerPageGravity, cleanupPageGravity } from './utils/gravity';
import { FluidBackgroundCanvas } from './components/FluidBackgroundCanvas';
import './studio.css';
import { ArchitecturalGrid } from './components/ArchitecturalGrid';
import { SectionFlowDivider } from './components/CardDecor';

export function App() {
  const portfolio = usePortfolio();
  const [workCategory, setWorkCategory] = useState<Project['category']>('websites');

  const showCategory = (category: Project['category']) => {
    setWorkCategory(category);
    // The image gallery mounts a different filter bar after selection.
    requestAnimationFrame(() => {
      const filter = document.getElementById(`work-${category}`) ?? document.getElementById('work-status');
      filter?.focus({ preventScroll: true });
      filter?.scrollIntoView({ block: 'start', behavior: motionReduced() ? 'instant' : 'smooth' });
    });
  };
  useEffect(() => {
    const followWorkLink = () => {
      const category = location.hash.slice('#work-'.length);
      if (location.hash.startsWith('#work-') && (category === 'websites' || category === 'images' || category === 'videos')) {
        showCategory(category);
      }
    };
    followWorkLink();
    window.addEventListener('hashchange', followWorkLink);
    return () => window.removeEventListener('hashchange', followWorkLink);
  }, [portfolio.loading]);
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const scene = heroSlides[heroSlideIndex];
  const isDarkMode = scene.mode === 'dark';
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [enquiryDraft, setEnquiryDraft] = useState('');
  const [prefilledService, setPrefilledService] = useState('Websites & Web Apps');
  const reduced = useStudioMotion();

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  // Keep the document and the selected artwork in the same palette before paint.
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDarkMode ? '#000000' : '#ffffff');
  }, [isDarkMode]);

  function selectScene(index: number) {
    if (index === heroSlideIndex) return;
    cleanupPageGravity();
    playSceneSound(index);
    setHeroSlideIndex(index);
  }

  // Global tactile sound effect listener for all cards
  useEffect(() => {
    const cleanup = initCardSoundListener();
    return cleanup;
  }, []);

  useEffect(manageSectionRendering, []);
  useEffect(() => {
    // Reposition deep links after the portfolio above these sections adds its cards.
    const target = location.hash.slice(1);
    if (portfolio.loading || !['services', 'gifts', 'work'].includes(target)) return;
    let cancelled = false;
    const frame = requestAnimationFrame(async () => {
      // The gift invitation is below every text section. Late fonts can shift it under the banner.
      if (target === 'gifts') await document.fonts.ready;
      if (!cancelled && location.hash === '#' + target) {
        document.getElementById(target)?.scrollIntoView({ behavior: 'instant', block: 'start' });
      }
    });
    return () => { cancelled = true; cancelAnimationFrame(frame); };
  }, [portfolio.loading]);
  useEffect(() => () => cleanupPageGravity(), []);

  const scrollToContact = (service?: string, draft = '') => {
    setPrefilledService(service || 'Websites & Web Apps');
    setEnquiryDraft(draft);
    setInquiryOpen(true);
  };

  const scrollToWork = () => {
    const elem = document.getElementById('work');
    if (elem) elem.scrollIntoView({ behavior: motionReduced() ? 'instant' : 'smooth' });
  };

  const scrollToServices = (serviceId?: string) => {
    const card = serviceId && document.getElementById(`service-${serviceId}`);
    const target = card || document.getElementById('services');
    target?.scrollIntoView({
      block: card ? 'center' : 'start',
      behavior: motionReduced() ? 'instant' : 'smooth',
    });
  };

  return (
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
    <div className={`studio-page min-h-screen transition-colors duration-700 ease-in-out font-sans relative ${
      isDarkMode 
        ? 'bg-[#0B0B0D] text-[#F4F3EF] selection:bg-[#D92638] selection:text-white' 
        : 'bg-white text-[#111111] selection:bg-[#7B1427] selection:text-white'
    }`}>
      <a className="skip-studio" href="#studio-main">Skip to content</a>
      {/* Editorial Scroll Progress Indicator */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: reduced ? scrollYProgress : smoothProgress, transformOrigin: '0% 50%' }}
        className={`fixed top-0 left-0 right-0 h-[2px] z-[60] pointer-events-none ${
          isDarkMode
            ? 'bg-gradient-to-r from-[#D92638] via-[#D4AF6A] to-[#D92638]'
            : 'bg-gradient-to-r from-[#7B1427] via-[#9A7B3E] to-[#7B1427]'
        }`}
      />

      {/* Global Lusion Fluid & Constellation Background (behind all sections except Hero) */}
      {!reduced && <FluidBackgroundCanvas isDarkMode={isDarkMode} />}

      {/* Museum-Grade Architectural Design Lines & Live Telemetry HUD */}
      <ArchitecturalGrid isDarkMode={isDarkMode} />

      {/* Floating Glass Navigation */}
      <Navbar
        isDarkMode={isDarkMode}
        onOpenTalk={() => {track('enquiry_open');scrollToContact()}}
        onOpenAssistant={() => {track('nav_ai');setAssistantOpen(true)}}
        onLogoClick={scene.id === 'cinema' ? triggerPageGravity : undefined}
      />

      <main id="studio-main" tabIndex={-1} className="relative z-10">
        {/* 1. Hero Section */}
        <Hero
          slideIndex={heroSlideIndex}
          onSlideIndexChange={selectScene}
          onExploreServices={() => {track('nav_services');scrollToServices()}}
        />

        {/* 2. Services Ticker Ribbon Bar */}
        <ServicesTicker
          isDarkMode={isDarkMode}
          onSelectService={scrollToServices}
        />

        {/* 3. Website previews */}
        <WorkPreview
          projects={portfolio.projects}
          isDarkMode={isDarkMode}
          onViewPortfolio={scrollToWork}
        />

        <SectionFlowDivider isDarkMode={isDarkMode} />

        {/* 4. Services Showcase Bento Grid */}
        <ServicesBento
          onShowCategory={showCategory}
          isDarkMode={isDarkMode}
          onSelectService={(serviceTitle) => scrollToContact(serviceTitle)}
        />

        <SectionFlowDivider isDarkMode={isDarkMode} />

        {/* 5. Lusion-Style Interactive Archive & Motion Index */}
        <StudioShowcase
          selection={workCategory}
          setSelection={setWorkCategory}
          portfolio={portfolio}
          isDarkMode={isDarkMode}
          onDiscussProject={scrollToContact}
        />

        {/* 6. Creative Process */}
        <StudioEdit enquire={scrollToContact} />
        <Process isDarkMode={isDarkMode} />

        {/* 7. About The Fabri */}
        <About isDarkMode={isDarkMode} onStartProject={() => scrollToContact()} />

        <SectionFlowDivider isDarkMode={isDarkMode} />

        {/* 8. Why Choose Us */}
        <WhyChooseUs isDarkMode={isDarkMode} />

        <SectionFlowDivider isDarkMode={isDarkMode} />

        {/* 9. Custom Pricing */}
        <PricingSection
          isDarkMode={isDarkMode}
          onMakeInquiry={() => scrollToContact()}
        />

        <div className="help-home"><Reach compact source="Professional services"/></div>
        <GiftPromo isDarkMode={isDarkMode} />
      </main>

      {/* Luxury Studio Footer */}
      <Footer isDarkMode={isDarkMode} onOpenTalk={() => {track('enquiry_open');scrollToContact()}} />

      {/* Interactive Modals */}
      <StudioAssistant
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        onSelectService={scrollToContact}
      />

      <InquiryModal
        isOpen={inquiryOpen}
        scene={scene.id}
        initialService={prefilledService}
        initialDraft={enquiryDraft}
        onClose={() => { setInquiryOpen(false); setEnquiryDraft(''); }}
      />

      {!assistantOpen && !inquiryOpen && <AppNav page="studio" onAssistant={()=>setAssistantOpen(true)}/>}
      {!assistantOpen && !inquiryOpen && <AssistantLauncher onOpen={()=>setAssistantOpen(true)} isDarkMode={isDarkMode} reduced={!!reduced}/>}
    </div>
    </MotionConfig>
  );
}

export default App;

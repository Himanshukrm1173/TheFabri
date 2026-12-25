import { motionReduced, useStudioMotion } from './utils/motion'
import React, { useState, useEffect, useLayoutEffect } from 'react';
import { motion, MotionConfig, useScroll, useSpring } from 'framer-motion';
import { Reach } from './help/Reach'
import { usePortfolio } from './data/projects';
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
import { StudioAssistant } from './components/StudioAssistant';
import { X, Moon, Sun, Sparkles } from 'lucide-react';
import { initCardSoundListener, playSceneSound } from './utils/audio';
import { triggerPageGravity, cleanupPageGravity } from './utils/gravity';
import { FluidBackgroundCanvas } from './components/FluidBackgroundCanvas';
import './studio.css';
import { ArchitecturalGrid } from './components/ArchitecturalGrid';
import { SectionFlowDivider } from './components/CardDecor';

export function App() {
  const portfolio = usePortfolio();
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
        onOpenTalk={() => scrollToContact()}
        onOpenAssistant={() => setAssistantOpen(true)}
        onLogoClick={scene.id === 'cinema' ? triggerPageGravity : undefined}
      />

      <main id="studio-main" tabIndex={-1} className="relative z-10">
        {/* 1. Hero Section */}
        <Hero
          slideIndex={heroSlideIndex}
          onSlideIndexChange={selectScene}
          onExploreServices={scrollToServices}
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
          isDarkMode={isDarkMode}
          onSelectService={(serviceTitle) => scrollToContact(serviceTitle)}
        />

        <SectionFlowDivider isDarkMode={isDarkMode} />

        {/* 5. Lusion-Style Interactive Archive & Motion Index */}
        <StudioShowcase
          portfolio={portfolio}
          isDarkMode={isDarkMode}
          onDiscussProject={scrollToContact}
        />

        {/* 6. Creative Process */}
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

        <div className="help-home"><Reach source="Professional services"/></div>
        <GiftPromo isDarkMode={isDarkMode} />
      </main>

      {/* Luxury Studio Footer */}
      <Footer isDarkMode={isDarkMode} onOpenTalk={() => scrollToContact()} />

      {/* Interactive Modals */}
      <StudioAssistant
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        onSelectService={scrollToContact}
      />

      <InquiryModal
        isOpen={inquiryOpen}
        isDarkMode={isDarkMode}
        initialService={prefilledService}
        initialDraft={enquiryDraft}
        onClose={() => { setInquiryOpen(false); setEnquiryDraft(''); }}
      />

      {/* Animated Floating Studio Desk Launcher */}
      {!assistantOpen && (
        <motion.button
          onClick={() => setAssistantOpen(true)}
          aria-label="Open The Fabri Assistant"
          title="The Fabri Assistant"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.09 }}
          whileTap={{ scale: 0.93 }}
          transition={{ type: 'spring', stiffness: 360, damping: 22 }}
          className={`fixed bottom-5 right-5 z-40 group w-14 h-14 rounded-full hidden md:flex items-center justify-center shadow-2xl backdrop-blur-xl border transition-colors duration-300 ${
            isDarkMode
              ? 'bg-[#121216]/90 border-white/15 text-white shadow-black/60'
              : 'bg-white/90 border-black/10 text-[#111111] shadow-black/15'
          }`}
        >
          {/* Breathing outer aura */}
          <motion.span
            aria-hidden="true"
            animate={reduced ? { opacity: 0 } : { scale: [1, 1.24, 1], opacity: [0.45, 0, 0.45] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className={`absolute inset-0 rounded-full border ${
              isDarkMode ? 'border-[#D4AF6A]/50' : 'border-[#7B1427]/45'
            }`}
          />

          {/* Orbital rotating accent arc */}
          <motion.span
            aria-hidden="true"
            animate={{ rotate: reduced ? 0 : 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            className={`absolute inset-1 rounded-full border border-dashed ${
              isDarkMode ? 'border-[#D4AF6A]/35' : 'border-[#7B1427]/30'
            }`}
          />

          {/* Live status beacon */}
          <span className="absolute top-2.5 right-2.5 flex h-2 w-2">
            <span
              className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                isDarkMode ? 'bg-[#D4AF6A]' : 'bg-[#7B1427]'
              }`}
            />
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                isDarkMode ? 'bg-[#D4AF6A]' : 'bg-[#7B1427]'
              }`}
            />
          </span>

          {/* Studio Desk Waveform / Chat Mark */}
          <div className="relative flex items-center gap-[3px]">
            {[0.55, 1, 0.72].map((h, i) => (
              <motion.span
                key={i}
                animate={{ scaleY: [h, 1, 0.45, h] }}
                transition={{
                  duration: 1.4,
                  repeat: Infinity,
                  delay: i * 0.18,
                  ease: 'easeInOut',
                }}
                className={`w-[2.5px] h-4 rounded-full origin-center ${
                  isDarkMode ? 'bg-white group-hover:bg-[#D4AF6A]' : 'bg-[#111111] group-hover:bg-[#7B1427]'
                } transition-colors`}
              />
            ))}
          </div>
        </motion.button>
      )}
    </div>
    </MotionConfig>
  );
}

export default App;

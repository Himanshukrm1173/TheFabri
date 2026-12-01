import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ServicesTicker } from './components/ServicesTicker';
import { WorkPreview } from './components/WorkPreview';
import { ServicesBento } from './components/ServicesBento';
import { Portfolio } from './components/Portfolio';
import { Process } from './components/Process';
import { About } from './components/About';
import { WhyChooseUs } from './components/WhyChooseUs';
import { PricingSection } from './components/PricingSection';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { ShowreelModal } from './components/ShowreelModal';
import { CaseStudyModal } from './components/CaseStudyModal';
import { StudioAssistant } from './components/StudioAssistant';
import { projectsData } from './data/projects';
import { Project } from './types';
import { X, Moon, Sun, Sparkles } from 'lucide-react';
import { initCardSoundListener } from './utils/audio';
import { LusionFluidCanvas } from './components/LusionFluidCanvas';

export function App() {
  const [heroMode, setHeroMode] = useState<'light' | 'dark'>('light');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showreelOpen, setShowreelOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [prefilledService, setPrefilledService] = useState('Website Development');

  // Hero slide change drives website theme:
  // Bright hero image -> Light Mode
  // Dark hero image -> Dark Mode
  const handleHeroSlideChange = (mode: 'light' | 'dark') => {
    setHeroMode(mode);
    setIsDarkMode(mode === 'dark');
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
    if (elem) elem.scrollIntoView({ behavior: 'smooth' });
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
    <div className={`min-h-screen transition-colors duration-700 ease-in-out font-sans relative ${
      isDarkMode 
        ? 'bg-[#0D0D0D] text-[#F4F3EF] selection:bg-[#D9383A] selection:text-white' 
        : 'bg-[#F4F3EF] text-[#111111] selection:bg-[#7B1427] selection:text-white'
    }`}>
      {/* Global Lusion Fluid & Constellation Background (behind all sections except Hero) */}
      <LusionFluidCanvas isDarkMode={isDarkMode} />

      {/* Floating Glass Navigation */}
      <Navbar
        isDarkMode={isDarkMode}
        onOpenTalk={() => scrollToContact()}
        onOpenAssistant={() => setAssistantOpen(true)}
      />

      <main className="relative z-10">
        {/* 1. Hero Section */}
        <Hero
          isDarkMode={isDarkMode}
          onHeroSlideChange={handleHeroSlideChange}
          onExploreWork={scrollToWork}
          onWatchShowreel={() => setShowreelOpen(true)}
        />

        {/* 2. Services Ticker Ribbon Bar */}
        <ServicesTicker
          isDarkMode={isDarkMode}
          onSelectService={(serviceId) => scrollToServices()}
        />

        {/* 3. Work Preview Section (3 Cards) */}
        <WorkPreview
          isDarkMode={isDarkMode}
          onViewPortfolio={scrollToWork}
          onOpenProject={handleOpenProject}
        />

        {/* 4. Services Showcase Bento Grid */}
        <ServicesBento
          isDarkMode={isDarkMode}
          onSelectService={(serviceTitle) => scrollToContact(serviceTitle)}
        />

        {/* 5. Selected Work / Portfolio Filterable Gallery */}
        <Portfolio
          isDarkMode={isDarkMode}
          onOpenProjectModal={handleOpenProject}
          onOpenVideoModal={(src, title) => setShowreelOpen(true)}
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
        <Contact isDarkMode={isDarkMode} initialService={prefilledService} />
      </main>

      {/* Luxury Studio Footer */}
      <Footer isDarkMode={isDarkMode} />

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
        onClose={() => setAssistantOpen(false)}
        onSelectService={(srv) => scrollToContact(srv)}
      />
    </div>
  );
}

export default App;

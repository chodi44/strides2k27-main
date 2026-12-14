import React from 'react';
import { Header } from '../components/Header';
import { CinematicExperience } from '../components/CinematicExperience';
import { DatesCountdown } from '../components/DatesCountdown';
import { AnnouncementsSection } from '../components/AnnouncementsSection';
import { AboutSection } from '../components/AboutSection';
import { WhatIsStridesSection } from '../components/WhatIsStridesSection';
import { LeadershipSection } from '../components/LeadershipSection';
import { DepartmentExplorer } from '../components/DepartmentExplorer';
import { MediaGallery } from '../components/MediaGallery';
import { HelpContactSection } from '../components/HelpContactSection';
import { Footer } from '../components/Footer';
import { CursorGlow } from '../components/CursorGlow';

export const HomePage: React.FC = () => {
  return (
    <>
      <CursorGlow />
      <Header />
      <main id="main-content">
        <CinematicExperience />
        <DatesCountdown />
        <AnnouncementsSection />
        <AboutSection />
        <WhatIsStridesSection />
        <DepartmentExplorer />
        <MediaGallery />
        <LeadershipSection />
        <HelpContactSection />
      </main>
      <Footer />
    </>
  );
};

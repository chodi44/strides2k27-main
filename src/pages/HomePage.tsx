import React from 'react';
import { Header } from '../components/Header';
import { CinematicExperience } from '../components/CinematicExperience';
import { AboutSection } from '../components/AboutSection';
import { DepartmentExplorer } from '../components/DepartmentExplorer';
import { MediaGallery } from '../components/MediaGallery';
import { DatesCountdown } from '../components/DatesCountdown';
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
        <AboutSection />
        <DepartmentExplorer />
        <MediaGallery />
      </main>
      <Footer />
    </>
  );
};

import React, { useEffect } from 'react';
import { Header } from '../components/Header';
import { WebsiteDesignerSection } from '../components/WebsiteDesignerSection';
import { Footer } from '../components/Footer';
import { CursorGlow } from '../components/CursorGlow';

export const DesignerPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  return (
    <>
      <CursorGlow />
      <Header />
      <main id="main-content">
        <WebsiteDesignerSection standalone />
      </main>
      <Footer />
    </>
  );
};

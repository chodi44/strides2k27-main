import React, { useEffect } from 'react';
import { Header } from '../components/Header';
import { LeadershipSection } from '../components/LeadershipSection';
import { Footer } from '../components/Footer';
import { CursorGlow } from '../components/CursorGlow';

export const LeadershipPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  return (
    <>
      <CursorGlow />
      <Header />
      <main id="main-content">
        <LeadershipSection standalone />
      </main>
      <Footer />
    </>
  );
};

import React from 'react';
import ChurchHistoryScroll from '../components/ChurchHistoryScroll';
import { CHURCH_NAME, SLOGAN_PARTS } from '../config';

export default function AboutPage() {
  return (
    <div className="page about-page">
      <header className="about-header">
        <h1>Conheça-nos</h1>
        <p className="page-lead">
          A <strong>{CHURCH_NAME}</strong> existe para glorificar a Deus, edificar pessoas e servir
          nossa cidade. Nosso lema resume a mensagem que pregamos:{' '}
          <em>{SLOGAN_PARTS.join(' · ')}</em>.
        </p>
      </header>
      <ChurchHistoryScroll />
    </div>
  );
}

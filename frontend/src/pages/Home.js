import React from 'react';
import { Link } from 'react-router-dom';
import { CHURCH_NAME, SLOGAN_PARTS, SLOGAN_COLORS } from '../config';

export default function Home() {
  return (
    <div className="home-hero">
      <div className="home-overlay" />
      <div className="home-content">
        <img
          className="home-logo"
          src={`${process.env.PUBLIC_URL}/church-logo.svg`}
          alt={`Logo ${CHURCH_NAME}`}
        />
        <h1>{CHURCH_NAME}</h1>
        <p className="home-slogan">
          {SLOGAN_PARTS.map((part, i) => (
            <span
              key={part}
              className="slogan-chip"
              style={{
                borderColor: SLOGAN_COLORS[i],
                color: '#fff',
                background: `${SLOGAN_COLORS[i]}cc`,
              }}
            >
              {part}
            </span>
          ))}
        </p>
        <p className="home-welcome">Bem-vindo. Este é um lugar de fé, esperança e comunhão.</p>
        <Link to="/app" className="btn home-cta">
          Conhecer
        </Link>
      </div>
    </div>
  );
}

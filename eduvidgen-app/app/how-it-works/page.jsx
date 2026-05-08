'use client';
import { useState } from 'react';
import Link from 'next/link';
import styles from './page.module.css';

const STEPS = [
  {
    number: 1,
    title: 'Enter Your Topic',
    icon: '✦',
    body: 'Start by typing a topic you want to learn. The system takes your input and begins processing instantly.',
    list: ['"Stack Operations"', '"Linked List Introduction"'],
  },
  {
    number: 2,
    title: 'AI Generates the Script',
    icon: '◈',
    body: 'Our AI model analyzes your topic and automatically creates a complete teaching blueprint — ensuring the topic is explained clearly and effectively.',
    list: ['A structured explanation', 'Key teaching points', 'A logical flow of content'],
  },
  {
    number: 3,
    title: 'Content is Structured into HTML Pages',
    icon: '⬡',
    body: 'Instead of traditional slides, the system converts the generated script into clean, well-formed web content.',
    list: ['Well-structured HTML content', 'Clean sections for each concept', 'Proper formatting for readability'],
  },
  {
    number: 4,
    title: 'HTML Content is Styled and Rendered',
    icon: '◉',
    body: 'Predefined styles are applied to make the content presentation-ready for the final video output.',
    list: ['Visually appealing layout', 'Easy to read typography', 'Suitable for video presentation'],
  },
  {
    number: 5,
    title: 'AI Voice Narration is Generated',
    icon: '♦',
    body: 'The system converts the script into natural-sounding audio that guides the viewer through each concept.',
    list: ['Clear, accurate pronunciation', 'Smooth narration for better understanding'],
  },
  {
    number: 6,
    title: 'Video is Compiled',
    icon: '▲',
    body: 'All elements are seamlessly combined into one cohesive educational video.',
    list: ['Styled HTML content rendered as frames', 'Synchronized voice narration', 'Optional smooth transitions'],
  },
  {
    number: 7,
    title: 'Final Video is Ready',
    icon: '★',
    body: 'Within a short time, your complete educational video is generated — no manual editing required.',
    list: ['No manual editing required', 'Ready to watch or download'],
  },
];

export default function HowItWorksPage() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const toggleMobileNav = () => setMobileNavOpen(!mobileNavOpen);
  const closeMobileNav = () => {
    setMobileNavOpen(false);
  };

  return (
    <>
      {mobileNavOpen && (
        <nav className={`${styles.mobileNav} ${mobileNavOpen ? styles['mobileNav--open'] : ''}`} aria-label="Mobile navigation">
          <Link className={styles.mobileNav__link} href="/">Home</Link>
          <Link className={styles.mobileNav__link} href="/how-it-works">How It Works</Link>
          <Link className={styles.mobileNav__link} href="#">Projects</Link>
        </nav>
      )}

      <main className={styles.page}>
        <header className={styles.topbar}>
          <Link className={styles.topbar__backBtn} href="/main" aria-label="Go back to home">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <polyline points="10,3 5,8 10,13" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span>Home</span>
          </Link>

          <Link className={styles.topbar__logo} href="/" aria-label="EduVidGen home">
            EduVidGen<span className={styles.topbar__logoDot}>.</span>
          </Link>

          <button
            className={styles.hamburgerBtn}
            onClick={toggleMobileNav}
            aria-label="Toggle navigation"
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-nav"
          >
            <span className={styles.hamburgerBtn__bar}></span>
            <span className={styles.hamburgerBtn__bar}></span>
            <span className={styles.hamburgerBtn__bar}></span>
          </button>
        </header>

        <section className={styles.pageHero} aria-label="Page heading">
          <p className={styles.pageHero__eyebrow}>The Process</p>
          <h1 className={styles.pageHero__heading}>How it works?</h1>
          <p className={styles.pageHero__sub}>from topic to finished video — in seven steps</p>
          <span className={styles.pageHero__rule} aria-hidden="true"></span>
        </section>

        <article className={styles.stepsSection} aria-label="How EduVidGen works">
          {STEPS.map((step, index) => (
            <div key={step.number} className={styles.step}>
              <div className={styles.step__left}>
                <div className={styles.step__number} aria-hidden="true">{step.number}</div>
                {index < STEPS.length - 1 && <div className={styles.step__connector} aria-hidden="true"></div>}
              </div>
              <div className={styles.step__card}>
                <div className={styles.step__cardHeader}>
                  <h2 className={styles.step__title}>{step.title}</h2>
                  <span className={styles.step__icon} aria-hidden="true">{step.icon}</span>
                </div>
                <p className={styles.step__body}>{step.body}</p>
                {step.list && step.list.length > 0 && (
                  <ul className={styles.step__list} aria-label={step.title + ' details'}>
                    {step.list.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ))}
        </article>

        <div className={styles.pageFooterRule} aria-hidden="true"></div>
      </main>
    </>
  );
}

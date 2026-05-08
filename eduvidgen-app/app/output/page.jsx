'use client';
import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import styles from './page.module.css';

export default function OutputPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [scriptText, setScriptText] = useState('');

  const videoUrl = searchParams.get('videoUrl') || '';
  const topic = searchParams.get('topic') || '';

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/');
      } else {
        setUser(session.user);
      }
    };
    checkSession();
  }, [router]);

  useEffect(() => {
    if (!videoUrl) return;
    const fetchScript = async () => {
      const { data } = await supabase
        .from('projects')
        .select('script')
        .eq('video_url', videoUrl)
        .single();
      if (data?.script) {
        setScriptText(typeof data.script === 'string' ? data.script : JSON.stringify(data.script, null, 2));
      }
    };
    fetchScript();
  }, [videoUrl]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  const toggleMobileNav = () => setMobileNavOpen(!mobileNavOpen);

  const handleDownloadScript = () => {
    if (!scriptText) return;
    const blob = new Blob([scriptText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${topic || 'script'}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadMp4 = () => {
    if (!videoUrl) return;
    window.open(videoUrl, '_blank');
  };

  const handleRegenerate = () => {
    if (topic) {
      router.push(`/main?topic=${encodeURIComponent(topic)}`);
    } else {
      router.push('/main');
    }
  };

  return (
    <>
      <nav className={`${styles.mobileNav} ${mobileNavOpen ? styles.mobileNavOpen : ''}`} aria-label="Mobile navigation">
        <Link className={styles.mobileNavLink} href="/main">Home</Link>
        <Link className={styles.mobileNavLink} href="#">Projects</Link>
        <Link className={styles.mobileNavLink} href="#">Settings</Link>
      </nav>

      <main className={styles.page}>
        <header className={styles.pageHeader}>
          <div className={styles.pageHeaderText}>
            <h1 className={styles.pageHeaderTitle}>Final Output Preview</h1>
            <p className={styles.pageHeaderSubtitle}>Review and download your generated video content</p>
          </div>

          <div className={styles.avatar} aria-label="User avatar">
            {user && (
              <div style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#2563eb',
                color: 'white',
                fontSize: '14px',
                fontWeight: '600'
              }}>
                {user.user_metadata?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || user.email?.[0].toUpperCase()}
              </div>
            )}
          </div>

          <button
            className={styles.hamburgerBtn}
            onClick={toggleMobileNav}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-nav"
          >
            <span className={styles.hamburgerBtnBar}></span>
            <span className={styles.hamburgerBtnBar}></span>
            <span className={styles.hamburgerBtnBar}></span>
          </button>
        </header>

        <div className={styles.contentRow}>
          <section className={styles.videoCol} aria-label="Video output preview">
            <h2 className={styles.videoColLabel}>Video Output</h2>

            <div className={styles.videoWrapper}>
              <div className={styles.videoPlayer} role="img" aria-label="Video preview area">
                {videoUrl ? (
                  <video controls src={videoUrl} />
                ) : (
                  <div style={{ color: '#737373' }}>No video available</div>
                )}
              </div>
              <p className={styles.videoCaption}>click to check video</p>
            </div>

            <div className={styles.videoActions}>
              <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={handleDownloadMp4} aria-label="Download MP4">
                <svg className={styles.btnIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Download MP4
              </button>

              <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={handleRegenerate} aria-label="Regenerate video">
                <svg className={styles.btnIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="23 4 23 10 17 10" />
                  <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                </svg>
                Regenerate
              </button>
            </div>
          </section>
        </div>

        <section className={styles.exportSection} aria-label="Export options">
          <h2 className={styles.exportSectionTitle}>Export Options</h2>
          <p className={styles.exportSectionSubtitle}>Download your script for offline use</p>

          <div className={styles.exportGrid}>
            <article className={styles.exportCard} aria-label="Text formats export">
              <div className={styles.exportCardHeader}>
                <div className={styles.exportCardIconWrap} aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                  </svg>
                </div>
                <div>
                  <p className={styles.exportCardInfoTitle}>Text Formats</p>
                  <p className={styles.exportCardInfoSub}>Script and captions</p>
                </div>
              </div>
              <div className={styles.exportCardBtns}>
                <button
                  className={styles.btnFormat}
                  onClick={handleDownloadScript}
                  disabled={!scriptText}
                >
                  {scriptText ? 'TXT Script' : 'No script available'}
                </button>
              </div>
            </article>
          </div>
        </section>
      </main>
    </>
  );
}
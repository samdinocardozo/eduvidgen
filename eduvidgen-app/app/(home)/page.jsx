'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import styles from './page.module.css';

const EYE_CLOSED = `
  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
  <line x1="1" y1="1" x2="23" y2="23"/>`;

const EYE_OPEN = `
  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
  <circle cx="12" cy="12" r="3"/>`;

export default function HomePage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    loginEmail: '',
    loginPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [pwdVisible, setPwdVisible] = useState({});
  const [toast, setToast] = useState('');

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        router.push('/main');
      }
    };
    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        router.push('/main');
      }
    });

    return () => subscription.unsubscribe();
  }, [router]);

  const showToast = (msg) => {
    setToast(msg);
  };

  const closeToast = () => {
    setToast('');
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const togglePwd = (field) => {
    setPwdVisible((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  const fail = (field, msg) => {
    setErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const handleSignup = async () => {
    setErrors({});
    const { name, email, password, confirmPassword } = formData;
    let ok = true;

    if (!name.trim()) { fail('name', 'Full name is required.'); ok = false; }
    if (!isEmail(email.trim())) { fail('email', 'Enter a valid email address.'); ok = false; }
    if (password.length < 8) { fail('password', 'Minimum 8 characters required.'); ok = false; }
    if (confirmPassword !== password) { fail('confirmPassword', 'Passwords do not match.'); ok = false; }

    if (ok) {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: name.trim(),
          },
        },
      });

      if (error) {
        showToast(error.message);
      } else {
        showToast('Check your email to confirm your account');
        setFormData({ ...formData, name: '', email: '', password: '', confirmPassword: '' });
      }
    }
  };

  const handleLogin = async () => {
    setErrors({});
    const { loginEmail, loginPassword } = formData;
    let ok = true;

    if (!isEmail(loginEmail.trim())) { fail('loginEmail', 'Enter a valid email address.'); ok = false; }
    if (!loginPassword) { fail('loginPassword', 'Password is required.'); ok = false; }

    if (ok) {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });

      if (error) {
        showToast(error.message);
      }
    }
  };

  const switchView = (view) => {
    setErrors({});
    setIsLogin(view === 'login');
  };

  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: 'http://localhost:3000/main',
      },
    });
    if (error) {
      showToast('Failed to sign in with Google');
    }
  };

  const pwdType = (field) => (pwdVisible[field] ? 'text' : 'password');
  const pwdIcon = (field) => (pwdVisible[field] ? EYE_OPEN : EYE_CLOSED);
  const pwdAria = (field) => (pwdVisible[field] ? 'Hide password' : 'Show password');

  return (
    <>
      {toast && (
        <div className={styles.toast}>
          <span>{toast}</span>
          <button className={styles.toastClose} onClick={closeToast} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      )}
      <main className={styles.hero}>
        <div className={styles.hero__bgOverlay} aria-hidden="true" />
        <div className={styles.hero__inner}>
          <div className={styles.hero__content}>
            <h1 className={styles.hero__brand}>
              <span className={styles.hero__brandName}>EduVidGen</span>
              <span className={styles.hero__brandDot}>.</span>
            </h1>
            <p className={styles.hero__subtitle}>AI Educational Video Maker</p>
            <p className={styles.hero__description}>
              Create stunning, ready-to-share educational videos in minutes—not hours. Powered by cutting-edge AI, EduVidGen turns your text or topics into dynamic slides, crystal-clear narration, and polished lecture videos that captivate learners. Whether you&apos;re an educator, institution, or content creator, EduVidGen helps you scale your teaching, boost engagement, and bring ideas to life with unmatched simplicity.
            </p>
          </div>

          <div className={styles.hero__right} aria-label="Authentication">
            <div className={styles.hero__panelGlass} aria-hidden="true" />
            <div className={styles.hero__panelDark} aria-hidden="true" />

            <div className={styles.formCard}>
              {!isLogin ? (
                <div>
                  <h2 className={styles.formCard__title}>Sign up</h2>

                  <div className={styles.formCard__group}>
                    <label className={styles.formCard__label} htmlFor="su-name">Full Name</label>
                    <div className={styles.formCard__inputWrap}>
                      <input
                        className={`${styles.formCard__input} ${errors.name ? styles['formCard__input--error'] : ''}`}
                        type="text" id="su-name" name="name"
                        placeholder="Daniel Gallego" autoComplete="name"
                        value={formData.name} onChange={handleChange}
                      />
                    </div>
                    <span className={styles.formCard__error}>{errors.name || ''}</span>
                  </div>

                  <div className={styles.formCard__group}>
                    <label className={styles.formCard__label} htmlFor="su-email">Email Address</label>
                    <div className={styles.formCard__inputWrap}>
                      <input
                        className={`${styles.formCard__input} ${errors.email ? styles['formCard__input--error'] : ''}`}
                        type="email" id="su-email" name="email"
                        placeholder="hello@reallygreatsite.com" autoComplete="email"
                        value={formData.email} onChange={handleChange}
                      />
                    </div>
                    <span className={styles.formCard__error}>{errors.email || ''}</span>
                  </div>

                  <div className={styles.formCard__row}>
                    <div className={styles.formCard__group}>
                      <label className={styles.formCard__label} htmlFor="su-pass">Password</label>
                      <div className={styles.formCard__inputWrap}>
                        <input
                          className={`${styles.formCard__input} ${errors.password ? styles['formCard__input--error'] : ''}`}
                          type={pwdType('password')} id="su-pass" name="password"
                          placeholder="••••••••••" autoComplete="new-password"
                          value={formData.password} onChange={handleChange}
                        />
                        <button
                          className={styles.formCard__eye} type="button"
                          aria-label={pwdAria('password')}
                          onClick={() => togglePwd('password')}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: pwdIcon('password') }} />
                        </button>
                      </div>
                      <span className={styles.formCard__error}>{errors.password || ''}</span>
                    </div>

                    <div className={styles.formCard__group}>
                      <label className={styles.formCard__label} htmlFor="su-confirm">Confirm Password</label>
                      <div className={styles.formCard__inputWrap}>
                        <input
                          className={`${styles.formCard__input} ${errors.confirmPassword ? styles['formCard__input--error'] : ''}`}
                          type={pwdType('confirmPassword')} id="su-confirm" name="confirmPassword"
                          placeholder="••••••••••" autoComplete="new-password"
                          value={formData.confirmPassword} onChange={handleChange}
                        />
                        <button
                          className={styles.formCard__eye} type="button"
                          aria-label={pwdAria('confirmPassword')}
                          onClick={() => togglePwd('confirmPassword')}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: pwdIcon('confirmPassword') }} />
                        </button>
                      </div>
                      <span className={styles.formCard__error}>{errors.confirmPassword || ''}</span>
                    </div>
                  </div>

                  <button className={styles.formCard__btn} type="button" onClick={handleSignup}>
                    Create Account
                  </button>

                  <div className={styles.formCard__divider}>
                    <span>or</span>
                  </div>

                  <button className={styles.formCard__googleBtn} type="button" onClick={handleGoogleLogin}>
                    <svg className={styles.formCard__googleIcon} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    Login with Google
                  </button>

                  <p className={styles.formCard__toggle}>
                    Already have an account?&nbsp;
                    <button className={styles.formCard__toggleBtn} type="button" onClick={() => switchView('login')}>Log in</button>
                  </p>
                </div>
              ) : (
                <div>
                  <h2 className={styles.formCard__title}>Log in</h2>

                  <div className={styles.formCard__group}>
                    <label className={styles.formCard__label} htmlFor="li-email">Email Address</label>
                    <div className={styles.formCard__inputWrap}>
                      <input
                        className={`${styles.formCard__input} ${errors.loginEmail ? styles['formCard__input--error'] : ''}`}
                        type="email" id="li-email" name="loginEmail"
                        placeholder="hello@reallygreatsite.com" autoComplete="email"
                        value={formData.loginEmail} onChange={handleChange}
                      />
                    </div>
                    <span className={styles.formCard__error}>{errors.loginEmail || ''}</span>
                  </div>

                  <div className={styles.formCard__group}>
                    <label className={styles.formCard__label} htmlFor="li-pass">Password</label>
                    <div className={styles.formCard__inputWrap}>
                      <input
                        className={`${styles.formCard__input} ${errors.loginPassword ? styles['formCard__input--error'] : ''}`}
                        type={pwdType('loginPassword')} id="li-pass" name="loginPassword"
                        placeholder="••••••••••" autoComplete="current-password"
                        value={formData.loginPassword} onChange={handleChange}
                      />
                      <button
                        className={styles.formCard__eye} type="button"
                        aria-label={pwdAria('loginPassword')}
                        onClick={() => togglePwd('loginPassword')}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: pwdIcon('loginPassword') }} />
                      </button>
                    </div>
                    <span className={styles.formCard__error}>{errors.loginPassword || ''}</span>
                  </div>

                  <button className={styles.formCard__btn} type="button" onClick={handleLogin}>
                    Log In
                  </button>

                  <div className={styles.formCard__divider}>
                    <span>or</span>
                  </div>

                  <button className={styles.formCard__googleBtn} type="button" onClick={handleGoogleLogin}>
                    <svg className={styles.formCard__googleIcon} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    Login with Google
                  </button>

                  <p className={styles.formCard__toggle}>
                    Don&apos;t have an account?&nbsp;
                    <button className={styles.formCard__toggleBtn} type="button" onClick={() => switchView('signup')}>Sign up</button>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

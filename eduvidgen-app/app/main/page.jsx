'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import styles from './page.module.css';

const PROGRESS_STEPS = [
  { key: 'initializing', label: 'Initializing...' },
  { key: 'loading_llm', label: 'Loading AI model...' },
  { key: 'generating_script', label: 'Generating educational script...' },
  { key: 'generating_html', label: 'Creating slides...' },
  { key: 'html_generated', label: 'Slides created!' },
  { key: 'capturing_snapshots', label: 'Capturing snapshots...' },
  { key: 'snapshots_captured', label: 'Snapshots captured!' },
  { key: 'generating_audio', label: 'Generating narration audio...' },
  { key: 'generating_audio_scene_1', label: 'Generating audio for scene 1...' },
  { key: 'generating_audio_scene_2', label: 'Generating audio for scene 2...' },
  { key: 'generating_audio_scene_3', label: 'Generating audio for scene 3...' },
  { key: 'generating_audio_scene_4', label: 'Generating audio for scene 4...' },
  { key: 'generating_audio_scene_5', label: 'Generating audio for scene 5...' },
  { key: 'generating_full_audio', label: 'Generating full narration...' },
  { key: 'audio_generated', label: 'Audio generated!' },
  { key: 'compiling_video', label: 'Compiling final video...' },
  { key: 'video_compiled', label: 'Video compiled!' },
  { key: 'completed', label: 'Done!' },
];

function formatDate(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days <= 7) return 'Previous 7 Days';
  return 'Older';
}

function groupProjectsByDate(projects) {
  const groups = {};
  projects.forEach(project => {
    const key = formatDate(project.created_at);
    if (!groups[key]) groups[key] = [];
    groups[key].push(project);
  });
  return groups;
}

export default function MainPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [uploadMenuOpen, setUploadMenuOpen] = useState(false);
  const [projectsCollapsed, setProjectsCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [topic, setTopic] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressStatus, setProgressStatus] = useState('');
  const [progressPercent, setProgressPercent] = useState(0);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState(null);
  const [generatedTopic, setGeneratedTopic] = useState('');
  const [error, setError] = useState('');
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const uploadMenuRef = useRef(null);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const projectsCollapsedRef = useRef(null);

  useEffect(() => {
    const urlTopic = searchParams.get('topic');
    if (urlTopic) {
      setTopic(urlTopic);
    }
  }, [searchParams]);

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  const closeSidebar = () => setSidebarOpen(false);
  const toggleMobileNav = () => setMobileNavOpen(!mobileNavOpen);
  const toggleUploadMenu = () => setUploadMenuOpen(!uploadMenuOpen);
  const toggleProjects = () => setProjectsCollapsed(!projectsCollapsed);

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      setUploadedFiles(prev => [...prev, ...files]);
      console.log('Files uploaded:', files);
    }
    e.target.value = '';
  };

  const removeFile = (index) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleVoiceInput = () => {
    if (isListening) return;
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Voice input is not supported in this browser. Please use Chrome, Edge, or Safari. Firefox is not supported.');
      return;
    }
    
    const recognition = new SpeechRecognition();
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;
    
    recognition.onstart = () => {
      setIsListening(true);
      setError('');
      console.log('Speech recognition started');
    };
    
    recognition.onresult = (e) => {
      let transcript = '';
      for (let i = 0; i < e.results.length; i++) {
        transcript += e.results[i][0].transcript;
      }
      console.log('Transcript:', transcript);
      setTopic(prev => prev ? prev + ' ' + transcript : transcript);
    };
    
    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
      
      switch (event.error) {
        case 'no-speech':
          setError('No speech detected. Please try again and speak clearly.');
          break;
        case 'audio-capture':
          setError('Microphone not found. Please ensure your microphone is connected and allowed.');
          break;
        case 'not-allowed':
          setError('Microphone permission denied. Please allow microphone access in your browser settings.');
          break;
        case 'network':
          setError('Network error. Please check your internet connection.');
          break;
        case 'aborted':
          setError('Voice input was cancelled. Please try again.');
          break;
        case 'language-not-supported':
          setError('The selected language is not supported.');
          break;
        default:
          setError('Voice recognition error: ' + event.error + '. Please try again.');
      }
    };
    
    recognition.onend = () => {
      setIsListening(false);
      console.log('Speech recognition ended');
    };
    
    recognition.onboundary = (event) => {
      console.log('Boundary event:', event.name);
    };
    
    try {
      recognition.start();
    } catch (err) {
      console.error('Failed to start recognition:', err);
      setError('Failed to start voice input. Please try again.');
    }
  };

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/');
      } else {
        setUser(session.user);
        fetchProjects(session.user.id);
      }
    };
    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        router.push('/');
      } else {
        setUser(session.user);
        fetchProjects(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, [router]);

  const fetchProjects = async (userId) => {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (data && !error) {
      setProjects(data);
    }
  };

  const saveProject = async (topic, subtopic, videoUrl, htmlUrl, userId, script, scenes) => {
    const { data, error } = await supabase
      .from('projects')
      .insert([
        {
          user_id: userId,
          topic: topic,
          subtopic: subtopic,
          video_url: videoUrl,
          html_url: htmlUrl,
          chat_history: topic,
          script: script,
          scenes: scenes,
          created_at: new Date().toISOString(),
          status: 'completed'
        }
      ])
      .select();
    
    if (error) {
      console.error('Error saving project:', error);
      setError('Failed to save project to database');
      return null;
    }
    
    if (data) {
      setProjects(prev => [data[0], ...prev]);
      return data[0];
    }
    return null;
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (uploadMenuRef.current && !uploadMenuRef.current.contains(e.target)) {
        setUploadMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setError('Please enter a topic');
      return;
    }

    if (!user) {
      setError('Please log in first');
      return;
    }

    setError('');
    setIsGenerating(true);
    setProgressStatus('initializing');
    setProgressPercent(0);
    setGeneratedVideoUrl(null);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim(),
          userId: user.id
        })
      });

      if (!response.ok) {
        throw new Error('Failed to start generation');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              setProgressStatus(data.status);

              let stepIndex = PROGRESS_STEPS.findIndex(s => s.key === data.status);
              if (stepIndex === -1) {
                const sceneMatch = data.status.match(/^generating_audio_scene_(\d+)$/);
                if (sceneMatch) {
                  stepIndex = 7 + parseInt(sceneMatch[1]);
                }
              }
              if (stepIndex !== -1) {
                setProgressPercent(Math.round((stepIndex / (PROGRESS_STEPS.length - 1)) * 100));
              }

              if (data.status === 'completed') {
                setProgressPercent(100);
                setGeneratedVideoUrl(data.videoUrl);
                setGeneratedTopic(topic.trim());
                if (user && data.videoUrl) {
                  await saveProject(topic.trim(), topic.trim(), data.videoUrl, null, user.id, data.script || null, data.scenes || null);
                }
                router.push(`/output?videoUrl=${encodeURIComponent(data.videoUrl || '')}&topic=${encodeURIComponent(topic.trim())}&script=`);
              }

              if (data.status.startsWith('error')) {
                setError(data.message);
                setIsGenerating(false);
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }
    } catch (err) {
      setError(err.message || 'Generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      <input 
        ref={fileInputRef}
        type="file" 
        multiple 
        accept="image/*,video/*,.pdf,.doc,.docx,.txt"
        style={{ display: 'none' }}
        onChange={handleFileUpload}
      />

      <input 
        ref={imageInputRef}
        type="file"
        multiple
        accept="image/*"
        capture="environment"
        style={{ display: 'none' }}
        onChange={handleFileUpload}
      />

      {sidebarOpen && (
        <div className={`${styles.sidebarOverlay} ${styles['sidebarOverlay--open']}`} onClick={closeSidebar} aria-hidden="true" />
      )}

      <aside className={`${styles.sidebar} ${sidebarOpen ? styles['sidebar--open'] : ''}`} aria-label="Main Navigation">
        <header className={styles.sidebar__header}>
          <Link className={styles.sidebar__logo} href="/" aria-label="EduVidGen home">
            EduVidGen<span className={styles.sidebar__logoDot}>.</span>
          </Link>
          <Link className={styles.sidebar__btnNew} href="/recent-projects" aria-label="View all videos">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            All Videos
          </Link>
        </header>

        <div className={styles.sidebar__scroll}>
          {projects.length === 0 ? (
            <section className={styles.sidebar__section}>
              <h3 className={styles.sidebar__sectionTitle}>Today</h3>
              <nav className={styles.historyList} aria-label="No projects yet">
                <div className={styles.historyItem}>
                  <span className={styles.historyItem__label}>No projects yet</span>
                </div>
              </nav>
            </section>
          ) : (
            Object.entries(groupProjectsByDate(projects)).map(([dateGroup, groupProjects]) => (
              <section key={dateGroup} className={styles.sidebar__section}>
                <h3 className={styles.sidebar__sectionTitle}>{dateGroup}</h3>
                <nav className={styles.historyList} aria-label={`Projects from ${dateGroup}`}>
                  {groupProjects.map((project) => (
                    <button
                      key={project.id}
                      className={`${styles.historyItem} ${selectedProject?.id === project.id ? styles['historyItem--active'] : ''}`}
                      onClick={() => {
                        setSelectedProject(project);
                        setGeneratedVideoUrl(project.video_url);
                        setGeneratedTopic(project.topic);
                        setTopic(project.chat_history || project.topic);
                      }}
                    >
                      <span className={styles.historyItem__label}>{project.topic}</span>
                    </button>
                  ))}
                </nav>
              </section>
            ))
          )}
        </div>

        <footer className={styles.sidebar__footer}>
          {user ? (
            <div className={styles.footerProfile} aria-label="View profile">
              <div className={styles.profileAvatar} aria-hidden="true">
                {user.user_metadata?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || user.email?.[0].toUpperCase()}
              </div>
              <div className={styles.profileInfo}>
                <span className={styles.profileName}>{user.user_metadata?.full_name || user.email}</span>
              </div>
              <button className={styles.profileSettings} onClick={handleLogout} aria-label="Log out" title="Log out">
                <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                  <polyline points="16 17 21 12 16 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                  <line x1="21" y1="12" x2="9" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          ) : (
            <div className={styles.footerProfile} aria-label="Loading...">
              <div className={styles.profileAvatar} aria-hidden="true">...</div>
              <div className={styles.profileInfo}>
                <span className={styles.profileName}>Loading...</span>
              </div>
            </div>
          )}
        </footer>
      </aside>

      {mobileNavOpen && (
        <nav className={`${styles.mobileNav} ${mobileNavOpen ? styles['mobileNav--open'] : ''}`} aria-label="Mobile navigation">
          <Link className={styles.mobileNav__link} href="#">Home</Link>
          <Link className={styles.mobileNav__link} href="#">Projects</Link>
          <Link className={styles.mobileNav__link} href="#">Settings</Link>
        </nav>
      )}

      <main className={styles.page}>
        <header className={styles.topbar}>
          <button className={styles.topbar__sidebarBtn} id="sidebar-toggle-btn" onClick={toggleSidebar} aria-label="Toggle sidebar" aria-expanded={sidebarOpen} aria-controls="sidebar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <Link className={styles.topbar__logo} href="/" aria-label="EduVidGen home">
            EduVidGen<span className={styles.topbar__logoDot}>.</span>
          </Link>

          <button
            className={styles.hamburgerBtn}
            onClick={toggleMobileNav}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileNavOpen}
          >
            <span className={styles.hamburgerBtn__bar}></span>
            <span className={styles.hamburgerBtn__bar}></span>
            <span className={styles.hamburgerBtn__bar}></span>
          </button>
        </header>

        <div className={styles.heroSubtitle}>
          <span className={styles.heroSubtitle__text}>where to begin?</span>
          <Link className={styles.heroSubtitle__link} href="/how-it-works">click me</Link>
        </div>

        <section className={styles.promptCard} aria-label="Topic prompt input">
          <textarea
            className={styles.promptCard__textarea}
            aria-label="Enter your topic"
            placeholder="Type your topic here…"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            disabled={isGenerating}
          />

          {uploadedFiles.length > 0 && (
            <div className={styles.uploadedFilesList}>
              <div className={styles.uploadedFilesHeader}>
                <span className={styles.uploadedFilesTitle}>Attached Files ({uploadedFiles.length})</span>
              </div>
              <ul className={styles.uploadedFilesList}>
                {uploadedFiles.map((file, index) => (
                  <li key={index} className={styles.uploadedFileItem}>
                    <div className={styles.uploadedFileInfo}>
                      <span className={styles.uploadedFileName}>{file.name}</span>
                      <span className={styles.uploadedFileSize}>{(file.size / 1024).toFixed(1)} KB</span>
                    </div>
                    <button 
                      className={styles.uploadedFileRemove} 
                      onClick={() => removeFile(index)}
                      aria-label={`Remove ${file.name}`}
                    >
                      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                        <line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className={styles.promptCard__actions}>
            <div className={styles.promptCard__leftActions}>
              <div className={styles.uploadMenuWrapper} ref={uploadMenuRef}>
                <button
                  className={`${styles.iconBtn} ${styles['iconBtn--plus']} ${uploadMenuOpen ? styles['iconBtn--plus--active'] : ''}`}
                  onClick={toggleUploadMenu}
                  aria-label="Add attachment"
                  aria-haspopup="true"
                  aria-expanded={uploadMenuOpen}
                >
                  <span aria-hidden="true">+</span>
                </button>

                {uploadMenuOpen && (
                  <nav className={`${styles.uploadMenu} ${styles['uploadMenu--open']}`} role="menu" aria-label="Add attachment options">
                    <button 
                      className={`${styles.uploadMenu__item} ${styles['uploadMenu__item--upload']}`} 
                      role="menuitem"
                      onClick={() => { 
                        fileInputRef.current?.click();
                        setUploadMenuOpen(false); 
                      }}
                    >
                      <svg className={styles.uploadMenu__icon} viewBox="0 0 14 16" xmlns="http://www.w3.org/2000/svg">
                        <path d="M7 1v9m0-9l-3 3m3-3l3 3M1 11v3a1 1 0 001 1h10a1 1 0 001-1v-3" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <div className={styles.uploadMenu__text}>
                        <span className={styles.uploadMenu__label}>Upload files</span>
                        <span className={styles.uploadMenu__sub}>From your computer</span>
                      </div>
                    </button>
                    <button 
                      className={`${styles.uploadMenu__item} ${styles['uploadMenu__item--photos']}`} 
                      role="menuitem"
                      onClick={() => { 
                        imageInputRef.current?.click();
                        setUploadMenuOpen(false); 
                      }}
                    >
                      <svg className={styles.uploadMenu__icon} viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
                        <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
                        <circle cx="5.5" cy="5.5" r="1.5" fill="currentColor"/>
                      </svg>
                      <div className={styles.uploadMenu__text}>
                        <span className={styles.uploadMenu__label}>Photos</span>
                        <span className={styles.uploadMenu__sub}>Add images from gallery</span>
                      </div>
                    </button>
                  </nav>
                )}
              </div>

              <button
                className={`${styles.iconBtn} ${styles['iconBtn--mic']} ${isListening ? styles['iconBtn--mic--listening'] : ''}`}
                onClick={handleVoiceInput}
                aria-label="Record voice input"
              >
                {isListening ? (
                  <svg viewBox="0 0 21 29" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <rect x="5.5" y="1" width="10" height="16" rx="5" fill="#ef4444"/>
                    <path d="M1 14.5C1 19.7467 5.25329 24 10.5 24C15.7467 24 20 19.7467 20 14.5" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" fill="none"/>
                    <line x1="10.5" y1="24" x2="10.5" y2="28" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"/>
                    <line x1="7" y1="28" x2="14" y2="28" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                ) : (
                  <svg viewBox="0 0 21 29" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <rect x="5.5" y="1" width="10" height="16" rx="5" fill="white"/>
                    <path d="M1 14.5C1 19.7467 5.25329 24 10.5 24C15.7467 24 20 19.7467 20 14.5" stroke="white" strokeWidth="2" strokeLinecap="round" fill="none"/>
                    <line x1="10.5" y1="24" x2="10.5" y2="28" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                    <line x1="7" y1="28" x2="14" y2="28" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                )}
              </button>
            </div>

            <button 
              className={styles.btnGenerate} 
              aria-label="Generate video"
              onClick={handleGenerate}
              disabled={isGenerating}
            >
              {isGenerating ? 'Generating...' : 'Generate'}
            </button>
          </div>

          {error && (
            <div className={styles.errorMessage}>
              {error}
            </div>
          )}

          {isGenerating && (
            <div className={styles.progressContainer}>
              <div className={styles.progressBar}>
                <div 
                  className={styles.progressFill} 
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className={styles.progressLabel}>
                {PROGRESS_STEPS.find(s => s.key === progressStatus)?.label || progressStatus}
              </span>
            </div>
          )}

          {generatedVideoUrl && !isGenerating && (
            <div className={styles.videoResult}>
              <h3 className={styles.videoResultTitle}>{generatedTopic}</h3>
              <video 
                controls 
                src={generatedVideoUrl}
                className={styles.videoPlayer}
              />
              <a 
                href={generatedVideoUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className={styles.videoLink}
              >
                Download Video
              </a>
            </div>
          )}
        </section>

        <section className={styles.recentProjects} aria-label="Recent projects">
          <button className={styles.recentProjects__header} onClick={toggleProjects} aria-label="View recent projects">
            <span className={styles.recentProjects__title}>Recent Projects</span>
            <span className={`${styles.recentProjects__chevron} ${projectsCollapsed ? styles['recentProjects__chevron--rotated'] : ''}`} aria-hidden="true">
              <svg viewBox="0 0 14 14" xmlns="http://www.w3.org/2000/svg">
                <polyline points="3,5 7,9 11,5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              </svg>
            </span>
          </button>

          <div className={`${styles.projectsGrid} ${projectsCollapsed ? styles['projectsGrid--collapsed'] : ''}`} role="list">
            {projects.length === 0 ? (
              <div className={styles.emptyState}>
                <p>No projects yet</p>
              </div>
            ) : (
              projects.slice(0, 3).map((project, index) => (
                <Link
                  key={project.id}
                  href={`/output?videoUrl=${encodeURIComponent(project.video_url || '')}&topic=${encodeURIComponent(project.topic || '')}&script=${encodeURIComponent(project.script || '')}`}
                  className={styles.projectCard}
                  role="listitem"
                  tabIndex={0}
                >
                  <div className={styles.projectCard__preview}>
                    {project.video_url ? (
                      <video src={project.video_url} className={styles.projectCard__videoPreview} muted />
                    ) : (
                      <span className={styles.projectCard__previewLabel}>Video Preview</span>
                    )}
                  </div>
                  <div className={styles.projectCard__meta}>
                    <h4 className={styles.projectCard__title}>{project.topic}</h4>
                    <p className={styles.projectCard__date}>{formatDate(project.created_at)}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>
      </main>
    </>
  );
}

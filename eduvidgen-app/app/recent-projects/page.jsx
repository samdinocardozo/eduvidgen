'use client';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import styles from './page.module.css';

const sortOptions = [
  { label: 'Date created (newest first)', value: 'newest' },
  { label: 'Date created (oldest first)', value: 'oldest' },
  { label: 'Video name (A-Z)', value: 'alpha-az' },
  { label: 'Video name (Z-A)', value: 'alpha-za' },
];

function formatDate(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days <= 7) return `${days} days ago`;
  if (days <= 30) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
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

export default function LibraryPage() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedSort, setSelectedSort] = useState(sortOptions[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const dropdownRef = useRef(null);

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

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  const closeSidebar = () => setSidebarOpen(false);
  const toggleMobileNav = () => setMobileNavOpen(!mobileNavOpen);
  const toggleDropdown = () => setDropdownOpen(!dropdownOpen);
  const selectSort = (option) => {
    setSelectedSort(option);
    setDropdownOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getFilteredAndSortedVideos = () => {
    let filtered = projects.filter((v) =>
      (v.topic || v.subtopic || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    switch (selectedSort.value) {
      case 'newest':
        filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        break;
      case 'oldest':
        filtered.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        break;
      case 'alpha-az':
        filtered.sort((a, b) => (a.topic || '').localeCompare(b.topic || ''));
        break;
      case 'alpha-za':
        filtered.sort((a, b) => (b.topic || '').localeCompare(a.topic || ''));
        break;
      default:
        break;
    }

    return filtered;
  };

  const displayVideos = getFilteredAndSortedVideos();

  const handleVideoClick = (project) => {
    setSelectedProject(project);
  };

  return (
    <div className={styles.page}>
      {sidebarOpen && (
        <div className={`${styles.sidebarOverlay} ${sidebarOpen ? styles.sidebarOverlayIsOpen : ''}`} onClick={closeSidebar} aria-hidden="true" />
      )}

      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarIsOpen : ''}`} aria-label="Main Navigation">
        <header className={styles.sidebar__header}>
          <Link className={styles.sidebar__logo} href="/" aria-label="EduVidGen home">
            EduVidGen<span className={styles.sidebar__logoDot}>.</span>
          </Link>
          <Link className={styles.sidebar__btnNew} href="/main" aria-label="Create new video">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            New Video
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
                      className={`${styles.historyItem} ${selectedProject?.id === project.id ? styles.historyItemActive : ''}`}
                      onClick={() => handleVideoClick(project)}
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

      <nav className={`${styles.mobileNav} ${mobileNavOpen ? styles.mobileNavIsOpen : ''}`} aria-label="Mobile navigation">
        <Link className={styles.mobileNav__item} href="#">Home</Link>
        <Link className={styles.mobileNav__item} href="#">Library</Link>
        <Link className={styles.mobileNav__item} href="#">Settings</Link>
      </nav>

      <div className={styles.page__content}>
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
            aria-label="Toggle navigation"
            aria-expanded={mobileNavOpen}
          >
            <span className={styles.hamburgerBtn__bar}></span>
            <span className={styles.hamburgerBtn__bar}></span>
            <span className={styles.hamburgerBtn__bar}></span>
          </button>
        </header>

        <div className={styles.toolbar} role="toolbar" aria-label="Library controls">
          <span className={styles.toolbar__viewAll}>All Videos</span>

          <div className={styles.toolbar__searchWrap}>
            <span className={styles.toolbar__searchIcon} aria-hidden="true">
              <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
                <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5" fill="none"/>
                <line x1="11" y1="11" x2="14" y2="14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </span>
            <input
              className={styles.toolbar__search}
              type="search"
              placeholder="Search videos..."
              aria-label="Search videos"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className={styles.toolbar__sortWrap}>
            <button
              className={styles.toolbar__sortBtn}
              id="sortBtn"
              onClick={toggleDropdown}
              aria-expanded={dropdownOpen}
              aria-haspopup="listbox"
              aria-controls="sortDropdown"
            >
              Sort: {selectedSort.label.substring(0, 16)}
              <span className={`${styles.toolbar__sortChevron} ${dropdownOpen ? styles.toolbar__sortChevronOpen : ''}`} id="sortChevron" aria-hidden="true">
                <svg viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg">
                  <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
            </button>

            {dropdownOpen && (
              <div ref={dropdownRef} className={`${styles.dropdown} ${styles.dropdownIsOpen}`} id="sortDropdown" role="listbox" aria-label="Sort options">
                {sortOptions.map((option, index) => (
                  <div
                    key={option.value}
                    className={`${styles.dropdown__item} ${option.value === selectedSort.value ? styles.dropdown__itemSelected : ''}`}
                    role="option"
                    aria-selected={option.value === selectedSort.value}
                    tabIndex={0}
                    onClick={() => selectSort(option)}
                  >
                    {option.label}
                    {option.value === selectedSort.value && (
                      <span className={styles.dropdown__check} aria-hidden="true">
                        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <polyline points="20,6 9,17 4,12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <main className={styles.videoSections} aria-label="Video library">
          {displayVideos.length === 0 ? (
            <div className={styles.emptyState}>
              <p>No videos found. Generate your first video to get started!</p>
              <Link href="/main" className={styles.emptyStateBtn}>Create New Video</Link>
            </div>
          ) : (
            displayVideos.map((video, i) => (
              <article
                key={video.id}
                className={`${styles.videoCard} ${i > 2 ? styles.videoCardFaded : ''}`}
                tabIndex={0}
                aria-label={`${video.topic}, ${formatDate(video.created_at)}`}
                onClick={() => handleVideoClick(video)}
              >
                <div className={styles.videoCard__thumb}>
                  {video.video_url ? (
                    <video src={video.video_url} className={styles.videoCard__video} />
                  ) : (
                    <span className={styles.videoCard__thumbLabel}>Video Preview</span>
                  )}
                </div>
                <div className={styles.videoCard__content}>
                  <h4 className={styles.videoCard__title}>{video.topic}</h4>
                  <p className={styles.videoCard__meta}>{formatDate(video.created_at)}</p>
                </div>
              </article>
            ))
          )}
        </main>
      </div>
    </div>
  );
}

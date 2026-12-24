import { useState, useEffect, useMemo } from 'react';
import { useRouter } from '../router/Router';
import { useLanguage } from '../i18n/useLanguage';
import { RoofRayLogo } from '../components/ui/RoofRayLogo';
import { DOCS_DATA_EN, DOCS_DATA_BN } from './docsData';
import {
  Sun,
  Shield,
  CheckCircle2,
  Layers,
  Cpu,
  TrendingUp,
  Globe,
  Award,
  GitBranch,
  Terminal,
  Database,
  Lock,
  Check,
  AlertTriangle,
  Clock,
  Search,
  Copy,
  ExternalLink,
  ChevronRight,
  ArrowRight,
  Home,
  BookOpen,
  Compass,
  Server,
  Activity,
  Cloud,
  Code2,
  Scale,
  Sparkles,
  Info,
  ChevronDown,
  DollarSign,
  Leaf,
  Users,
} from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';

interface SystemHealthData {
  status: string;
  service: string;
  version: string;
  timestamp: string;
  uptimeSeconds?: number;
  aiProvider?: string;
  modelConfigured?: string;
  keyConfigured?: boolean;
  circuitBreaker?: { state: string };
  rateLimiterStats?: { activeIps: number };
  dailyQuota?: { limitPerInstance: number; consumed: number };
}

export function DocsPage() {
  const { navigate } = useRouter();
  const { language, toggleLanguage, t } = useLanguage();
  const [activeSection, setActiveSection] = useState<string>('product-overview');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);
  const [copiedAnchor, setCopiedAnchor] = useState<string | null>(null);

  // Live system health query (safe client probe to /api/ai/health)
  const [healthData, setHealthData] = useState<SystemHealthData | null>(null);
  const [isHealthLoading, setIsHealthLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    async function fetchHealth() {
      try {
        const res = await fetch('/api/ai/health');
        if (res.ok) {
          const data = await res.json();
          if (isMounted) setHealthData(data);
        }
      } catch {
        // Safe offline / mock fallback
        if (isMounted) {
          setHealthData({
            status: 'operational',
            service: 'RoofRay Standalone Client Engine',
            version: '3.4.0',
            timestamp: new Date().toISOString(),
            aiProvider: 'Google Gemini (Stateless Edge)',
            modelConfigured: 'gemini-2.5-flash',
            keyConfigured: false,
          });
        }
      } finally {
        if (isMounted) setIsHealthLoading(false);
      }
    }
    fetchHealth();
    return () => {
      isMounted = false;
    };
  }, []);

  // Listen to hash changes in URL (e.g. /docs#technical-architecture)
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash) {
        setActiveSection(hash);
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Scrollspy to automatically highlight active section during scrolling
  useEffect(() => {
    const sectionIds = [
      'live-system-status',
      'product-overview',
      'investor-pitch',
      'technical-architecture',
      'ai-architecture',
      'solar-engineering',
      'data-sources',
      'privacy-and-security',
      'scalability-roadmap',
    ];

    const handleScroll = () => {
      const scrollY = window.scrollY + 180;
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const id = sectionIds[i];
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollY) {
          setActiveSection(id);
          break;
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navSections = [
    {
      id: 'live-system-status',
      titleEn: 'Live System Status',
      titleBn: 'লাইভ সিস্টেম স্ট্যাটাস',
      icon: Activity,
      tag: 'Live Health',
    },
    {
      id: 'product-overview',
      titleEn: 'A. Product Overview',
      titleBn: 'ক. প্রোডাক্ট ওভারভিউ',
      icon: Sun,
      tag: 'Core Platform',
    },
    {
      id: 'investor-pitch',
      titleEn: 'B. Investor Pitch',
      titleBn: 'খ. ইনভেস্টর পিচ',
      icon: TrendingUp,
      tag: 'Business & Market',
    },
    {
      id: 'technical-architecture',
      titleEn: 'C. Technical Architecture',
      titleBn: 'গ. টেকনিক্যাল আর্কিটেকচার',
      icon: Layers,
      tag: 'System Design',
    },
    {
      id: 'ai-architecture',
      titleEn: 'D. AI Architecture & RAG',
      titleBn: 'ঘ. এআই আর্কিটেকচার ও র‍্যাগ',
      icon: Sparkles,
      tag: 'Gemini + BM25',
    },
    {
      id: 'solar-engineering',
      titleEn: 'E. Solar Engineering',
      titleBn: 'ঙ. সোলার ইঞ্জিনিয়ারিং',
      icon: Compass,
      tag: 'Physics Core',
    },
    {
      id: 'data-sources',
      titleEn: 'F. Verified Data Sources',
      titleBn: 'চ. ডেটা সোর্স ও রেফারেন্স',
      icon: Database,
      tag: 'SREDA & NREL',
    },
    {
      id: 'privacy-and-security',
      titleEn: 'G. Privacy & Security',
      titleBn: 'ছ. প্রাইভেসি ও সিকিউরিটি',
      icon: Shield,
      tag: 'Enterprise Protection',
    },
    {
      id: 'scalability-roadmap',
      titleEn: 'H. Scalability Roadmap',
      titleBn: 'জ. স্কেলাবিলিটি রোডম্যাপ',
      icon: GitBranch,
      tag: 'Phases 1-4',
    },
  ];

  const filteredNavSections = useMemo(() => {
    if (!searchQuery.trim()) return navSections;
    const q = searchQuery.toLowerCase();
    return navSections.filter(
      (s) =>
        s.titleEn.toLowerCase().includes(q) ||
        s.titleBn.toLowerCase().includes(q) ||
        s.tag.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const copyAnchor = (anchorId: string) => {
    const url = `${window.location.origin}/docs#${anchorId}`;
    navigator.clipboard.writeText(url);
    setCopiedAnchor(anchorId);
    setTimeout(() => setCopiedAnchor(null), 2000);
  };

  const scrollToAnchor = (id: string) => {
    setActiveSection(id);
    setMobileNavOpen(false);
    window.history.pushState({}, '', `/docs#${id}`);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const isBn = language === 'bn';
  const content = isBn ? DOCS_DATA_BN : DOCS_DATA_EN;

  return (
    <div className="min-h-screen bg-bg dark:bg-[#080c15] text-slate-100 font-sans selection:bg-amber-500/20 selection:text-amber-200">
      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-30 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-900/20 via-slate-950 to-bg dark:to-[#080c15]" />

      {/* ========================================================================= */}
      {/* 1. TOP HEADER */}
      {/* ========================================================================= */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-800/90 bg-surface-1/95 dark:bg-[#080c15]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo & Platform Title */}
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate('/')}>
            <RoofRayLogo size={32} />
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white font-sans">RoofRay</span>
                <span className="hidden sm:inline px-2 py-0.5 rounded-full text-xs font-semibold tracking-wide uppercase bg-amber-400/10 text-amber-400 border border-amber-400/30">
                  Docs
                </span>
              </div>
              <span className="text-xs text-slate-400 hidden sm:inline">
                {isBn ? 'প্রকৌশল ডকুমেন্টেশন ও সিস্টেম আর্কিটেকচার' : 'Live Engineering Documentation & Architecture'}
              </span>
            </div>
          </div>

          {/* Search Bar (Desktop) */}
          <div className="hidden md:flex items-center flex-1 max-w-xs relative mx-4">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder={isBn ? 'ডকুমেন্টেশন খুঁজুন...' : 'Search architecture & guides...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-muted focus:outline-none focus:border-amber-400 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 text-xs"
                title={t.nav.clearSearch}
              >
                {isBn ? 'মুছুন' : 'Clear'}
              </button>
            )}
          </div>

          {/* Action Links & Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live Health Indicator Pill */}
            <div
              className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs"
              title={healthData?.service || 'RoofRay Production Service'}
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-xs font-medium text-slate-300">
                {isHealthLoading
                  ? isBn ? 'যাচাই হচ্ছে...' : 'Probing...'
                  : healthData?.status === 'ok'
                  ? isBn ? 'সিস্টেম সক্রিয়' : 'System Online'
                  : isBn ? 'সক্রিয়' : 'Active'}
              </span>
              <span className="text-muted text-xs">|</span>
              <span className="text-xs font-mono text-amber-400/90">v3.4.0</span>
            </div>

            {/* Language Switcher */}
            <ThemeToggle />

            <button
              onClick={toggleLanguage}
              className="px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition-all"
              title={t.nav.switchLanguageTitle}
              aria-label={t.nav.switchLanguageLabel}
            >
              {isBn ? 'English' : 'বাংলা'}
            </button>

            {/* Return to Home Button */}
            <button
              onClick={() => navigate('/')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-medium transition-all"
              title={t.nav.landingTitle}
              aria-label={t.nav.landingLabel}
            >
              <Home className="w-3.5 h-3.5 text-slate-400" />
              <span>{isBn ? 'হোম' : 'Home'}</span>
            </button>

            {/* Launch 3D Studio CTA */}
            <button
              onClick={() => navigate('/app')}
              className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 whitespace-nowrap rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition-all shadow-sm active:scale-95"
              title={t.nav.launchStudioTitle}
              aria-label={t.nav.launchStudioLabel}
            >
              <Sun className="hidden sm:block w-3.5 h-3.5 fill-current" />
              <span><span className="max-[399px]:hidden">{isBn ? 'সোলার ' : 'Launch '}</span>{isBn ? 'স্টুডিও' : 'Studio'}</span>
              <ArrowRight className="hidden sm:block w-3.5 h-3.5" />
            </button>

            {/* Mobile Nav Toggle */}
            <button
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 md:hidden text-slate-300"
              title={t.nav.toggleDocsMenu}
              aria-label={t.nav.toggleDocsNav}
            >
              <ChevronDown className={`w-4 h-4 transition-transform ${mobileNavOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileNavOpen && (
          <div className="md:hidden border-t border-slate-800 bg-surface-1 dark:bg-[#080c15] px-4 py-3 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder={isBn ? 'ডকুমেন্টেশন খুঁজুন...' : 'Search sections...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200"
              />
            </div>
            <div className="grid grid-cols-1 gap-1 max-h-72 overflow-y-auto">
              {filteredNavSections.map((sec) => {
                const Icon = sec.icon;
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    onClick={() => scrollToAnchor(sec.id)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                      isActive
                        ? 'bg-amber-400/10 text-amber-400 font-semibold border border-amber-400/20'
                        : 'text-slate-300 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-slate-400" />
                      <span>{isBn ? sec.titleBn : sec.titleEn}</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-muted" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* ========================================================================= */}
      {/* 2. BODY LAYOUT: STICKY SIDEBAR + MAIN CONTENT */}
      {/* ========================================================================= */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex gap-8 relative z-10">
        {/* Sticky Desktop Navigation Sidebar */}
        <aside className="hidden md:block w-64 shrink-0">
          <div className="sticky top-24 space-y-4 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider px-2">
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                {isBn ? 'সূচিপত্র' : 'Table of Contents'}
              </span>
              <span className="text-xs text-muted font-mono">9 sections</span>
            </div>

            <nav className="space-y-1">
              {filteredNavSections.map((sec) => {
                const Icon = sec.icon;
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    onClick={() => scrollToAnchor(sec.id)}
                    className={`w-full group flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-amber-500/15 to-transparent text-amber-300 font-semibold border-l-2 border-amber-400 shadow-sm pl-3.5'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                          isActive ? 'text-amber-400' : 'text-muted group-hover:text-slate-300'
                        }`}
                      />
                      <span className="truncate">{isBn ? sec.titleBn : sec.titleEn}</span>
                    </div>
                    {isActive && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />}
                  </button>
                );
              })}
            </nav>

            {/* Quick Links Card in Sidebar */}
            <div className="p-3.5 rounded-xl bg-slate-900/50 border border-slate-800/80 space-y-2 text-xs">
              <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider">
                {isBn ? 'প্রয়োজনীয় লিংক' : 'Quick Resources'}
              </span>
              <div className="space-y-1.5">
                <button
                  onClick={() => navigate('/app?tour=true')}
                  className="w-full text-left text-slate-300 hover:text-amber-400 transition-colors flex items-center justify-between group py-1"
                >
                  <span className="flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                    {isBn ? '৬-ধাপের গাইডেড ডেমো ট্যুর' : '6-Step Guided Demo'}
                  </span>
                  <ChevronRight className="w-3 h-3 text-muted group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all" />
                </button>
                <a
                  href="https://github.com/jawaid687/RoofRay"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-slate-300 hover:text-amber-400 transition-colors py-1 flex items-center justify-between group"
                >
                  <span className="flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-sky-400" />
                    GitHub Repository
                  </span>
                  <ExternalLink className="w-3 h-3 text-muted group-hover:text-amber-400" />
                </a>
              </div>
            </div>
          </div>
        </aside>

        {/* ========================================================================= */}
        {/* 3. MAIN DOCUMENTATION CONTENT STREAM */}
        {/* ========================================================================= */}
        <main className="flex-1 min-w-0 space-y-16 pb-20">
          {/* Hero Banner Header for Documentation */}
          <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-slate-900/90 via-surface-1 to-surface-1 dark:via-[#0b101d] dark:to-[#080c15] border border-slate-800 relative overflow-hidden shadow-xl">
            <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/80 border border-slate-800 text-slate-300 text-xs">
                <Shield className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-semibold text-amber-400 font-mono">{content.hero.badge}</span>
                <span>•</span>
                <span>{content.hero.techBadge}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
                {content.hero.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl">
                {content.hero.description}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2 text-xs">
                <button
                  onClick={() => scrollToAnchor('live-system-status')}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors flex items-center gap-1.5"
                >
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{content.hero.inspectLive}</span>
                </button>
                <button
                  onClick={() => scrollToAnchor('technical-architecture')}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors flex items-center gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5 text-sky-400" />
                  <span>{content.hero.viewArch}</span>
                </button>
                <button
                  onClick={() => scrollToAnchor('investor-pitch')}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors flex items-center gap-1.5"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                  <span>{content.hero.investorPresentation}</span>
                </button>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* SECTION: LIVE SYSTEM STATUS */}
          {/* ========================================================================= */}
          <section id="live-system-status" className="scroll-mt-24 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{content.liveSystem.title}</h2>
                  <p className="text-xs text-slate-400">{content.liveSystem.subtitle}</p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('live-system-status')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title={t.nav.copyAnchor}
                aria-label={t.nav.copyAnchor}
              >
                {copiedAnchor === 'live-system-status' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Metric Status Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">
                  {content.liveSystem.serviceStatus}
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-base font-bold text-white">{content.liveSystem.operational}</span>
                </div>
                <div className="text-xs text-muted mt-1 font-mono">
                  {healthData?.uptimeSeconds !== undefined
                    ? `${content.liveSystem.uptime}: ${healthData.uptimeSeconds}s`
                    : content.liveSystem.statelessEdge}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">
                  {content.liveSystem.aiModel}
                </div>
                <div className="text-base font-bold text-amber-400 truncate">
                  {healthData?.modelConfigured || 'gemini-2.5-flash'}
                </div>
                <div className="text-xs text-muted mt-1">
                  API Key: {healthData?.keyConfigured ? content.liveSystem.apiKeySecured : content.liveSystem.apiKeySupported}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">
                  {content.liveSystem.testIntegrity}
                </div>
                <div className="text-base font-bold text-emerald-400">{content.liveSystem.passingTests}</div>
                <div className="text-xs text-muted mt-1">{content.liveSystem.subSuitesVerified}</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">
                  {content.liveSystem.serverLimits}
                </div>
                <div className="text-base font-bold text-sky-400">{content.liveSystem.rateLimit}</div>
                <div className="text-xs text-muted mt-1">{content.liveSystem.dailyQuota}</div>
              </div>
            </div>

            {/* Live System Specification Card */}
            <div className="p-5 rounded-xl bg-slate-950 border border-slate-800/80 space-y-3 font-mono text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-amber-400" />
                  {content.liveSystem.snapshotTitle}
                </span>
                <span className="text-muted text-xs">{content.liveSystem.hostLabel}: {window.location.host}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-slate-300">
                <div>
                  <span className="text-muted">{content.liveSystem.platformBuildLabel}</span> {content.liveSystem.platformBuildVal}
                </div>
                <div>
                  <span className="text-muted">{content.liveSystem.sim3dLabel}</span> {content.liveSystem.sim3dVal}
                </div>
                <div>
                  <span className="text-muted">{content.liveSystem.astroMathLabel}</span> {content.liveSystem.astroMathVal}
                </div>
                <div>
                  <span className="text-muted">{content.liveSystem.raycastGridLabel}</span> {content.liveSystem.raycastGridVal}
                </div>
                <div>
                  <span className="text-muted">{content.liveSystem.ragEngineLabel}</span> {content.liveSystem.ragEngineVal}
                </div>
                <div>
                  <span className="text-muted">{content.liveSystem.edgeDeployLabel}</span> {content.liveSystem.edgeDeployVal}
                </div>
              </div>
            </div>
          </section>

          {/* ========================================================================= */}
          {/* SECTION A: PRODUCT OVERVIEW */}
          {/* ========================================================================= */}
          <section id="product-overview" className="scroll-mt-24 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Sun className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{content.sectionA.title}</h2>
                  <p className="text-xs text-slate-400">{content.sectionA.subtitle}</p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('product-overview')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title={t.nav.copyAnchor}
                aria-label={t.nav.copyAnchor}
              >
                {copiedAnchor === 'product-overview' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Executive Summary Narrative */}
            <div className="prose prose-invert max-w-none text-sm text-slate-300 leading-relaxed space-y-4">
              <p>
                <strong className="text-white font-semibold">{content.sectionA.executiveSummaryLead}</strong>{' '}
                {content.sectionA.executiveSummaryBody}
              </p>
            </div>

            {/* Problem vs. Solution Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-5 rounded-xl bg-red-950/20 border border-red-900/40 space-y-3">
                <div className="flex items-center gap-2 text-red-400 font-bold text-sm">
                  <AlertTriangle className="w-4 h-4" />
                  <span>{content.sectionA.problemTitle}</span>
                </div>
                <ul className="space-y-2 text-xs text-slate-300">
                  {content.sectionA.problemPoints.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-red-400 font-bold">•</span>
                      <span>
                        <strong>{pt.bold}</strong> {pt.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-5 rounded-xl bg-emerald-950/20 border border-emerald-900/40 space-y-3">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{content.sectionA.solutionTitle}</span>
                </div>
                <ul className="space-y-2 text-xs text-slate-300">
                  {content.sectionA.solutionPoints.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-emerald-400 font-bold">•</span>
                      <span>
                        <strong>{pt.bold}</strong> {pt.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Target User Personas Table */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-400" />
                <span>{content.sectionA.personasTitle}</span>
              </h3>
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-900 text-slate-300 border-b border-slate-800 font-mono">
                    <tr>
                      {content.sectionA.personasHeaders.map((hdr, idx) => (
                        <th key={idx} className="p-3">
                          {hdr}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 bg-slate-950/60 text-slate-300">
                    {content.sectionA.personasRows.map((row, idx) => (
                      <tr key={idx}>
                        <td className="p-3 font-semibold text-white">{row.role}</td>
                        <td className="p-3 text-slate-400">{row.pain}</td>
                        <td className="p-3">{row.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Competitive Differentiation Matrix */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                <span>{content.sectionA.matrixTitle}</span>
              </h3>
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-900 text-slate-300 border-b border-slate-800 font-mono">
                    <tr>
                      {content.sectionA.matrixHeaders.map((hdr, idx) => (
                        <th
                          key={idx}
                          className={`p-3 ${
                            idx === 4 ? 'text-amber-400 font-bold bg-amber-400/5' : idx > 0 ? 'text-slate-400' : ''
                          }`}
                        >
                          {hdr}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 bg-slate-950/60 text-slate-300">
                    {content.sectionA.matrixRows.map((row, idx) => (
                      <tr key={idx}>
                        <td className="p-3 font-semibold text-white">{row.dim}</td>
                        <td className="p-3 text-slate-400">{row.trad2d}</td>
                        <td className="p-3 text-slate-300">{row.heavyCad}</td>
                        <td className="p-3 text-muted">{row.genericAi}</td>
                        <td className="p-3 font-semibold text-emerald-400 bg-amber-400/5">{row.roofray}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* ========================================================================= */}
          {/* SECTION B: INVESTOR PITCH */}
          {/* ========================================================================= */}
          <section id="investor-pitch" className="scroll-mt-24 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{content.sectionB.title}</h2>
                  <p className="text-xs text-slate-400">{content.sectionB.subtitle}</p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('investor-pitch')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title={t.nav.copyAnchor}
                aria-label={t.nav.copyAnchor}
              >
                {copiedAnchor === 'investor-pitch' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Macro Tailwinds & Market Opportunity */}
            <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3 text-sm text-slate-300 leading-relaxed">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-sky-400" />
                <span>{content.sectionB.macroTitle}</span>
              </h3>
              <p>{content.sectionB.macroP1}</p>
              <p>{content.sectionB.macroP2}</p>
            </div>

            {/* Monetization Streams (B2B SaaS Architecture) */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-amber-400" />
                <span>{content.sectionB.streamsTitle}</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {content.sectionB.streams.map((stream, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-xs">{stream.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-mono ${
                          idx === 0
                            ? 'bg-amber-400/10 text-amber-400'
                            : idx === 1
                            ? 'bg-emerald-400/10 text-emerald-400'
                            : idx === 2
                            ? 'bg-sky-400/10 text-sky-400'
                            : 'bg-purple-400/10 text-purple-400'
                        }`}
                      >
                        {stream.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{stream.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Hypotheses & Disclosure */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Info className="w-4 h-4 text-sky-400" />
                <span>{content.sectionB.financialTitle}</span>
              </div>
              <div className="p-3 rounded-lg bg-amber-400/5 border border-amber-400/20 text-xs text-amber-200/90 leading-relaxed">
                <strong>{content.sectionB.disclosureTitle}</strong> {content.sectionB.disclosureText}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-900 text-slate-300 font-mono">
                    <tr>
                      {content.sectionB.tableHeaders.map((hdr, idx) => (
                        <th key={idx} className="p-2.5">
                          {hdr}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 bg-slate-950 text-slate-300">
                    {content.sectionB.tableRows.map((row, idx) => (
                      <tr key={idx}>
                        <td className="p-2.5 font-semibold text-white">{row.metric}</td>
                        <td className="p-2.5">{row.y1}</td>
                        <td className="p-2.5">{row.y2}</td>
                        <td className="p-2.5 font-mono text-emerald-400">{row.y3}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* ========================================================================= */}
          {/* SECTION C: TECHNICAL ARCHITECTURE */}
          {/* ========================================================================= */}
          <section id="technical-architecture" className="scroll-mt-24 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{content.sectionC.title}</h2>
                  <p className="text-xs text-slate-400">{content.sectionC.subtitle}</p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('technical-architecture')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title={t.nav.copyAnchor}
                aria-label={t.nav.copyAnchor}
              >
                {copiedAnchor === 'technical-architecture' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Architecture Diagram */}
            <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs">
                <span className="font-bold text-white flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-amber-400" />
                  {content.sectionC.topologyTitle}
                </span>
                <span className="font-mono text-muted text-xs">{content.sectionC.topologySub}</span>
              </div>

              {/* Graphical Visual Diagram */}
              <div className="p-4 rounded-xl bg-surface-2 dark:bg-[#060911] border border-slate-800/80 space-y-4 font-mono text-xs">
                {/* 1. Client Layer */}
                <div className="p-3.5 rounded-lg bg-slate-900/90 border border-sky-900/50 space-y-2">
                  <div className="flex items-center justify-between text-sky-400 font-bold">
                    <span>{content.sectionC.clientLayerTitle}</span>
                    <span className="text-xs text-slate-400 font-normal">{content.sectionC.clientLayerSub}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-300">
                    {content.sectionC.clientBlocks.map((blk, idx) => (
                      <div key={idx} className="p-2 rounded bg-slate-950 border border-slate-800">
                        <strong className="text-white block">{blk.title}</strong>
                        {blk.desc}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Arrow */}
                <div className="flex justify-center items-center gap-2 text-muted text-xs">
                  <span>{content.sectionC.httpArrow}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                </div>

                {/* 2. Edge / Cloudflare Workers Layer */}
                <div className="p-3.5 rounded-lg bg-slate-900/90 border border-amber-900/50 space-y-2">
                  <div className="flex items-center justify-between text-amber-400 font-bold">
                    <span>{content.sectionC.edgeLayerTitle}</span>
                    <span className="text-xs text-slate-400 font-normal">{content.sectionC.edgeLayerSub}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
                    {content.sectionC.edgeBlocks.map((blk, idx) => (
                      <div key={idx} className="p-2 rounded bg-slate-950 border border-slate-800">
                        <strong className="text-white block">{blk.title}</strong>
                        {blk.desc}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Arrow */}
                <div className="flex justify-center items-center gap-2 text-muted text-xs">
                  <span>{content.sectionC.apiArrow}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                </div>

                {/* 3. Server-Side AI Gateway */}
                <div className="p-3.5 rounded-lg bg-slate-900/90 border border-purple-900/50 space-y-2">
                  <div className="flex items-center justify-between text-purple-400 font-bold">
                    <span>{content.sectionC.serverLayerTitle}</span>
                    <span className="text-xs text-slate-400 font-normal">{content.sectionC.serverLayerSub}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-300">
                    {content.sectionC.serverBlocks.map((blk, idx) => (
                      <div key={idx} className="p-2 rounded bg-slate-950 border border-slate-800">
                        <strong className="text-white block">{blk.title}</strong>
                        {blk.desc}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Cloudflare Workers Deployment Section */}
            <div className="p-5 rounded-xl bg-slate-900/50 border border-slate-800 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Cloud className="w-4 h-4 text-amber-400" />
                <span>{content.sectionC.cloudflareTitle}</span>
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">{content.sectionC.cloudflareIntro}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {content.sectionC.cloudflareCards.map((card, idx) => (
                  <div key={idx} className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                    <strong className={`font-mono ${idx === 0 ? 'text-amber-400' : 'text-sky-400'}`}>
                      {card.title}
                    </strong>
                    <p className="text-slate-400 text-xs">{card.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Production Server API Endpoints Table */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Server className="w-4 h-4 text-purple-400" />
                <span>{content.sectionC.endpointsTitle}</span>
              </h3>
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-900 text-slate-300 font-mono">
                    <tr>
                      {content.sectionC.endpointsHeaders.map((hdr, idx) => (
                        <th key={idx} className="p-3">
                          {hdr}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 bg-slate-950 text-slate-300 font-mono text-xs">
                    {content.sectionC.endpointsRows.map((ep, idx) => (
                      <tr key={idx}>
                        <td
                          className={`p-3 font-bold ${
                            ep.method === 'GET'
                              ? 'text-emerald-400'
                              : ep.method === 'POST' && ep.path.includes('ai')
                              ? 'text-amber-400'
                              : ep.method === 'POST'
                              ? 'text-purple-400'
                              : ep.method === 'DELETE'
                              ? 'text-red-400'
                              : 'text-sky-400'
                          }`}
                        >
                          {ep.method} {ep.path}
                        </td>
                        <td className="p-3 text-slate-300 font-sans">{ep.purpose}</td>
                        <td className="p-3 text-slate-400">{ep.response}</td>
                        <td className="p-3 text-slate-400">{ep.security}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Complete Technology Stack */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-400" />
                <span>{content.sectionC.techStackTitle}</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {content.sectionC.techStackItems.map((item, idx) => (
                  <div key={idx} className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                    <strong className="text-white block font-mono">{item.name}</strong>
                    <span className="text-slate-400 text-xs">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ========================================================================= */}
          {/* SECTION D: AI ARCHITECTURE */}
          {/* ========================================================================= */}
          <section id="ai-architecture" className="scroll-mt-24 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{content.sectionD.title}</h2>
                  <p className="text-xs text-slate-400">{content.sectionD.subtitle}</p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('ai-architecture')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title={t.nav.copyAnchor}
                aria-label={t.nav.copyAnchor}
              >
                {copiedAnchor === 'ai-architecture' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Core AI Philosophy */}
            <div className="p-5 rounded-xl bg-purple-950/20 border border-purple-900/40 space-y-3 text-sm text-slate-300 leading-relaxed">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Scale className="w-4 h-4 text-purple-400" />
                <span>{content.sectionD.philosophyTitle}</span>
              </h3>
              <p>{content.sectionD.philosophyBody}</p>
              <div className="p-3 rounded-lg bg-slate-950 border border-purple-900/50 font-mono text-xs text-purple-300">
                <strong>{content.sectionD.philosophyQuote}</strong> {content.sectionD.ruleBox}
              </div>
            </div>

            {/* Side-by-Side Physics vs AI Demarcation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-900/80 border border-sky-900/40 space-y-2">
                <span className="font-bold text-sky-400 block font-mono">{content.sectionD.physicsCoreTitle}</span>
                <ul className="space-y-1.5 text-slate-300">
                  {content.sectionD.physicsPoints.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/80 border border-purple-900/40 space-y-2">
                <span className="font-bold text-purple-400 block font-mono">{content.sectionD.aiAdvisorTitle}</span>
                <ul className="space-y-1.5 text-slate-300">
                  {content.sectionD.aiPoints.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* BM25 Lexical Retrieval Engine */}
            <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3 text-xs text-slate-300 leading-relaxed">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-amber-400" />
                <span>{content.sectionD.bm25Title}</span>
              </h3>
              <p>{content.sectionD.bm25Intro}</p>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 font-mono text-center text-slate-300 overflow-x-auto">
                Score(D, Q) = Σ IDF(q) · [ f(q, D) · (k₁ + 1) ] / [ f(q, D) + k₁ · (1 - b + b · (|D| / avgdl)) ]
              </div>
              <p className="text-slate-400">{content.sectionD.bm25Expl}</p>
            </div>

            {/* Structured Schema Output */}
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span>{content.sectionD.schemaTitle}</span>
              </h3>
              <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 overflow-x-auto text-xs font-mono text-slate-300 leading-relaxed">
{`{
  "summary": "string (executive feasibility synthesis)",
  "recommendations": ["array of concrete engineering recommendations"],
  "advantages": ["array of layout advantages"],
  "risks": ["array of shading, grid, or structural risks"],
  "assumptions": ["array of engineering and financial assumptions"],
  "next_steps": ["array of project development steps"],
  "sources": [
    {
      "title": "Document Title",
      "authorOrg": "Publishing Agency",
      "url": "https://official-source-url...",
      "relevance": "Why relevant to this scenario"
    }
  ]
}`}
              </pre>
            </div>
          </section>

          {/* ========================================================================= */}
          {/* SECTION E: SOLAR ENGINEERING */}
          {/* ========================================================================= */}
          <section id="solar-engineering" className="scroll-mt-24 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{content.sectionE.title}</h2>
                  <p className="text-xs text-slate-400">{content.sectionE.subtitle}</p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('solar-engineering')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title={t.nav.copyAnchor}
                aria-label={t.nav.copyAnchor}
              >
                {copiedAnchor === 'solar-engineering' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Engineering Subsystems Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs text-slate-300">
              {content.sectionE.subsystems.map((sub, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                  <strong className="text-sm font-bold text-white block flex items-center gap-1.5">
                    {idx === 0 ? (
                      <Sun className="w-4 h-4 text-amber-400" />
                    ) : idx === 1 ? (
                      <Layers className="w-4 h-4 text-sky-400" />
                    ) : idx === 2 ? (
                      <Shield className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <DollarSign className="w-4 h-4 text-amber-400" />
                    )}
                    {sub.title}
                  </strong>
                  <p className="leading-relaxed">{sub.desc}</p>
                  {sub.detail && (
                    <div className="p-2.5 rounded bg-slate-950 border border-slate-800/80 font-mono text-xs text-slate-400">
                      {sub.detail}
                    </div>
                  )}
                  {sub.list && (
                    <ul className="list-disc pl-4 space-y-1 text-slate-400">
                      {sub.list.map((li, lIdx) => (
                        <li key={lIdx}>{li}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            {/* Environmental Decarbonization */}
            <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-900/40 space-y-2 text-xs text-slate-300">
              <strong className="text-sm font-bold text-emerald-400 flex items-center gap-1.5">
                <Leaf className="w-4 h-4" />
                {content.sectionE.decarbTitle}
              </strong>
              <p className="leading-relaxed">{content.sectionE.decarbIntro}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 font-mono text-xs">
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                  <strong className="text-white block">{content.sectionE.decarbBdTitle}</strong>
                  {content.sectionE.decarbBdVal}
                </div>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                  <strong className="text-white block">{content.sectionE.decarbGlobalTitle}</strong>
                  {content.sectionE.decarbGlobalVal}
                </div>
              </div>
            </div>
          </section>

          {/* ========================================================================= */}
          {/* SECTION F: DATA SOURCES */}
          {/* ========================================================================= */}
          <section id="data-sources" className="scroll-mt-24 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{content.sectionF.title}</h2>
                  <p className="text-xs text-slate-400">{content.sectionF.subtitle}</p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('data-sources')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title={t.nav.copyAnchor}
                aria-label={t.nav.copyAnchor}
              >
                {copiedAnchor === 'data-sources' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Official Registry Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-900 text-slate-300 font-mono">
                  <tr>
                    {content.sectionF.tableHeaders.map((hdr, idx) => (
                      <th key={idx} className="p-3">
                        {hdr}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 bg-slate-950 text-slate-300 text-xs">
                  {content.sectionF.sources.map((src, idx) => (
                    <tr key={idx}>
                      <td className="p-3 font-semibold text-white">{src.domain}</td>
                      <td className="p-3 text-slate-400">{src.authority}</td>
                      <td className="p-3">{src.param}</td>
                      <td className="p-3 font-mono text-sky-400">
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:underline flex items-center gap-1"
                        >
                          {src.linkText} <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ========================================================================= */}
          {/* SECTION G: PRIVACY AND SECURITY */}
          {/* ========================================================================= */}
          <section id="privacy-and-security" className="scroll-mt-24 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{content.sectionG.title}</h2>
                  <p className="text-xs text-slate-400">{content.sectionG.subtitle}</p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('privacy-and-security')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title={t.nav.copyAnchor}
                aria-label={t.nav.copyAnchor}
              >
                {copiedAnchor === 'privacy-and-security' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Security Highlights Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300">
              {content.sectionG.cards.map((card, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                  <strong className="text-white block font-semibold flex items-center gap-1.5">
                    {idx === 0 ? (
                      <Shield className="w-4 h-4 text-emerald-400" />
                    ) : idx === 1 ? (
                      <Lock className="w-4 h-4 text-sky-400" />
                    ) : idx === 2 ? (
                      <Clock className="w-4 h-4 text-purple-400" />
                    ) : (
                      <Database className="w-4 h-4 text-amber-400" />
                    )}
                    {card.title}
                  </strong>
                  <p className="leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ========================================================================= */}
          {/* SECTION H: SCALABILITY ROADMAP */}
          {/* ========================================================================= */}
          <section id="scalability-roadmap" className="scroll-mt-24 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <GitBranch className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{content.sectionH.title}</h2>
                  <p className="text-xs text-slate-400">{content.sectionH.subtitle}</p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('scalability-roadmap')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title={t.nav.copyAnchor}
                aria-label={t.nav.copyAnchor}
              >
                {copiedAnchor === 'scalability-roadmap' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Phased Roadmap Timeline Cards */}
            <div className="space-y-4">
              {content.sectionH.phases.map((phase, idx) => (
                <div
                  key={idx}
                  className={`p-4 rounded-xl border space-y-2 ${
                    phase.statusType === 'completed'
                      ? 'bg-emerald-950/20 border-emerald-500/40'
                      : phase.statusType === 'inProgress'
                      ? 'bg-amber-950/20 border-amber-500/40'
                      : 'bg-slate-900/70 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 ${
                        phase.statusType === 'completed'
                          ? 'text-emerald-400'
                          : phase.statusType === 'inProgress'
                          ? 'text-amber-400'
                          : 'text-sky-400'
                      }`}
                    >
                      {phase.statusType === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : phase.statusType === 'inProgress' ? (
                        <Clock className="w-4 h-4" />
                      ) : idx === 2 ? (
                        <Globe className="w-4 h-4" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                      {phase.phase}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
                        phase.statusType === 'completed'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : phase.statusType === 'inProgress'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-slate-800 text-slate-400 font-normal'
                      }`}
                    >
                      {phase.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{phase.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Bottom Navigation CTA */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-500/10 via-slate-900 to-slate-950 border border-amber-400/30 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <h3 className="text-base font-bold text-white">{content.bottomCta.heading}</h3>
              <p className="text-xs text-slate-400">{content.bottomCta.subheading}</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/app?tour=true')}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
              >
                {content.bottomCta.tourBtn}
              </button>
              <button
                onClick={() => navigate('/app')}
                className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-all flex items-center gap-1.5"
              >
                <span>{content.bottomCta.studioBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </main>
      </div>

      {/* ========================================================================= */}
      {/* 4. FOOTER */}
      {/* ========================================================================= */}
      <footer className="border-t border-slate-800/80 bg-surface-2 dark:bg-[#060911] text-xs text-muted py-10 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <RoofRayLogo size={24} />
              <span className="text-sm font-bold text-white font-sans">RoofRay</span>
              <span className="text-muted">|</span>
              <span className="text-slate-400 text-xs">{content.footer.badge}</span>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-400">
              <button onClick={() => navigate('/')} className="hover:text-amber-400 transition-colors">
                {content.footer.home}
              </button>
              <button onClick={() => navigate('/app')} className="hover:text-amber-400 transition-colors">
                {content.footer.studio}
              </button>
              <a
                href="https://github.com/jawaid687/RoofRay"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-amber-400 transition-colors flex items-center gap-1"
              >
                GitHub <ExternalLink className="w-3 h-3 text-muted" />
              </a>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-800/80 pt-4 text-xs text-muted">
            <span>{content.footer.copyright}</span>
            <span>{content.footer.tagline}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default DocsPage;

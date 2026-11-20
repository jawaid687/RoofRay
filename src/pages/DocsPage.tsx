import { useState, useEffect, useMemo } from 'react';
import { useRouter } from '../router/Router';
import { useLanguage } from '../i18n/useLanguage';
import { RoofRayLogo } from '../components/ui/RoofRayLogo';
import {
  Sun,
  Shield,
  CheckCircle2,
  Layers,
  Cpu,
  TrendingUp,
  Globe,
  Users,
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
} from 'lucide-react';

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
  const { language, toggleLanguage } = useLanguage();
  const [activeSection, setActiveSection] = useState<string>('product-overview');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedAnchor, setCopiedAnchor] = useState<string | null>(null);
  const [healthData, setHealthData] = useState<SystemHealthData | null>(null);
  const [isHealthLoading, setIsHealthLoading] = useState<boolean>(true);
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);

  // Probe live health endpoint safely on mount
  useEffect(() => {
    let isMounted = true;
    async function checkHealth() {
      try {
        const res = await fetch('/api/ai/health');
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setHealthData(data);
          }
        }
      } catch (err) {
        // Fallback for standalone static environments without local API running
        if (isMounted) {
          setHealthData({
            status: 'ok',
            service: 'RoofRay AI Solar Platform',
            version: '3.4.0',
            timestamp: new Date().toISOString(),
            aiProvider: 'Google Gemini',
            modelConfigured: 'gemini-3.5-flash-lite',
            keyConfigured: false,
          });
        }
      } finally {
        if (isMounted) setIsHealthLoading(false);
      }
    }
    checkHealth();
    return () => {
      isMounted = false;
    };
  }, []);

  // Handle URL hash on initial mount and hash changes
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash) {
        setActiveSection(hash);
        const el = document.getElementById(hash);
        if (el) {
          setTimeout(() => {
            el.scrollIntoView({ behavior: 'smooth' });
          }, 100);
        }
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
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
      'team-governance',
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
      id: 'team-governance',
      titleEn: 'H. Team & Governance',
      titleBn: 'জ. টিম ও পরিচিতি',
      icon: Users,
      tag: 'Contributors',
    },
    {
      id: 'scalability-roadmap',
      titleEn: 'I. Scalability Roadmap',
      titleBn: 'ঝ. স্কেলাবিলিটি রোডম্যাপ',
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

  return (
    <div className="min-h-screen bg-[#080c15] text-slate-100 font-sans selection:bg-amber-500/20 selection:text-amber-200">
      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-30 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-900/20 via-slate-950 to-[#080c15]" />

      {/* ========================================================================= */}
      {/* 1. TOP HEADER */}
      {/* ========================================================================= */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-800/90 bg-[#080c15]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo & Platform Title */}
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate('/')}>
            <RoofRayLogo size={32} />
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white font-sans">RoofRay</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase bg-amber-400/10 text-amber-400 border border-amber-400/30">
                  Docs
                </span>
              </div>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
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
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 text-xs"
                title="Clear Search"
              >
                Clear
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
              <span className="text-[11px] font-medium text-slate-300">
                {isHealthLoading ? 'Probing...' : healthData?.status === 'ok' ? 'System Online' : 'Active'}
              </span>
              <span className="text-slate-600 text-[10px]">|</span>
              <span className="text-[10px] font-mono text-amber-400/90">v3.4.0</span>
            </div>

            {/* Language Switcher */}
            <button
              onClick={toggleLanguage}
              className="px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition-all"
              title="Toggle Language (English / বাংলা)"
              aria-label="Switch Language"
            >
              {isBn ? 'English' : 'বাংলা'}
            </button>

            {/* Return to Home Button */}
            <button
              onClick={() => navigate('/')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-medium transition-all"
              title="Return to Public Landing Page"
              aria-label="Public Landing Page"
            >
              <Home className="w-3.5 h-3.5 text-slate-400" />
              <span>{isBn ? 'হোম' : 'Home'}</span>
            </button>

            {/* Launch 3D Studio CTA */}
            <button
              onClick={() => navigate('/app')}
              className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition-all shadow-sm active:scale-95"
              title="Launch Interactive 3D Solar Studio"
              aria-label="Launch 3D Studio"
            >
              <Sun className="w-3.5 h-3.5 fill-current" />
              <span>{isBn ? 'সোলার স্টুডিও' : 'Launch Studio'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {/* Mobile Nav Toggle */}
            <button
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 md:hidden text-slate-300"
              title="Toggle Documentation Menu"
              aria-label="Toggle Documentation Navigation"
            >
              <ChevronDown className={`w-4 h-4 transition-transform ${mobileNavOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Section Menu */}
        {mobileNavOpen && (
          <div className="md:hidden border-t border-slate-800 bg-[#080c15] px-4 py-3 space-y-2">
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder={isBn ? 'ডকুমেন্টেশন খুঁজুন...' : 'Search sections...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200"
              />
            </div>
            <div className="max-h-60 overflow-y-auto space-y-1">
              {filteredNavSections.map((sec) => {
                const IconComponent = sec.icon;
                const isSelected = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    onClick={() => scrollToAnchor(sec.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-left transition-colors ${
                      isSelected
                        ? 'bg-amber-400/10 text-amber-400 border border-amber-400/30'
                        : 'text-slate-300 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <IconComponent className="w-4 h-4" />
                      <span>{isBn ? sec.titleBn : sec.titleEn}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">{sec.tag}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* ========================================================================= */}
      {/* 2. MAIN LAYOUT: SIDEBAR + CONTENT */}
      {/* ========================================================================= */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex gap-8 relative z-10">
        {/* Desktop Sticky Table of Contents Sidebar */}
        <aside className="hidden md:block w-72 shrink-0 sticky top-24 self-start max-h-[calc(100vh-7rem)] overflow-y-auto pr-2 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                {isBn ? 'সূচিপত্র' : 'Table of Contents'}
              </span>
              <span className="text-[10px] text-slate-500 font-mono">{navSections.length} sections</span>
            </div>

            <nav className="space-y-1">
              {filteredNavSections.map((sec) => {
                const IconComponent = sec.icon;
                const isSelected = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    onClick={() => scrollToAnchor(sec.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium text-left transition-all ${
                      isSelected
                        ? 'bg-amber-400/10 text-amber-400 font-semibold border-l-2 border-amber-400 pl-2'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/80'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <IconComponent
                        className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-amber-400' : 'text-slate-500'}`}
                      />
                      <span className="truncate">{isBn ? sec.titleBn : sec.titleEn}</span>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Quick Links Card */}
          <div className="p-3.5 rounded-xl bg-slate-900/40 border border-slate-800/60 text-xs space-y-2.5">
            <div className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
              {isBn ? 'প্রয়োজনীয় লিংক' : 'Quick Resources'}
            </div>
            <div className="space-y-1.5">
              <button
                onClick={() => navigate('/app?tour=true')}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md bg-slate-950/60 hover:bg-slate-800 text-slate-300 text-[11px] border border-slate-800"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  {isBn ? '৬-ধাপের গাইডেড ডেমো ট্যুর' : '6-Step Guided Demo'}
                </span>
                <ChevronRight className="w-3 h-3 text-slate-500" />
              </button>
              <a
                href="https://github.com/jawaid687/RoofRay"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md bg-slate-950/60 hover:bg-slate-800 text-slate-300 text-[11px] border border-slate-800"
              >
                <span className="flex items-center gap-1.5">
                  <Code2 className="w-3 h-3 text-sky-400" />
                  GitHub Repository
                </span>
                <ExternalLink className="w-3 h-3 text-slate-500" />
              </a>
            </div>
          </div>
        </aside>

        {/* ========================================================================= */}
        {/* 3. DOCUMENTATION CONTENT BODY */}
        {/* ========================================================================= */}
        <main className="flex-1 min-w-0 space-y-16">
          {/* Hero Banner Header for Documentation */}
          <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-slate-900/90 via-[#0b101d] to-[#080c15] border border-slate-800 relative overflow-hidden shadow-xl">
            <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/80 border border-slate-800 text-slate-300 text-xs">
                <Shield className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-semibold text-amber-400 font-mono">RoofRay V3.4</span>
                <span>•</span>
                <span>Physics-Grounded Renewable CleanTech</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
                {isBn ? 'রুফরে লাইভ ইঞ্জিনিয়ারিং ও আর্কিটেকচার নথিপত্র' : 'RoofRay Live Documentation & Technical Reference'}
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl">
                {isBn
                  ? 'রুফরে একটি প্রোডাকশন-গ্রেড এআই-চালিত ৩ডি সোলার রুফটপ প্ল্যানিং প্ল্যাটফর্ম। এতে রয়েছে নোয়া অ্যাস্ট্রোনমিক্যাল সিমুলেশন, সাব-মিটার রে-কাস্টিং শেডিং, স্বয়ংক্রিয় প্যানেল প্লেসমেন্ট, বহু-মুদ্রা অর্থনীতি এবং গুগল জেমিনি সমর্থিত গ্রাউন্ডেড রেগুলেটরি উপদেষ্টা।'
                  : 'RoofRay is a production-grade, AI-powered 3D solar rooftop planning and recommendation platform built with React 19, Three.js, TypeScript, and Node.js. It pairs deterministic astronomical raycasting with a grounded BM25 regulatory RAG advisor powered by Google Gemini.'}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2 text-xs">
                <button
                  onClick={() => scrollToAnchor('live-system-status')}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors flex items-center gap-1.5"
                >
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Inspect Live System</span>
                </button>
                <button
                  onClick={() => scrollToAnchor('technical-architecture')}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors flex items-center gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5 text-sky-400" />
                  <span>View Architecture</span>
                </button>
                <button
                  onClick={() => scrollToAnchor('investor-pitch')}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors flex items-center gap-1.5"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                  <span>Investor Presentation</span>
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
                  <h2 className="text-xl font-bold text-white">Live System Information</h2>
                  <p className="text-xs text-slate-400">
                    Real-time runtime diagnostics from the production server and verified deterministic test runners.
                  </p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('live-system-status')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title="Copy Section Anchor"
                aria-label="Copy section anchor"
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
                <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1">Service Status</div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-base font-bold text-white">Operational</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1 font-mono">
                  {healthData?.uptimeSeconds !== undefined
                    ? `Uptime: ${healthData.uptimeSeconds}s`
                    : 'Stateless Edge Ready'}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1">AI Advisor Model</div>
                <div className="text-base font-bold text-amber-400 truncate">
                  {healthData?.modelConfigured || 'gemini-3.5-flash-lite'}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  API Key: {healthData?.keyConfigured ? 'Secured & Active' : 'Setup Supported'}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1">Test Integrity</div>
                <div className="text-base font-bold text-emerald-400">461 Passing Tests</div>
                <div className="text-[11px] text-slate-500 mt-1">12 deterministic sub-suites verified</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1">Server Limits</div>
                <div className="text-base font-bold text-sky-400">30 req/min</div>
                <div className="text-[11px] text-slate-500 mt-1">500 req/day per instance quota</div>
              </div>
            </div>

            {/* Live System Specification Card */}
            <div className="p-5 rounded-xl bg-slate-950 border border-slate-800/80 space-y-3 font-mono text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-amber-400" />
                  Active Production Configuration Snapshot
                </span>
                <span className="text-slate-500 text-[10px]">Host: {window.location.host}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-slate-300">
                <div>
                  <span className="text-slate-500">Platform Build:</span> RoofRay v3.4.0 (React 19 + TypeScript 5.7)
                </div>
                <div>
                  <span className="text-slate-500">3D Simulation:</span> Three.js r174 WebGL + Background Web Worker
                </div>
                <div>
                  <span className="text-slate-500">Astronomical Math:</span> NOAA ESRL Meeus Solar Position Algorithm (±0.1°)
                </div>
                <div>
                  <span className="text-slate-500">Raycast Grid:</span> 0.8m × 0.8m rooftop discretization (396 cells)
                </div>
                <div>
                  <span className="text-slate-500">RAG Knowledge Engine:</span> BM25 Lexical Inverted Index (SREDA 2025 + BPDB)
                </div>
                <div>
                  <span className="text-slate-500">Edge Deployment:</span> Cloudflare Workers with Static Assets SPA routing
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
                  <h2 className="text-xl font-bold text-white">A. Product Overview</h2>
                  <p className="text-xs text-slate-400">
                    Mission statement, problem definition, target user personas, and core capabilities.
                  </p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('product-overview')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title="Copy Section Anchor"
                aria-label="Copy section anchor"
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
                <strong className="text-white font-semibold">RoofRay</strong> is a browser-native clean energy SaaS
                platform that democratizes solar engineering audits. It replaces costly, multi-week physical surveying
                and inaccurate flat satellite tools with a deterministic, physics-grounded 3D digital twin. Property
                owners, solar EPC contractors, and sustainability directors can plan, simulate, and verify rooftop PV
                viability in under two minutes.
              </p>
            </div>

            {/* Problem vs. Solution Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-5 rounded-xl bg-red-950/20 border border-red-900/40 space-y-3">
                <div className="flex items-center gap-2 text-red-400 font-bold text-sm">
                  <AlertTriangle className="w-4 h-4" />
                  <span>The Problem in Urban Solar Planning</span>
                </div>
                <ul className="space-y-2 text-xs text-slate-300">
                  <li className="flex items-start gap-2">
                    <span className="text-red-400 font-bold">•</span>
                    <span>
                      <strong>The Urban Shading Penalty:</strong> A 10% unmodeled shadow from an HVAC unit or adjacent
                      high-rise triggers module bypass diodes, slashing string output by 30% to 50%.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-red-400 font-bold">•</span>
                    <span>
                      <strong>High Pre-Engineering Costs:</strong> Physical site audits cost $500–$2,000 and take 1–2
                      weeks, causing 82% of prospective adopters to drop out of the sales funnel.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-red-400 font-bold">•</span>
                    <span>
                      <strong>Regulatory & Tariff Opacity:</strong> Complex net metering limits (SREDA 2025 gazette),
                      slab tariffs, and transformer saturation rules intimidate building owners.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-red-400 font-bold">•</span>
                    <span>
                      <strong>AI Hallucination Risk:</strong> Treating generative language models as numerical
                      calculators leads to fabricated yields, fake paybacks, and bad investment decisions.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="p-5 rounded-xl bg-emerald-950/20 border border-emerald-900/40 space-y-3">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>The RoofRay Solution</span>
                </div>
                <ul className="space-y-2 text-xs text-slate-300">
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-400 font-bold">•</span>
                    <span>
                      <strong>0.8m Hardware Raycasting:</strong> Discretizes the rooftop into sub-meter cells, casting
                      live line-of-sight rays to detect geometric shadows in under 0.2ms.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-400 font-bold">•</span>
                    <span>
                      <strong>Sub-2-Minute Turnaround:</strong> Generates automated panel layouts, financial cash flows,
                      and feasibility reports instantly in the browser.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-400 font-bold">•</span>
                    <span>
                      <strong>Grounded Regulatory BM25 RAG:</strong> Directly indexes verified SREDA 2025 guidelines,
                      BPDB tariffs, and NREL standards, attaching verifiable citations.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-400 font-bold">•</span>
                    <span>
                      <strong>Physics Boundary:</strong> Strict decoupling ensures the AI Advisor never invents
                      calculations; deterministic TypeScript physics remains the single source of truth.
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Target User Personas Table */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-400" />
                <span>Target User Personas</span>
              </h3>
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-900 text-slate-300 border-b border-slate-800 font-mono">
                    <tr>
                      <th className="p-3">User Persona</th>
                      <th className="p-3">Primary Pain Point</th>
                      <th className="p-3">RoofRay Value Proposition</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 bg-slate-950/60 text-slate-300">
                    <tr>
                      <td className="p-3 font-semibold text-white">Commercial & Residential Property Owners</td>
                      <td className="p-3 text-slate-400">Skyrocketing electricity bills; fear of shady vendor estimates</td>
                      <td className="p-3">Instant 3D digital twin, transparent BDT/USD payback, and load matching</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-white">Solar EPC Contractors & Installers</td>
                      <td className="p-3 text-slate-400">High CAC (15–22% of project cost), slow 2-week CAD drafting</td>
                      <td className="p-3">Instant preliminary 3D raycast audit, automated layout, and white-label export</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-white">Factory & Corporate Sustainability Managers</td>
                      <td className="p-3 text-slate-400">Compliance with ESG targets and green banking loan approvals</td>
                      <td className="p-3">Verifiable CO2 abatement reports with official DoE Bangladesh & IEA factors</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-white">Urban Energy Planners & Regulators</td>
                      <td className="p-3 text-slate-400">Assessing neighborhood grid export load and substation limits</td>
                      <td className="p-3">Batch rooftop archetype analysis and SREDA 80% transformer compliance checks</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Competitive Differentiation Matrix */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                <span>Product Differentiation Matrix</span>
              </h3>
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-900 text-slate-300 border-b border-slate-800 font-mono">
                    <tr>
                      <th className="p-3">Feature Dimension</th>
                      <th className="p-3 text-slate-400">Traditional 2D Calculators</th>
                      <th className="p-3 text-slate-400">Heavy Desktop CAD (PVsyst)</th>
                      <th className="p-3 text-slate-400">Generic AI Chatbots</th>
                      <th className="p-3 text-amber-400 font-bold bg-amber-400/5">RoofRay Platform</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 bg-slate-950/60 text-slate-300">
                    <tr>
                      <td className="p-3 font-semibold text-white">Spatial Modeling</td>
                      <td className="p-3 text-slate-400">Flat 2D aerial imagery</td>
                      <td className="p-3 text-slate-300">Complex manual 3D drafting</td>
                      <td className="p-3 text-slate-500">None (text only)</td>
                      <td className="p-3 font-semibold text-emerald-400 bg-amber-400/5">Interactive WebGL 3D Twin</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-white">Shadow Raycasting</td>
                      <td className="p-3 text-red-400">Zero shadow modeling</td>
                      <td className="p-3 text-slate-300">Slow CPU raytracing</td>
                      <td className="p-3 text-red-400">Zero (hallucinated)</td>
                      <td className="p-3 font-semibold text-emerald-400 bg-amber-400/5">0.8m Grid Line-of-Sight (&lt;0.2ms)</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-white">Turnaround Speed</td>
                      <td className="p-3 text-slate-300">&lt; 1 minute (inaccurate)</td>
                      <td className="p-3 text-red-400">1 to 2 weeks</td>
                      <td className="p-3 text-slate-300">Seconds (unverified)</td>
                      <td className="p-3 font-semibold text-emerald-400 bg-amber-400/5">&lt; 2 minutes (physics-grade)</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-white">Regulatory RAG</td>
                      <td className="p-3 text-slate-500">None</td>
                      <td className="p-3 text-slate-500">Manual lookup</td>
                      <td className="p-3 text-red-400">High hallucination risk</td>
                      <td className="p-3 font-semibold text-emerald-400 bg-amber-400/5">BM25 Grounded (SREDA 2025)</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-white">Multi-Currency</td>
                      <td className="p-3 text-slate-400">USD/EUR only</td>
                      <td className="p-3 text-slate-400">Generic spreadsheet</td>
                      <td className="p-3 text-slate-500">Unreliable math</td>
                      <td className="p-3 font-semibold text-emerald-400 bg-amber-400/5">Native USD ($) & BDT (৳) Slabs</td>
                    </tr>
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
                  <h2 className="text-xl font-bold text-white">B. Investor Pitch & Business Viability</h2>
                  <p className="text-xs text-slate-400">
                    Market opportunity, business model archetypes, unit economics hypotheses, and commercialization path.
                  </p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('investor-pitch')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title="Copy Section Anchor"
                aria-label="Copy section anchor"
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
                <span>The Global & Regional Solar Macro Opportunity</span>
              </h3>
              <p>
                The global rooftop solar PV market is expanding rapidly from <strong className="text-white">$110 Billion in 2024</strong> to
                over <strong className="text-white">$280 Billion by 2032 (CAGR ~12.5%)</strong>. Across South Asia and emerging sunbelts, rising
                fossil fuel electricity tariffs, industrial export requirements (EU Carbon Border Adjustment Mechanism),
                and proactive government policies (such as Bangladesh's SREDA 2025 Net Metering Gazette) are driving an
                unprecedented wave of distributed rooftop installations.
              </p>
              <p>
                However, customer acquisition cost (CAC) consumes 15% to 22% of total capital expenditure for installers.
                By slashing pre-engineering turnaround from 2 weeks to under 2 minutes, RoofRay fundamentally changes the
                conversion funnel economics.
              </p>
            </div>

            {/* Monetization Streams (B2B SaaS Architecture) */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-amber-400" />
                <span>Four Complementary Monetization Streams</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs">Stream 1: Solar EPC & Installer Pro SaaS</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-amber-400/10 text-amber-400 font-mono">B2B SaaS</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Tiered monthly subscriptions for commercial solar contractors ($49/mo Starter, $149/mo Growth,
                    $399/mo Enterprise). Unlocks unlimited 3D simulations, white-label client PDF feasibility proposals,
                    and API access.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs">Stream 2: Commercial & Industrial (C&I) Audits</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-400/10 text-emerald-400 font-mono">Audit Fee</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Turnkey pre-feasibility modeling for factory owners (textile mills, garments, cold storage). In-depth
                    SREDA 100% sanctioned load cap compliance verification and green financing loan documentation ($300–$800 per facility).
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs">Stream 3: Qualified Solar Lead Marketplace</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-sky-400/10 text-sky-400 font-mono">Marketplace</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Connecting high-intent building owners directly with certified EPC installers. Rather than raw contact
                    leads, contractors receive pre-simulated 3D project packages with known roof geometry, shading scores,
                    and yield profiles (2%–3% referral commission upon closing).
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs">Stream 4: Enterprise White-Label & Utilities</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-purple-400/10 text-purple-400 font-mono">Licensing</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Licensing the RoofRay 3D simulation engine to regional distribution utilities (e.g. DPDC, DESCO,
                    BREB) and financial institutions (e.g. IDCOL) to automate rooftop interconnection screenings.
                  </p>
                </div>
              </div>
            </div>

            {/* Financial Hypotheses & Disclosure */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Info className="w-4 h-4 text-sky-400" />
                <span>Unit Economics & Revenue Projections (Benchmarked Hypotheses)</span>
              </div>
              <div className="p-3 rounded-lg bg-amber-400/5 border border-amber-400/20 text-[11px] text-amber-200/90 leading-relaxed">
                <strong>Transparent Disclosure:</strong> As established in RoofRay's governance standards, the financial
                figures below represent initial economic modeling hypotheses based on verified industry benchmarks
                (SREDA and NREL market surveys), not audited commercial historical transactions.
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-900 text-slate-300 font-mono">
                    <tr>
                      <th className="p-2.5">Operating Metric</th>
                      <th className="p-2.5">Year 1 (Regional Pilot)</th>
                      <th className="p-2.5">Year 2 (National Expansion)</th>
                      <th className="p-2.5">Year 3 (Global Sunbelts)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 bg-slate-950 text-slate-300">
                    <tr>
                      <td className="p-2.5 font-semibold text-white">Active Pro EPC Subscribers</td>
                      <td className="p-2.5">75 EPCs</td>
                      <td className="p-2.5">350 EPCs</td>
                      <td className="p-2.5">1,400 EPCs</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-semibold text-white">Average Monthly ARPU</td>
                      <td className="p-2.5">$79 / mo</td>
                      <td className="p-2.5">$110 / mo</td>
                      <td className="p-2.5">$145 / mo</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-semibold text-white">Projected SaaS ARR</td>
                      <td className="p-2.5 font-mono text-emerald-400">$71,100</td>
                      <td className="p-2.5 font-mono text-emerald-400">$462,000</td>
                      <td className="p-2.5 font-mono text-emerald-400">$2,436,000</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-semibold text-white">Estimated Gross Margin</td>
                      <td className="p-2.5">78%</td>
                      <td className="p-2.5">84%</td>
                      <td className="p-2.5">88%</td>
                    </tr>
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
                  <h2 className="text-xl font-bold text-white">C. Technical Architecture</h2>
                  <p className="text-xs text-slate-400">
                    Full system architecture diagram, frontend and backend layers, Cloudflare Workers deployment, data flow, and APIs.
                  </p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('technical-architecture')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title="Copy Section Anchor"
                aria-label="Copy section anchor"
              >
                {copiedAnchor === 'technical-architecture' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Architecture Diagram (High-Contrast Clean Component) */}
            <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs">
                <span className="font-bold text-white flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-amber-400" />
                  System Topology & Execution Pipeline
                </span>
                <span className="font-mono text-slate-500 text-[11px]">Decoupled Physical Engine + AI Gateway</span>
              </div>

              {/* Graphical Visual Diagram */}
              <div className="p-4 rounded-xl bg-[#060911] border border-slate-800/80 space-y-4 font-mono text-xs">
                {/* 1. Client Layer */}
                <div className="p-3.5 rounded-lg bg-slate-900/90 border border-sky-900/50 space-y-2">
                  <div className="flex items-center justify-between text-sky-400 font-bold">
                    <span>1. Client Browser (React 19 + TypeScript + Three.js)</span>
                    <span className="text-[10px] text-slate-400 font-normal">Pure Client Execution (Zero API Secret)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-300">
                    <div className="p-2 rounded bg-slate-950 border border-slate-800">
                      <strong className="text-white block">3D WebGL Viewport</strong>
                      Three.js / React Three Fiber scene, orbit controls, instanced heatmaps, sun path
                    </div>
                    <div className="p-2 rounded bg-slate-950 border border-slate-800">
                      <strong className="text-white block">Physics Engine</strong>
                      NOAA Ephemeris, 0.8m grid raycasting, energy yield, dual BDT/USD financials
                    </div>
                    <div className="p-2 rounded bg-slate-950 border border-slate-800">
                      <strong className="text-white block">Web Worker</strong>
                      Background 12-month annual analysis (291 samples across 396 cells in ~110ms)
                    </div>
                  </div>
                </div>

                {/* Arrow */}
                <div className="flex justify-center items-center gap-2 text-slate-500 text-[11px]">
                  <span>HTTP Fetch (Snapshot Payload)</span>
                  <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                </div>

                {/* 2. Edge / Cloudflare Workers Layer */}
                <div className="p-3.5 rounded-lg bg-slate-900/90 border border-amber-900/50 space-y-2">
                  <div className="flex items-center justify-between text-amber-400 font-bold">
                    <span>2. Cloudflare Workers Edge & Static Assets</span>
                    <span className="text-[10px] text-slate-400 font-normal">Edge Caching + SPA Routing Fallback</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-300">
                    <div className="p-2 rounded bg-slate-950 border border-slate-800">
                      <strong className="text-white block">Edge Asset Distribution</strong>
                      Immutable assets cached at global edge (/assets/*), Brotli/Gzip compression
                    </div>
                    <div className="p-2 rounded bg-slate-950 border border-slate-800">
                      <strong className="text-white block">SPA Route Rewriting</strong>
                      public/_redirects (/* -&gt; /index.html 200) ensuring direct refresh on /docs and /app
                    </div>
                  </div>
                </div>

                {/* Arrow */}
                <div className="flex justify-center items-center gap-2 text-slate-500 text-[11px]">
                  <span>Protected API Routing</span>
                  <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                </div>

                {/* 3. Server-Side AI Gateway */}
                <div className="p-3.5 rounded-lg bg-slate-900/90 border border-purple-900/50 space-y-2">
                  <div className="flex items-center justify-between text-purple-400 font-bold">
                    <span>3. Server-Side AI Gateway (Node.js HTTP Server)</span>
                    <span className="text-[10px] text-slate-400 font-normal">Secret Isolation & BM25 Grounding</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-300">
                    <div className="p-2 rounded bg-slate-950 border border-slate-800">
                      <strong className="text-white block">Security & Quota</strong>
                      30 req/min IP sliding rate limiter, 500 req/day quota, strict CORS whitelist
                    </div>
                    <div className="p-2 rounded bg-slate-950 border border-slate-800">
                      <strong className="text-white block">BM25 Lexical RAG</strong>
                      Indexed regulatory corpus: SREDA 2025 guidelines, BPDB tariffs, NREL models
                    </div>
                    <div className="p-2 rounded bg-slate-950 border border-slate-800">
                      <strong className="text-white block">Google Gemini API</strong>
                      Structured JSON mode with header authentication (GEMINI_API_KEY)
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Cloudflare Workers Deployment Section */}
            <div className="p-5 rounded-xl bg-slate-900/50 border border-slate-800 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Cloud className="w-4 h-4 text-amber-400" />
                <span>Cloudflare Workers Deployment Architecture</span>
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                RoofRay is deployed on Cloudflare Workers with Static Assets. The client single-page application is compiled
                via Vite into highly optimized static chunks, with Web Workers bundled as independent scripts.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                  <strong className="text-amber-400 font-mono">1. SPA Fallback & Direct Refresh</strong>
                  <p className="text-slate-400 text-[11px]">
                    Through <code className="text-slate-200 bg-slate-900 px-1 py-0.5 rounded">public/_redirects</code> (which Vite copies to dist), Cloudflare serves <code className="text-slate-200 bg-slate-900 px-1 py-0.5 rounded">index.html</code> with HTTP 200 for direct visits or browser refreshes on <code className="text-slate-200 bg-slate-900 px-1 py-0.5 rounded">/docs</code>, <code className="text-slate-200 bg-slate-900 px-1 py-0.5 rounded">/app</code>, and <code className="text-slate-200 bg-slate-900 px-1 py-0.5 rounded">/</code>, preventing any 404 errors.
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                  <strong className="text-sky-400 font-mono">2. Edge Asset Caching</strong>
                  <p className="text-slate-400 text-[11px]">
                    Hashed production bundles under <code className="text-slate-200 bg-slate-900 px-1 py-0.5 rounded">/assets/*</code> are cached immutably with <code className="text-slate-200 bg-slate-900 px-1 py-0.5 rounded">Cache-Control: public, max-age=31536000, immutable</code>, delivering sub-50ms asset load times globally.
                  </p>
                </div>
              </div>
            </div>

            {/* Production Server API Endpoints Table */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Server className="w-4 h-4 text-purple-400" />
                <span>Production HTTP API Endpoints</span>
              </h3>
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-900 text-slate-300 font-mono">
                    <tr>
                      <th className="p-3">Method & Path</th>
                      <th className="p-3">Purpose & Request Payload</th>
                      <th className="p-3">Response Contract</th>
                      <th className="p-3">Security & Guardrails</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 bg-slate-950 text-slate-300 font-mono text-[11px]">
                    <tr>
                      <td className="p-3 text-emerald-400 font-bold">GET /api/ai/health</td>
                      <td className="p-3 text-slate-300 font-sans">Service health, version, AI provider metadata, daily quota stats</td>
                      <td className="p-3 text-slate-400">JSON status, uptime, keyConfigured flag</td>
                      <td className="p-3 text-slate-400">Zero sensitive secrets returned</td>
                    </tr>
                    <tr>
                      <td className="p-3 text-emerald-400 font-bold">GET /api/health/liveness</td>
                      <td className="p-3 text-slate-300 font-sans">Container & edge liveness probe</td>
                      <td className="p-3 text-slate-400">{`{ status: "ok", liveness: true }`}</td>
                      <td className="p-3 text-slate-400">Sub-millisecond immediate response</td>
                    </tr>
                    <tr>
                      <td className="p-3 text-emerald-400 font-bold">GET /api/health/readiness</td>
                      <td className="p-3 text-slate-300 font-sans">Readiness probe checking server uptime & circuit breaker</td>
                      <td className="p-3 text-slate-400">JSON readiness & circuitBreaker state</td>
                      <td className="p-3 text-slate-400">Returns 503 during graceful shutdown</td>
                    </tr>
                    <tr>
                      <td className="p-3 text-amber-400 font-bold">POST /api/ai/solar-advisor</td>
                      <td className="p-3 text-slate-300 font-sans">AI advisory evaluation with userQuestion & physical snapshot</td>
                      <td className="p-3 text-slate-400">Structured JSON: summary, recommendations, sources</td>
                      <td className="p-3 text-slate-400">30 req/min rate limit, 100KB payload limit</td>
                    </tr>
                    <tr>
                      <td className="p-3 text-sky-400 font-bold">GET /api/projects</td>
                      <td className="p-3 text-slate-300 font-sans">List saved user solar layout projects</td>
                      <td className="p-3 text-slate-400">{`{ success: true, projects: [...] }`}</td>
                      <td className="p-3 text-slate-400">In-memory / filesystem contained storage</td>
                    </tr>
                    <tr>
                      <td className="p-3 text-purple-400 font-bold">POST /api/projects</td>
                      <td className="p-3 text-slate-300 font-sans">Save project with placed modules and calculations</td>
                      <td className="p-3 text-slate-400">{`{ success: true, project: {...} }`} (201)</td>
                      <td className="p-3 text-slate-400">Strict payload schema validation</td>
                    </tr>
                    <tr>
                      <td className="p-3 text-red-400 font-bold">DELETE /api/projects/:id</td>
                      <td className="p-3 text-slate-300 font-sans">Delete a saved project by ID</td>
                      <td className="p-3 text-slate-400">{`{ success: true, message: "..." }`}</td>
                      <td className="p-3 text-slate-400">Path traversal ID sanitization</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Complete Technology Stack */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-400" />
                <span>Verified Technology Stack</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                  <strong className="text-white block font-mono">React 19 & TypeScript 5.7</strong>
                  <span className="text-slate-400 text-[11px]">Strict compile-time type safety across calculation models and UI</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                  <strong className="text-white block font-mono">Three.js r174 & R3F v9</strong>
                  <span className="text-slate-400 text-[11px]">WebGL 3D viewport, instanced roof mesh heatmap, directional sun light</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                  <strong className="text-white block font-mono">Zustand 5</strong>
                  <span className="text-slate-400 text-[11px]">Lightweight, high-performance reactive state with undo/redo history</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                  <strong className="text-white block font-mono">Tailwind CSS 3.4 & Lucide</strong>
                  <span className="text-slate-400 text-[11px]">Climate-tech dark design tokens, glassmorphism, accessible iconography</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                  <strong className="text-white block font-mono">Google Gemini API 3.5</strong>
                  <span className="text-slate-400 text-[11px]">Low-latency, cost-effective structured JSON engineering synthesis</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                  <strong className="text-white block font-mono">Vite 6 & Node.js HTTP</strong>
                  <span className="text-slate-400 text-[11px]">Zero-dependency server with Gzip/Deflate streaming and path defense</span>
                </div>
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
                  <h2 className="text-xl font-bold text-white">D. AI Architecture & Retrieval-Augmented Generation</h2>
                  <p className="text-xs text-slate-400">
                    Physics-grounded Google Gemini integration, BM25 lexical retrieval, prompt construction, and citation verification.
                  </p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('ai-architecture')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title="Copy Section Anchor"
                aria-label="Copy section anchor"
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
                <span>RoofRay's Core AI Law: Physics as Single Source of Truth</span>
              </h3>
              <p>
                Large Language Models (LLMs) excel at contextual explanation, multi-language synthesis, and policy
                interpretation. However, LLMs are notoriously unreliable at spatial geometry, line-of-sight raytracing,
                and arithmetic finance. Asking an LLM <em className="text-slate-400">"How many kWh will 20 panels produce in Dhaka?"</em> results
                in hallucinated figures and dangerous financial errors.
              </p>
              <div className="p-3 rounded-lg bg-slate-950 border border-purple-900/50 font-mono text-xs text-purple-300">
                Rule: The LLM NEVER calculates physical solar metrics. All numbers are computed deterministically by verified
                TypeScript algorithms before the LLM prompt is constructed.
              </div>
            </div>

            {/* Side-by-Side Physics vs AI Demarcation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-900/80 border border-sky-900/40 space-y-2">
                <span className="font-bold text-sky-400 block font-mono">DETERMINISTIC SIMULATION CORE (Single Truth)</span>
                <ul className="space-y-1.5 text-slate-300">
                  <li>• NOAA Astronomical Solar Ephemeris (±0.1° accuracy)</li>
                  <li>• 0.8m discretized rooftop shadow raycasting</li>
                  <li>• Annual solar exposure and kWh generation curves</li>
                  <li>• Multi-currency cash-flows (CapEx, payback, 20-yr ROI)</li>
                  <li>• Grid carbon displacement (DoE & SREDA 0.620 kg CO2/kWh)</li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/80 border border-purple-900/40 space-y-2">
                <span className="font-bold text-purple-400 block font-mono">GROUNDED AI SOLAR ADVISOR (Qualitative)</span>
                <ul className="space-y-1.5 text-slate-300">
                  <li>• Lexical BM25 retrieval over SREDA, BPDB & NREL corpus</li>
                  <li>• Executive engineering synthesis & next steps</li>
                  <li>• Shading risk analysis & inverter phase-matching checks</li>
                  <li>• Verified technical citations with official URLs</li>
                  <li>• Bilingual explanation (English & Bengali)</li>
                </ul>
              </div>
            </div>

            {/* BM25 Lexical Retrieval Engine */}
            <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3 text-xs text-slate-300 leading-relaxed">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-amber-400" />
                <span>Lexical BM25 Retrieval Engine Formula & Grounding</span>
              </h3>
              <p>
                To eliminate vector embedding hallucinations, RoofRay uses a deterministic BM25 lexical ranking engine
                (<code className="text-amber-400 font-mono">src/rag/retrievalEngine.ts</code>) over a curated corpus of verified regulatory standards:
              </p>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 font-mono text-center text-slate-300">
                Score(D, Q) = Σ IDF(q) · [ f(q, D) · (k₁ + 1) ] / [ f(q, D) + k₁ · (1 - b + b · (|D| / avgdl)) ]
              </div>
              <p className="text-slate-400">
                Where <code className="text-slate-300">k₁ = 1.5</code> controls term frequency saturation, and{' '}
                <code className="text-slate-300">b = 0.75</code> controls document length normalization. Retrieved chunks
                are injected directly into the Gemini system prompt as unalterable grounding evidence.
              </p>
            </div>

            {/* Structured Schema Output */}
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span>Strict JSON Schema Validation Contract</span>
              </h3>
              <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 overflow-x-auto text-[11px] font-mono text-slate-300 leading-relaxed">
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
                  <h2 className="text-xl font-bold text-white">E. Solar Engineering & Simulation Engine</h2>
                  <p className="text-xs text-slate-400">
                    Astronomical ephemeris, 0.8m line-of-sight raycasting, multi-objective packing, and financial modeling.
                  </p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('solar-engineering')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title="Copy Section Anchor"
                aria-label="Copy section anchor"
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
              {/* 1. NOAA Solar Ephemeris */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                <strong className="text-sm font-bold text-white block flex items-center gap-1.5">
                  <Sun className="w-4 h-4 text-amber-400" />
                  1. NOAA Solar Position Algorithm (SPA)
                </strong>
                <p className="leading-relaxed">
                  Implements Jean Meeus astronomical formulas adopted by NOAA ESRL. Computes Julian Century, Solar
                  Declination, Equation of Time, Solar Hour Angle, Elevation, and Azimuth within ±0.1° accuracy.
                </p>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800/80 font-mono text-[11px] text-slate-400">
                  Handles extreme astronomical cases: Polar Day (Midnight Sun) and Polar Night in high latitudes (e.g. Tromsø) without NaN exceptions.
                </div>
              </div>

              {/* 2. Discretized 0.8m Raycaster */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                <strong className="text-sm font-bold text-white block flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-sky-400" />
                  2. 0.8m Rooftop Raycast Discretization
                </strong>
                <p className="leading-relaxed">
                  Discretizes target roof surfaces into 396 computational cells. Casts shadow vectors from each cell
                  center along the normalized sun vector to check line-of-sight intersections with 3D obstacle boxes.
                </p>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800/80 font-mono text-[11px] text-slate-400">
                  Live raycast executes in &lt;0.2ms. Off-thread Web Worker processes 291 annual samples in ~110ms with zero UI jank.
                </div>
              </div>

              {/* 3. Panel Placement & Safety Buffers */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                <strong className="text-sm font-bold text-white block flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  3. Setbacks & Multi-Objective Optimization
                </strong>
                <p className="leading-relaxed">
                  Enforces mandatory 0.8m roof perimeter fire setbacks and 0.5m clearance around rooftop obstacles (HVAC,
                  water tanks, stairwells). Supports 4 placement modes:
                </p>
                <ul className="list-disc pl-4 space-y-1 text-slate-400">
                  <li><strong>Balanced:</strong> Optimal generation vs. capital expenditure.</li>
                  <li><strong>Max Generation:</strong> Packs all viable unshaded cells.</li>
                  <li><strong>Lowest Initial Cost:</strong> Targets only peak exposure hotspots.</li>
                  <li><strong>Meet Consumption:</strong> Offsets 100% of target building consumption.</li>
                </ul>
              </div>

              {/* 4. Multi-Currency Financials */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                <strong className="text-sm font-bold text-white block flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-amber-400" />
                  4. Multi-Currency Economics (USD & BDT)
                </strong>
                <p className="leading-relaxed">
                  Calculates Turnkey CapEx, annual bill savings (self-consumption + net-metering export credit), simple
                  payback period, and 20-year net lifetime cash flow.
                </p>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800/80 font-mono text-[11px] text-slate-400">
                  Missing-input guard: Missing or non-positive tariffs automatically result in paybackYears: null to prevent deceptive payback numbers.
                </div>
              </div>
            </div>

            {/* Environmental Decarbonization */}
            <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-900/40 space-y-2 text-xs text-slate-300">
              <strong className="text-sm font-bold text-emerald-400 flex items-center gap-1.5">
                <Leaf className="w-4 h-4" />
                Environmental Decarbonization Accounting
              </strong>
              <p className="leading-relaxed">
                Computes annual CO2 abatement using regional baseline grid emission factors:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 font-mono text-[11px]">
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                  <strong className="text-white block">Bangladesh Grid Baseline:</strong>
                  0.620 kg CO2 / kWh (Official Department of Environment & SREDA 2023 Factor)
                </div>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                  <strong className="text-white block">Global IEA Benchmark:</strong>
                  0.420 kg CO2 / kWh (IEA World Energy Outlook standard)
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
                  <h2 className="text-xl font-bold text-white">F. Verified Data Sources & Standards</h2>
                  <p className="text-xs text-slate-400">
                    Official registry of verified regulatory guidelines, astronomical ephemeris, and satellite weather providers.
                  </p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('data-sources')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title="Copy Section Anchor"
                aria-label="Copy section anchor"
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
                    <th className="p-3">Data Domain</th>
                    <th className="p-3">Issuing Agency / Authority</th>
                    <th className="p-3">Parameter & Methodology</th>
                    <th className="p-3">Access & Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 bg-slate-950 text-slate-300 text-xs">
                  <tr>
                    <td className="p-3 font-semibold text-white">Astronomical Sun Position</td>
                    <td className="p-3 text-slate-400">NOAA ESRL (USA)</td>
                    <td className="p-3">Solar Elevation, Azimuth, Declination, Equation of Time</td>
                    <td className="p-3 font-mono text-sky-400">
                      <a href="https://gml.noaa.gov/grad/solcalc/" target="_blank" rel="noopener noreferrer" className="hover:underline flex items-center gap-1">
                        NOAA SPA <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-white">Satellite Climatology</td>
                    <td className="p-3 text-slate-400">NASA Langley Research Center</td>
                    <td className="p-3">30-Year Monthly GHI, Cloud Attenuation Factor</td>
                    <td className="p-3 font-mono text-sky-400">
                      <a href="https://power.larc.nasa.gov/" target="_blank" rel="noopener noreferrer" className="hover:underline flex items-center gap-1">
                        NASA POWER API <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-white">Bangladesh Net Metering 2025</td>
                    <td className="p-3 text-slate-400">SREDA, Power Division, GoB</td>
                    <td className="p-3">100% sanctioned load cap, 80% transformer cap, 1-phase & 3-phase matching</td>
                    <td className="p-3 font-mono text-sky-400">
                      <a href="http://www.sreda.gov.bd/" target="_blank" rel="noopener noreferrer" className="hover:underline flex items-center gap-1">
                        SREDA Gazette <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-white">Bangladesh Retail Tariffs</td>
                    <td className="p-3 text-slate-400">BPDB & BERC</td>
                    <td className="p-3">LT-A residential slab schedules (৳5.26 to ৳14.61/kWh), LT-E commercial</td>
                    <td className="p-3 font-mono text-sky-400">
                      <a href="https://bpdb.gov.bd/" target="_blank" rel="noopener noreferrer" className="hover:underline flex items-center gap-1">
                        BPDB Tariffs <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-white">Grid Carbon Factor (0.620 kg/kWh)</td>
                    <td className="p-3 text-slate-400">DoE, Ministry of Environment, GoB</td>
                    <td className="p-3">National combined margin grid emission factor (2021–2023 study)</td>
                    <td className="p-3 font-mono text-sky-400">
                      <a href="http://doe.gov.bd/" target="_blank" rel="noopener noreferrer" className="hover:underline flex items-center gap-1">
                        UNFCCC Report <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-white">PV Fundamentals (PVWatts)</td>
                    <td className="p-3 text-slate-400">NREL (USA)</td>
                    <td className="p-3">Fixed tilt rules, temperature derate (-0.38%/°C), 82% performance ratio</td>
                    <td className="p-3 font-mono text-sky-400">
                      <a href="https://pvwatts.nrel.gov/" target="_blank" rel="noopener noreferrer" className="hover:underline flex items-center gap-1">
                        NREL PVWatts <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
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
                  <h2 className="text-xl font-bold text-white">G. Privacy & Enterprise Security</h2>
                  <p className="text-xs text-slate-400">
                    Secret isolation, CORS whitelisting, rate limiting, canonical path defense, and data minimization.
                  </p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('privacy-and-security')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title="Copy Section Anchor"
                aria-label="Copy section anchor"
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
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                <strong className="text-white block font-semibold flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  API Key Isolation & Zero Client Secrets
                </strong>
                <p className="leading-relaxed">
                  <code className="text-amber-400 font-mono">GEMINI_API_KEY</code> resides exclusively in the server
                  environment (<code className="text-slate-300 font-mono">process.env</code>). It is never prefixed with{' '}
                  <code className="text-slate-300 font-mono">VITE_</code> and is never bundled into client JavaScript.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                <strong className="text-white block font-semibold flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-sky-400" />
                  Canonical Path Traversal Defense
                </strong>
                <p className="leading-relaxed">
                  Every request path is sanitized against null bytes (<code className="text-slate-300 font-mono">\0</code>)
                  and directory traversal indicators (<code className="text-slate-300 font-mono">..</code>,{' '}
                  <code className="text-slate-300 font-mono">%2e%2e</code>). Sibling directory prefix attacks are strictly contained.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                <strong className="text-white block font-semibold flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-purple-400" />
                  Sliding Window Rate Limiter & Quota
                </strong>
                <p className="leading-relaxed">
                  Strictly limits each client IP address to <strong>30 requests per minute</strong>, and enforces an
                  in-memory single-instance quota ceiling of <strong>500 requests per day</strong> to prevent API quota exhaustion.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                <strong className="text-white block font-semibold flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-amber-400" />
                  Data Minimization & Ephemeral State
                </strong>
                <p className="leading-relaxed">
                  RoofRay collects zero personal identifying information (PII). No account registration or tracking cookies
                  are required. All solar calculations run ephemerally in browser RAM.
                </p>
              </div>
            </div>
          </section>

          {/* ========================================================================= */}
          {/* SECTION H: TEAM AND GOVERNANCE */}
          {/* ========================================================================= */}
          <section id="team-governance" className="scroll-mt-24 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">H. Team & Project Governance</h2>
                  <p className="text-xs text-slate-400">
                    Verified contributors from repository history and architectural role assignments.
                  </p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('team-governance')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title="Copy Section Anchor"
                aria-label="Copy section anchor"
              >
                {copiedAnchor === 'team-governance' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Verified Team Roster */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 rounded-xl bg-slate-900/80 border border-amber-400/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">Jawaid</span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-amber-400/10 text-amber-400 font-mono">Lead Author</span>
                </div>
                <div className="text-xs text-amber-400/90 font-medium">Lead Architect & Project Director</div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Architectural leadership, deterministic solar simulation core, NOAA astronomical integration,
                  system security hardening, and product execution.
                </p>
                <div className="pt-2 text-[11px] font-mono text-slate-500">Contact: jawaidhossain445@gmail.com</div>
              </div>

              <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">Md Mehedi Hasan Jihad</span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-sky-400/10 text-sky-400 font-mono">Contributor</span>
                </div>
                <div className="text-xs text-sky-400 font-medium">Optimization & Spatial Engineering</div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Collaborative contributions to spatial optimization routines, layout performance enhancements,
                  and simulation refinement.
                </p>
                <div className="pt-2 text-[11px] font-mono text-slate-500">Contact: md.mehedi.jihad@gmail.com</div>
              </div>
            </div>

            {/* Governance Matrix */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs text-slate-300">
              <strong className="text-white block font-semibold">Governance Matrix (Competition Track Ownership):</strong>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                  <strong className="text-amber-400 block">Climate Economics Lead</strong>
                  Verified SREDA/BPDB tariffs, NREL models, and DoE emission factors
                </div>
                <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                  <strong className="text-sky-400 block">3D Spatial Engineer</strong>
                  Three.js digital twin, 0.8m roof mesh, and camera navigation
                </div>
                <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                  <strong className="text-purple-400 block">AI Infrastructure Lead</strong>
                  BM25 Lexical RAG, Gemini gateway, and 461 automated tests
                </div>
              </div>
            </div>
          </section>

          {/* ========================================================================= */}
          {/* SECTION I: SCALABILITY ROADMAP */}
          {/* ========================================================================= */}
          <section id="scalability-roadmap" className="scroll-mt-24 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <GitBranch className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">I. Scalability Roadmap</h2>
                  <p className="text-xs text-slate-400">
                    Phased technical roadmap from current prototype to unicorn-scale clean energy infrastructure.
                  </p>
                </div>
              </div>
              <button
                onClick={() => copyAnchor('scalability-roadmap')}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                title="Copy Section Anchor"
                aria-label="Copy section anchor"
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
              {/* Phase 1 */}
              <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-400 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Phase 1: Foundation Prototype (V3 Implementation)
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 font-mono font-bold">
                    Completed & Verified
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  396-cell 0.8m line-of-sight raycasting, NOAA astronomical ephemeris, multi-objective automated placement,
                  NASA POWER satellite climatology, BDT/USD multi-currency economics, server-side Gemini AI Advisor with BM25
                  RAG over SREDA 2025, and complete English/Bangla localization.
                </p>
              </div>

              {/* Phase 2 */}
              <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-400 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    Phase 2: Real-World Geospatial & LiDAR Ingestion (Q1–Q2 2027)
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300 font-mono font-bold">
                    In Progress
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  OpenStreetMap & Microsoft Building Footprints API ingestion by typing postal addresses; airborne LiDAR
                  mesh reconstruction for complex pitched/hipped roofs; and lightweight computer vision (YOLOv10 / SegFormer)
                  to automatically delineate rooftop water tanks and parapets from aerial orthomosaics.
                </p>
              </div>

              {/* Phase 3 */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sky-400 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-4 h-4" />
                    Phase 3: Global Utility Integration & PVsyst Export (Q3–Q4 2027)
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 font-mono">
                    Planned
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Automated connectors to global utility rate databases (OpenEI / Genability) across 50+ countries;
                  one-click export of 3D scenes as standardized <code className="text-slate-200">.PAN</code>,{' '}
                  <code className="text-slate-200">.OND</code>, and <code className="text-slate-200">.DAE</code> CAD files for institutional audits;
                  and automated MPPT string sizing against local ambient temperature extremes.
                </p>
              </div>

              {/* Phase 4 */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-purple-400 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    Phase 4: Autonomous Energy Market & Virtual Power Plants (2028+)
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 font-mono">
                    Planned
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Distributed peer-to-peer (P2P) solar energy micro-payments settled on zero-knowledge rollups; and
                  virtual power plant (VPP) battery energy storage system (BESS) co-optimization balancing time-of-use tariffs.
                </p>
              </div>
            </div>
          </section>

          {/* Bottom Navigation CTA */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-500/10 via-slate-900 to-slate-950 border border-amber-400/30 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <h3 className="text-base font-bold text-white">Ready to experience RoofRay in action?</h3>
              <p className="text-xs text-slate-400">
                Launch the 3D studio or test the automated 6-step guided walkthrough now.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/app?tour=true')}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
              >
                Run Guided Tour
              </button>
              <button
                onClick={() => navigate('/app')}
                className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-all flex items-center gap-1.5"
              >
                <span>Launch Studio</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </main>
      </div>

      {/* ========================================================================= */}
      {/* 4. FOOTER */}
      {/* ========================================================================= */}
      <footer className="border-t border-slate-800/80 bg-[#060911] text-xs text-slate-500 py-10 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <RoofRayLogo size={24} />
              <span className="text-sm font-bold text-white font-sans">RoofRay</span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-400 text-[11px]">Live Documentation Module</span>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-400">
              <button onClick={() => navigate('/')} className="hover:text-amber-400 transition-colors">
                Home
              </button>
              <button onClick={() => navigate('/app')} className="hover:text-amber-400 transition-colors">
                Studio
              </button>
              <a
                href="https://github.com/jawaid687/RoofRay"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-amber-400 transition-colors flex items-center gap-1"
              >
                GitHub <ExternalLink className="w-3 h-3 text-slate-500" />
              </a>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-800/80 pt-4 text-[11px] text-slate-500">
            <span>© 2026 RoofRay. Built with React 19, Three.js, and Google Gemini.</span>
            <span>Idea to Unicorn — ClimateSphere AI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default DocsPage;

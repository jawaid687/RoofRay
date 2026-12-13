import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { PANEL_TYPES } from '../../data/panelTypes';
import {
  Sparkles,
  Bot,
  User,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Info,
  ExternalLink,
  ShieldCheck,
  FileText,
  Key,
  RotateCcw,
  Trash2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Zap,
  TrendingUp,
  ArrowRightCircle,
  Sun,
  Layers,
  MapPin,
} from 'lucide-react';
import { SolarAdvisorRequest, SolarAdvisorResponse, ConversationMessageContext } from '../../server/advisorService';

export interface AiAdvisorPanelProps {
  onOpenReportModal?: () => void;
  isWide?: boolean;
  onToggleWide?: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  data?: SolarAdvisorResponse;
  isError?: boolean;
  errorType?: string;
  userPromptOriginal?: string;
}

export function AiAdvisorPanel({ onOpenReportModal, isWide, onToggleWide }: AiAdvisorPanelProps) {
  const { language, t } = useLanguage();
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const buildings = useSolarStore((s) => s.buildings);
  const location = useSolarStore((s) => s.location);
  const energy = useSolarStore((s) => s.energyProfile);
  const financial = useSolarStore((s) => s.financialResult);
  const environmental = useSolarStore((s) => s.environmentalResult);
  const analysisResults = useSolarStore((s) => s.analysisResults);
  const liveShading = useSolarStore((s) => s.liveShading);
  const placedPanels = useSolarStore((s) => s.placedPanels);
  const selectedPanelTypeId = useSolarStore((s) => s.selectedPanelTypeId);
  const currency = useSolarStore((s) => s.currency);

  const building = buildings.find((b) => b.id === selectedBuildingId);
  const panelType = PANEL_TYPES.find((p) => p.id === selectedPanelTypeId) || PANEL_TYPES[0];
  const analysis = selectedBuildingId ? analysisResults[selectedBuildingId] : undefined;

  // Conversational State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [userScrolledUp, setUserScrolledUp] = useState(false);
  const [inquiryLocation, setInquiryLocation] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Dynamic Context-Aware Suggested Prompts based on Building Location
  const suggestedPrompts = useMemo(() => {
    const country = (location.country || '').toLowerCase();
    const city = (location.city || '').toLowerCase();

    const isBangladesh = country.includes('bangladesh') || /dhaka|chattogram|sylhet|rajshahi|khulna|barishal|rangpur|mymensingh/.test(city);
    const isUSA = country.includes('usa') || country.includes('united states') || /san francisco|phoenix|new york|california/.test(city);
    const isAustralia = country.includes('australia') || /sydney|melbourne|brisbane/.test(city);
    const isUK = country.includes('uk') || country.includes('united kingdom') || /london|manchester/.test(city);

    if (isBangladesh) {
      return [
        {
          id: 'viability',
          text: t.aiAdvisor.suggestedViability || 'Analyze my rooftop solar viability & payback.',
          icon: Zap,
          color: 'text-accent',
        },
        {
          id: 'placement',
          text: t.aiAdvisor.suggestedPlacement || 'Optimize solar panel placement on this roof.',
          icon: Layers,
          color: 'text-info',
        },
        {
          id: 'shading',
          text: t.aiAdvisor.suggestedShading || 'Explain current shading conditions & obstacle impact.',
          icon: Sun,
          color: 'text-accent',
        },
        {
          id: 'payback',
          text: t.aiAdvisor.suggestedPayback || 'Calculate solar investment payback in BDT.',
          icon: TrendingUp,
          color: 'text-success',
        },
        {
          id: 'bd-netmetering',
          text: t.aiAdvisor.suggestedBdNetMetering || 'Check Bangladesh SREDA 2025 Net Metering Guideline eligibility & capacity limits.',
          icon: ShieldCheck,
          color: 'text-info',
        },
        {
          id: 'bd-bpdb',
          text: t.aiAdvisor.suggestedBdBPDB || 'What are BPDB grid interconnection & tariff rules?',
          icon: MapPin,
          color: 'text-cyan-400',
        },
      ];
    }

    if (isUSA) {
      return [
        {
          id: 'viability',
          text: t.aiAdvisor.suggestedViability || 'Analyze my rooftop solar viability & payback.',
          icon: Zap,
          color: 'text-accent',
        },
        {
          id: 'placement',
          text: t.aiAdvisor.suggestedPlacement || 'Optimize solar panel placement on this roof.',
          icon: Layers,
          color: 'text-info',
        },
        {
          id: 'shading',
          text: t.aiAdvisor.suggestedShading || 'Explain current shading conditions & obstacle impact.',
          icon: Sun,
          color: 'text-accent',
        },
        {
          id: 'payback',
          text: t.aiAdvisor.suggestedPayback || 'Calculate solar investment payback & energy coverage.',
          icon: TrendingUp,
          color: 'text-success',
        },
        {
          id: 'us-regs',
          text: t.aiAdvisor.suggestedUsRegs || 'Check California solar regulations & NEM 3.0 rules.',
          icon: ShieldCheck,
          color: 'text-info',
        },
        {
          id: 'us-interconnect',
          text: t.aiAdvisor.suggestedUsInterconnect || 'What are US utility interconnection requirements?',
          icon: MapPin,
          color: 'text-cyan-400',
        },
      ];
    }

    if (isAustralia) {
      return [
        {
          id: 'viability',
          text: t.aiAdvisor.suggestedViability || 'Analyze my rooftop solar viability & payback.',
          icon: Zap,
          color: 'text-accent',
        },
        {
          id: 'placement',
          text: t.aiAdvisor.suggestedPlacement || 'Optimize solar panel placement on this roof.',
          icon: Layers,
          color: 'text-info',
        },
        {
          id: 'shading',
          text: t.aiAdvisor.suggestedShading || 'Explain current shading conditions & obstacle impact.',
          icon: Sun,
          color: 'text-accent',
        },
        {
          id: 'payback',
          text: t.aiAdvisor.suggestedPayback || 'Calculate solar investment payback & feed-in tariffs.',
          icon: TrendingUp,
          color: 'text-success',
        },
        {
          id: 'au-regs',
          text: t.aiAdvisor.suggestedAuRegs || 'Check Clean Energy Council guidelines & STC incentives.',
          icon: ShieldCheck,
          color: 'text-info',
        },
        {
          id: 'orientation',
          text: 'Recommend equator-facing North orientation for Australia.',
          icon: MapPin,
          color: 'text-cyan-400',
        },
      ];
    }

    if (isUK) {
      return [
        {
          id: 'viability',
          text: t.aiAdvisor.suggestedViability || 'Analyze my rooftop solar viability & payback.',
          icon: Zap,
          color: 'text-accent',
        },
        {
          id: 'placement',
          text: t.aiAdvisor.suggestedPlacement || 'Optimize solar panel placement on this roof.',
          icon: Layers,
          color: 'text-info',
        },
        {
          id: 'shading',
          text: t.aiAdvisor.suggestedShading || 'Explain current shading conditions & seasonal variation.',
          icon: Sun,
          color: 'text-accent',
        },
        {
          id: 'payback',
          text: t.aiAdvisor.suggestedPayback || 'Calculate solar investment payback & energy coverage.',
          icon: TrendingUp,
          color: 'text-success',
        },
        {
          id: 'uk-regs',
          text: t.aiAdvisor.suggestedUkRegs || 'Check UK Smart Export Guarantee (SEG) & G98/G99 rules.',
          icon: ShieldCheck,
          color: 'text-info',
        },
        {
          id: 'orientation',
          text: t.aiAdvisor.suggestedOrientation || 'Recommend optimal south-facing tilt for UK latitude.',
          icon: MapPin,
          color: 'text-cyan-400',
        },
      ];
    }

    // Default global fallback
    return [
      {
        id: 'viability',
        text: t.aiAdvisor.suggestedViability || 'Analyze my rooftop solar viability & payback.',
        icon: Zap,
        color: 'text-accent',
      },
      {
        id: 'placement',
        text: t.aiAdvisor.suggestedPlacement || 'Optimize solar panel placement on this roof.',
        icon: Layers,
        color: 'text-info',
      },
      {
        id: 'shading',
        text: t.aiAdvisor.suggestedShading || 'Explain current shading conditions & obstacle impact.',
        icon: Sun,
        color: 'text-accent',
      },
      {
        id: 'payback',
        text: t.aiAdvisor.suggestedPayback || 'Calculate solar investment payback & energy coverage.',
        icon: TrendingUp,
        color: 'text-success',
      },
      {
        id: 'netmetering',
        text: t.aiAdvisor.suggestedNetMetering || 'Check local net-metering regulations & utility caps.',
        icon: ShieldCheck,
        color: 'text-info',
      },
      {
        id: 'orientation',
        text: t.aiAdvisor.suggestedOrientation || 'Recommend optimal panel orientation & tilt angle.',
        icon: MapPin,
        color: 'text-cyan-400',
      },
    ];
  }, [location.country, location.city, t]);

  // Context-aware follow-up suggestion chips when chat has history
  const followUpChips = useMemo(() => {
    const country = (location.country || '').toLowerCase();
    if (language === 'bn') {
      if (country.includes('bangladesh')) {
        return [
          'বাংলাদেশ SREDA ২০২৫ নেট মিটারিং ও অনুমোদিত লোডের নিয়ম ব্যাখ্যা করুন',
          '২০ বছরের নিট সাশ্রয় ও বিনিয়োগ ফেরতের হিসাব দেখান',
          'বিপিডিবি দ্বিমুখী নেট মিটারের প্রয়োজনীয়তা কী?',
        ];
      }
      return [
        'উৎপাদনে ছাদের কাঠামোগত ছায়ার প্রভাব ব্যাখ্যা করুন',
        '২০ বছরের ক্যাশ সাশ্রয়ের বিস্তারিত হিসাব দেখান',
        'অগ্নিনির্বাপক সেটব্যাক ও রক্ষণাবেক্ষণ করিডোরের নিয়ম কী?',
      ];
    }
    if (country.includes('bangladesh')) {
      return [
        'Explain Bangladesh SREDA 2025 net metering and sanctioned load rules',
        'Show 20-year net savings breakdown in BDT',
        'What are BPDB bi-directional meter requirements?',
      ];
    }
    if (country.includes('usa') || country.includes('united states')) {
      return [
        'Explain California NEM 3.0 export credits',
        'Show 20-year net savings breakdown in USD',
        'What are Title 24 solar mandate requirements?',
      ];
    }
    return [
      'Explain shading impact on yield',
      'Show 20-year net savings breakdown',
      'What are the setback & clearance requirements?',
    ];
  }, [location.country, language]);

  // Format currency
  const currencySymbol = currency === 'BDT' ? '৳' : '$';
  const formattedCapex = useMemo(() => {
    const cost = financial.totalSystemCost;
    if (currency === 'BDT') {
      if (cost >= 100000) return `৳${(cost / 100000).toFixed(2)}L`;
      return `৳${cost.toLocaleString('en-IN')}`;
    }
    return `$${cost.toLocaleString()}`;
  }, [financial.totalSystemCost, currency]);

  // Exposure calculation
  const exposureScore = analysis
    ? Math.round(analysis.averageExposureScore * 100)
    : liveShading
    ? Math.round(liveShading.litRatio * 100)
    : null;

  // Toggle individual collapsible sections in assistant messages
  const toggleSection = (sectionKey: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionKey]: !prev[sectionKey],
    }));
  };

  // Scroll tracking to avoid disturbing user reading history
  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    const isUp = scrollHeight - scrollTop - clientHeight > 120;
    setUserScrolledUp(isUp);
  };

  const scrollToBottom = (smooth = true) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    setUserScrolledUp(false);
  };

  useEffect(() => {
    if (!userScrolledUp) {
      scrollToBottom(true);
    }
  }, [messages, loading]);

  // Detect explicit location in query
  const checkQueryLocation = (text: string) => {
    const lower = text.toLowerCase();
    if (/\b(dhaka|chattogram|chittagong|sylhet|rajshahi|khulna|barishal|bangladesh)\b/i.test(lower)) {
      setInquiryLocation('Dhaka, Bangladesh');
    } else if (/\b(san francisco|california|usa)\b/i.test(lower)) {
      setInquiryLocation('San Francisco, CA');
    } else if (/\b(sydney|australia)\b/i.test(lower)) {
      setInquiryLocation('Sydney, Australia');
    }
  };

  // Send message
  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = (customPrompt !== undefined ? customPrompt : input).trim();
    if (!textToSend || loading || !building) return;

    checkQueryLocation(textToSend);
    setErrorMsg(null);
    setInput('');

    const userMessageId = `user-${Date.now()}`;
    const userMessage: ChatMessage = {
      id: userMessageId,
      role: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setLoading(true);

    // Build rolling conversation history for multi-turn context (last 6 messages)
    const conversationHistory: ConversationMessageContext[] = newMessages.slice(-6).map((m) => ({
      role: m.role,
      content: m.text,
    }));

    const payload: SolarAdvisorRequest = {
      userQuestion: textToSend,
      conversationHistory,
      language: language,
      selectedBuilding: {
        id: building.id,
        name: building.name,
        width: building.width,
        length: building.length,
        height: building.height,
        roofType: building.roofType,
        obstaclesCount: building.roofObstacles.length,
        roofOrientation: building.roofType === 'flat' ? 'horizontal flat (0° tilt)' : building.roofType,
        roofAzimuthDeg: location.northOffsetDeg || 0,
        city: building.city || (building.id === 'bldg-2' ? 'Rajshahi' : undefined),
        country: building.country || (building.id === 'bldg-2' ? 'Bangladesh' : undefined),
        latitude: building.latitude ?? (building.id === 'bldg-2' ? 24.3636 : undefined),
        longitude: building.longitude ?? (building.id === 'bldg-2' ? 88.6241 : undefined),
      },
      location: {
        city: location.city,
        country: location.country,
        latitude: location.latitude,
        longitude: location.longitude,
        timezone: location.timezone,
        northOffsetDeg: location.northOffsetDeg,
      },
      solarAnalysis: analysis
        ? {
            annualExposurePercent: Math.round(analysis.averageExposureScore * 100),
            unshadedAreaM2: analysis.recommendedInstallationArea,
            recommendedZoneAreaM2: analysis.recommendedZone?.area,
            liveExposurePercent: liveShading ? Math.round(liveShading.litRatio * 100) : undefined,
          }
        : liveShading
        ? {
            annualExposurePercent: undefined,
            unshadedAreaM2: Math.round(building.width * building.length * liveShading.litRatio * 10) / 10,
            liveExposurePercent: Math.round(liveShading.litRatio * 100),
          }
        : undefined,
      energyProfile: {
        installedCapacityKW: energy.installedCapacityKW,
        panelCount: energy.panelCount,
        annualGenerationKWh: energy.annualGenerationKWh,
        annualConsumptionKWh: energy.annualConsumptionKWh,
        solarCoveragePercent: energy.solarCoveragePercent,
        surplusKWh: energy.surplusKWh,
        yieldBasis: energy.yieldBasis,
      },
      financialResult: {
        totalSystemCost: financial.totalSystemCost,
        annualSavings: financial.annualSavings ?? financial.annualSavingsUSD,
        annualSavingsUSD: financial.annualSavingsUSD,
        paybackYears: financial.paybackYears,
        twentyYearNetSavings: financial.twentyYearNetSavings ?? financial.twentyYearNetSavingsUSD,
        twentyYearNetSavingsUSD: financial.twentyYearNetSavingsUSD,
        roiPercent: financial.roiPercent,
        currency: currency,
        tariffPerKWh: financial.tariffPerKWh,
      },
      environmentalResult: {
        annualCO2ReductionTonnes: environmental.annualCO2ReductionTonnes,
        equivalentTreesPlanted: environmental.equivalentTreesPlanted,
        gridEmissionFactorKgPerKWh: environmental.gridEmissionFactorKgPerKWh,
        gridEmissionFactorSource: environmental.gridEmissionFactorSource,
      },
      panelConfig: {
        panelName: panelType.name,
        wattage: panelType.wattage,
        tiltDegrees: placedPanels[0]?.tiltDegrees ?? 15,
        orientation: placedPanels[0]?.orientation || 'portrait',
      },
    };

    try {
      const res = await fetch('/api/ai/solar-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorJson = (await res.json().catch(() => null)) as { message?: string; error?: string } | null;
        const msg = errorJson?.message || `Server returned HTTP ${res.status}`;
        throw new Error(msg);
      }

      const data: SolarAdvisorResponse = await res.json();
      const assistantMessageId = `assistant-${Date.now()}`;
      const assistantMessage: ChatMessage = {
        id: assistantMessageId,
        role: 'assistant',
        text: data.summary,
        data,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        userPromptOriginal: textToSend,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // Automatically expand primary sections for first assistant message
      setExpandedSections((prev) => ({
        ...prev,
        [`${assistantMessageId}-recs`]: true,
      }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to consult AI Solar Advisor';
      setErrorMsg(msg);

      const errorMessageId = `assistant-err-${Date.now()}`;
      const errorMessage: ChatMessage = {
        id: errorMessageId,
        role: 'assistant',
        text: msg,
        isError: true,
        errorType: msg.includes('429') ? 'RATE_LIMIT' : msg.includes('401') ? 'AUTH' : 'NETWORK',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        userPromptOriginal: textToSend,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  };

  // Keyboard navigation: Enter sends, Shift+Enter adds newline
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Copy message text
  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Copy citation URL
  const handleCopyCitation = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  // Clear conversation
  const handleClearConversation = () => {
    setMessages([]);
    setErrorMsg(null);
    setShowClearConfirm(false);
    setInquiryLocation(null);
  };

  // Retry last query
  const handleRetryLast = (promptToRetry?: string) => {
    if (!promptToRetry) {
      const lastUser = [...messages].reverse().find((m) => m.role === 'user');
      if (lastUser) {
        handleSendMessage(lastUser.text);
      }
    } else {
      handleSendMessage(promptToRetry);
    }
  };

  if (!building) {
    return (
      <div className="h-full flex items-center justify-center p-6 text-center">
        <div className="p-6 rounded-2xl bg-surface-1/60 border border-default space-y-3 max-w-sm">
          <Bot className="w-10 h-10 text-muted mx-auto" />
          <h4 className="text-sm font-bold text-primary">{t.aiAdvisor.selectBuildingPrompt}</h4>
          <p className="text-xs text-secondary leading-relaxed">{t.aiAdvisor.selectBuildingDesc}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-bg text-primary overflow-hidden relative font-sans">
      {/* 1. TOP HEADER / PROJECT CONTEXT INDICATOR */}
      <div className="shrink-0 p-3 bg-surface-1 border-b border-default flex items-center justify-between gap-2 z-10">
        <div data-tour="advisor-context" className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-accent shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-xs font-bold text-white truncate flex items-center gap-1">
                <span>{building.name}</span>
                <span className="text-muted font-normal">·</span>
                <span className="text-secondary font-medium">{location.city}, {location.country}</span>
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-secondary mt-0.5">
              <span className="inline-flex items-center gap-1 text-success font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                <span>{energy.installedCapacityKW} kW</span>
              </span>
              <span>•</span>
              <span>{energy.panelCount} {t.aiAdvisor.panels || 'panels'}</span>
              <span>•</span>
              <span className="text-accent">{exposureScore !== null ? `${exposureScore}% ${t.aiAdvisor.sun || 'sun'}` : (t.aiAdvisor.notAnalyzed || 'Not Analyzed')}</span>
              <span>•</span>
              <span className="text-info font-mono">{formattedCapex}</span>
              <span>•</span>
              <span className="text-secondary">{energy.solarCoveragePercent}% {t.aiAdvisor.annualCoverage || 'annual coverage'}</span>
            </div>
          </div>
        </div>

        {/* Top Controls: Report, New Chat, Clear, Expand/Collapse Toggle */}
        <div className="flex items-center gap-1 shrink-0">
          {onOpenReportModal && (
            <button
              data-tour="advisor-report"
              onClick={onOpenReportModal}
              className="px-2 py-1.5 rounded-lg bg-surface-1/80 hover:bg-slate-800 border border-strong/80 text-secondary hover:text-white text-xs font-semibold flex items-center gap-1 transition-all"
              title="Open full printable engineering report"
            >
              <FileText className="w-3.5 h-3.5 text-info" />
              <span className="hidden sm:inline">{t.aiAdvisor.fullReport}</span>
            </button>
          )}

          <button
            onClick={() => handleClearConversation()}
            className="p-1.5 rounded-lg bg-surface-1/80 hover:bg-slate-800 border border-strong/80 text-secondary hover:text-white transition-all"
            title={t.aiAdvisor.startNewChat || 'Start New Chat'}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {messages.length > 0 && (
            <button
              onClick={() => setShowClearConfirm(true)}
              className="p-1.5 rounded-lg bg-surface-1/80 hover:bg-red-950/50 border border-strong/80 hover:border-red-800/60 text-secondary hover:text-danger transition-all"
              title={t.aiAdvisor.clearConversation || 'Clear Conversation'}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          {onToggleWide && (
            <button
              onClick={onToggleWide}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-1/80 hover:bg-slate-800 border border-strong/80 text-secondary hover:text-white text-xs font-semibold transition-all shadow-sm"
              title={isWide ? (t.aiAdvisor.collapseChat || 'Collapse Chat') : (t.aiAdvisor.expandChat || 'Expand Chat')}
              aria-label={isWide ? 'Collapse chat view' : 'Expand chat view'}
            >
              {isWide ? <Minimize2 className="w-3.5 h-3.5 text-accent" /> : <Maximize2 className="w-3.5 h-3.5 text-accent" />}
              <span className="hidden sm:inline">{isWide ? (t.aiAdvisor.collapseChat || 'Collapse') : (t.aiAdvisor.expandChat || 'Expand')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Inquiry Location Discrepancy Banner */}
      {inquiryLocation && inquiryLocation !== `${location.city}, ${location.country}` && (
        <div className="shrink-0 px-3 py-1.5 bg-amber-950/30 border-b border-amber-800/40 text-xs text-amber-200 flex items-center justify-between">
          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>
              Target Inquiry: <strong className="text-white">{inquiryLocation}</strong> (Applying 3D building geometry to {inquiryLocation} solar ephemeris)
            </span>
          </div>
          <button
            onClick={() => setInquiryLocation(null)}
            className="text-xs text-accent hover:text-white ml-2 underline shrink-0"
          >
            Reset
          </button>
        </div>
      )}

      {/* Clear Confirmation Modal Popover */}
      {showClearConfirm && (
        <div className="absolute top-14 right-3 z-30 p-3 bg-surface-1 border border-red-800/60 rounded-xl shadow-xl space-y-2 max-w-xs animate-in fade-in zoom-in-95">
          <p className="text-xs text-primary">{t.aiAdvisor.clearConfirm || 'Clear all messages in this conversation?'}</p>
          <div className="flex justify-end gap-2 pt-1">
            <button
              onClick={() => setShowClearConfirm(false)}
              className="px-2.5 py-1 rounded-md text-xs text-secondary hover:text-white bg-surface-2 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              onClick={handleClearConversation}
              className="px-2.5 py-1 rounded-md text-xs text-white bg-red-600 hover:bg-red-500 font-semibold"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* 2. CHAT HISTORY / WELCOME SCREEN */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 space-y-4"
      >
        {/* WELCOME SCREEN (When no messages exist) */}
        {messages.length === 0 && (
          <div className="py-4 space-y-5 animate-in fade-in duration-300 max-w-2xl mx-auto">
            {/* Assistant Welcome Banner */}
            <div data-tour="advisor-recommendations" className="p-4 sm:p-5 rounded-xl bg-surface-1 border border-default space-y-3 shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-accent">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                    <span>{t.aiAdvisor.welcomeTitle || 'Your AI Solar Engineering Assistant'}</span>
                  </h3>
                  <p className="text-xs text-secondary mt-0.5">
                    {t.aiAdvisor.welcomeDesc || 'Ask questions about rooftop solar potential, panel optimization, shading, energy generation and financial performance.'}
                  </p>
                </div>
              </div>

              {/* Active Simulation Context Card */}
              <div className="p-2.5 rounded-lg bg-bg border border-default flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-success" />
                  <span className="text-secondary">
                    {t.aiAdvisor.groundedNotice || 'Grounded in RoofRay 3D Raycasting & verified engineering knowledge'}
                  </span>
                </div>
                <span className="text-xs font-mono text-accent bg-amber-500/10 px-2 py-0.5 rounded">
                  {t.aiAdvisor.singleSourceOfTruth || 'Single Source of Truth'}
                </span>
              </div>
            </div>

            {/* Context-Aware Suggested Prompts Grid */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                  {(t.aiAdvisor.locationQuestions || 'Location-Specific Questions ({city})').replace('{city}', location.city)}
                </span>
                <span className="text-xs text-accent font-mono">
                  {location.country}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {suggestedPrompts.map((sp) => {
                  const Icon = sp.icon;
                  return (
                    <button
                      key={sp.id}
                      onClick={() => handleSendMessage(sp.text)}
                      className="p-3 rounded-xl bg-surface-1 hover:bg-slate-800/80 border border-default hover:border-strong text-left transition-all group flex items-start gap-2.5 shadow-sm"
                    >
                      <div className={`p-1.5 rounded-lg bg-surface-1 border border-default ${sp.color} shrink-0`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs text-primary group-hover:text-white leading-snug font-medium">
                        {sp.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* CONVERSATION MESSAGE LIST */}
        {messages.map((msg) => {
          const isUser = msg.role === 'user';

          if (isUser) {
            return (
              <div key={msg.id} className="flex justify-end items-end gap-2 group">
                <div className="max-w-[85%] sm:max-w-[78%] p-3.5 rounded-xl rounded-tr-sm bg-[#141f36] border border-sky-500/30 text-white shadow-sm space-y-1">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap font-sans text-primary">
                    {msg.text}
                  </p>
                  <div className="text-xs text-secondary text-right font-mono">
                    {msg.timestamp}
                  </div>
                </div>
                <div className="w-7 h-7 rounded-lg bg-surface-2 border border-strong flex items-center justify-center text-primary shrink-0">
                  <User className="w-3.5 h-3.5" />
                </div>
              </div>
            );
          }

          // Assistant Bubble
          const data = msg.data;
          const recsOpen = expandedSections[`${msg.id}-recs`] ?? true;
          const advOpen = expandedSections[`${msg.id}-adv`] ?? false;
          const finOpen = expandedSections[`${msg.id}-fin`] ?? false;
          const nextOpen = expandedSections[`${msg.id}-next`] ?? false;
          const sourcesOpen = expandedSections[`${msg.id}-sources`] ?? false;

          return (
            <div key={msg.id} className="flex justify-start items-start gap-2.5 group">
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-accent shrink-0 mt-0.5">
                <Bot className="w-3.5 h-3.5" />
              </div>

              <div className="max-w-[92%] sm:max-w-[88%] space-y-3">
                {/* Assistant Message Container */}
                <div className="p-4 rounded-xl rounded-tl-sm bg-surface-1 border border-strong/80 text-primary shadow-md space-y-3">
                  {/* Assistant Header Row */}
                  <div className="flex items-center justify-between text-xs pb-1.5 border-b border-default">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white flex items-center gap-1.5 text-xs">
                        <span>RoofRay Advisor</span>
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded bg-surface-1 text-secondary border border-default font-mono font-medium">
                        Solar AI
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-secondary">
                      <span className="text-xs font-mono mr-1">{msg.timestamp}</span>
                      <button
                        onClick={() => handleCopyMessage(msg.id, msg.text)}
                        className="p-1.5 rounded-lg hover:bg-slate-800 hover:text-white transition-colors"
                        title="Copy Response"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3.5 h-3.5 text-success" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {msg.userPromptOriginal && (
                        <button
                          onClick={() => handleRetryLast(msg.userPromptOriginal)}
                          className="p-1.5 rounded-lg hover:bg-slate-800 hover:text-info transition-colors"
                          title="Retry Inquiry"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Primary Narrative Summary */}
                  <div className="text-sm sm:text-sm text-primary leading-relaxed font-sans space-y-2.5">
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>

                  {/* Unconfigured Gemini Notice */}
                  {data && !data.configured && (
                    <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-800/50 space-y-2 text-xs">
                      <div className="flex items-center gap-1.5 text-accent font-bold">
                        <Key className="w-4 h-4 text-accent" />
                        <span>{t.aiAdvisor.keySetupRequired}</span>
                      </div>
                      <p className="text-xs text-amber-200/90 leading-relaxed">
                        {t.aiAdvisor.keySetupDesc}
                      </p>
                      <div className="p-2.5 rounded-lg bg-bg/80 font-mono text-xs text-secondary space-y-1">
                        <div>1. Get free key: <a href="https://aistudio.google.com" target="_blank" rel="noopener noreferrer" className="text-info underline">aistudio.google.com</a></div>
                        <div>2. In .env: <code className="text-accent">GEMINI_API_KEY=your_key</code></div>
                        <div>3. Restart RoofRay</div>
                      </div>
                    </div>
                  )}

                  {/* Collapsible Deep-Dive Sections */}
                  {data && data.configured && (
                    <div className="space-y-2.5 pt-1.5 border-t border-default/80">
                      {/* 1. Engineering Recommendations */}
                      {data.recommendations && data.recommendations.length > 0 && (
                        <div className="rounded-xl border border-default bg-bg/60 overflow-hidden">
                          <button
                            onClick={() => toggleSection(`${msg.id}-recs`)}
                            className="w-full p-3 flex items-center justify-between text-xs font-bold text-accent hover:bg-surface-1/60 transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-accent" />
                              <span>{t.aiAdvisor.engineeringRecommendations || 'Engineering Recommendations'}</span>
                              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-accent font-mono">
                                {data.recommendations.length}
                              </span>
                            </div>
                            {recsOpen ? <ChevronUp className="w-4 h-4 text-secondary" /> : <ChevronDown className="w-4 h-4 text-secondary" />}
                          </button>
                          {recsOpen && (
                            <div className="p-3.5 pt-0 border-t border-default/50 space-y-2">
                              {data.recommendations.map((rec, i) => (
                                <div key={i} className="flex items-start gap-2 text-xs sm:text-sm text-primary">
                                  <span className="text-accent mt-0.5 font-bold shrink-0">▸</span>
                                  <span className="leading-relaxed">{rec}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* 2. Key Advantages & Operational Risks */}
                      {((data.advantages && data.advantages.length > 0) || (data.risks && data.risks.length > 0)) && (
                        <div className="rounded-xl border border-default bg-bg/60 overflow-hidden">
                          <button
                            onClick={() => toggleSection(`${msg.id}-adv`)}
                            className="w-full p-3 flex items-center justify-between text-xs font-bold text-success hover:bg-surface-1/60 transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <ShieldCheck className="w-4 h-4 text-success" />
                              <span>{t.aiAdvisor.advantagesRisksTitle || 'Key Advantages & Risk Analysis'}</span>
                            </div>
                            {advOpen ? <ChevronUp className="w-4 h-4 text-secondary" /> : <ChevronDown className="w-4 h-4 text-secondary" />}
                          </button>
                          {advOpen && (
                            <div className="p-3.5 pt-0 border-t border-default/50 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {/* Advantages */}
                              <div className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-800/30 space-y-1.5">
                                <span className="text-xs font-bold text-success flex items-center gap-1 uppercase tracking-wider">
                                  <span>{t.aiAdvisor.advantagesTitle || 'Advantages'}</span>
                                </span>
                                <div className="space-y-1.5">
                                  {data.advantages?.map((adv, i) => (
                                    <div key={i} className="flex items-start gap-2 text-xs text-primary">
                                      <Check className="w-3.5 h-3.5 text-success shrink-0 mt-0.5" />
                                      <span className="leading-relaxed">{adv}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Risks */}
                              <div className="p-3 rounded-lg bg-amber-950/20 border border-amber-800/30 space-y-1.5">
                                <span className="text-xs font-bold text-accent flex items-center gap-1 uppercase tracking-wider">
                                  <AlertTriangle className="w-3.5 h-3.5 text-accent" />
                                  <span>{t.aiAdvisor.risksTitle || 'Risks & Limitations'}</span>
                                </span>
                                <div className="space-y-1.5">
                                  {data.risks?.map((risk, i) => (
                                    <div key={i} className="flex items-start gap-2 text-xs text-primary">
                                      <span className="text-accent shrink-0 font-bold">!</span>
                                      <span className="leading-relaxed">{risk}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* 3. Financial Performance & Payback Metrics */}
                      <div className="rounded-xl border border-default bg-bg/60 overflow-hidden">
                        <button
                          onClick={() => toggleSection(`${msg.id}-fin`)}
                          className="w-full p-3 flex items-center justify-between text-xs font-bold text-info hover:bg-surface-1/60 transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-info" />
                            <span>{t.aiAdvisor.financialPerformanceTitle || 'Financial Performance & Economic Transparency'}</span>
                          </div>
                          {finOpen ? <ChevronUp className="w-4 h-4 text-secondary" /> : <ChevronDown className="w-4 h-4 text-secondary" />}
                        </button>
                        {finOpen && (
                          <div className="p-3.5 pt-0 border-t border-default/50 space-y-3">
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                              <div className="p-2.5 rounded-lg bg-surface-1/70 border border-default">
                                <span className="text-xs text-secondary block font-medium">{t.aiAdvisor.totalCapitalCost || 'Total Capital Cost'}</span>
                                <span className="text-sm font-mono font-bold text-white mt-0.5 block">{currencySymbol}{financial.totalSystemCost.toLocaleString()}</span>
                              </div>
                              <div className="p-2.5 rounded-lg bg-surface-1/70 border border-default">
                                <span className="text-xs text-secondary block font-medium">{t.aiAdvisor.annualBillSavings || 'Annual Bill Savings'}</span>
                                <span className="text-sm font-mono font-bold text-success mt-0.5 block">{currencySymbol}{(financial.annualSavings ?? financial.annualSavingsUSD ?? 0).toLocaleString()}/yr</span>
                              </div>
                              <div className="p-2.5 rounded-lg bg-surface-1/70 border border-default">
                                <span className="text-xs text-secondary block font-medium">{t.aiAdvisor.estimatedPayback || 'Estimated Payback'}</span>
                                <span className="text-sm font-mono font-bold text-accent mt-0.5 block">{financial.paybackYears !== null ? `${financial.paybackYears} years` : 'N/A'}</span>
                              </div>
                              <div className="p-2.5 rounded-lg bg-surface-1/70 border border-default">
                                <span className="text-xs text-secondary block font-medium">{t.aiAdvisor.twentyYearNetBenefit || '20-Year Net Benefit'}</span>
                                <span className="text-sm font-mono font-bold text-info mt-0.5 block">{currencySymbol}{(financial.twentyYearNetSavings ?? financial.twentyYearNetSavingsUSD ?? 0).toLocaleString()}</span>
                              </div>
                              <div className="p-2.5 rounded-lg bg-surface-1/70 border border-default">
                                <span className="text-xs text-secondary block font-medium">{t.aiAdvisor.projectRoi || 'Project ROI'}</span>
                                <span className="text-sm font-mono font-bold text-info mt-0.5 block">{financial.roiPercent}%</span>
                              </div>
                              <div className="p-2.5 rounded-lg bg-surface-1/70 border border-default">
                                <span className="text-xs text-secondary block font-medium">{t.aiAdvisor.annualEnergyCoverage || 'Annual Energy Coverage'}</span>
                                <span className="text-sm font-mono font-bold text-primary mt-0.5 block">{energy.solarCoveragePercent}%</span>
                              </div>
                            </div>

                            {/* Financial Disclosure & Transparency Note */}
                            <div className="p-2.5 rounded-lg bg-bg/80 border border-default/80 text-xs text-secondary leading-relaxed space-y-1">
                              <span className="font-bold text-secondary block text-xs uppercase tracking-wider">
                                {t.aiAdvisor.financialDisclosure || 'Financial Transparency & Simulation Disclosure'}:
                              </span>
                              <p>
                                {t.aiAdvisor.financialDisclosureText || 'Annual bill savings and payback reflect annualized net-metering offset under the applied flat tariff. Actual bill savings depend on utility rate structures, time-of-use tariffs, and interval load profiles.'} Applied Tariff: <strong className="text-primary font-mono">{currencySymbol}{financial.tariffPerKWh ?? 'N/A'}/kWh</strong>.
                              </p>
                              <p className="text-xs text-muted">
                                Note: This simulation models annualized geometric energy offset (annual generation / consumption). Real-world sub-hourly self-consumption requires interval smart-meter load monitoring.
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 4. Actionable Next Steps & Engineering Assumptions */}
                      {((data.next_steps && data.next_steps.length > 0) || (data.assumptions && data.assumptions.length > 0)) && (
                        <div className="rounded-xl border border-default bg-bg/60 overflow-hidden">
                          <button
                            onClick={() => toggleSection(`${msg.id}-next`)}
                            className="w-full p-3 flex items-center justify-between text-xs font-bold text-info hover:bg-surface-1/60 transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <ArrowRightCircle className="w-4 h-4 text-info" />
                              <span>Project Next Steps & Engineering Assumptions</span>
                            </div>
                            {nextOpen ? <ChevronUp className="w-4 h-4 text-secondary" /> : <ChevronDown className="w-4 h-4 text-secondary" />}
                          </button>
                          {nextOpen && (
                            <div className="p-3.5 pt-0 border-t border-default/50 space-y-2.5">
                              {data.next_steps && data.next_steps.length > 0 && (
                                <div className="space-y-1.5">
                                  <span className="text-xs font-bold text-secondary uppercase tracking-wider block">Recommended Next Steps:</span>
                                  {data.next_steps.map((ns, i) => (
                                    <div key={i} className="flex items-start gap-2 text-xs text-primary">
                                      <span className="text-info font-bold">{i + 1}.</span>
                                      <span className="leading-relaxed">{ns}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                              {data.assumptions && data.assumptions.length > 0 && (
                                <div className="space-y-1.5 pt-2 border-t border-default/50">
                                  <span className="text-xs font-bold text-secondary uppercase tracking-wider block">Physical Assumptions:</span>
                                  {data.assumptions.map((as, i) => (
                                    <div key={i} className="flex items-start gap-2 text-xs text-secondary">
                                      <span className="text-muted">•</span>
                                      <span className="leading-relaxed">{as}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* 5. Verified Citations & Regulatory Grounding */}
                      {data.sources && data.sources.length > 0 && (
                        <div className="rounded-xl border border-default bg-bg/60 overflow-hidden">
                          <button
                            onClick={() => toggleSection(`${msg.id}-sources`)}
                            className="w-full p-3 flex items-center justify-between text-xs font-bold text-info hover:bg-surface-1/60 transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <Info className="w-4 h-4 text-info" />
                              <span>{t.aiAdvisor.citationsGrounding || 'Technical Citations Grounding'}</span>
                              <span className="text-xs px-2 py-0.5 rounded-full bg-sky-500/20 text-info font-mono">
                                {data.sources.length} sources
                              </span>
                            </div>
                            {sourcesOpen ? <ChevronUp className="w-4 h-4 text-secondary" /> : <ChevronDown className="w-4 h-4 text-secondary" />}
                          </button>
                          {sourcesOpen && (
                            <div className="p-3.5 pt-0 border-t border-default/50 space-y-2.5">
                              {data.sources.map((src, i) => (
                                <div
                                  key={i}
                                  className="p-2.5 rounded-lg bg-surface-1/70 border border-default/60 space-y-1.5"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="text-xs font-semibold text-primary">
                                      {src.title}
                                      {src.authorOrg && (
                                        <span className="text-secondary font-normal ml-1">
                                          ({src.authorOrg})
                                        </span>
                                      )}
                                    </div>
                                    {src.url && (
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                          onClick={() => handleCopyCitation(src.url!)}
                                          className="p-1 rounded text-secondary hover:text-white"
                                          title="Copy source link"
                                        >
                                          {copiedUrl === src.url ? (
                                            <Check className="w-3 h-3 text-success" />
                                          ) : (
                                            <Copy className="w-3 h-3" />
                                          )}
                                        </button>
                                        <a
                                          href={src.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-info hover:text-info flex items-center gap-1 text-xs font-medium"
                                        >
                                          <span>Doc</span>
                                          <ExternalLink className="w-3 h-3" />
                                        </a>
                                      </div>
                                    )}
                                  </div>
                                  <div className="text-xs text-secondary font-sans leading-relaxed">
                                    {src.relevance}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Error Retry Message */}
                  {msg.isError && (
                    <div className="p-3 rounded-xl bg-red-950/40 border border-red-800/60 text-xs text-red-200 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-danger shrink-0" />
                        <span>{msg.text}</span>
                      </div>
                      {msg.userPromptOriginal && (
                        <button
                          onClick={() => handleRetryLast(msg.userPromptOriginal)}
                          className="px-2.5 py-1 rounded bg-red-800/50 hover:bg-red-700/60 text-xs font-bold text-white shrink-0"
                        >
                          Retry
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* 3. THINKING / LOADING INDICATOR */}
        {loading && (
          <div className="flex justify-start items-start gap-2.5 animate-in fade-in duration-200">
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-accent shrink-0">
              <Bot className="w-3.5 h-3.5 animate-spin" />
            </div>
            <div className="p-3.5 rounded-xl rounded-tl-sm bg-surface-1 border border-strong/80 text-primary shadow-sm space-y-1 max-w-sm">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-accent">
                  {t.aiAdvisor.analyzing || 'Analyzing your solar data...'}
                </span>
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
              <p className="text-xs text-secondary leading-relaxed">
                Evaluating 3D raycasting, shading exposure & verified regulatory guidelines.
              </p>
            </div>
          </div>
        )}

        {/* Scroll anchor */}
        <div ref={messagesEndRef} />
      </div>

      {/* Floating Scroll to Bottom Button */}
      {userScrolledUp && (
        <button
          onClick={() => scrollToBottom(true)}
          className="absolute right-4 bottom-20 z-20 px-3 py-1.5 rounded-full bg-surface-2 hover:bg-slate-700 border border-slate-600 text-white text-xs font-semibold shadow-lg flex items-center gap-1.5 transition-all"
        >
          <span>↓</span>
          <span>{t.aiAdvisor.scrollToBottom || 'New message'}</span>
        </button>
      )}

      {/* 4. FIXED MESSAGE COMPOSER AT BOTTOM */}
      <div data-tour="advisor-chat" className="shrink-0 p-3 bg-bg border-t border-default space-y-2 z-10">
        {/* Error notification banner */}
        {errorMsg && (
          <div className="p-2 rounded-xl bg-red-950/40 border border-red-800/60 text-xs text-red-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 truncate">
              <AlertCircle className="w-3.5 h-3.5 text-danger shrink-0" />
              <span className="truncate">{errorMsg}</span>
            </div>
            <button
              onClick={() => setErrorMsg(null)}
              className="text-xs text-danger hover:text-white underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Quick Follow-up Chips (When conversation is active) */}
        {messages.length > 0 && !loading && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-none">
            {followUpChips.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(chip)}
                className="px-2.5 py-1 rounded-full bg-surface-1 hover:bg-slate-800 border border-default hover:border-strong text-secondary hover:text-white whitespace-nowrap transition-all shrink-0 font-medium"
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {/* Composer Input Box */}
        <div className="relative flex items-end gap-2 bg-surface-1/90 border border-default rounded-xl p-1.5 focus-within:border-amber-400/80 focus-within:ring-1 focus-within:ring-amber-400/20 transition-all">
          <textarea
            ref={textareaRef}
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t.aiAdvisor.chatInputPlaceholder || 'Ask anything about your solar project (Enter to send, Shift+Enter for newline)...'}
            className="flex-1 bg-transparent p-1.5 text-xs sm:text-sm text-primary placeholder-slate-500 focus:outline-none resize-none font-sans max-h-24 leading-relaxed"
            disabled={loading}
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={!input.trim() || loading}
            className="p-2 rounded-lg bg-accent hover:bg-amber-300 text-slate-950 font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm shrink-0 mb-0.5 active:scale-95"
            title="Send to AI Solar Advisor (Enter)"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
            ) : (
              <Send className="w-4 h-4 fill-slate-950" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

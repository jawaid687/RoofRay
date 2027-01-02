import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useTourStore } from '../../tour/tourStore';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { PANEL_TYPES } from '../../data/panelTypes';
import { localizeAdvisorError, localizeBuildingName } from '../../i18n/localize';
import { getRoofAreaM2, getRoofPlanes } from '../../simulation/roofShape';
import {
  Sparkles,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Info,
  ExternalLink,
  ShieldCheck,
  FileText,
  Key,
  RotateCcw,
  SquarePen,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  TrendingUp,
  ArrowRightCircle,
  ArrowDown,
  MapPin,
  Bot,
  type LucideIcon,
} from 'lucide-react';
import { SolarAdvisorRequest, SolarAdvisorResponse, ConversationMessageContext } from '../../server/advisorService';

/** A refused Solar Buddy request: the HTTP status and the server's error code, if it sent one. */
class AdvisorHttpError extends Error {
  constructor(readonly status: number, readonly code?: string) {
    super(`Solar Buddy request failed (HTTP ${status}${code ? `, ${code}` : ''})`);
  }
}

export interface AiAdvisorPanelProps {
  onOpenReportModal?: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  data?: SolarAdvisorResponse;
  isError?: boolean;
  userPromptOriginal?: string;
}

let chatHeldForTour: ChatMessage[] | null = null;

const ICON_BUTTON = 'h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg text-secondary hover:text-primary hover:bg-surface-2 transition-colors';

function Section({ icon: Icon, label, count, open, onToggle, children }: {
  icon: LucideIcon;
  label: string;
  count?: number;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div>
      <button type="button" onClick={onToggle} aria-expanded={open} className="w-full min-h-[2.75rem] px-3 py-2.5 flex items-center gap-2.5 text-left text-xs font-semibold text-primary hover:bg-surface-2/60 transition-colors">
        <Icon className="w-4 h-4 shrink-0 text-secondary" />
        <span className="flex-1 min-w-0">{label}</span>
        {count !== undefined && <span className="text-secondary font-normal tabular-nums">{count}</span>}
        <ChevronDown className={`w-4 h-4 shrink-0 text-secondary transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-3 pb-3 pt-0.5">{children}</div>}
    </div>
  );
}

function Bullets({ items, marker = '•' }: { items: string[]; marker?: string }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2 text-[13px] leading-relaxed text-primary">
          <span aria-hidden="true" className="shrink-0 text-muted tabular-nums">{marker === '#' ? `${i + 1}.` : marker}</span>
          <span className="min-w-0 break-words">{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function AiAdvisorPanel({ onOpenReportModal }: AiAdvisorPanelProps) {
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
  const [messages, setMessages] = useState<ChatMessage[]>(() => chatHeldForTour ?? []);
  // The product tour switches tabs, which unmounts this panel: the conversation must survive that.
  const latestMessages = useRef(messages);
  latestMessages.current = messages;
  useEffect(() => {
    chatHeldForTour = null;
    return () => {
      if (useTourStore.getState().tour) chatHeldForTour = latestMessages.current;
    };
  }, []);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [userScrolledUp, setUserScrolledUp] = useState(false);
  const [inquiryLocation, setInquiryLocation] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const latestRef = useRef<HTMLDivElement>(null);

  // Starter questions, with the grid-rule question matched to the building's country
  const suggestedPrompts = useMemo(() => {
    const place = `${location.country || ''} ${location.city || ''}`.toLowerCase();
    const rules = /bangladesh|dhaka|chattogram|sylhet|rajshahi|khulna|barishal|rangpur|mymensingh/.test(place)
      ? t.aiAdvisor.suggestedBdNetMetering
      : /usa|united states|san francisco|phoenix|new york|california/.test(place)
      ? t.aiAdvisor.suggestedUsRegs
      : /australia|sydney|melbourne|brisbane/.test(place)
      ? t.aiAdvisor.suggestedAuRegs
      : /\buk\b|united kingdom|london|manchester/.test(place)
      ? t.aiAdvisor.suggestedUkRegs
      : t.aiAdvisor.suggestedNetMetering;
    return [t.aiAdvisor.suggestedViability, t.aiAdvisor.suggestedPlacement, t.aiAdvisor.suggestedShading, rules];
  }, [location.country, location.city, t]);

  const followUps = useMemo(() => {
    const country = (location.country || '').toLowerCase();
    const a = t.aiAdvisor;
    if (country.includes('bangladesh')) return [a.followUpBd1, a.followUpBd2, a.followUpBd3];
    if (country.includes('usa') || country.includes('united states')) return [a.followUpUs1, a.followUpUs2, a.followUpUs3];
    return [a.followUpGeneral1, a.followUpGeneral2, a.followUpGeneral3];
  }, [location.country, t]);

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

  // Scroll tracking to avoid disturbing user reading history
  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    const isUp = scrollHeight - scrollTop - clientHeight > 120;
    setUserScrolledUp(isUp);
  };

  const scrollToBottom = () => {
    const el = scrollRef.current;
    el?.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    setUserScrolledUp(false);
  };

  // A new answer is read from its top; a new question or the spinner stays at the bottom.
  // With no messages the welcome screen stays put.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || messages.length === 0 || userScrolledUp) return;
    const last = messages[messages.length - 1];
    const answerTop = !loading && last.role === 'assistant' && latestRef.current ? latestRef.current.offsetTop - 12 : null;
    el.scrollTo({ top: answerTop ?? el.scrollHeight, behavior: 'smooth' });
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
    setInput('');
    setUserScrolledUp(false);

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
        roofOrientation: getRoofPlanes(building).map((p) => `${Math.round(p.tiltDeg)}° slope facing ${Math.round(p.azimuthDeg)}°`).join(', ') || 'horizontal flat (0° tilt)',
        roofAzimuthDeg: location.northOffsetDeg || 0,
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
            unshadedAreaM2: Math.round(getRoofAreaM2(building) * liveShading.litRatio * 10) / 10,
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
        tariffModel: financial.tariffModel,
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
        throw new AdvisorHttpError(res.status, errorJson?.error);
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
      // The server's own messages are English: show ours, in the active language.
      const msg = err instanceof AdvisorHttpError
        ? localizeAdvisorError(err.code, err.status, t)
        : err instanceof TypeError
          ? localizeAdvisorError(undefined, undefined, t)
          : localizeAdvisorError('CLIENT_ERROR', 0, t);
      const errorMessageId = `assistant-err-${Date.now()}`;
      const errorMessage: ChatMessage = {
        id: errorMessageId,
        role: 'assistant',
        text: msg,
        isError: true,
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
        <div className="space-y-2 max-w-xs">
          <Bot className="w-8 h-8 text-muted mx-auto" />
          <h4 className="text-sm font-bold text-primary">{t.aiAdvisor.selectBuildingPrompt}</h4>
          <p className="text-xs text-secondary leading-relaxed">{t.aiAdvisor.selectBuildingDesc}</p>
        </div>
      </div>
    );
  }

  const place = `${location.city}, ${location.country}`;
  const stats = [
    { label: t.aiAdvisor.statSystem, value: `${energy.installedCapacityKW} kW` },
    { label: t.aiAdvisor.statSun, value: exposureScore !== null ? `${exposureScore}%` : '—' },
    { label: t.aiAdvisor.statCost, value: formattedCapex },
    { label: t.aiAdvisor.statCoverage, value: `${energy.solarCoveragePercent}%` },
  ];
  const annualSavings = financial.annualSavings ?? financial.annualSavingsUSD ?? 0;
  const twentyYear = financial.twentyYearNetSavings ?? financial.twentyYearNetSavingsUSD ?? 0;

  return (
    <div className="h-full min-h-0 flex flex-col bg-bg text-primary overflow-hidden relative font-sans">
      {/* 1. Header: which roof the answers are about */}
      <div className="shrink-0 px-3 py-2 bg-surface-1 border-b border-default">
        <div className="flex items-start gap-2">
          <div data-tour="advisor-context" className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-primary truncate">{localizeBuildingName(building, t)}</h3>
            <p className="text-xs text-secondary truncate">
              {place} · {energy.panelCount} {t.aiAdvisor.panels}
            </p>
          </div>
          {onOpenReportModal && (
            <button
              type="button"
              data-tour="advisor-report"
              onClick={onOpenReportModal}
              className="h-8 shrink-0 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-default text-xs font-semibold text-primary hover:bg-surface-2 transition-colors"
              title={t.aiAdvisor.openReportTitle}
              aria-label={t.aiAdvisor.openReportTitle}
            >
              <FileText className="w-3.5 h-3.5 text-secondary" />
              <span className="max-sm:hidden">{t.aiAdvisor.fullReport}</span>
            </button>
          )}
          {messages.length > 0 && (
            <button type="button" onClick={() => setShowClearConfirm(true)} className={ICON_BUTTON} title={t.aiAdvisor.startNewChat} aria-label={t.aiAdvisor.startNewChat}>
              <SquarePen className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {showClearConfirm && (
        <div role="alert" className="shrink-0 px-3 py-2 bg-surface-2 border-b border-default flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-primary">{t.aiAdvisor.clearConfirm}</p>
          <div className="flex gap-2 ml-auto">
            <button type="button" onClick={() => setShowClearConfirm(false)} className="h-8 px-3 rounded-lg border border-default bg-surface-1 text-xs font-semibold text-primary">
              {t.aiAdvisor.cancel}
            </button>
            <button type="button" onClick={handleClearConversation} className="h-8 px-3 rounded-lg bg-action hover:bg-action-hover text-onaction text-xs font-semibold">
              {t.aiAdvisor.newChat}
            </button>
          </div>
        </div>
      )}

      {inquiryLocation && inquiryLocation !== place && (
        <div className="shrink-0 px-3 py-2 bg-warning/10 border-b border-warning/40 text-xs text-primary flex items-start gap-2">
          <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-warning" />
          <p className="flex-1 min-w-0 leading-relaxed">
            {t.aiAdvisor.otherPlace.replace('{asked}', inquiryLocation).replace('{current}', place)}
          </p>
          <button type="button" onClick={() => setInquiryLocation(null)} className="shrink-0 font-semibold underline">
            {t.aiAdvisor.dismiss}
          </button>
        </div>
      )}

      {/* 2. Conversation */}
      <div className="flex-1 min-h-0 relative">
        <div ref={scrollRef} onScroll={handleScroll} className="absolute inset-0 overflow-y-auto overflow-x-hidden px-3 py-3 space-y-4">
          <dl className="grid grid-cols-4 gap-2 rounded-xl border border-default bg-surface-1 px-3 py-2">
            {stats.map((stat) => (
              <div key={stat.label} className="min-w-0">
                <dt className="text-[11px] leading-4 text-secondary truncate">{stat.label}</dt>
                <dd className="text-[13px] font-bold text-primary tabular-nums truncate">{stat.value}</dd>
              </div>
            ))}
          </dl>
          {messages.length === 0 && (
            <div className="space-y-5 animate-fade-in">
              <div data-tour="advisor-recommendations" className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 shrink-0 rounded-full bg-accent/10 text-accent inline-flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <h4 className="text-lg font-bold leading-snug text-primary text-balance">{t.aiAdvisor.welcomeTitle}</h4>
                </div>
                <p className="text-sm leading-relaxed text-secondary">{t.aiAdvisor.welcomeDesc}</p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-secondary">{t.aiAdvisor.locationQuestions}</p>
                <div className="rounded-xl border border-default bg-surface-1 divide-y divide-default overflow-hidden">
                  {suggestedPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSendMessage(prompt)}
                      className="w-full min-h-[2.75rem] px-3 py-2.5 flex items-center gap-2 text-left text-[13px] leading-snug text-primary hover:bg-surface-2 transition-colors group"
                    >
                      <span className="flex-1 min-w-0">{prompt}</span>
                      <ChevronRight className="w-4 h-4 shrink-0 text-muted group-hover:text-primary" />
                    </button>
                  ))}
                </div>
              </div>

              <p className="flex items-start gap-2 text-xs leading-relaxed text-secondary">
                <ShieldCheck className="w-3.5 h-3.5 mt-0.5 shrink-0 text-success" />
                <span>{t.aiAdvisor.groundedNotice}</span>
              </p>
            </div>
          )}

          {messages.map((msg, index) => {
            const ref = index === messages.length - 1 ? latestRef : undefined;

            if (msg.role === 'user') {
              return (
                <div key={msg.id} ref={ref} className="flex flex-col items-end gap-1">
                  <p className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-br-sm bg-surface-2 text-sm leading-relaxed whitespace-pre-wrap break-words text-primary">
                    {msg.text}
                  </p>
                  <span className="text-[11px] text-muted tabular-nums">{msg.timestamp}</span>
                </div>
              );
            }

            if (msg.isError) {
              return (
                <div key={msg.id} ref={ref} className="rounded-xl border border-danger/40 bg-danger/10 p-3 flex items-start gap-2 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 text-danger" />
                  <span className="flex-1 min-w-0 leading-relaxed break-words text-primary">{msg.text}</span>
                  {msg.userPromptOriginal && (
                    <button type="button" onClick={() => handleRetryLast(msg.userPromptOriginal)} className="shrink-0 font-bold text-primary underline">
                      {t.aiAdvisor.retry}
                    </button>
                  )}
                </div>
              );
            }

            const data = msg.data;
            const isOpen = (key: string, initial = false) => expandedSections[`${msg.id}-${key}`] ?? initial;
            const toggle = (key: string, initial = false) =>
              setExpandedSections((prev) => ({ ...prev, [`${msg.id}-${key}`]: !(prev[`${msg.id}-${key}`] ?? initial) }));

            return (
              <div key={msg.id} ref={ref} className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 shrink-0 rounded-full bg-accent/10 text-accent inline-flex items-center justify-center">
                    <Sparkles className="w-3 h-3" />
                  </span>
                  <span className="text-xs font-bold text-primary truncate">{t.app.aiAdvisorTab}</span>
                  <span className="text-[11px] text-muted shrink-0">Solar AI · {msg.timestamp}</span>
                  <div className="ml-auto flex shrink-0">
                    <button type="button" onClick={() => handleCopyMessage(msg.id, msg.text)} className={ICON_BUTTON} title={t.aiAdvisor.copyResponse} aria-label={t.aiAdvisor.copyResponse}>
                      {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    {msg.userPromptOriginal && (
                      <button type="button" onClick={() => handleRetryLast(msg.userPromptOriginal)} className={ICON_BUTTON} title={t.aiAdvisor.retryInquiry} aria-label={t.aiAdvisor.retryInquiry}>
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm leading-relaxed whitespace-pre-wrap break-words text-primary">{msg.text}</p>

                {data && !data.configured && (
                  <div className="p-3 rounded-xl border border-warning/40 bg-warning/10 space-y-2 text-xs leading-relaxed">
                    <div className="flex items-center gap-1.5 font-bold text-primary">
                      <Key className="w-4 h-4 shrink-0 text-warning" />
                      <span>{t.aiAdvisor.keySetupRequired}</span>
                    </div>
                    <p className="text-secondary">{t.aiAdvisor.keySetupDesc}</p>
                    <ol className="list-decimal pl-4 space-y-1 text-primary break-words">
                      <li>
                        {t.aiAdvisor.keyStepGet}{' '}
                        <a href="https://aistudio.google.com" target="_blank" rel="noopener noreferrer" className="text-info underline">aistudio.google.com</a>
                      </li>
                      <li>{t.aiAdvisor.keyStepAdd} <code className="font-mono break-all">GEMINI_API_KEY=your_key</code></li>
                      <li>{t.aiAdvisor.keyStepRestart}</li>
                    </ol>
                  </div>
                )}

                {data && data.configured && (
                  <div className="rounded-xl border border-default bg-surface-1 divide-y divide-default overflow-hidden">
                    {data.recommendations?.length > 0 && (
                      <Section icon={CheckCircle2} label={t.aiAdvisor.engineeringRecommendations} count={data.recommendations.length} open={isOpen('recs', true)} onToggle={() => toggle('recs', true)}>
                        <Bullets items={data.recommendations} />
                      </Section>
                    )}

                    {(data.advantages?.length > 0 || data.risks?.length > 0) && (
                      <Section icon={ShieldCheck} label={t.aiAdvisor.advantagesRisksTitle} open={isOpen('adv')} onToggle={() => toggle('adv')}>
                        <div className="space-y-3">
                          {data.advantages?.length > 0 && (
                            <div className="space-y-1.5">
                              <p className="text-xs font-bold text-success">{t.aiAdvisor.advantagesTitle}</p>
                              <Bullets items={data.advantages} />
                            </div>
                          )}
                          {data.risks?.length > 0 && (
                            <div className="space-y-1.5">
                              <p className="text-xs font-bold text-warning">{t.aiAdvisor.risksTitle}</p>
                              <Bullets items={data.risks} />
                            </div>
                          )}
                        </div>
                      </Section>
                    )}

                    <Section icon={TrendingUp} label={t.aiAdvisor.financialPerformanceTitle} open={isOpen('fin')} onToggle={() => toggle('fin')}>
                      <dl className="divide-y divide-default">
                        {[
                          [t.aiAdvisor.totalCapitalCost, `${currencySymbol}${financial.totalSystemCost.toLocaleString()}`],
                          [t.aiAdvisor.annualBillSavings, `${currencySymbol}${annualSavings.toLocaleString()}`],
                          [t.aiAdvisor.estimatedPayback, financial.paybackYears !== null ? t.aiAdvisor.yearsValue.replace('{n}', String(financial.paybackYears)) : '—'],
                          [t.aiAdvisor.twentyYearNetBenefit, `${currencySymbol}${twentyYear.toLocaleString()}`],
                          [t.aiAdvisor.projectRoi, `${financial.roiPercent}%`],
                          [t.aiAdvisor.annualEnergyCoverage, `${energy.solarCoveragePercent}%`],
                          [t.aiAdvisor.appliedTariff, `${currencySymbol}${financial.tariffPerKWh ?? '—'}/kWh`],
                        ].map(([label, value]) => (
                          <div key={label} className="flex items-baseline justify-between gap-3 py-1.5 text-[13px]">
                            <dt className="min-w-0 text-secondary">{label}</dt>
                            <dd className="shrink-0 font-semibold text-primary tabular-nums">{value}</dd>
                          </div>
                        ))}
                      </dl>
                      <p className="mt-2 text-xs leading-relaxed text-secondary">{t.aiAdvisor.financialDisclosureText}</p>
                    </Section>

                    {(data.next_steps?.length > 0 || data.assumptions?.length > 0) && (
                      <Section icon={ArrowRightCircle} label={t.aiAdvisor.nextAndAssumptions} open={isOpen('next')} onToggle={() => toggle('next')}>
                        <div className="space-y-3">
                          {data.next_steps?.length > 0 && (
                            <div className="space-y-1.5">
                              <p className="text-xs font-bold text-secondary">{t.aiAdvisor.nextSteps}</p>
                              <Bullets items={data.next_steps} marker="#" />
                            </div>
                          )}
                          {data.assumptions?.length > 0 && (
                            <div className="space-y-1.5">
                              <p className="text-xs font-bold text-secondary">{t.aiAdvisor.assumptions}</p>
                              <Bullets items={data.assumptions} />
                            </div>
                          )}
                        </div>
                      </Section>
                    )}

                    {data.sources?.length > 0 && (
                      <Section icon={Info} label={t.aiAdvisor.citationsGrounding} count={data.sources.length} open={isOpen('sources')} onToggle={() => toggle('sources')}>
                        <ul className="divide-y divide-default">
                          {data.sources.map((src, i) => (
                            <li key={i} className="py-2 first:pt-0 space-y-1">
                              <p className="text-[13px] font-semibold leading-snug text-primary break-words">
                                {src.title}
                                {src.authorOrg && <span className="ml-1 font-normal text-secondary">({src.authorOrg})</span>}
                              </p>
                              <p className="text-xs leading-relaxed text-secondary break-words">{src.relevance}</p>
                              {src.url && (
                                <div className="flex items-center gap-1">
                                  <a href={src.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-info">
                                    <span>{t.aiAdvisor.openSource}</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                  <button type="button" onClick={() => handleCopyCitation(src.url!)} className={ICON_BUTTON} title={t.aiAdvisor.copySourceLink} aria-label={t.aiAdvisor.copySourceLink}>
                                    {copiedUrl === src.url ? <Check className="w-3 h-3 text-success" /> : <Copy className="w-3 h-3" />}
                                  </button>
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      </Section>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div role="status" className="flex items-center gap-2 text-xs text-secondary animate-fade-in">
              <Loader2 className="w-4 h-4 shrink-0 text-accent animate-spin motion-reduce:animate-none" />
              <span>{t.aiAdvisor.analyzing}</span>
            </div>
          )}

          {messages.length > 0 && !loading && (
            <div className="flex flex-wrap gap-2 pt-1">
              {followUps.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleSendMessage(chip)}
                  className="max-w-full min-h-[2rem] px-3 py-1.5 rounded-full border border-default bg-surface-1 text-left text-xs leading-snug text-secondary hover:text-primary hover:border-strong transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}
        </div>

        {userScrolledUp && messages.length > 0 && (
          <button
            type="button"
            onClick={scrollToBottom}
            className="absolute right-3 bottom-2 h-8 px-3 rounded-full bg-surface-1 border border-strong text-primary text-xs font-semibold shadow-lg inline-flex items-center gap-1.5"
          >
            <ArrowDown className="w-3.5 h-3.5" />
            <span>{t.aiAdvisor.scrollToBottom}</span>
          </button>
        )}
      </div>

      {/* 3. Composer */}
      <div data-tour="advisor-chat" className="shrink-0 px-3 py-2.5 bg-surface-1 border-t border-default">
        {/* Composer Input Box */}
        <div className="flex items-end gap-2 rounded-xl border border-control bg-bg p-1.5 focus-within:ring-2 focus-within:ring-accent/40">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t.aiAdvisor.chatInputPlaceholder}
            aria-label={t.aiAdvisor.chatInputPlaceholder}
            title={t.aiAdvisor.composerHint}
            className="flex-1 min-w-0 bg-transparent px-2 py-1 text-base sm:text-sm leading-relaxed text-primary placeholder:text-muted focus:outline-none resize-none max-h-28 [field-sizing:content]"
            disabled={loading}
          />
          <button
            type="button"
            onClick={() => handleSendMessage()}
            disabled={!input.trim() || loading}
            className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-lg bg-action hover:bg-action-hover text-onaction disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title={t.aiAdvisor.sendTitle}
            aria-label={t.aiAdvisor.sendTitle}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

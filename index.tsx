import React, { useState, useEffect, useRef } from 'react';
import {
  Phone,
  MessageSquare,
  Menu,
  X,
  ArrowRight,
  Sparkles,
  Building2,
  MapPin,
  FileText,
  ShieldCheck,
  Radio,
  Clock,
  ChevronRight,
  ChevronDown,
  Calculator,
} from 'lucide-react';
import { COMPANY_INFO } from '../data/constructionData';
import { TrademarkLogo } from './TrademarkLogo';

interface NavbarProps {
  onOpenLeadModal?: () => void;
  onOpenDossier?: () => void;
  onOpenStandards?: () => void;
  mobileMenuOpen?: boolean;
  onToggleMobileMenu?: () => void;
  onCloseMobileMenu?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenLeadModal,
  onOpenDossier,
  onOpenStandards,
  mobileMenuOpen: externalMobileMenuOpen,
  onToggleMobileMenu,
  onCloseMobileMenu,
}) => {
  const [internalMobileMenuOpen, setInternalMobileMenuOpen] = useState(false);
  const mobileMenuOpen =
    externalMobileMenuOpen !== undefined ? externalMobileMenuOpen : internalMobileMenuOpen;

  const [moreDropdownOpen, setMoreDropdownOpen] = useState(false);
  const moreDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreDropdownRef.current && !moreDropdownRef.current.contains(e.target as Node)) {
        setMoreDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleMobileMenu = () => {
    if (onToggleMobileMenu) {
      onToggleMobileMenu();
    } else {
      setInternalMobileMenuOpen(!internalMobileMenuOpen);
    }
  };

  const closeMobileMenu = () => {
    if (onCloseMobileMenu) {
      onCloseMobileMenu();
    } else {
      setInternalMobileMenuOpen(false);
    }
  };

  const [scrolled, setScrolled] = useState(false);
  const [visible, setVisible] = useState(true);

  const lastScrollY = useRef(0);
  const accumulatedDown = useRef(0);
  const accumulatedUp = useRef(0);

  // Lock body scrolling when mobile/tablet menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [mobileMenuOpen]);

  // Close mobile/tablet menu on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        closeMobileMenu();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  // Scroll listener for sticky header
  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentY = Math.max(0, window.scrollY);
          const delta = currentY - lastScrollY.current;

          // Scrolled compact state threshold
          if (currentY > 20) {
            setScrolled(true);
          } else {
            setScrolled(false);
          }

          // If mobile menu is open, never hide header
          if (mobileMenuOpen) {
            setVisible(true);
            lastScrollY.current = currentY;
            ticking = false;
            return;
          }

          // Scroll hide/reveal rules
          if (currentY <= 60) {
            setVisible(true);
            accumulatedDown.current = 0;
            accumulatedUp.current = 0;
          } else if (delta > 0) {
            accumulatedUp.current = 0;
            accumulatedDown.current += delta;

            if (accumulatedDown.current > 80 && currentY > 140) {
              setVisible(false);
            }
          } else if (delta < 0) {
            accumulatedDown.current = 0;
            accumulatedUp.current += Math.abs(delta);

            if (accumulatedUp.current > 15 || currentY < 150) {
              setVisible(true);
            }
          }

          lastScrollY.current = currentY;
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [mobileMenuOpen]);

  const scrollTo = (id: string) => {
    closeMobileMenu();
    setMoreDropdownOpen(false);
    setTimeout(() => {
      const element = document.querySelector(id);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }, 50);
  };

  return (
    <header
      id="main-top-navbar"
      style={{
        transition:
          'transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease, background-color 0.3s ease, box-shadow 0.3s ease',
        willChange: 'transform, opacity',
      }}
      className={`sticky top-0 z-50 transform pt-[env(safe-area-inset-top)] ${
        visible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : '-translate-y-full opacity-0 pointer-events-none'
      } ${
        scrolled
          ? 'bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] border-b border-slate-200/90'
          : 'bg-white/98 backdrop-blur-md shadow-[0_2px_15px_rgb(0,0,0,0.03)] border-b border-slate-100'
      }`}
    >
      {/* Top Architectural Accent Line */}
      <div
        className={`w-full h-[2.5px] bg-gradient-to-r from-transparent via-[#ea580c] via-orange-400 to-transparent transition-all duration-700 ${
          scrolled ? 'opacity-100 scale-x-100' : 'opacity-60 scale-x-95'
        }`}
      />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {/*
          Fixed, stable height on mobile phone screens (h-14 / 56px) prevents layout shifts.
          Expands smoothly to h-16 / h-20 on tablets and PC desktop.
        */}
        <div
          className={`flex items-center justify-between gap-2 sm:gap-3 xl:gap-4 transition-all duration-300 ${
            scrolled ? 'h-14 sm:h-16' : 'h-14 sm:h-20'
          }`}
        >
          {/* Official Trademark Logo & Heading - Left Anchor (shrink-0 with protected margin) */}
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              closeMobileMenu();
              setMoreDropdownOpen(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center group shrink-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ea580c] rounded-lg mr-2 sm:mr-3 xl:mr-6"
            aria-label="High Line Engineering Homepage"
          >
            {/* Mobile Viewport (< 640px): xs seal with single-line heading */}
            <div className="sm:hidden">
              <TrademarkLogo variant="light" size="xs" showHeading={true} />
            </div>

            {/* Tablet Viewport (640px - 1023px): sm seal */}
            <div className="hidden sm:block lg:hidden">
              <TrademarkLogo variant="light" size="sm" showHeading={true} />
            </div>

            {/* PC Desktop Viewport (>= 1024px): dynamic sm/md seal */}
            <div className="hidden lg:block transition-transform duration-300 ease-out origin-left">
              <TrademarkLogo
                variant="light"
                size={scrolled ? 'sm' : 'md'}
                showHeading={true}
              />
            </div>
          </a>

          {/* PC Desktop Navigation Links - Compact Executive Capsule that never encroaches on the company logo */}
          <nav
            aria-label="Main Navigation"
            className="hidden lg:flex items-center gap-0.5 xl:gap-1 bg-slate-100/90 hover:bg-slate-100/95 p-1 rounded-full border border-slate-200/90 shadow-2xs backdrop-blur-md transition-all duration-200 shrink-0 font-sans relative"
          >
            {/* 1. Core Engineering Anchors (Always visible on desktop) */}
            <button
              onClick={() => scrollTo('#services')}
              className="px-2.5 xl:px-3 py-1.5 rounded-full text-xs font-bold text-slate-700 hover:text-[#ea580c] hover:bg-white hover:shadow-xs transition-all duration-150 cursor-pointer active:scale-95 whitespace-nowrap"
            >
              Services
            </button>
            <button
              onClick={() => scrollTo('#quality-standards')}
              className="px-2.5 xl:px-3 py-1.5 rounded-full text-xs font-bold text-slate-700 hover:text-[#ea580c] hover:bg-white hover:shadow-xs transition-all duration-150 cursor-pointer active:scale-95 whitespace-nowrap"
            >
              Standards
            </button>
            <button
              onClick={() => scrollTo('#live-sites')}
              className="px-2.5 xl:px-3 py-1.5 rounded-full text-xs font-bold text-slate-800 hover:text-[#ea580c] hover:bg-white hover:shadow-xs transition-all duration-150 flex items-center gap-1.5 cursor-pointer active:scale-95 whitespace-nowrap"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>Live Sites</span>
            </button>
            <button
              onClick={() => scrollTo('#projects')}
              className="px-2.5 xl:px-3 py-1.5 rounded-full text-xs font-bold text-slate-700 hover:text-[#ea580c] hover:bg-white hover:shadow-xs transition-all duration-150 cursor-pointer active:scale-95 whitespace-nowrap"
            >
              Projects
            </button>

            {/* 2. Expanded Links on xl: (>= 1280px) to maintain total breathing room */}
            <button
              onClick={() => scrollTo('#about')}
              className="hidden xl:inline-flex px-2.5 xl:px-3 py-1.5 rounded-full text-xs font-bold text-slate-700 hover:text-[#ea580c] hover:bg-white hover:shadow-xs transition-all duration-150 cursor-pointer active:scale-95 whitespace-nowrap"
            >
              About
            </button>
            <button
              onClick={() => scrollTo('#overseas')}
              className="hidden xl:inline-flex px-2.5 xl:px-3 py-1.5 rounded-full text-xs font-bold text-slate-700 hover:text-[#ea580c] hover:bg-white hover:shadow-xs transition-all duration-150 cursor-pointer active:scale-95 whitespace-nowrap"
            >
              Overseas
            </button>
            <button
              onClick={() => scrollTo('#faq')}
              className="hidden xl:inline-flex px-2.5 xl:px-3 py-1.5 rounded-full text-xs font-bold text-slate-700 hover:text-[#ea580c] hover:bg-white hover:shadow-xs transition-all duration-150 cursor-pointer active:scale-95 whitespace-nowrap"
            >
              FAQ
            </button>
            <button
              onClick={() => scrollTo('#contact')}
              className="hidden xl:inline-flex px-2.5 xl:px-3 py-1.5 rounded-full text-xs font-bold text-slate-700 hover:text-[#ea580c] hover:bg-white hover:shadow-xs transition-all duration-150 cursor-pointer active:scale-95 whitespace-nowrap"
            >
              Contact
            </button>

            {/* 3. Creative "More ▾" Dropdown for Laptop Screens (1024px–1279px) to preserve Logo Title integrity */}
            <div className="relative xl:hidden" ref={moreDropdownRef}>
              <button
                type="button"
                onClick={() => setMoreDropdownOpen(!moreDropdownOpen)}
                className={`px-2.5 py-1.5 rounded-full text-xs font-bold transition-all duration-150 flex items-center gap-1 cursor-pointer active:scale-95 whitespace-nowrap ${
                  moreDropdownOpen
                    ? 'bg-[#ea580c] text-white shadow-xs'
                    : 'text-slate-700 hover:text-[#ea580c] hover:bg-white'
                }`}
                aria-expanded={moreDropdownOpen}
                aria-label="More Navigation Options"
              >
                <span>More</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    moreDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {moreDropdownOpen && (
                <div className="absolute top-full mt-2.5 right-0 w-52 bg-white/98 backdrop-blur-xl border border-slate-200/90 rounded-2xl shadow-xl p-1.5 z-50 animate-fadeIn space-y-0.5">
                  <button
                    onClick={() => scrollTo('#about')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-[#ea580c] hover:bg-orange-50 transition-colors flex items-center justify-between"
                  >
                    <span>About High Line</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                  </button>
                  <button
                    onClick={() => scrollTo('#overseas')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-[#ea580c] hover:bg-orange-50 transition-colors flex items-center justify-between"
                  >
                    <span>Overseas Concierge</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                  </button>
                  <button
                    onClick={() => scrollTo('#history')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-[#ea580c] hover:bg-orange-50 transition-colors flex items-center justify-between"
                  >
                    <span>History (2010–26)</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                  </button>
                  <button
                    onClick={() => scrollTo('#ceo')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-[#ea580c] hover:bg-orange-50 transition-colors flex items-center justify-between"
                  >
                    <span>CEO Message</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                  </button>
                  <button
                    onClick={() => scrollTo('#faq')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-[#ea580c] hover:bg-orange-50 transition-colors flex items-center justify-between"
                  >
                    <span>FAQ &amp; Bylaws</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                  </button>
                  <button
                    onClick={() => scrollTo('#contact')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-[#ea580c] hover:bg-orange-50 transition-colors flex items-center justify-between"
                  >
                    <span>Contact Office</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* Action Hub - Responsive and Ergonomic across PC, Tablet & Mobile */}
          <div className="flex items-center gap-1.5 sm:gap-2 xl:gap-2.5 shrink-0">
            {/* PEC Dossier Modal Trigger - Visible on Desktop PC Screens */}
            {onOpenDossier && (
              <button
                type="button"
                onClick={onOpenDossier}
                id="top-nav-dossier-btn"
                className="hidden xl:inline-flex px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all duration-200 items-center gap-1.5 border border-slate-300 shadow-2xs active:scale-95 cursor-pointer"
                title="View Official Pre-Qualification Dossier (PEC Category C-4)"
              >
                <FileText className="w-3.5 h-3.5 text-[#ea580c]" />
                <span>PEC Dossier</span>
              </button>
            )}

            {/* Direct Call Button - Visible on Tablet and PC */}
            <a
              href={`tel:${COMPANY_INFO.phone}`}
              id="top-nav-call-btn"
              className="hidden sm:inline-flex px-2.5 xl:px-3 py-1.5 sm:py-2 rounded-lg bg-[#0f2942] hover:bg-[#1a3d60] text-white text-xs font-bold transition-all duration-200 items-center gap-1.5 shadow-sm active:scale-95 border border-slate-700/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ea580c] select-none"
              title={`Call High Line Engineering (${COMPANY_INFO.phoneDisplay})`}
            >
              <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-orange-500/20 flex items-center justify-center shrink-0">
                <Phone className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-orange-400" />
              </div>
              <span className="hidden xl:inline font-mono tracking-tight text-xs font-bold text-white">
                {COMPANY_INFO.phoneDisplay}
              </span>
              <span className="xl:hidden text-xs font-bold text-white">Call</span>
            </a>

            {/* Direct WhatsApp Quick-Action Button */}
            <a
              href={`https://wa.me/${COMPANY_INFO.whatsappNumber}?text=Hello%20High%20Line%20Engineering%2C%20I%20would%20like%20to%20inquire%20about%20a%20construction%20project.`}
              target="_blank"
              rel="noopener noreferrer"
              id="top-nav-whatsapp-btn"
              aria-label="Chat on WhatsApp (+92 300 8555239)"
              className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-lg bg-[#25D366] hover:bg-[#20ba59] active:bg-[#1da850] text-white text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 shadow-sm active:scale-95 border border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 select-none"
              title="Chat directly on WhatsApp (+92 300 8555239)"
            >
              <MessageSquare className="w-4 h-4 shrink-0 text-white fill-white/20" />
              <span className="hidden xs:inline text-xs font-bold text-white">
                WhatsApp
              </span>
            </a>

            {/* Direct Request Quote CTA Button - Tablet and PC */}
            <a
              href={`https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent(
                'Hello High Line Engineering, I would like to request a project quote and discuss turnkey construction specifications for my plot/project.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              id="nav-get-quote-button"
              className="hidden md:inline-flex px-3.5 xl:px-4 py-2 rounded-lg bg-[#ea580c] hover:bg-orange-600 text-white font-extrabold text-xs uppercase tracking-wider shadow-sm hover:shadow-md transition-all duration-200 items-center gap-1.5 cursor-pointer border border-orange-500 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ea580c] active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-200 shrink-0" />
              <span className="whitespace-nowrap font-extrabold text-white">Request Quote</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform shrink-0 text-white" />
            </a>

            {/* Mobile & Tablet Navigation Toggle Button - WCAG AA Touch Target (>= 44px) */}
            <button
              onClick={toggleMobileMenu}
              id="mobile-nav-toggle"
              aria-label={mobileMenuOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
              aria-expanded={mobileMenuOpen}
              className={`lg:hidden w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 active:scale-90 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ea580c] ${
                mobileMenuOpen
                  ? 'bg-orange-50 border-orange-300 text-[#ea580c] shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800 shadow-2xs'
              }`}
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5 text-[#ea580c]" />
              ) : (
                <Menu className="w-5 h-5 text-slate-800" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/*
        Mobile & Tablet Navigation Drawer & Sheet
        Configured with dynamic viewport height (100dvh) and responsive tablet grid (max-w-4xl).
      */}
      {mobileMenuOpen && (
        <>
          {/* Backdrop Blur Overlay */}
          <div
            className="fixed inset-0 top-14 sm:top-16 bg-slate-950/65 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300"
            onClick={closeMobileMenu}
            aria-hidden="true"
          />

          {/* Drawer Sheet Container */}
          <div
            id="mobile-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation Menu"
            className="fixed inset-x-0 top-14 sm:top-16 bottom-0 z-50 lg:hidden bg-white/98 backdrop-blur-2xl border-t border-slate-200 shadow-2xl flex flex-col overflow-hidden animate-fadeIn"
            style={{
              maxHeight: 'calc(100dvh - 3.5rem)',
            }}
          >
            {/* 1. Status & Compliance Header Bar */}
            <div className="shrink-0 bg-slate-900 text-white px-4 sm:px-6 py-2.5 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-slate-200 tracking-tight">
                  PEC Registered <span className="text-orange-400">Category C-4</span>
                </span>
              </div>
              <span className="text-[10px] sm:text-[11px] text-slate-400 font-medium flex items-center gap-1">
                <MapPin className="w-3 h-3 text-orange-400" />
                Mumtaz City, Islamabad
              </span>
            </div>

            {/* Scrollable Navigation Body - Clean tablet/phone responsive grid */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 md:px-8 py-4 sm:py-6 space-y-4 pb-20">
              <div className="max-w-4xl mx-auto w-full space-y-4">
                {/* 2. Direct 1-Tap Action Cards (Responsive grid on tablets) */}
                <div className="space-y-2">
                  <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-slate-400 px-1">
                    Instant Communications &amp; Turnkey Consultation
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {/* Phone Call Card */}
                    <a
                      href={`tel:${COMPANY_INFO.phone}`}
                      className="p-3.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3d60] active:scale-[0.98] transition-all text-white flex flex-col justify-between shadow-xs border border-slate-700"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
                          <Phone className="w-4 h-4 text-orange-400" />
                        </div>
                        <span className="text-[9px] uppercase font-black tracking-wider text-orange-300 bg-orange-950/80 px-1.5 py-0.5 rounded">
                          Direct Line
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-black text-white">Call Engineering</div>
                        <div className="text-[10px] text-slate-300 font-mono">
                          {COMPANY_INFO.phoneDisplay}
                        </div>
                      </div>
                    </a>

                    {/* WhatsApp Direct Card */}
                    <a
                      href={`https://wa.me/${COMPANY_INFO.whatsappNumber}?text=Hello%20High%20Line%20Engineering%2C%20I%20would%20like%20to%20inquire%20about%20a%20construction%20project.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3.5 rounded-xl bg-[#25D366] hover:bg-[#20ba59] active:scale-[0.98] transition-all text-white flex flex-col justify-between shadow-xs border border-emerald-500"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                          <MessageSquare className="w-4 h-4 text-white" />
                        </div>
                        <span className="text-[9px] uppercase font-black tracking-wider text-white bg-emerald-800/80 px-1.5 py-0.5 rounded">
                          Active 24/7
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-black text-white">WhatsApp Chat</div>
                        <div className="text-[10px] text-emerald-100">Senior Site Engineer</div>
                      </div>
                    </a>

                    {/* Turnkey Project Quote Banner Button */}
                    <a
                      href={`https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent(
                        'Hello High Line Engineering, I would like to request a turnkey project quotation and site inspection for my construction project.'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sm:col-span-2 md:col-span-1 p-3.5 rounded-xl bg-gradient-to-r from-[#ea580c] to-amber-600 hover:from-orange-600 hover:to-amber-700 active:scale-[0.98] text-white flex flex-col justify-between shadow-md border border-orange-500 transition-all"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                          <Sparkles className="w-4 h-4 text-amber-200" />
                        </div>
                        <span className="text-[9px] uppercase font-black tracking-wider text-orange-100 bg-orange-900/60 px-1.5 py-0.5 rounded">
                          Turnkey Quote
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-black uppercase tracking-wider text-white">
                          Free BOQ &amp; Site Visit
                        </div>
                        <div className="text-[10px] text-orange-100">
                          Residential &amp; Commercial
                        </div>
                      </div>
                    </a>
                  </div>
                </div>

                {/* 3. Special Engineering Portals (Dossier & Standards) */}
                <div className="space-y-2">
                  <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-slate-400 px-1">
                    Official Verification &amp; Standards
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {onOpenDossier && (
                      <button
                        type="button"
                        onClick={() => {
                          closeMobileMenu();
                          onOpenDossier();
                        }}
                        className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-orange-50 border border-slate-200 hover:border-orange-200 transition-all flex items-center justify-between group active:scale-[0.99]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4 text-[#ea580c]" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-[#ea580c] truncate">
                              PEC Pre-Qualification Dossier
                            </div>
                            <div className="text-[10px] sm:text-xs text-slate-500 truncate">
                              Govt &amp; Corporate Credentials (C-4)
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#ea580c] shrink-0" />
                      </button>
                    )}

                    {onOpenStandards && (
                      <button
                        type="button"
                        onClick={() => {
                          closeMobileMenu();
                          onOpenStandards();
                        }}
                        className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-orange-50 border border-slate-200 hover:border-orange-200 transition-all flex items-center justify-between group active:scale-[0.99]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
                            <ShieldCheck className="w-4 h-4 text-blue-700" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-[#ea580c] truncate">
                              Turnkey Material Standards
                            </div>
                            <div className="text-[10px] sm:text-xs text-slate-500 truncate">
                              A-Grade Steel, Cement &amp; Electrical
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#ea580c] shrink-0" />
                      </button>
                    )}
                  </div>
                </div>

                {/* 4. Complete Section Directory */}
                <div className="space-y-2">
                  <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-slate-400 px-1">
                    Directory Navigation
                  </div>

                  {/* Live Construction Dispatch Priority Item */}
                  <button
                    onClick={() => scrollTo('#live-sites')}
                    className="w-full text-left p-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 text-emerald-900 font-bold text-xs sm:text-sm transition-colors flex items-center justify-between active:scale-[0.99]"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600"></span>
                      </span>
                      <span className="font-extrabold">Live Jobsite Telemetry (Active Sites)</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-emerald-600" />
                  </button>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 pt-1">
                    <button
                      onClick={() => scrollTo('#about')}
                      className="text-left px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-orange-50 text-slate-800 hover:text-[#ea580c] font-bold text-xs sm:text-sm transition-colors border border-slate-100 flex items-center justify-between"
                    >
                      <span>About High Line</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                    </button>

                    <button
                      onClick={() => scrollTo('#quality-standards')}
                      className="text-left px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-orange-50 text-slate-800 hover:text-[#ea580c] font-bold text-xs sm:text-sm transition-colors border border-slate-100 flex items-center justify-between"
                    >
                      <span>7-Stage Standards</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                    </button>

                    <button
                      onClick={() => scrollTo('#overseas')}
                      className="text-left px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-orange-50 text-slate-800 hover:text-[#ea580c] font-bold text-xs sm:text-sm transition-colors border border-slate-100 flex items-center justify-between"
                    >
                      <span>Overseas Concierge</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                    </button>

                    <button
                      onClick={() => scrollTo('#services')}
                      className="text-left px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-orange-50 text-slate-800 hover:text-[#ea580c] font-bold text-xs sm:text-sm transition-colors border border-slate-100 flex items-center justify-between"
                    >
                      <span>Our Services</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                    </button>

                    <button
                      onClick={() => scrollTo('#projects')}
                      className="text-left px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-orange-50 text-slate-800 hover:text-[#ea580c] font-bold text-xs sm:text-sm transition-colors border border-slate-100 flex items-center justify-between"
                    >
                      <span>Major Projects</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                    </button>

                    <button
                      onClick={() => scrollTo('#history')}
                      className="text-left px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-orange-50 text-slate-800 hover:text-[#ea580c] font-bold text-xs sm:text-sm transition-colors border border-slate-100 flex items-center justify-between"
                    >
                      <span>History (2010–26)</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                    </button>

                    <button
                      onClick={() => scrollTo('#ceo')}
                      className="text-left px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-orange-50 text-slate-800 hover:text-[#ea580c] font-bold text-xs sm:text-sm transition-colors border border-slate-100 flex items-center justify-between"
                    >
                      <span>CEO Message</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                    </button>

                    <button
                      onClick={() => scrollTo('#faq')}
                      className="text-left px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-orange-50 text-slate-800 hover:text-[#ea580c] font-bold text-xs sm:text-sm transition-colors border border-slate-100 flex items-center justify-between"
                    >
                      <span>FAQ &amp; Bylaws</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                    </button>

                    <button
                      onClick={() => scrollTo('#contact')}
                      className="col-span-2 md:col-span-1 text-left px-3.5 py-2.5 rounded-lg bg-slate-100 hover:bg-orange-50 text-slate-900 hover:text-[#ea580c] font-bold text-xs sm:text-sm transition-colors border border-slate-200 flex items-center justify-between"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#ea580c] shrink-0" />
                        <span className="truncate">Contact Office</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  </div>
                </div>

                {/* 5. Office Details Box */}
                <div className="pt-3 border-t border-slate-100 text-xs sm:text-sm text-slate-500 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-slate-700">
                    <Building2 className="w-4 h-4 text-[#ea580c]" />
                    <span>Head Office: Mumtaz City, Islamabad</span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed pl-5">
                    Office #3, 2nd Floor, Executive Heights, Mumtaz City, Islamabad (5 min from New
                    Islamabad Airport)
                  </p>
                  <div className="flex items-center gap-2 pl-5 text-[11px] sm:text-xs text-slate-500">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Mon – Sat: 09:00 AM – 07:00 PM PKT</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </header>
  );
};

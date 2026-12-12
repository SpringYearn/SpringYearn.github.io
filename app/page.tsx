"use client";
import { Localized } from "./localized";

import { useEffect, useRef, useState } from "react";
import Link from "./page-motion";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, Copy } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useSiteLanguage } from "./site-language";
import { SiteStatus } from "./site-status";
import { ForNever } from "./for-never";
import { SpringLogo } from "./spring-logo";
import { HomeReel } from "./home-reel";
import { FeaturedCarousel } from "./featured-carousel";
import "./home.css";

const copy = {
  en: {
    contact: "Contact",
    heroEyebrow: "VISUAL ARTIST & EDITOR // TAIWAN",
    exploreWorks: "Explore Works",
    showreelTitle: "Year in review",
    showreelView: "Watch showreel",
    profileTitle: "Hi, I’m\nSpringYearn.",
    profileBody:
      "I’m a visual artist from Taiwan, studying visual communication design with a focus on animation. I’ve loved making things since I was a kid. In 2020 I started learning to edit video and exploring other ways to tell stories through images. My work now spans motion design, compositing, 3D, illustration and graphic design.",
    profileBody2:
      "I’m always looking for new ways to express an idea visually. A piece doesn’t have to be flashy to be good. What matters to me is whether it moves someone.",
    brandTitle: "Why SpringYearn?",
    springMeaning:
      "Spring is about fresh starts, hope, and the energy to try again.",
    yearnMeaning:
      "Yearn is the urge to learn something new and make the next thing a little better.",
    services: "What I do",
    contactTitle: "Contact me",
    contactBody:
      "Want to work together? Or just debate whether pineapple belongs on pizza? Either way, I’d love to hear from you.",
    email: "bbal96421@gmail.com",
    emailGmail: "Gmail compose",
    emailApp: "Mail app",
    emailCopy: "Copy address",
    emailCopied: "COPIED TO CLIPBOARD",
    emailFailed: "Could not copy the address",
    socials: "Find me elsewhere",
    legacyNote: "Legacy site / no longer updated",
    legacyEnter: "Open previous website",
    backTop: "Back to top",
  },
  zh: {
    contact: "聯絡",
    heroEyebrow: "視覺藝術家與剪輯師 // 台灣",
    exploreWorks: "探索作品",
    showreelTitle: "年度總結",
    showreelView: "觀看 Showreel",
    profileTitle: "嗨，我是\nSpringYearn。",
    profileBody:
      "我是來自台灣的視覺藝術家，目前主修視覺傳達設計（動畫組）。從小就熱愛創作，並於 2020 年開始學習剪輯與多元的視覺表現形式，創作涵蓋動態影像、特效合成、3D、插畫、平面設計等領域。",
    profileBody2:
      "我一直專注於視覺的創新與表達，認為好的作品不一定要有多華麗炫目，但最重要的是能夠牽動人們的內心。",
    brandTitle: "SpringYearn 是什麼意思？",
    springMeaning: "象徵春天與新的開始，帶著希望與再次嘗試的動力。",
    yearnMeaning: "代表對新知與未知作品的渴望，期許每一次創作都能更進一步。",
    services: "我會做的事",
    contactTitle: "聯絡我",
    contactBody: "想跟我一起合作任何案子，或單純想辯論鳳梨該不該放上披薩，都歡迎聯繫我。",
    email: "bbal96421@gmail.com",
    emailGmail: "使用 Gmail 寄信",
    emailApp: "裝置郵件程式",
    emailCopy: "複製信箱地址",
    emailCopied: "已複製到剪貼簿",
    emailFailed: "無法複製信箱地址",
    socials: "其他地方也找得到我",
    legacyNote: "舊網站 / 已停止更新",
    legacyEnter: "進入舊版本網站",
    backTop: "回到頂端",
  },
};

const capabilities = [
  "Editorial & Finishing",
  "Motion & Kinetic Type",
  "3D & VFX",
  "Graphic & Illustration",
  "Web & Visual Systems",
];

const toolkits = [
  { label: "Editing & Motion", tools: [
    { id: "resolve", name: "DaVinci Resolve" },
    { id: "aftereffects", name: "After Effects" },
    { id: "capcut", name: "CapCut" },
    { id: "powerdirector", name: "PowerDirector" },
  ] },
  { label: "3D & Compositing", tools: [
    { id: "blender", name: "Blender" },
    { id: "maya", name: "Maya" },
    { id: "fusion", name: "Fusion" },
  ] },
  { label: "Design & Drawing", tools: [
    { id: "photoshop", name: "Photoshop" },
    { id: "illustrator", name: "Illustrator" },
    { id: "figma", name: "Figma" },
    { id: "medibang", name: "MediBang Paint Pro" },
    { id: "procreate", name: "Procreate" },
  ] },
];

const practiceHistory = [
  {
    symbol: <circle cx="12" cy="12" r="7" />,
    year: { en: "2020", zh: "2020" },
    href: null,
    phase: { en: "Foundation", zh: "起點" },
    partner: { en: "Independent practice", zh: "個人創作" },
    title: { en: "Independent beginnings", zh: "開始獨立創作" },
    body: {
      en: "Began learning editing independently and publishing personal visual work.",
      zh: "開始自學剪輯，並持續發表個人影像創作。",
    },
  },
  {
    symbol: <path d="M5 2 22 12 5 22Z" />,
    year: { en: "2023", zh: "2023" },
    href: "https://youtu.be/ByVA3G0X1IU?si=8x4yM1sRhwDJtD0b",
    phase: { en: "Collaboration", zh: "合作專案" },
    partner: { en: "With / Yelodog", zh: "合作 / 黃狗" },
    title: { en: "Minima 2.0 concept trailer", zh: "Minima 2.0 概念預告片" },
    body: {
      en: "I made the concept trailer in Blender and filmed a video with Yelodog.",
      zh: "以 Blender 製作概念預告片，並與黃狗合作拍攝影片。",
    },
  },
  {
    symbol: <path d="M2 4h9v16H2zM14 4h8v16h-8z" />,
    year: { en: "2024", zh: "2024" },
    href: "https://youtube.com/@dfh-r6869?si=Ck2eNc0wMIyhQmBU",
    phase: { en: "Collaboration", zh: "合作專案" },
    partner: { en: "With / 江爸", zh: "合作 / 江爸" },
    title: { en: "Editing & thumbnail design", zh: "剪輯與縮圖設計" },
    body: {
      en: "I edited 14 videos and designed the thumbnail for each one.",
      zh: "負責 14 支影片的剪輯與縮圖設計。",
    },
  },
  {
    symbol: <path fillRule="evenodd" d="M8 5a7 7 0 1 1 0 14A7 7 0 1 1 8 5m8 0a7 7 0 1 1 0 14 7 7 0 1 1 0-14" />,
    year: { en: "2025", zh: "2025" },
    href: null,
    phase: { en: "Milestone", zh: "里程碑" },
    partner: { en: "FlowinColor / ATLAS", zh: "FlowinColor / ATLAS" },
    title: { en: "Community memberships", zh: "成為社群成員" },
    body: {
      en: "Joined FlowinColor and became an ATLAS T2 member.",
      zh: "成為 FlowinColor 成員和 ATLAS T2 成員。",
    },
  },
  {
    symbol: <path d="M2 14h5v7H2zM10 9h4v12h-4zM17 3h5v18h-5z" />,
    year: { en: "2025—2026", zh: "2025—2026" },
    href: null,
    phase: { en: "Milestone", zh: "里程碑" },
    partner: { en: "YouTube / TikTok / Bilibili", zh: "YouTube / TikTok / Bilibili" },
    title: { en: "1,000+ followers on each platform", zh: "各平台粉絲突破 1,000" },
    body: {
      en: "2025.08.10 — YouTube\n2026.02.11 — TikTok\n2026.04.17 — Bilibili",
      zh: "2025.08.10 — YouTube\n2026.02.11 — TikTok\n2026.04.17 — Bilibili",
    },
  },
  {
    symbol: <path d="M12 0Q13 11 24 12 13 13 12 24 11 13 0 12 11 11 12 0" />,
    year: { en: "2026", zh: "2026" },
    href: "https://x.com/ValorantEsports/status/2102684410382287046?s=20",
    phase: { en: "Official project", zh: "官方專案" },
    partner: { en: "Riot Games × Rosewood Creative", zh: "Riot Games × Rosewood Creative" },
    title: { en: "VALORANT Esports / Creator Editor", zh: "VALORANT Esports / Creator Editor" },
    body: {
      en: "Created an official VALORANT Esports video as a Creator Editor through Rosewood Creative.",
      zh: "透過 Rosewood Creative 參與 Riot Games 官方 VALORANT Esports 影像製作，擔任 Creator Editor。",
    },
  },
  {
    symbol: <path d="m12 1 10 11-10 11L2 12Z" />,
    year: { en: "LATE 2026", zh: "2026 年底" },
    href: null,
    phase: { en: "Milestone", zh: "里程碑" },
    partner: { en: "Commercial & Freelance", zh: "商業與自由接案" },
    title: {
      en: "$10,000+ in Editing Projects",
      zh: "剪輯收入突破 1 萬美元",
    },
    body: {
      en: "Cumulative earnings from independent and commercial editing projects officially exceeded $10,000 USD.",
      zh: "獨立接案與商業剪輯專案的累積收入正式超過 1 萬美元。",
    },
  },
  {
    symbol: <><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><circle cx="12" cy="12" r="4" /></>,
    year: { en: "ONGOING", zh: "持續" },
    href: null,
    phase: { en: "Current practice", zh: "現在" },
    partner: { en: "Various collaborators", zh: "不定期合作對象" },
    title: { en: "Independent commissions", zh: "獨立接案與委託創作" },
    body: {
      en: "Additional independent projects across editing and visual design.",
      zh: "持續承接剪輯與視覺設計相關的獨立專案。",
    },
  },
];

const socialLinks = [
  {
    label: "YouTube",
    handle: "@SpringYearn",
    href: "https://youtube.com/@springyearn.?si=HL-AY8T7GCGKagFG",
  },
  {
    label: "Instagram",
    handle: "@linyo._0421",
    href: "https://www.instagram.com/linyo._0421?igsh=MTFha3RleGYwZTY0Zw==",
  },
  { label: "X", handle: "@SpringYearn", href: "https://x.com/SpringYearn" },
  {
    label: "TikTok",
    handle: "@springyearn",
    href: "https://www.tiktok.com/@springyearn?is_from_webapp=1&sender_device=pc",
  },
  { label: "Bilibili", handle: "SpringYearn", href: "https://space.bilibili.com/1302495143" },
  { label: "Douyin", handle: "SpringYearn", href: "https://v.douyin.com/qTySM3kJ0LA/" },
  { label: "Discord", handle: "Discord profile", href: "https://discord.com/users/696278366663213106" },
  { label: "Discord", handle: "Server", href: "https://discord.gg/Y4MQSsEBGN" },
];

const annualReels = [
  {
    year: "2025",
    href: "https://youtu.be/nC9t-suMW7Y?si=yDNmrzpVW0p3dn1x",
  },
  {
    year: "2024",
    href: "https://youtu.be/B97PZErKCOQ?si=Nin7dyxTOY2-jSlJ",
  },
];

export default function Home() {
  const { language } = useSiteLanguage();
  const [copyResult, setCopyResult] = useState<"success" | "failed" | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const timelineRef = useRef<HTMLOListElement>(null);
  const wordmark = useRef<HTMLHeadingElement>(null);
  const t = copy[language];
  const chinese = language === "zh";
  const router = useRouter();

  useEffect(() => {
    // The mobile header has no visible archive link to start Next's normal prefetch.
    if (matchMedia("(max-width: 900px)").matches &&
        !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) {
      router.prefetch("/work/");
    }
  }, [router]);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  useEffect(() => {
    const title = wordmark.current;
    if (!title) return;
    const motion = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    const track = (event: PointerEvent) => {
      if (!motion.matches || event.pointerType !== "mouse") return;
      const x = event.clientX;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const lines = Array.from(title.children, word => word.getBoundingClientRect());
        lines.forEach((line, i) => {
          const distance = Math.min(line.width, Math.max(0, x - line.left));
          (title.children[i] as HTMLElement).style.setProperty("--cut", `${distance}px`);
        });
      });
    };
    title.addEventListener("pointermove", track, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      title.removeEventListener("pointermove", track);
    };
  }, []);

  useEffect(() => {
    const timeline = timelineRef.current;
    const lastRow = timeline?.lastElementChild;
    if (!timeline || !lastRow || !("ResizeObserver" in window && "IntersectionObserver" in window)) return;

    const syncEnd = () => timeline.style.setProperty("--timeline-last-height", `${lastRow.getBoundingClientRect().height}px`);
    syncEnd();
    const resize = new ResizeObserver(syncEnd);
    resize.observe(lastRow, { box: "border-box" });
    const viewport = new IntersectionObserver(([entry]) =>
      timeline.classList.toggle("is-timeline-visible", entry.isIntersecting));
    viewport.observe(timeline);
    return () => {
      resize.disconnect();
      viewport.disconnect();
      timeline.classList.remove("is-timeline-visible");
      timeline.style.removeProperty("--timeline-last-height");
    };
  }, []);

  const copyEmailAddress = async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(t.email);
      copied = true;
    } catch {
      const active = document.activeElement;
      const field = document.createElement("textarea");
      field.value = t.email;
      field.readOnly = true;
      field.style.cssText = "position: fixed; top: 0; left: 0; opacity: 0;";
      document.body.append(field);
      field.select();
      try {
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      } finally {
        field.remove();
        if (active instanceof HTMLElement) active.focus({ preventScroll: true });
      }
    }
    clearTimeout(copyTimer.current);
    setCopyResult(copied ? "success" : "failed");
    copyTimer.current = setTimeout(() => setCopyResult(null), 2200);
  };

  return <Localized>
    <main id="top" className="site-shell home-page">

      <section className="editorial-hero" aria-labelledby="hero-title">
        <p className="editorial-hero-overline mono-label">{t.heroEyebrow}</p>
        <h1 id="hero-title" ref={wordmark} className="editorial-statement" lang="en" translate="no" data-localize="off">
          <span>SPRING</span>{" "}<span>YEARN</span>
        </h1>
      </section>

      <section id="work" className="editorial-band editorial-works" aria-labelledby="work-title" tabIndex={-1}>
        <div className="editorial-showreel" data-reveal>
          <Link href="/work/" className="editorial-work-card" aria-labelledby="work-title">
            <div className="editorial-work-film" aria-hidden="true"><HomeReel /></div>
            <div className="editorial-work-footer">
              <h2 id="work-title"><span data-reveal-text>{t.exploreWorks}</span></h2>
              <ArrowRight aria-hidden="true" />
            </div>
          </Link>
          <div className="editorial-work-links">
            <div className="editorial-reels">
              <h3><span data-reveal-text>{t.showreelTitle}</span></h3>
              <div className="editorial-reel-links">
                {annualReels.map(reel => (
                  <a href={reel.href} target="_blank" rel="noreferrer"
                    aria-label={reel.year + " — " + t.showreelView} key={reel.year}>
                    {reel.year}<ArrowUpRight aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
            <Link id="lab" href="/resources/" className="editorial-resource-link">
              {chinese ? "免費專案檔與開發工具" : "Free project files and tools"}<ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <FeaturedCarousel />

      <section id="profile" className="editorial-band editorial-profile" aria-labelledby="profile-title">
        <div className="editorial-profile-intro" data-reveal>
          <h2 id="profile-title"><span data-reveal-text>{t.profileTitle}</span></h2>
          <div>
            <p>{t.profileBody}</p>
            <p>{t.profileBody2}</p>
          </div>
        </div>

        <div className="editorial-brand" data-reveal>
          <figure className="brand-logo-panel editorial-logo">
            <SpringLogo language={language} />
          </figure>
          <div className="editorial-brand-copy">
            <h3><span data-reveal-text>{t.brandTitle}</span></h3>
            <dl>
              <div><dt className="editorial-brand-spring" lang="en" data-localize="off"><span>SPRING</span></dt><dd>{t.springMeaning}</dd></div>
              <div><dt className="editorial-brand-yearn" lang="en" data-localize="off"><span>YEARN</span></dt><dd>{t.yearnMeaning}</dd></div>
            </dl>
          </div>
        </div>

        <div className="editorial-practice" data-reveal>
          <section aria-labelledby="capabilities-title">
            <h3 id="capabilities-title"><span data-reveal-text>{t.services}</span></h3>
            <ul className="editorial-capabilities">
              {capabilities.map(item => (
                <li key={item}>
                  <span className="editorial-capability-name">{item}</span>
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="software-title">
            <h3 id="software-title"><span data-reveal-text>{chinese ? "使用軟體 / 工具" : "Software / Toolkit"}</span></h3>
            {toolkits.map(group => (
              <div className="editorial-tool-group" key={group.label}>
                <h4 className="mono-label"><span>{group.label}</span></h4>
                <ul>
                  {group.tools.map(tool => (
                    <li key={tool.id}>
                      <img src={"/toolkit/" + tool.id + ".svg"} alt="" width="18" height="18" loading="lazy" />
                      <span data-localize="off">{tool.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        </div>
      </section>

      <section id="history" className="editorial-band editorial-history" aria-labelledby="history-title">
        <div className="editorial-history-heading" data-reveal>
          <h2 id="history-title"><span data-reveal-text>Milestones</span></h2>
        </div>
        <ol className="editorial-timeline" ref={timelineRef}>
          {practiceHistory.map(item => (
            <li className="editorial-timeline-row" key={item.title.en}
              data-linked={item.href ? "" : undefined} data-official={item.phase.en === "Official project" ? "" : undefined}>
              <svg className="milestone-symbol" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">{item.symbol}</svg>
              <div className="editorial-event" data-reveal>
                <div className="editorial-time">
                  <strong data-reveal-text>{item.year[language]}</strong>
                </div>
                <div className="editorial-event-meta mono-label">
                  <span className="sr-only">{item.phase[language]} </span>
                  <span>{item.partner[language]}</span>
                </div>
                <h3>
                  {item.href ? (
                    <a className="editorial-timeline-link" href={item.href} target="_blank" rel="noreferrer">
                      <span data-reveal-text>{item.title[language]}</span>
                      <span className="editorial-timeline-arrow" aria-hidden="true"><ArrowUpRight /></span>
                    </a>
                  ) : <span data-reveal-text>{item.title[language]}</span>}
                </h3>
                <p>{item.body[language]}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="contact" className="editorial-band editorial-contact" aria-labelledby="contact-title">
        <div className="editorial-contact-info" data-reveal>
          <div>
            <h2 id="contact-title"><span data-reveal-text>{t.contactTitle}</span></h2>
            <p>{t.contactBody}</p>
          </div>
          <div className="editorial-contact-actions">
            <button type="button" className="editorial-email" onClick={copyEmailAddress} aria-label={t.emailCopy + " — " + t.email}>
              <span>{t.email}</span><Copy aria-hidden="true" />
            </button>
            <div className="editorial-mail-links">
              <a href="https://mail.google.com/mail/?view=cm&fs=1&to=bbal96421%40gmail.com" target="_blank" rel="noreferrer">{t.emailGmail}<ArrowUpRight aria-hidden="true" /></a>
              <a href="mailto:bbal96421@gmail.com?subject=Hello%20SpringYearn">{t.emailApp}<ArrowUpRight aria-hidden="true" /></a>
            </div>
          </div>
        </div>
        <ul className="editorial-socials" aria-label={t.socials} data-reveal>
          {socialLinks.map(social => (
            <li key={social.href}>
              <a href={social.href} target="_blank" rel="noreferrer">
                <span className="mono-label">{social.label}</span>
                <strong><span data-reveal-text>{social.handle}</span></strong>
                <ArrowUpRight aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        <div className={copyResult ? "editorial-toast is-visible" : "editorial-toast"} role="status">
          {copyResult === "success" ? t.emailCopied : copyResult === "failed" ? t.emailFailed : ""}
        </div>
      </section>

      <SiteStatus language={language} />
      <footer className="site-footer">
        <span lang="en" data-localize="off">SpringYearn®</span>
        <ForNever language={language} place="home" />
        <div className="legacy-index">
          <Popover>
            <PopoverTrigger className="legacy-index-trigger" aria-label={chinese ? "顯示舊網站入口" : "Reveal legacy site"}>
              SY / V.01
            </PopoverTrigger>
            <PopoverContent className="legacy-index-panel" side="top" align="end" sideOffset={10} collisionPadding={12}
              aria-label={t.legacyNote}>
              <span>{t.legacyNote}</span>
              <a href="https://springyearn.webflow.io/" target="_blank" rel="noreferrer">
                {t.legacyEnter}<ArrowUpRight aria-hidden="true" />
              </a>
            </PopoverContent>
          </Popover>
        </div>
        <a href="#top">{t.backTop}<ArrowUpRight aria-hidden="true" /></a>
      </footer>
    </main>
  </Localized>;
}

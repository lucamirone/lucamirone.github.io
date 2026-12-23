// Respect the existing choice on both language versions. Analytics stays off without consent.
(() => {
"use strict";
try {
  if (!window.localStorage || !window.sessionStorage) return;
  localStorage.getItem("lucamirone-analytics-consent");
} catch { return; }
const analyticsConsentKey = "lucamirone-analytics-consent";
const analyticsMeasurementId = "G-TVFMG870PW";
const reportLabel = "Business Advisory " + document.documentElement.lang.toUpperCase();
const reportTitle = "Luca Mirone | " + reportLabel + " | " + document.title;
const analyticsVisitKey = "lucamirone-last-visit";
const analyticsSessionVisitKey = "lucamirone-session-visit-recorded";
const analyticsLeadScoreKey = "lucamirone-lead-score";
let analyticsLoaded = false;

const leadScoreValues = {
  page_view: 5,
  approach_section_view: 10,
  services_section_view: 10,
  contact_section_view: 10,
  consultation_click: 10,
  scroll_50: 10,
  scroll_75: 15,
  email_click: 35,
  phone_click: 35,
  vcard_download: 30,
  linkedin_click: 20,
  return_visit: 20,
  long_session_2min: 15,
  long_session_5min: 25
};

function loadGoogleAnalytics() {
  if (analyticsLoaded || typeof window.gtag !== "function") return;
  analyticsLoaded = true;

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${analyticsMeasurementId}`;
  document.head.append(script);

  window.gtag("set", {page_title:reportTitle,site_label:reportLabel});
  window.gtag("js", new Date());
  window.gtag("config", analyticsMeasurementId, {page_title:reportTitle,site_label:reportLabel});
  if (document.documentElement.lang === "en") updateLeadScore("page_view");
}

function updateAnalyticsConsent(granted) {
  if (typeof window.gtag !== "function") return;
  window.gtag("consent", "update", {
    analytics_storage: granted ? "granted" : "denied"
  });
  if (granted) loadGoogleAnalytics();
}

function trackAnalyticsEvent(name, parameters = {}) {
  if (
    localStorage.getItem(analyticsConsentKey) !== "granted" ||
    typeof window.gtag !== "function"
  ) return;
  window.gtag("event", name, {
    page_path: window.location.pathname,
    page_title: reportTitle,
    language: document.documentElement.lang || navigator.language,
    ...parameters
  });
}

function getLeadTier(score) {
  if (score >= 60) return "hot";
  if (score >= 25) return "warm";
  return "cold";
}

function recordLeadSignal(name, parameters = {}) {
  trackAnalyticsEvent(name, parameters);
  updateLeadScore(name);
}

function updateLeadScore(name) {
  const points = leadScoreValues[name] || 0;
  if (!points) return;

  const nextScore = Number(sessionStorage.getItem(analyticsLeadScoreKey) || 0) + points;
  sessionStorage.setItem(analyticsLeadScoreKey, String(nextScore));
  trackAnalyticsEvent("lead_score_update", {
    score_value: nextScore,
    score_points_added: points,
    lead_tier: getLeadTier(nextScore),
    signal_name: name
  });
}

function configureAnalyticsConsent() {
  const banner = document.querySelector("#analytics-consent");
  const savedConsent = localStorage.getItem(analyticsConsentKey);

  if (savedConsent === "granted") updateAnalyticsConsent(true);
  if (!savedConsent) banner?.removeAttribute("hidden");

  document.querySelector("#accept-analytics")?.addEventListener("click", () => {
    localStorage.setItem(analyticsConsentKey, "granted");
    updateAnalyticsConsent(true);
    banner.hidden = true;
    configureIntentTracking();
  });

  document.querySelector("#reject-analytics")?.addEventListener("click", () => {
    localStorage.setItem(analyticsConsentKey, "denied");
    updateAnalyticsConsent(false);
    banner.hidden = true;
  });

  if (savedConsent === "granted") configureIntentTracking();
}

function configureIntentTracking() {
  if (document.documentElement.dataset.intentTrackingReady === "true") return;
  document.documentElement.dataset.intentTrackingReady = "true";

  const italian = document.documentElement.lang === "it";
  // Count an explicit switch, never a direct visit to an Italian page.
  if (!italian) {
    document.querySelector('.switch a[lang="it"]:not([aria-current])')?.addEventListener("click", (event) => {
      if (event.isTrusted) trackAnalyticsEvent("italian_selected", {method:"language_switch", target_language:"it"});
    });
  }
  // Only an opened dialog qualifies. Links that scroll to this section are separate.
  const appointment = document.getElementById("appointment");
  document.getElementById("schedule")?.addEventListener("click", (event) => {
    if (!event.isTrusted || !appointment?.open) return;
    if (italian) trackAnalyticsEvent("consultation_click", {method:"scheduler"});
    else recordLeadSignal("consultation_click", {method:"scheduler"});
  });
  if (italian) {
    document.querySelectorAll('a[href$=".vcf"]').forEach(link => {
      link.addEventListener("click", (event) => {
        if (!event.isTrusted) return;
        trackAnalyticsEvent("contact_download", {file_name:"luca-mirone-contact.vcf"});
        trackAnalyticsEvent("vcard_download", {method:"vcard"});
      });
    });
    document.addEventListener("click", (event) => {
      if (!event.isTrusted) return;
      const protocol = event.target.closest?.("a[href]")?.protocol;
      if (protocol === "tel:") trackAnalyticsEvent("phone_click", {method:"phone"});
      if (protocol === "mailto:") trackAnalyticsEvent("email_click", {method:"email"});
    });
    return;
  }
  const visitTimestamp = Number(localStorage.getItem(analyticsVisitKey) || 0);
  const thirtyDays = 30 * 24 * 60 * 60 * 1000;

  if (!sessionStorage.getItem(analyticsSessionVisitKey)) {
    if (visitTimestamp && Date.now() - visitTimestamp <= thirtyDays) {
      recordLeadSignal("return_visit");
    }
    localStorage.setItem(analyticsVisitKey, String(Date.now()));
    sessionStorage.setItem(analyticsSessionVisitKey, "true");
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a, button");
    if (!link) return;

    const href = link.getAttribute("href") || "";
    const buttonText = (link.innerText || link.getAttribute("aria-label") || "")
      .trim()
      .slice(0, 80);
    const sectionName = link.closest("section, footer")?.id || "global";
    const parameters = { button_text: buttonText, section_name: sectionName };

    if (href.startsWith("mailto:")) recordLeadSignal("email_click", parameters);
    if (href.startsWith("tel:")) recordLeadSignal("phone_click", parameters);
    if (href.includes("linkedin.com")) recordLeadSignal("linkedin_click", parameters);
    if (href.endsWith(".vcf")) recordLeadSignal("vcard_download", parameters);
    if (href === "#consultation") trackAnalyticsEvent("consultation_link_click", parameters);
    if (href === "#consultation" || href.startsWith("mailto:") || href.startsWith("tel:")) {
      trackAnalyticsEvent("contact_click", { ...parameters, link_type: href.split(":")[0] || "anchor" });
    }
  });

  const sectionEvents = {
    approach: "approach_section_view",
    "client-experience": "services_section_view",
    consultation: "contact_section_view"
  };
  if (!("IntersectionObserver" in window)) return;
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting || entry.target.dataset.analyticsViewed === "true") return;
      entry.target.dataset.analyticsViewed = "true";
      recordLeadSignal(sectionEvents[entry.target.id], { section_name: entry.target.id });
    });
  }, { threshold: 0.45 });
  Object.keys(sectionEvents).forEach((id) => {
    const section = document.querySelector(`#${id}`);
    if (section) sectionObserver.observe(section);
  });

  const scrollMilestones = new Set();
  window.addEventListener("scroll", () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollable <= 0) return;
    const percent = Math.round((window.scrollY / scrollable) * 100);
    [50, 75, 90].forEach((milestone) => {
      if (percent < milestone || scrollMilestones.has(milestone)) return;
      scrollMilestones.add(milestone);
      recordLeadSignal(`scroll_${milestone}`, { percent_scrolled: milestone });
    });
  }, { passive: true });

  window.setTimeout(() => recordLeadSignal("long_session_2min"), 2 * 60 * 1000);
  window.setTimeout(() => recordLeadSignal("long_session_5min"), 5 * 60 * 1000);
}

configureAnalyticsConsent();
})();

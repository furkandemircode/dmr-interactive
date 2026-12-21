/* DMR Interactive — optional Google Analytics 4 */
(() => {
  "use strict";
  const ID = "G-KSZQ2NCFQ0";
  const KEY = "dmr-interactive-analytics-consent-v1";
  const ROOT = "/dmr-interactive/";
  const DENIED = {analytics_storage:"denied", ad_storage:"denied", ad_user_data:"denied", ad_personalization:"denied"};
  const GRANTED = {...DENIED, analytics_storage:"granted"};
  const ttl = 180 * 24 * 60 * 60 * 1000;
  let consent = null;
  let loaded = false;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && saved.expires > Date.now() && ["allow","decline"].includes(saved.choice)) consent = saved.choice;
  } catch (_) {}
  window["ga-disable-" + ID] = consent !== "allow";
  function safePageUrl() {
    const clean = new URL(location.pathname, location.origin);
    const incoming = new URL(location.href);
    for (const key of ["utm_source","utm_medium","utm_campaign","utm_content","utm_term"]) {
      const value = incoming.searchParams.get(key);
      // Keep short campaign labels; do not forward arbitrary query parameters.
      if (value && /^[a-zA-Z0-9 ._~-]{1,100}$/.test(value)) clean.searchParams.set(key, value);
    }
    return clean.href;
  }
  function safeReferrer() {
    try {
      const url = new URL(document.referrer);
      return url.origin !== location.origin ? url.origin + "/" : url.origin + url.pathname;
    } catch (_) { return ""; }
  }
  function startAnalytics() {
    if (loaded || consent !== "allow") return;
    loaded = true;
    window["ga-disable-" + ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", DENIED);
    window.gtag("consent", "update", GRANTED);
    window.gtag("js", new Date());
    window.gtag("set", {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_path: ROOT,
      cookie_prefix: "dmr",
      cookie_expires: 15552000,
      cookie_update: false
    });
    window.gtag("config", ID, {
      page_location: safePageUrl(),
      page_referrer: safeReferrer()
    });
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
    document.head.appendChild(tag);
  }
  function clearAnalyticsCookies() {
    // Delete only this site's prefixed Analytics cookies, not cookies of other GitHub Pages sites.
    for (const cookie of document.cookie.split(";")) {
      const name = cookie.split("=")[0].trim();
      if (/^(?:dmr_ga|dmr_gac|dmr__ga|dmr__gac)(?:_|$)/.test(name)) {
        document.cookie = name + "=; Max-Age=0; Path=" + ROOT + "; SameSite=Lax; Secure";
        document.cookie = name + "=; Max-Age=0; Path=" + ROOT + "; Domain=" + location.hostname + "; SameSite=Lax; Secure";
      }
    }
  }
  function choose(next) {
    const wasAllowed = consent === "allow";
    consent = next;
    try { localStorage.setItem(KEY, JSON.stringify({choice:next,expires:Date.now()+ttl})); } catch (_) {}
    panel.hidden = true;
    if (next === "allow") startAnalytics();
    else {
      window["ga-disable-" + ID] = true;
      clearAnalyticsCookies();
      if (wasAllowed && loaded) location.reload();
    }
  }
  const styles = document.createElement("style");
  styles.textContent = `
    #dmr-analytics-panel[hidden] {display:none!important}
    #dmr-analytics-panel {position:fixed;bottom:16px;right:16px;z-index:1000;width:min(420px,calc(100% - 32px));max-height:calc(100dvh - 32px);overflow:auto;box-sizing:border-box;background:#171f29;color:#f5f5f4;border:1px solid #455463;border-radius:12px;box-shadow:0 12px 36px #0007;padding:16px 18px;font:14px/1.5 system-ui,sans-serif}
    #dmr-analytics-panel h2 {font:700 16px/1.4 system-ui,sans-serif;margin:0 0 6px;color:#f5f5f4}
    #dmr-analytics-panel p {margin:0 0 12px;color:#c1cbd6}
    #dmr-analytics-panel a {color:#ffad69;text-decoration:underline}
    #dmr-analytics-panel .dmr-analytics-actions {display:flex;gap:8px;flex-wrap:wrap}
    #dmr-analytics-panel button {flex:1 1 120px;min-height:42px;padding:9px 12px;background:#22303d;color:#f5f5f4;border:1px solid #576878;border-radius:7px;font:600 14px system-ui,sans-serif;cursor:pointer}
    #dmr-analytics-panel button:hover {border-color:#ff8622}
    #dmr-analytics-panel button:focus-visible,.dmr-analytics-settings:focus-visible {outline:2px solid #ff8622;outline-offset:3px}
    .dmr-analytics-settings {display:inline-block;background:none;border:0;padding:0;color:#b2bdca;text-decoration:underline;cursor:pointer;font:inherit}
    .dmr-analytics-settings-wrap {font-size:13px;color:#b2bdca;margin:12px 0}
  `;
  document.head.appendChild(styles);
  const panel = document.createElement("section");
  panel.id = "dmr-analytics-panel";
  panel.setAttribute("aria-labelledby","dmr-analytics-title");
  panel.innerHTML = '<h2 id="dmr-analytics-title">Optional analytics</h2><p>We use Google Analytics, with your permission, to understand website visits, traffic sources and preview clicks. Analytics cookies are optional; the site and demos work without them. <a href="' + ROOT + 'analytics-privacy.html">Details</a></p><div class="dmr-analytics-actions"><button type="button" data-choice="decline">Decline</button><button type="button" data-choice="allow">Allow analytics</button></div>';
  panel.hidden = consent !== null;
  document.body.appendChild(panel);
  panel.querySelectorAll("button[data-choice]").forEach(button => button.addEventListener("click", () => choose(button.dataset.choice)));
  document.querySelectorAll("[data-analytics-settings]").forEach(button => button.addEventListener("click", () => {
    panel.hidden = false;
    panel.querySelector("button").focus();
  }));
  document.addEventListener("click", event => {
    if (consent !== "allow" || typeof window.gtag !== "function") return;
    const target = event.target instanceof Element ? event.target.closest("[data-analytics-event]") : null;
    if (target) {
      window.gtag("event",target.dataset.analyticsEvent,{send_to:ID});
      return;
    }
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!link) return;
    // Future Asset Store links will be tracked automatically.
    try {
      const href = new URL(link.href);
      if (href.hostname === "assetstore.unity.com") {
        window.gtag("event","asset_store_click",{send_to:ID,link_url:href.origin + href.pathname});
      }
    } catch (_) {}
  }, true);
  if (consent === "allow") startAnalytics();
})();

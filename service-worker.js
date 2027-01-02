const CACHE_NAME = "crewforge-v334";
const APP_SHELL = [
  "./",
  "./index.html",
  "./qr-codes/",
  "./qr-codes/crewforge.svg",
  "./qr-codes/worker-report.svg",
  "./styles.css?v=321",
  "./foundation-progress.js?v=177",
  "./ira-compliance.js?v=177",
  "./shop-inspections.js?v=279",
  "./field-audit-templates.js?v=205",
  "./annual-evaluations.js?v=284",
  "./safety-audit-scoring.js?v=200",
  "./safety-audits.js?v=284",
  "./priority-guide.js?v=303",
  "./priority-guide.css?v=303",
  "./worker-inbox.js?v=334",
  "./training-rubrics.js?v=220",
  "./vendor/lz-string.min.js?v=1.5.0",
  "./vendor/training-qr.min.js?v=1.5.4",
  "./vendor/exceljs-4.4.0.min.js",
  "./vendor/pdf-lib-1.17.1.min.js",
  "./safety-mail.js?v=324",
  "./installation.css?v=295",
  "./installation-source.js?v=293",
  "./installation.js?v=321",
  "./field-kit.js?v=332",
  "./custom-access.js?v=301",
  "./toolbox-talks.js?v=324",
  "./toolbox-topics.js?v=1",
  "./toolbox-topics.css?v=1",
  "./osha-recordkeeping.js?v=318",
  "./assets/osha-recordkeeping-forms.pdf?v=318",
  "./employee-roster.js?v=330",
  "./safety-planning.js?v=334",
  "./script.js?v=334",
  "./muster.js?v=328",
  "./muster/",
  "./muster/arrival.js?v=328",
  "./report/",
  "./manifest-report.webmanifest?v=271",
  "./assets/worker-report-bg.jpg",
  "./assets/foundation-bg.jpg",
  "./worker-report/",
  "./toolbox/",
  "./toolbox/toolbox.css?v=4",
  "./toolbox/toolbox.js?v=4",
  "./worker-report/report.css?v=281",
  "./report-photos.js?v=271",
  "./worker-report/report.js?v=324",
  "./near-miss/",
  "./near-miss/report.css",
  "./near-miss/report.js?v=303",
  "./assets/valor-near-miss-qr.png",
  "./manifest.webmanifest?v=68",
  "./assets/crewforge-app-icon.png?v=68",
  "./assets/crewforge-logo-lockup.png?v=68",
  "./assets/crewforge-logo-lockup.png",
  "./assets/valor-steel-logo.png",
  "./assets/certificate-reliable-rebar.png",
  "./assets/certificate-valor-steel.png",
  "./assets/pillar-safety.png?v=68",
  "./assets/pillar-production.png?v=68",
  "./assets/pillar-labor.png?v=68",
  "./assets/crewforge-favicon.png?v=68",
  "./assets/laurel-wind-foundation-map.jpg",
  "./assets/accident-body-front.png",
  "./assets/accident-body-back.png",
  "./assets/accident-left-hand.png",
  "./assets/accident-right-hand.png",
  "./assets/badge-auto-bender.png",
  "./assets/badge-overhead-crane.png",
  "./assets/badge-double-bender.png",
  "./assets/badge-radius-bender.png",
  "./assets/badge-rebar-bender.png",
  "./assets/badge-shear-line.png",
  "./assets/badge-spiral-bender.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html")))
  );
});

// 화면을 고쳐 올릴 때마다 아래 숫자를 1 올릴 것(올리지 않으면 폰에 새 화면이 늦게 보임)
const CACHE = "gangnaru-parking-v7";
const FONTS = "gangnaru-parking-fonts-v1";
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // reload: 폰에 남은 옛 파일이 아니라 새 파일로 채움
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    // 같은 주소(github.io)에 있는 다른 앱의 저장분은 건드리지 않음
    caches.keys().then((keys) =>
      Promise.all(keys
        .filter((key) => key.startsWith("gangnaru-parking-") && key !== CACHE && key !== FONTS)
        .map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

// 저장해 둔 것을 바로 보여 주고(신호 없는 지하에서도 열림), 뒤에서 새것을 받아 둠
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const isFont = FONT_HOSTS.includes(url.hostname);
  if (url.origin !== self.location.origin && !isFont) return;

  const open = caches.open(isFont ? FONTS : CACHE);
  const cached = open.then((cache) => cache.match(event.request, { ignoreSearch: !isFont }));
  // no-cache: 폰에 10분쯤 남는 옛 파일을 새것으로 잘못 알고 담지 않게
  const network = (isFont ? fetch(event.request) : fetch(event.request, { cache: "no-cache" })).then((response) => {
    if (response && response.status === 200) {
      const copy = response.clone();
      event.waitUntil(open.then((cache) => cache.put(isFont ? event.request : url.origin + url.pathname, copy)));
    }
    return response;
  });
  event.waitUntil(network.catch(() => {}));
  event.respondWith(cached.then((hit) => hit || network));
});

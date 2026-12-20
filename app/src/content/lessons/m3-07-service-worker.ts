import type { Lesson } from '../../types';

export const m3_07_service_worker: Lesson = {
  slug: 'm3-07-service-worker',
  module: 3,
  order: 7,
  code: '3.7',
  title: 'Service Worker & Web Push',
  subtitle: 'Lập trình proxy ngay trong trình duyệt: chặn fetch, 3 chiến lược Cache-First / Network-First / SWR, ứng dụng PWA chạy offline và Web Push qua VAPID / FCM / APNs.',
  minutes: 20,
  level: 'advanced',
  outcomes: [
    'Giải thích vòng đời Service Worker (`register → install → waiting → activate`) và vai trò proxy mạng nằm giữa trang web và Internet',
    'Chọn và triển khai đúng 3 chiến lược cache: **Cache-First**, **Network-First** và **Stale-While-Revalidate**',
    'Hiểu cách xây dựng **PWA** cài được lên màn hình chính và hoạt động mượt khi rớt mạng (Offline-first)',
    'Vẽ được luồng gửi thông báo đẩy **Web Push API** ngay cả khi đã đóng tab nhờ **VAPID**, **Push Service (FCM/APNs)** và Service Worker',
  ],
  nodes: [
    { id: 'page', kind: 'browser', label: 'Trang Web (Tab)', sublabel: 'Main Thread', x: 130, y: 155 },
    { id: 'sw', kind: 'router', label: 'Service Worker', sublabel: 'Proxy chạy nền (HTTPS)', x: 450, y: 235 },
    { id: 'cache', kind: 'cache', label: 'Cache Storage', sublabel: 'HTML / JS / Ảnh offline', x: 450, y: 380 },
    { id: 'api', kind: 'server', label: 'App Server', sublabel: 'API + VAPID Key', x: 840, y: 145 },
    { id: 'push', kind: 'queue', label: 'Push Service', sublabel: 'FCM / APNs / Mozilla', x: 840, y: 340 },
  ],
  edges: [
    { from: 'page', to: 'sw', label: 'Chặn mọi fetch()' },
    { from: 'sw', to: 'cache', label: 'Đọc / Ghi Cache API' },
    { from: 'sw', to: 'api', label: 'Chuyển tiếp ra mạng' },
    { from: 'api', to: 'push', label: 'Gửi Push ký VAPID' },
    { from: 'push', to: 'sw', label: 'Đánh thức SW nền!', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Mất 4G trong thang máy là hiện "Khủng long mất mạng", đóng tab là mất thông báo!',
      shortTitle: 'Mất mạng',
      phase: 'problem',
      body: 'Web truyền thống phụ thuộc 100% vào kết nối Internet liên tục và vòng đời của Tab. Hễ rớt Wi-Fi là trắng xóa lỗi mạng, hễ người dùng đóng tab là không có cách nào hiện thông báo đơn hàng hay tin nhắn mới như app di động native.',
      visibleNodes: ['page', 'api'],
      highlight: ['page'],
      packets: [
        { from: 'page', to: 'api', type: 'lost', label: 'Mất 4G → ERR_INTERNET_DISCONNECTED' },
      ],
      metrics: { 'Offline': 'Chết trắng', 'Đóng Tab': 'Không nhận được thông báo' },
    },
    {
      title: 'Cài đặt `Service Worker`: Trạm Proxy lập trình được chạy ở luồng nền (bắt buộc HTTPS)',
      shortTitle: 'Vòng đời SW',
      phase: 'setup',
      body: 'Trang web đăng ký `navigator.serviceWorker.register("/sw.js")`. Ở bước `install`, Service Worker tải trước vỏ ứng dụng (**Precache**) vào `Cache Storage`. Vì quyền lực chặn mọi request quá lớn, trình duyệt **bắt buộc HTTPS** (trừ `localhost`).',
      callouts: [
        {
          kind: 'key',
          title: 'SW chạy tách biệt hoàn toàn với DOM',
          text: 'Service Worker chạy trên một luồng riêng (Worker Thread), **không truy cập được DOM hay `localStorage`**, nhưng vẫn sống độc lập kể cả khi bạn đóng sạch các tab web!',
        },
      ],
      visibleNodes: ['page', 'sw', 'cache'],
      highlight: ['sw', 'cache'],
      packets: [
        { from: 'page', to: 'sw', type: 'syn', label: 'register("/sw.js")' },
        { from: 'sw', to: 'cache', type: 'event', label: 'install: Precache App Shell' },
      ],
      metrics: { 'Bắt buộc': 'HTTPS (chống MITM)', 'Trạng thái': 'install → activate' },
    },
    {
      title: 'Chiến lược 1 & 2: `Cache-First` (Ảnh/Font) vs `Network-First` (Tin tức/Đơn hàng)',
      shortTitle: 'Cache/Network',
      phase: 'solution',
      body: 'Khi trang web gọi `fetch()`, **Service Worker chặn ở giữa**! Với ảnh/JS đã có hash, SW dùng **Cache-First** (trả ngay 0 ms từ `Cache Storage`, rớt mạng vẫn chạy!). Với API đơn hàng, SW dùng **Network-First** (hỏi mạng trước cho mới; chỉ khi rớt mạng mới lùi về trả bản cache cũ).',
      visibleNodes: ['page', 'sw', 'cache', 'api'],
      highlight: ['sw', 'cache'],
      packets: [
        { from: 'page', to: 'sw', type: 'request', label: 'GET /logo.png (Chặn!)' },
        { from: 'sw', to: 'cache', type: 'response', label: 'Cache-First → Trả ngay 1 ms!' },
        { from: 'sw', to: 'api', type: 'request', label: 'GET /api/orders (Network-First)' },
      ],
      metrics: { 'Cache-First': 'Siêu nhanh + Offline', 'Network-First': 'Ưu tiên dữ liệu mới' },
    },
    {
      title: 'Chiến lược 3: `Stale-While-Revalidate` (SWR) — nhanh tức thì mà vẫn luôn tự làm mới!',
      shortTitle: 'SWR Pattern',
      phase: 'solution',
      body: 'Với avatar người dùng hay bảng tin, **Stale-While-Revalidate** trả NGAY lập tức bản cũ trong `Cache Storage` cho người dùng (0 ms), đồng thời âm thầm gọi ra mạng tải bản mới về cập nhật lại kho cache cho lần mở sau!',
      visibleNodes: ['page', 'sw', 'cache', 'api'],
      highlight: ['sw', 'api'],
      packets: [
        { from: 'page', to: 'sw', type: 'request', label: 'GET /api/feed' },
        { from: 'sw', to: 'page', type: 'response', label: '1. Trả bản cache ngay (2 ms!)' },
        { from: 'sw', to: 'api', type: 'event', label: '2. Âm thầm tải bản mới lưu vào Cache' },
      ],
      metrics: { 'Độ trễ cảm nhận': '≈ 0 ms', 'Độ tươi': 'Tự cập nhật nền' },
    },
    {
      title: '`Web Push API`: Đánh thức Service Worker hiện thông báo dù đã ĐÓNG TAB!',
      shortTitle: 'Web Push',
      phase: 'solution',
      body: 'Khi người dùng bấm "Cho phép thông báo", trình duyệt cấp 1 `PushSubscription` (chứa endpoint của **FCM** trên Chrome hoặc **APNs** trên Safari). Khi có đơn mới, App Server ký yêu cầu bằng khóa bí mật **VAPID** gửi tới FCM/APNs → hệ điều hành đánh thức Service Worker chạy sự kiện `push` và bật `showNotification()`!',
      visibleNodes: ['page', 'sw', 'api', 'push'],
      highlight: ['push', 'sw'],
      packets: [
        { from: 'api', to: 'push', type: 'request', label: 'POST FCM Endpoint (ký VAPID + mã hóa E2E)' },
        { from: 'push', to: 'sw', type: 'event', label: 'Đánh thức SW dù đã đóng Tab!' },
        { from: 'sw', to: 'page', type: 'response', label: 'showNotification("Đơn hàng đang giao!")' },
      ],
      metrics: { 'Đóng Tab': 'Vẫn nhận thông báo!', 'Bảo mật nội dung': 'Mã hóa đầu cuối' },
    },
    {
      title: 'Tóm tắt: Service Worker + Web App Manifest = Trải nghiệm chuẩn App Native (PWA)',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Kết hợp **Service Worker** (offline + push) với file **`manifest.json`** (icon, màn hình khởi động, chế độ toàn màn hình) biến website thành **Progressive Web App (PWA)** — cài thẳng lên điện thoại không qua App Store, tải tức thì và không bao giờ chết vì rớt mạng chập chờn.',
      visibleNodes: ['page', 'sw', 'cache', 'api', 'push'],
      packets: [
        { from: 'page', to: 'sw', type: 'response', label: 'PWA: Offline + Tức thì + Web Push' },
      ],
      metrics: { 'Công cụ chuẩn': 'Workbox (Google) + Web Push VAPID' },
    },
  ],
  theory: {
    intro:
      '**Service Worker** là một tệp JavaScript đặc biệt chạy như một **máy chủ proxy lập trình được ngay bên trong trình duyệt**. Nó mở khóa 3 siêu năng lực vốn trước đây chỉ app di động native mới có: **chạy Offline**, **đồng bộ nền (Background Sync)** và **thông báo đẩy (Web Push)**.',
    beginnerAnalogy: {
      headline: 'Service Worker giống như "Anh quản gia thông minh" đứng gác ngay cổng nhà bạn 24/7!',
      story:
        '- Mỗi khi bạn (Trang web) muốn sai đi mua đồ ngoài siêu thị (`Internet / API`), anh quản gia (**Service Worker**) sẽ chặn lại ở cổng kiểm tra tủ đồ trong nhà (**Cache Storage**) trước:\n  - **Cache-First**: *"Bàn chải đánh răng & muối trong tủ có sẵn rồi, lấy dùng ngay trong 1 giây, khỏi ra chợ!"*\n  - **Network-First**: *"Giá vàng hôm nay phải chạy ra tiệm hỏi giá mới nhất; chỉ khi bão lớn đóng cửa tiệm (rớt mạng) mới đành xem tạm tờ báo giá hôm qua trong tủ!"*\n  - **Stale-While-Revalidate**: *"Đưa trước cho chủ tờ báo sáng nay đọc đỡ buồn ngay lập tức, rồi tôi chạy ù ra sạp mua số mới nhất cất sẵn vào tủ cho chút nữa đọc!"*\n- **Web Push**: Ngay cả khi bạn đã đi ngủ đóng cửa phòng (**đóng sạch Tab trình duyệt**), anh quản gia vẫn nghe tiếng chuông bưu tá (**FCM / APNs**) ngoài cổng, kiểm tra đúng chữ ký chính chủ (**VAPID**) rồi gõ cửa báo bạn: *"Đơn hàng Shopee tới cổng rồi ạ!"*',
      mapping: [
        { realLife: 'Anh quản gia đứng cổng 24/7 (kể cả khi chủ đã đóng phòng)', techConcept: 'Service Worker', meaning: 'Script chạy luồng nền chặn mọi `fetch`, quản lý cache và nhận sự kiện Push.' },
        { realLife: 'Tủ kho dự trữ hàng hóa ngay trong nhà', techConcept: '`Cache Storage`', meaning: 'Kho lưu cặp `Request → Response` để phục vụ tức thì kể cả khi offline.' },
        { realLife: 'Bưu tá của hãng Google/Apple giao thư tận cửa', techConcept: 'Push Service (FCM / APNs)', meaning: 'Hạ tầng trung gian duy trì 1 kết nối tiết kiệm pin duy nhất cho toàn bộ thiết bị.' },
        { realLife: 'Con dấu xác thực đúng công ty bạn gửi thư', techConcept: 'Khóa VAPID (Public/Private Key)', meaning: 'Chứng minh danh tính App Server với Push Service, chống kẻ lạ gửi spam Push.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh 3 chiến lược Caching kinh điển trong Service Worker',
        paragraphs: [
          'Đừng bao giờ áp dụng 1 chiến lược cho mọi URL! Một ứng dụng PWA chuyên nghiệp luôn định tuyến chiến lược theo loại tài nguyên:',
        ],
        table: {
          headers: ['Chiến lược', 'Luồng xử lý', 'Ưu / Nhược điểm', 'Áp dụng cho'],
          rows: [
            ['**Cache-First**', 'Tìm trong Cache → có trả luôn; không có mới ra mạng rồi lưu Cache', 'Nhanh nhất (≈ 1 ms), chạy offline 100%; nhưng dữ liệu không tự cập nhật nếu giữ nguyên URL', 'Ảnh, Font, JS/CSS có mã hash (`app.9f8a.js`)'],
            ['**Network-First**', 'Gọi mạng trước → thành công thì cập nhật Cache & trả; lỗi mạng mới trả từ Cache', 'Luôn ưu tiên dữ liệu mới nhất; nhưng mạng chập chờn (lie-fi) sẽ phải chờ lâu mới fallback', 'API đơn hàng, bài báo mới, file `index.html`'],
            ['**Stale-While-Revalidate (SWR)**', 'Trả bản Cache ngay lập tức + song song gọi mạng cập nhật âm thầm vào Cache', 'Cảm giác tức thì (~0 ms) và luôn tự làm mới sau 1 lượt; chấp nhận người dùng thấy bản cũ hơn 1 nhịp', 'Avatar, danh mục sản phẩm, bảng tin cộng đồng'],
          ],
        },
        code: {
          language: 'javascript',
          caption: 'Minh họa tối giản một Service Worker xử lý sự kiện fetch (SWR) và push',
          content: `// sw.js — Chạy trong Worker Thread (không có window hay document!)
const CACHE_NAME = 'app-v2';

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Chiến lược Stale-While-Revalidate cho API danh mục
  if (event.request.url.includes('/api/catalog')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(event.request);
        const networkPromise = fetch(event.request).then((res) => {
          if (res.ok) cache.put(event.request, res.clone()); // BẮT BUỘC .clone()!
          return res;
        });
        return cached || networkPromise;
      })
    );
  }
});

// Nhận Web Push ngay cả khi tất cả tab của trang web đã đóng!
self.addEventListener('push', (event) => {
  const data = event.data?.json() ?? { title: 'Thông báo mới', body: '' };
  event.waitUntil(
    self.registration.showNotification(data.title, { body: data.body, icon: '/icon-192.png' })
  );
});`,
        },
      },
      {
        heading: 'Cơ chế vòng đời Cập nhật Service Worker & Tại sao cần thận trọng với `skipWaiting()`',
        paragraphs: [
          'Khi bạn deploy file `sw.js` mới (chỉ cần thay đổi đúng 1 byte), trình duyệt tải nó về và chạy pha `install`, nhưng **KHÔNG lập tức thay thế Service Worker cũ đang phục vụ các tab mở sẵn** — bản mới sẽ nằm ở trạng thái **`waiting`** để tránh việc 1 tab đang chạy JS cũ lại nhận tài nguyên từ SW mới gây xung đột phiên bản!',
        ],
        bullets: [
          '**Cách an toàn nhất (Khuyên dùng)**: Khi phát hiện SW mới ở trạng thái `waiting`, hiển thị thanh thông báo nhỏ *"Đã có phiên bản mới — Bấm để cập nhật"*. Khi khách bấm, trang gửi `postMessage({ type: "SKIP_WAITING" })` để SW mới kích hoạt rồi `window.location.reload()`.',
          '**Dọn dẹp Cache cũ**: Trong sự kiện `activate`, luôn duyệt `caches.keys()` và xóa mọi cache mang tên phiên bản cũ (`app-v1`) để không làm đầy ổ đĩa của người dùng.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Thảm họa "Zombie Service Worker" — Bị kẹt vĩnh viễn bản web hỏng!',
        scenario: 'Developer đặt header `Cache-Control: max-age=31536000` (1 năm) cho chính file `/sw.js`, rồi deploy một bản `sw.js` bị lỗi cache hỏng `index.html`.',
        impact: 'Trình duyệt của khách tin rằng `sw.js` còn tươi 1 năm nên không tải bản vá lỗi về, đồng thời SW hỏng chặn luôn mọi request ra server — khách hàng bị kẹt vĩnh viễn ở trang web trắng xóa không thể tự phục hồi!',
        mitigation: 'TUYỆT ĐỐI cấu hình **`Cache-Control: no-cache`** (hoặc `max-age=0`) cho chính file `/sw.js`! Ngoài ra luôn giữ sẵn một phương án "Kill-Switch Service Worker" rỗng (`unregister()`) để giải cứu khẩn cấp khi cần.',
      },
      {
        title: 'Bẫy `Response.clone()` & Cache nhầm phản hồi lỗi `500` hoặc Opaque Response',
        scenario: 'Code viết `cache.put(req, res)` rồi `return res` mà quên `.clone()`, hoặc lưu thẳng mọi response mà không kiểm tra `res.ok`.',
        impact: 'Body của HTTP Response là một **ReadableStream chỉ đọc được 1 lần duy nhất** — không `.clone()` sẽ ném lỗi `TypeError: body stream already read`. Còn nếu lưu nhầm trang lỗi `500` hay `401` vào Cache-First, khách sẽ bị kẹt màn hình lỗi mãi mãi dù server đã sống lại!',
        mitigation: 'Luôn kiểm tra `if (res.ok && res.type === "basic")` (hoặc có chủ đích với CORS) và luôn gọi `res.clone()` trước khi đưa vào `cache.put()`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Xin quyền thông báo Web Push (`Notification.requestPermission()`)',
        junior: 'Vừa mở trang web lên giây đầu tiên đã bật ngay popup trình duyệt *"Website muốn gửi thông báo cho bạn"* — 90% người dùng phản xạ bấm **Chặn (Block)** vĩnh viễn!',
        senior: 'Không bao giờ gọi `requestPermission()` tự động khi mới tải trang! Chỉ hiện một hộp thoại UI mềm (Soft Prompt) giải thích giá trị (ví dụ *"Bật thông báo để biết khi tài xế sắp tới"*), và chỉ gọi API trình duyệt khi người dùng chủ động bấm nút "Bật ngay" (trên Safari iOS, đây còn là yêu cầu kỹ thuật bắt buộc!).',
      },
      {
        topic: 'Tự viết Service Worker bằng tay từ con số 0',
        junior: 'Tự viết vài trăm dòng code quản lý precache manifest, revision hash, giới hạn số lượng ảnh cache và xóa cache hết hạn → đầy lỗi vặt khó kiểm soát.',
        senior: 'Hiểu bản chất vòng đời SW & 3 chiến lược cache, nhưng lên Production sử dụng **Workbox** (hoặc `vite-plugin-pwa`) để tự sinh danh sách precache hash chuẩn xác và gắn plugin giới hạn dung lượng (`ExpirationPlugin`).',
      },
    ],
    myths: [
      {
        myth: 'Service Worker chạy Web Push bằng cách mở sẵn kết nối WebSocket từ máy chủ của bạn tới trình duyệt suốt 24/7.',
        truth:
          'Không! Nếu mỗi trang web bạn ghé đều giữ 1 kết nối WebSocket nền thì điện thoại sẽ hết sạch pin trong 2 tiếng. Thay vào đó, hệ điều hành/trình duyệt chỉ giữ **1 kết nối nền siêu tiết kiệm pin duy nhất** tới Push Service tập trung (Google FCM, Apple APNs, Mozilla Autopush). Server của bạn gửi tin (đã mã hóa đầu cuối + ký VAPID) tới FCM/APNs để chuyển tiếp xuống máy khách.',
      },
      {
        myth: 'iPhone / Safari iOS không hỗ trợ Web Push cho PWA.',
        truth:
          'Thông tin này đã lỗi thời! Từ **iOS 16.4 (năm 2023)** trở đi, Apple chính thức hỗ trợ **Web Push API qua APNs** cho các ứng dụng PWA đã được người dùng thêm vào màn hình chính (*Add to Home Screen*).',
      },
    ],
    references: [
      { label: 'MDN — Service Worker API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API' },
      { label: 'web.dev — The Service Worker Lifecycle & Caching Strategies', url: 'https://web.dev/articles/service-worker-lifecycle' },
      { label: 'MDN — Push API & RFC 8292 (VAPID)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Push_API' },
    ],
  },
  realWorld: [
    {
      app: 'Grab / Twitter (X) Lite / Spotify Web',
      tag: 'PWA Offline & Khởi động tức thì',
      title: 'Cách PWA giúp thị trường mạng 3G/4G yếu tăng tỷ lệ chuyển đổi lên hơn 50%',
      story:
        'Trên mạng di động không ổn định ở vùng ngoại ô hoặc hầm gửi xe, Twitter Lite và nhiều siêu ứng dụng Đông Nam Á dùng **Service Worker** cache sẵn toàn bộ vỏ ứng dụng (App Shell) + chiến lược **Stale-While-Revalidate** cho bảng tin. Người dùng mở icon trên màn hình chính là thấy ngay giao diện trong < 1 giây, đọc lại tin cũ kể cả khi mất sóng, và nếu bấm đăng bài lúc mất mạng thì **Background Sync** tự gửi lên ngay khi có sóng trở lại!',
      takeaway: 'Service Worker biến sự chập chờn của mạng di động từ "lỗi sập ứng dụng" thành trải nghiệm mượt mà không gián đoạn.',
    },
  ],
  lab: {
    summary: 'Kiểm tra Service Worker thực tế trong tab **Application** của Chrome DevTools, thử chế độ giả lập **Offline** và bắn thử một sự kiện **Push** giả lập ngay không cần backend!',
    tools: ['Chrome DevTools (Application → Service Workers & Cache Storage)'],
    steps: [
      {
        title: 'Kiểm tra Service Worker & giả lập rớt mạng (Offline)',
        instruction: 'Mở một trang PWA thực tế (ví dụ `web.dev` hoặc `squoosh.app`) → `F12` → tab **Application** → mục **Service Workers**. Tích vào ô **Offline** rồi bấm `F5` tải lại trang!',
        expectedOutput: 'Dù mạng đã ngắt hoàn toàn, trang PWA vẫn tải lên đầy đủ giao diện từ `Cache Storage` thay vì hiện con khủng long mất mạng!',
      },
      {
        title: 'Thử nút Push giả lập & Bypass for network',
        instruction: 'Trong cùng mục **Service Workers**, quan sát các nút công cụ debug quan trọng: **Update**, **Unregister**, **Update on reload** và ô nhập **Push** để gửi thử một payload JSON vào sự kiện `push` của Service Worker.',
        tip: 'Khi lập trình cục bộ, tích chọn **"Update on reload"** giúp mỗi lần nhấn `F5` trình duyệt tự kích hoạt ngay bản `sw.js` mới nhất mà không bị kẹt ở trạng thái `waiting`.',
      },
    ],
    reflectionQuestions: [
      'Tại sao Service Worker bắt buộc phải chạy trên HTTPS (trừ `localhost`), còn `localStorage` thì không?',
      'Nếu người dùng đang ở trong trang `/admin/index.html` mà bạn đăng ký Service Worker ở đường dẫn `/admin/sw.js`, Service Worker đó có chặn được request của trang chủ `/` không?',
    ],
  },
  quiz: [
    {
      id: 'm3-07-q1',
      kind: 'single',
      prompt: 'Vì sao trình duyệt **bắt buộc** Service Worker chỉ được hoạt động qua kết nối **HTTPS** (ngoại trừ `localhost` để lập trình)?',
      options: [
        'Vì HTTP không hỗ trợ định dạng file `.js`',
        'Vì Service Worker có quyền lực cực lớn: chặn và chỉnh sửa mọi HTTP request/response của toàn bộ Origin — nếu chạy qua HTTP dễ bị tấn công MITM cấy mã độc chiếm quyền vĩnh viễn!',
        'Vì Cache Storage chỉ hoạt động trên cổng 443',
        'Vì chuẩn JSON yêu cầu HTTPS',
      ],
      correctIndex: 1,
      explanation: 'Một kẻ tấn công chèn được `sw.js` giả qua Wi-Fi công cộng HTTP sẽ kiểm soát hoàn toàn trang web trên máy nạn nhân mãi mãi về sau — HTTPS ngăn chặn tuyệt đối rủi ro MITM này.',
    },
    {
      id: 'm3-07-q2',
      kind: 'single',
      prompt: 'Chiến lược caching nào của Service Worker trả về ngay bản lưu sẵn trong `Cache Storage` (≈ 0 ms) đồng thời âm thầm gọi mạng ở nền để cập nhật bản mới cho lần sau?',
      options: [
        'Cache-Only',
        'Network-First',
        'Stale-While-Revalidate (SWR)',
        'Network-Only',
      ],
      correctIndex: 2,
      explanation: '**Stale-While-Revalidate** tối ưu đồng thời tốc độ tức thì cho người dùng hiện tại và độ tươi dữ liệu cho lượt truy cập kế tiếp.',
    },
    {
      id: 'm3-07-q3',
      kind: 'incident',
      context: 'Đội Web vừa phát hành `sw.js` phiên bản 1 với `Cache-Control: public, max-age=31536000` trên Nginx. Sau đó họ phát hiện một bug nghiêm trọng trong `sw.js` và deploy bản sửa lỗi lên server, nhưng máy của khách hàng vẫn chạy bản cũ hỏng suốt nhiều tuần!',
      prompt: 'Nguyên nhân gốc rễ và cách cấu hình đúng cho file `/sw.js` là gì?',
      options: [
        'Vì trình duyệt không bao giờ cập nhật Service Worker sau khi cài đặt',
        'Vì `/sw.js` bị cache 1 năm nên trình duyệt không kiểm tra file mới → phải cấu hình `Cache-Control: no-cache` (hoặc `max-age=0`) cho `/sw.js` để trình duyệt luôn kiểm tra cập nhật',
        'Vì thiếu cờ `HttpOnly` trên `/sw.js`',
        'Vì phải đổi tên file thành `sw.v2.js` và lưu vào `localStorage`',
      ],
      correctIndex: 1,
      explanation: 'File kịch bản Service Worker (`/sw.js`) luôn phải được phục vụ với `Cache-Control: no-cache` để mỗi khi có bản vá, trình duyệt lập tức phát hiện thay đổi từng byte và cài đặt bản mới.',
    },
    {
      id: 'm3-07-q4',
      kind: 'single',
      prompt: 'Trong kiến trúc **Web Push API**, vai trò của cặp khóa **VAPID** là gì?',
      options: [
        'Tăng tốc độ tải ảnh trong Service Worker',
        'Xác thực danh tính App Server với Push Service (FCM/APNs) bằng chữ ký số JWT, đảm bảo chỉ đúng chủ nhân ứng dụng mới được phép gửi thông báo đẩy tới endpoint của người dùng',
        'Thay thế hoàn toàn chứng chỉ SSL/TLS của website',
        'Lưu mật khẩu đăng nhập trong IndexedDB',
      ],
      correctIndex: 1,
      explanation: 'VAPID (Voluntary Application Server Identification — RFC 8292) dùng cặp khóa bất đối xứng giúp Push Service kiểm chứng thông báo thực sự đến từ App Server hợp pháp.',
    },
    {
      id: 'm3-07-q5',
      kind: 'single',
      prompt: 'Điều nào sau đây là **SAI** về môi trường chạy của Service Worker?',
      options: [
        'Service Worker có thể truy cập `Cache Storage` và `IndexedDB`',
        'Service Worker có thể trực tiếp gọi `document.getElementById()` và `localStorage.getItem()`',
        'Service Worker chạy trên luồng nền riêng biệt, không làm chặn Main Thread của giao diện',
        'Service Worker có thể được đánh thức để nhận sự kiện `push` ngay cả khi người dùng đã đóng tab trình duyệt',
      ],
      correctIndex: 1,
      explanation: 'Service Worker chạy trong Worker context tách biệt hoàn toàn với trang web nên **KHÔNG có quyền truy cập DOM (`document`, `window`) lẫn `localStorage`** (vốn đồng bộ).',
    },
  ],
  interview: [
    {
      question: 'Tại sao gọi `cache.put(request, response)` xong rồi `return response` trong sự kiện `fetch` lại bị lỗi? Sửa thế nào?',
      answer:
        'Vì đối tượng `Response` chứa body dạng luồng dữ liệu (**ReadableStream**) chỉ có thể đọc (consume) đúng **1 lần duy nhất**. Nếu vừa đưa vào `cache.put()` vừa trả về cho trang web, luồng bị đọc 2 lần và văng lỗi `TypeError`. Phải gọi `cache.put(request, response.clone())` trước khi `return response`.',
    },
    {
      question: 'Trình bày tóm tắt toàn bộ quy trình 4 bước để gửi một thông báo **Web Push** tới trình duyệt người dùng khi họ đã tắt web.',
      answer:
        '1) Trang web xin quyền `Notification.requestPermission()` và gọi `swRegistration.pushManager.subscribe({ applicationServerKey: vapidPublicKey })`. 2) Trình duyệt trả về đối tượng `PushSubscription` (chứa URL endpoint của FCM/APNs + khóa mã hóa `p256dh` & `auth`), Frontend gửi lưu về Backend DB. 3) Khi có sự kiện mới, Backend mã hóa payload bằng khóa `p256dh`/`auth`, ký header bằng `vapidPrivateKey` rồi gửi HTTP POST tới endpoint của FCM/APNs. 4) FCM/APNs đẩy xuống thiết bị, đánh thức Service Worker chạy sự kiện `push` và gọi `self.registration.showNotification(...)`.',
    },
  ],
  deliverable: {
    title: 'Thiết kế ma trận Caching & Offline Fallback cho ứng dụng PWA Giao đồ ăn',
    brief: `Bạn thiết kế Service Worker cho web PWA đặt đồ ăn gồm 5 nhóm tài nguyên:
1) Vỏ ứng dụng & file tĩnh có hash (\`/assets/app.8f2c.js\`, \`/fonts/inter.woff2\`)
2) Ảnh món ăn từ CDN (\`https://cdn.food.vn/dishes/*.webp\`)
3) API thực đơn quán (\`/api/restaurants/:id/menu\`)
4) API trạng thái đơn hàng trực tiếp & thanh toán (\`/api/orders/:id/status\`, \`POST /api/checkout\`)
5) Trang HTML điều hướng khi khách rớt mạng hoàn toàn (\`navigation request\`).
Hãy chỉ định chiến lược SW cho từng nhóm (kèm chính sách giới hạn cache / xử lý lỗi mạng) và nêu cấu hình HTTP cache cho chính file \`/sw.js\`.`,
    rubric: [
      '35% Chọn đúng chiến lược cho từng nhóm: Cache-First (assets/ảnh), SWR (menu), Network-First hoặc Network-Only (trạng thái đơn/POST thanh toán)',
      '35% Có phương án Offline Fallback page cho navigation, không cache `POST` thanh toán và có giới hạn số lượng ảnh cache (eviction/LRU)',
      '30% Chỉ rõ `Cache-Control: no-cache` cho `/sw.js` và chiến lược dọn cache phiên bản cũ ở pha `activate`',
    ],
    sampleSolution: `1) **Assets có hash (\`/assets/*\`, fonts)** → **Precache + Cache-First**: Tải tức thì ~1 ms, chạy 100% offline.
2) **Ảnh món ăn CDN** → **Cache-First + Giới hạn tối đa 150 ảnh / 7 ngày (LRU)**: Tránh tải lại ảnh nặng trên 4G và tránh làm đầy dung lượng điện thoại khách.
3) **API thực đơn quán** → **Stale-While-Revalidate**: Mở quán thấy thực đơn ngay lập tức (0 ms), đồng thời cập nhật giá/món hết hàng mới nhất ở nền.
4) **Trạng thái đơn & \`POST /api/checkout\`** → **Network-Only** (tuyệt đối KHÔNG cache \`POST\` thanh toán; riêng \`GET /status\` có thể Network-First hoặc báo banner "Đang mất kết nối, đang thử kết nối lại...").
5) **Navigation khi mất mạng** → **Network-First fallback về \`/offline.html\`** đã precache sẵn ở bước \`install\`.
6) **Chính file \`/sw.js\`** → Bắt buộc đặt \`Cache-Control: no-cache\` trên server và xóa sạch cache version cũ trong sự kiện \`activate\`.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu người dùng đang mở 1 ứng dụng PWA có nhiều file JS tách mảnh (code-splitting), tại sao gọi `self.skipWaiting()` mù quáng ngay trong pha `install` có thể làm ứng dụng bị lỗi trắng màn hình?',
      expectedPoints: 'Vì tab đang mở sẵn đang chạy `index.html` của phiên bản `v1` (tham chiếu tới `chunk-abc.js`), trong khi SW `v2` nhảy vào chiếm quyền ngay lập tức và xóa sạch cache `v1` ở bước `activate`. Khi khách bấm sang màn hình mới, trình duyệt tải `chunk-abc.js` bị 404 (đã bị xóa khỏi server lẫn cache) → sập ứng dụng! Giải pháp là chỉ `skipWaiting()` khi người dùng đồng ý reload trang, hoặc giữ lại bản cache cũ cho tới khi đóng tab.',
    },
    {
      role: 'Security Lead',
      question: 'Trong luồng Web Push, máy chủ của Google (FCM) hoặc Apple (APNs) có đọc được nội dung tin nhắn riêng tư (ví dụ số tiền giao dịch hay nội dung chat) mà Backend bạn gửi qua họ không?',
      expectedPoints: 'KHÔNG! Theo chuẩn RFC 8291 (Message Encryption for Web Push), payload được **mã hóa đầu cuối (End-to-End Encrypted)** trên App Server bằng khóa công khai `p256dh` và bí mật `auth` do chính trình duyệt người dùng tạo ra. Push Service (FCM/APNs) chỉ thấy một khối dữ liệu mã hóa vô nghĩa và chỉ làm nhiệm vụ chuyển phát đến đúng thiết bị để trình duyệt tự giải mã.',
    },
  ],
};

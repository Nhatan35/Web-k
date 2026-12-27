import type { Lesson } from '../../types';

export const m3_07_service_worker: Lesson = {
  slug: 'm3-07-service-worker',
  module: 3,
  order: 7,
  code: '3.7',
  title: 'Service Worker & Web Push',
  subtitle: 'Lập trình trạm proxy mạng ngay trong trình duyệt: vòng đời install/waiting/activate, 3 chiến lược Cache-First / Network-First / SWR, ứng dụng PWA offline và Web Push qua VAPID / FCM / APNs.',
  minutes: 25,
  level: 'advanced',
  practicalGoal: {
    goal: 'Thiết kế và vận hành an toàn một Service Worker cho ứng dụng PWA chạy được khi mất mạng, tối ưu tốc độ tải bằng 3 chiến lược cache chuẩn và triển khai Web Push thông báo ngay cả khi người dùng đã đóng tab mà không bao giờ gây sự cố "Zombie Service Worker".',
    applications: [
      {
        situation: 'Xây dựng web bán hàng POS, đặt đồ ăn hoặc đọc tin tức phải mở được ngay trong thang máy hay tầng hầm mất 4G',
        howYouUseIt: 'Cài đặt Service Worker với Workbox để Precache vỏ ứng dụng (`App Shell`), dùng `Cache-First` cho ảnh/font có hash và `Stale-While-Revalidate` cho thực đơn/bảng tin.',
      },
      {
        situation: 'Triển khai thông báo đẩy trạng thái đơn hàng hoặc tin nhắn mới trên trình duyệt mà không ép khách cài app từ App Store',
        howYouUseIt: 'Tích hợp Web Push API ký xác thực bằng cặp khóa `VAPID` qua FCM/APNs, chỉ xin quyền thông báo bằng Soft Prompt đúng ngữ cảnh để tránh bị khách bấm Block vĩnh viễn.',
      },
      {
        situation: 'Cứu hỏa sự cố production khi khách hàng bị kẹt vĩnh viễn ở phiên bản web cũ sau khi deploy',
        howYouUseIt: 'Kiểm tra ngay header `Cache-Control: no-cache` của `/sw.js`, quản lý luồng `waiting → skipWaiting()` an toàn và chuẩn bị sẵn "Kill-Switch Service Worker" để giải cứu khẩn cấp.',
      },
    ],
    usedBy: ['Frontend Developer', 'Full-Stack Developer', 'Mobile / PWA Architect', 'SRE / DevOps Engineer'],
  },
  outcomes: [
    'Giải thích tường minh vòng đời Service Worker (`register → install → waiting → activate → fetch/push`) và lý do bắt buộc chạy trên **HTTPS** cùng luồng nền độc lập không chạm DOM',
    'Phân biệt và áp dụng chính xác 3 chiến lược caching kinh điển (**Cache-First**, **Network-First**, **Stale-While-Revalidate**) kết hợp quản lý `Response.clone()` và giới hạn dung lượng Cache',
    'Vẽ và trình bày đầy đủ luồng gửi thông báo đẩy **Web Push API** kể cả khi đã đóng Tab nhờ **PushSubscription**, cặp khóa **VAPID**, **Push Service (FCM/APNs)** và mã hóa đầu cuối RFC 8291',
    'Phòng tránh các sự cố production chết người như **Zombie Service Worker**, lỗi trắng trang do `skipWaiting()` mù quáng khi code-splitting và cache nhầm trang lỗi `500`',
  ],
  nodes: [
    { id: 'page', kind: 'browser', label: 'Trang Web (Tab)', sublabel: 'Main Thread + DOM', x: 130, y: 150 },
    { id: 'device', kind: 'phone', label: 'Màn hình OS / PWA', sublabel: 'Thông báo & Icon App', x: 130, y: 345 },
    { id: 'sw', kind: 'router', label: 'Service Worker', sublabel: 'Proxy chạy nền (HTTPS)', x: 465, y: 225 },
    { id: 'cache', kind: 'cache', label: 'Cache Storage', sublabel: 'HTML / JS / Ảnh offline', x: 465, y: 375 },
    { id: 'api', kind: 'server', label: 'App Server', sublabel: 'API + VAPID Private Key', x: 840, y: 145 },
    { id: 'push', kind: 'queue', label: 'Push Service', sublabel: 'FCM / APNs / Autopush', x: 840, y: 345 },
  ],
  edges: [
    { from: 'page', to: 'sw', label: 'Chặn mọi fetch()' },
    { from: 'sw', to: 'device', label: 'showNotification()' },
    { from: 'sw', to: 'cache', label: 'Đọc / Ghi Cache API' },
    { from: 'sw', to: 'api', label: 'Chuyển tiếp ra mạng' },
    { from: 'api', to: 'push', label: 'Gửi Push ký VAPID + E2E' },
    { from: 'push', to: 'sw', label: 'Đánh thức SW nền!', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Mất 4G trong thang máy là gặp "Khủng long mất mạng", đóng Tab là im bặt thông báo!',
      shortTitle: 'Mất mạng 4G',
      phase: 'problem',
      body: 'Trang web truyền thống lệ thuộc 100% vào kết nối Internet liên tục và vòng đời của Tab trình duyệt. Chỉ cần điện thoại xuống hầm gửi xe mất sóng 3 giây là màn hình hiện lỗi `ERR_INTERNET_DISCONNECTED`, còn hễ người dùng đóng Tab là website hoàn toàn "tắt tiếng", không thể gửi thông báo đơn hàng như app di động.',
      visibleNodes: ['page', 'api'],
      highlight: ['page'],
      packets: [
        { from: 'page', to: 'api', type: 'lost', label: 'Rớt sóng 4G → ERR_INTERNET_DISCONNECTED' },
      ],
      metrics: { 'Khi Offline': 'Màn hình lỗi trắng', 'Khi đóng Tab': 'Mất hoàn toàn kết nối' },
    },
    {
      title: '`Service Worker`: Trạm Proxy mạng lập trình được nằm ngay trong trình duyệt (bắt buộc HTTPS)',
      shortTitle: 'Proxy HTTPS',
      phase: 'setup',
      body: 'Service Worker là một file JS đặc biệt đứng chặn ở giữa **Trang Web** và **Internet**. Mọi request `fetch()` từ trang web đều đi qua nó trước! Vì quyền lực chặn và sửa mọi phản hồi mạng quá lớn (nếu bị tin tặc chèn giả qua Wi-Fi công cộng thì mất trang vĩnh viễn), trình duyệt **bắt buộc HTTPS** (chỉ miễn trừ `localhost` lúc dev).',
      callouts: [
        {
          kind: 'key',
          title: 'Luồng nền hoàn toàn tách biệt với DOM',
          text: 'Service Worker chạy trên một **Worker Thread** riêng biệt: nó **KHÔNG có `window`, `document` hay `localStorage`**, nhưng đổi lại không bao giờ làm đơ UI và vẫn có thể được hệ điều hành đánh thức dù bạn đã đóng sạch Tab!',
        },
      ],
      visibleNodes: ['page', 'sw', 'api'],
      highlight: ['sw'],
      packets: [
        { from: 'page', to: 'sw', type: 'syn', label: 'navigator.serviceWorker.register("/sw.js")' },
      ],
      metrics: { 'Yêu cầu bảo mật': 'Bắt buộc HTTPS', 'Truy cập DOM': 'Không (Worker Thread)' },
    },
    {
      title: 'Vòng đời SW: `install` (Precache) → `waiting` (An toàn) → `activate` (Dọn cache cũ)',
      shortTitle: 'Vòng đời SW',
      phase: 'setup',
      body: 'Sau khi đăng ký, SW chạy pha `install` để tải sẵn vỏ ứng dụng (`index.html`, `app.js`, `offline.html`) cất vào `Cache Storage` (**Precache**). Khi bạn deploy bản `sw.js` mới, nó **KHÔNG lập tức giết bản cũ** đang phục vụ tab mở sẵn mà nằm chờ ở trạng thái **`waiting`** cho tới khi các tab cũ đóng lại (hoặc khách bấm nút "Cập nhật") rồi mới chạy `activate` dọn cache cũ!',
      visibleNodes: ['page', 'sw', 'cache'],
      highlight: ['sw', 'cache'],
      packets: [
        { from: 'sw', to: 'cache', type: 'event', label: 'install: Precache App Shell v2' },
        { from: 'sw', to: 'cache', type: 'response', label: 'activate: Xóa cache v1 cũ' },
      ],
      metrics: { 'Trạng thái': 'install → waiting → activate', 'Cơ chế chống vỡ app': 'Trạng thái waiting' },
    },
    {
      title: 'Chiến lược 1 — `Cache-First`: Siêu tốc 1 ms và chạy Offline 100% cho tài nguyên tĩnh',
      shortTitle: 'Cache-First',
      phase: 'solution',
      body: 'Khi trang web tải ảnh, font chữ hay file JS có mã hash tên file (`app.8f2c.js`), Service Worker chặn request lại và **tìm trong `Cache Storage` trước**. Có sẵn thì trả về ngay trong ~1 ms mà không cần chạm mạng Internet! Chỉ khi trong kho chưa có mới đi hỏi Server rồi lưu lại cho lần sau.',
      visibleNodes: ['page', 'sw', 'cache', 'api'],
      highlight: ['sw', 'cache'],
      packets: [
        { from: 'page', to: 'sw', type: 'request', label: 'GET /assets/app.8f2c.js' },
        { from: 'sw', to: 'cache', type: 'response', label: 'Cache Hit → Trả ngay trong 1 ms!' },
      ],
      metrics: { 'Độ trễ': '≈ 1 ms (0 gọi mạng)', 'Phù hợp nhất': 'Ảnh, Font, JS/CSS có hash' },
    },
    {
      title: 'Chiến lược 2 — `Network-First`: Ưu tiên dữ liệu mới nhất, rớt mạng mới lùi về Cache',
      shortTitle: 'Network-First',
      phase: 'solution',
      body: 'Với API trạng thái đơn hàng, bài báo nóng hay file `index.html`, người dùng cần thấy dữ liệu mới nhất. SW sẽ **gọi ra mạng trước**: nếu có mạng, trả kết quả tươi mới và âm thầm cập nhật bản mới vào `Cache Storage`; chỉ khi mất 4G (hoặc timeout), SW mới mở kho trả bản cũ (hoặc trang `/offline.html`) thay vì sập trắng.',
      visibleNodes: ['page', 'sw', 'cache', 'api'],
      highlight: ['sw', 'api'],
      packets: [
        { from: 'page', to: 'sw', type: 'request', label: 'GET /api/orders/1024' },
        { from: 'sw', to: 'api', type: 'request', label: 'Ưu tiên hỏi Server trước' },
        { from: 'api', to: 'sw', type: 'response', label: '200 OK → Trả trang & cập nhật Cache' },
      ],
      metrics: { 'Ưu tiên': 'Độ tươi dữ liệu (Freshness)', 'Khi rớt mạng': 'Fallback êm ái về bản Cache' },
    },
    {
      title: 'Chiến lược 3 — `Stale-While-Revalidate` (SWR): Tốc độ 0 ms mà vẫn tự làm mới ở nền!',
      shortTitle: 'SWR Pattern',
      phase: 'solution',
      body: 'Làm sao vừa mở phát thấy ngay như Cache-First, vừa không bao giờ bị cũ mãi mãi? Với avatar, thực đơn quán hay bảng tin, **SWR** trả NGAY bản đang có trong `Cache Storage` (~2 ms) để khách xem tức thì, đồng thời chạy song song một request mạng ở nền để tải bản mới về ghi đè vào Cache cho lần mở sau!',
      callouts: [
        {
          kind: 'good',
          title: 'Bắt buộc gọi `response.clone()` khi vừa lưu Cache vừa trả về Trang!',
          text: 'Body của HTTP `Response` là một dòng chảy (`ReadableStream`) chỉ đọc được đúng 1 lần. Quên `res.clone()` trước khi đưa vào `cache.put()` sẽ ném lỗi `TypeError: body stream already read`!',
        },
      ],
      visibleNodes: ['page', 'sw', 'cache', 'api'],
      highlight: ['sw', 'cache', 'api'],
      packets: [
        { from: 'page', to: 'sw', type: 'request', label: 'GET /api/menu' },
        { from: 'sw', to: 'page', type: 'response', label: '1. Trả bản Cache ngay (2 ms!)' },
        { from: 'sw', to: 'api', type: 'event', label: '2. Âm thầm tải bản mới lưu Cache' },
      ],
      metrics: { 'Độ trễ cảm nhận': '≈ 0–2 ms', 'Cập nhật dữ liệu': 'Tự động làm mới nền' },
    },
    {
      title: 'Web Push (Bước 1 — Đăng ký): Xin quyền mềm & nhận `PushSubscription` từ FCM / APNs',
      shortTitle: 'Đăng ký Push',
      phase: 'setup',
      body: 'Khi người dùng chủ động bấm "Bật thông báo đơn hàng", trình duyệt gọi `pushManager.subscribe()` kèm khóa công khai **VAPID** của bạn. Trình duyệt liên hệ dịch vụ đẩy của hãng (**Google FCM** trên Chrome, **Apple APNs** trên Safari) để sinh một `PushSubscription` (chứa URL endpoint + khóa mã hóa `p256dh/auth`) rồi gửi về lưu trong Database của App Server.',
      visibleNodes: ['page', 'sw', 'api', 'push'],
      highlight: ['page', 'push', 'api'],
      packets: [
        { from: 'sw', to: 'push', type: 'request', label: 'subscribe(vapidPublicKey)' },
        { from: 'push', to: 'sw', type: 'response', label: 'PushSubscription (endpoint + p256dh/auth)' },
        { from: 'page', to: 'api', type: 'request', label: 'POST /api/push-subscriptions (Lưu DB)' },
      ],
      metrics: { 'Kết nối nền': '1 kết nối chung cấp OS (tiết kiệm pin)', 'Xác thực server': 'Cặp khóa VAPID' },
    },
    {
      title: 'Web Push (Bước 2 — Gửi tin): Đánh thức Service Worker báo tin ngay cả khi đã ĐÓNG TAB!',
      shortTitle: 'Đánh thức SW',
      phase: 'solution',
      body: 'Khi tài xế gần giao tới nơi (dù khách đã đóng sạch trình duyệt!), App Server mã hóa nội dung bằng khóa `p256dh/auth` (mã hóa đầu cuối **E2E** — Google/Apple cũng không đọc được!), ký xác thực bằng **VAPID Private Key** rồi POST lên FCM/APNs. Hệ điều hành đánh thức Service Worker chạy sự kiện `push` và bật `showNotification()` lên màn hình khóa!',
      callouts: [
        {
          kind: 'myth',
          title: 'FCM / APNs KHÔNG đọc được nội dung tin nhắn của bạn!',
          text: 'Theo chuẩn RFC 8291, payload được mã hóa đầu cuối giữa App Server và đúng trình duyệt khách. Google FCM hay Apple APNs chỉ đóng vai người đưa thư chuyển phong bì đã niêm phong kín!',
        },
      ],
      visibleNodes: ['device', 'sw', 'api', 'push'],
      highlight: ['api', 'push', 'sw', 'device'],
      packets: [
        { from: 'api', to: 'push', type: 'request', label: 'POST Endpoint (Ký VAPID + Mã hóa E2E)' },
        { from: 'push', to: 'sw', type: 'event', label: 'Đánh thức SW nền (Tab đã đóng!)' },
        { from: 'sw', to: 'device', type: 'response', label: 'showNotification("Tài xế sắp tới!")' },
      ],
      metrics: { 'Đóng Tab': 'Vẫn báo lên màn hình khóa!', 'Quyền riêng tư': 'Mã hóa đầu cuối RFC 8291' },
    },
    {
      title: 'Tóm tắt: Service Worker + Web App Manifest = PWA mạnh ngang ứng dụng Native!',
      shortTitle: 'PWA toàn diện',
      phase: 'recap',
      body: 'Kết hợp **Service Worker** (Offline Cache + Background Sync + Web Push) cùng file **`manifest.json`** (icon, màu thanh trạng thái, chế độ toàn màn hình) biến trang web thành **Progressive Web App (PWA)** — cài thẳng lên màn hình điện thoại (kể cả iOS 16.4+ hỗ trợ Web Push!), khởi động tức thì và bền bỉ trước mọi cú rớt mạng 4G.',
      callouts: [
        {
          kind: 'changed',
          title: 'Quy tắc sinh tử khi triển khai Production',
          text: 'LUÔN đặt header **`Cache-Control: no-cache`** cho chính file `/sw.js` trên Nginx/CDN! Nếu cache `/sw.js` dài hạn, bạn sẽ tạo ra "Zombie Service Worker" khiến khách bị kẹt bản web hỏng vĩnh viễn!',
        },
      ],
      visibleNodes: ['page', 'device', 'sw', 'cache', 'api', 'push'],
      highlight: ['sw', 'device'],
      packets: [
        { from: 'sw', to: 'cache', type: 'response', label: 'Offline Instant Load' },
        { from: 'sw', to: 'device', type: 'response', label: 'PWA Icon + Web Push' },
      ],
      metrics: { 'Thư viện chuẩn': 'Workbox (Google) + web-push', 'Header /sw.js': 'Cache-Control: no-cache' },
    },
  ],
  theory: {
    intro:
      '**Service Worker** là cuộc cách mạng lớn nhất của nền tảng web trong thập kỷ qua: nó biến trình duyệt từ một máy khách bị động thành một **trạm proxy lập trình được chạy ở luồng nền**. Nắm vững vòng đời Service Worker, 3 chiến lược Caching và kiến trúc mật mã của Web Push (VAPID + E2E) giúp bạn xây dựng trải nghiệm Offline-first sánh ngang ứng dụng di động mà không rơi vào những cái bẫy cache chết người trên Production.',
    beginnerAnalogy: {
      headline: 'Service Worker giống hệt "Anh quản gia thông minh trực cổng nhà bạn 24/7"!',
      story:
        'Hãy hình dung trang web đang mở là **bạn đang ngồi trong phòng**, còn Internet / Backend API là **siêu thị ở ngoài phố**. Trước đây, hễ bạn cần gì cũng phải tự chạy ra siêu thị — bão gió đóng cửa (mất 4G) là chịu chết, còn đi ngủ đóng cửa phòng (đóng Tab) là không ai báo tin được. Giờ bạn thuê một **Anh quản gia (Service Worker)** trực ngay cổng nhà:\n- Mỗi lần bạn sai đi lấy đồ (`fetch()`), anh quản gia kiểm tra **tủ kho trong nhà (`Cache Storage`)** theo 3 quy tắc bạn dặn trước:\n  - **Cache-First**: *"Bàn chải đánh răng & giấy ăn (`logo.png`, `app.8f2c.js`) trong tủ có sẵn rồi, đưa ngay trong 1 giây, khỏi ra phố!"*\n  - **Network-First**: *"Giá vàng & trạng thái đơn hàng phải chạy ra phố hỏi mới nhất; chỉ khi bão lớn mất liên lạc (rớt mạng) mới đành đưa tạm tờ báo giá hôm qua trong tủ!"*\n  - **Stale-While-Revalidate (SWR)**: *"Đưa ngay tờ báo sáng nay trong tủ cho chủ đọc đỡ đợi, rồi tôi chạy ù ra sạp mua số mới tinh cất sẵn vào tủ cho lát nữa đọc!"*\n- **Web Push**: Ngay cả khi bạn đã tắt đèn đóng cửa đi ngủ (**đóng sạch mọi Tab trình duyệt**), anh quản gia vẫn nghe tiếng chuông của **bưu tá hãng Google/Apple (`FCM / APNs`)** ngoài cổng, soi đúng **con dấu chính chủ (`VAPID`)**, mở bức thư niêm phong riêng cho nhà bạn (`E2E Encryption`) rồi gõ cửa báo: *"Đơn hàng Shopee giao tới cổng rồi ạ!"*',
      mapping: [
        { realLife: 'Anh quản gia trực cổng 24/7 (kể cả khi bạn đã đóng phòng)', techConcept: '`Service Worker`', meaning: 'Script luồng nền chặn `fetch`, quản lý cache và thức dậy xử lý sự kiện `push`.' },
        { realLife: 'Tủ kho dự trữ hàng hóa nguyên kiện ngay trong nhà', techConcept: '`Cache Storage`', meaning: 'Kho lưu bất đồng bộ các cặp HTTP `Request → Response` phục vụ tức thì khi offline.' },
        { realLife: 'Luật đợi chủ xong việc mới đổi quản gia mới', techConcept: 'Trạng thái `waiting` trong vòng đời SW', meaning: 'Ngăn SW mới phá hỏng tài nguyên của các Tab đang chạy phiên bản code cũ.' },
        { realLife: 'Đội bưu tá tập trung của Google/Apple giao thư toàn khu phố', techConcept: 'Push Service (`FCM / APNs`)', meaning: 'Duy trì đúng 1 kết nối tiết kiệm pin cấp hệ điều hành cho hàng trăm website.' },
        { realLife: 'Con dấu xác thực đúng công ty gửi + phong bì niêm phong kín', techConcept: '`VAPID` + Mã hóa E2E (`RFC 8291`)', meaning: 'Chứng minh danh tính App Server và bảo mật nội dung thông báo trước chính FCM/APNs.' },
      ],
    },
    sections: [
      {
        heading: '1. Vòng đời Service Worker & Quy tắc Scope (Phạm vi kiểm soát)',
        paragraphs: [
          'Khác với file JavaScript bình thường tải lại mỗi lần bấm `F5`, Service Worker có một **vòng đời độc lập cấp Origin** gồm 5 trạng thái nối tiếp: **`register` → `install` → `waiting` → `activate` → `idle/terminated`**.',
          'Để tiết kiệm RAM và pin, trình duyệt có quyền tạm dừng (terminate) Service Worker khi nó rảnh vài chục giây và tự khởi động lại trong tích tắc ngay khi có sự kiện `fetch` hoặc `push` — do đó **KHÔNG BAO GIỜ lưu trạng thái lâu dài vào biến toàn cục RAM trong `sw.js`** (hãy lưu vào `IndexedDB` hoặc `Cache Storage`)!',
          'Một quy tắc quan trọng nữa là **Scope (Phạm vi)**: vị trí đặt file `sw.js` quyết định các URL mà nó được phép chặn. Nếu bạn đặt ở `/sw.js`, nó kiểm soát toàn bộ website (`/`). Nếu bạn đặt ở `/blog/sw.js`, nó **chỉ chặn được các trang nằm dưới `/blog/*`** và không thể chạm vào trang chủ `/` (trừ khi Server gửi thêm header `Service-Worker-Allowed: /`).',
        ],
        bullets: [
          '**Pha `install`**: Chạy đúng 1 lần cho mỗi phiên bản `sw.js` mới. Dùng `event.waitUntil(...)` để tải trước (Precache) các file cốt lõi (`index.html`, `offline.html`, CSS/JS chính). Nếu bất kỳ file nào trong danh sách precache bị 404, toàn bộ bước cài đặt sẽ thất bại để không cài bản lỗi!',
          '**Pha `waiting`**: Nếu đã có SW `v1` đang kiểm soát các tab mở sẵn, SW `v2` sau khi `install` xong sẽ đứng đợi ở `waiting` để tránh xé đôi phiên bản. Cách chuẩn nhất là hiện banner *"Đã có bản cập nhật mới — Bấm để tải lại"*, gửi `postMessage({ type: "SKIP_WAITING" })` rồi reload sạch sẽ.',
          '**Pha `activate`**: Chạy khi SW mới chính thức tiếp quản quyền điều khiển. Đây là lúc bắt buộc duyệt `caches.keys()` để xóa các kho cache phiên bản cũ (`app-v1`) tránh làm phình ổ đĩa người dùng.',
        ],
      },
      {
        heading: '2. Ma trận 3 chiến lược Caching kinh điển & Mã nguồn thực tế',
        paragraphs: [
          'Sai lầm phổ biến nhất của người mới là áp dụng một chiến lược cache duy nhất cho toàn bộ trang web — hoặc cache tất cả (khiến khách thấy dữ liệu cũ rích mãi không đổi) hoặc chẳng cache gì (mất mạng là chết). Một kiến trúc PWA chuẩn luôn phân luồng URL theo đặc tính thay đổi của từng loại tài nguyên:',
        ],
        table: {
          headers: ['Chiến lược', 'Luồng xử lý bên trong SW', 'Ưu điểm & Đánh đổi', 'Loại tài nguyên phù hợp'],
          rows: [
            ['**Cache-First**', 'Tìm trong Cache → có trả luôn; chưa có mới gọi mạng rồi lưu Cache', 'Nhanh nhất (≈ 1 ms), chạy offline 100%; nhưng không tự đổi nếu URL không đổi', 'Ảnh tĩnh, Font, JS/CSS có hash (`app.8f2c.js`)'],
            ['**Network-First**', 'Gọi mạng trước → thành công cập nhật Cache & trả; lỗi mạng mới trả từ Cache', 'Luôn ưu tiên dữ liệu tươi nhất; nhưng gặp mạng "lie-fi" (có sóng yếu nhưng treo) phải chờ timeout mới fallback', 'HTML điều hướng, bài báo nóng, API đơn hàng'],
            ['**Stale-While-Revalidate (SWR)**', 'Trả bản Cache ngay lập tức (~2 ms) + song song gọi mạng cập nhật âm thầm vào Cache', 'Trải nghiệm mở tức thì mà vẫn tự làm mới; chấp nhận lần xem này trễ hơn 1 nhịp so với server', 'Avatar, thực đơn quán ăn, danh mục sản phẩm, bảng tin'],
            ['**Network-Only**', 'Cho đi thẳng ra mạng, không bao giờ đọc/ghi Cache', 'Đảm bảo tính chính xác tuyệt đối, không lộ dữ liệu giao dịch', '`POST /checkout`, thanh toán, xác thực OTP, số dư ví'],
          ],
        },
        code: {
          language: 'javascript',
          caption: 'sw.js tối giản minh họa đủ Vòng đời (install/activate), Chiến lược SWR chuẩn (có res.clone + res.ok) và Web Push',
          content: `// sw.js — Chay trong Worker Thread (khong co window, document hay localStorage!)
const CACHE_NAME = 'app-shell-v2';
const PRECACHE_URLS = ['/', '/offline.html', '/manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

self.addEventListener('activate', (event) => {
  // Don sach cache phien ban cu (vd: app-shell-v1) de khong lam day o dia
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return; // Khong bao gio cache POST/PUT/DELETE!

  if (event.request.url.includes('/api/menu')) {
    // Stale-While-Revalidate cho API thuc don
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(event.request);
        const networkFetch = fetch(event.request).then((res) => {
          if (res.ok && res.type === 'basic') {
            cache.put(event.request, res.clone()); // BAT BUOC .clone()!
          }
          return res;
        });
        return cached || networkFetch;
      })
    );
  }
});

self.addEventListener('push', (event) => {
  const payload = event.data ? event.data.json() : { title: 'Thong bao moi', body: '' };
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icons/icon-192.png',
      data: { url: payload.url || '/' },
    })
  );
});`,
        },
      },
      {
        heading: '3. Kiến trúc Web Push API: Tại sao cần `FCM / APNs`, `VAPID` và Mã hóa đầu cuối?',
        paragraphs: [
          'Nhiều người mới nhầm tưởng Web Push hoạt động bằng cách trang web tự mở một kết nối WebSocket chạy ngầm 24/7 về máy chủ của bạn. Hãy thử tính: nếu một chiếc điện thoại ghé qua 50 website và mỗi trang đều mở 1 kết nối nền liên tục đánh thức sóng 4G, viên pin sẽ cạn sạch chỉ sau 2 giờ!',
          'Để giải quyết bài toán pin ở quy mô toàn cầu, trình duyệt và hệ điều hành chỉ duy trì **1 kết nối nền siêu tiết kiệm pin duy nhất** tới **Push Service** của hãng (Google FCM cho Chrome/Edge, Apple APNs cho Safari/iOS 16.4+, Mozilla Autopush cho Firefox).',
          'Để luồng giao tiếp 3 bên (**App Server → Push Service → Trình duyệt**) vừa chống được tin rác (spam) vừa giữ kín tuyệt đối nội dung riêng tư của người dùng, chuẩn Web Push sử dụng đồng thời 2 lớp mật mã hiện đại:',
        ],
        bullets: [
          '**VAPID (RFC 8292 — Voluntary Application Server Identification)**: Cặp khóa công khai/bí mật của App Server. Khi gọi `subscribe({ applicationServerKey: vapidPublicKey })`, trình duyệt gắn khóa công khai của bạn vào `PushSubscription`. Lúc gửi tin, App Server ký một JWT bằng `vapidPrivateKey` đính vào header — Push Service kiểm chứng chữ ký khớp mới chịu chuyển phát, ngăn kẻ lạ đánh cắp URL endpoint để bắn spam!',
          '**Message Encryption (RFC 8291 — End-to-End Encryption)**: Ngoài endpoint, trình duyệt còn sinh khóa công khai `p256dh` và chuỗi bí mật `auth`. App Server mã hóa nội dung thông báo bằng 2 khóa này trước khi gửi qua FCM/APNs — đảm bảo chính Google hay Apple cũng **không thể đọc được nội dung tin nhắn**!',
        ],
      },
      {
        heading: '4. Cấu hình Production an toàn: Header `/sw.js`, Workbox và Kill-Switch cứu hỏa',
        paragraphs: [
          'Viết một Service Worker chạy được trên `localhost` chỉ mất 15 phút, nhưng vận hành nó an toàn cho hàng trăm nghìn người dùng thật trên Production đòi hỏi 3 kỷ luật thép. Kỷ luật số 1 là **cấu hình HTTP Cache cho chính file `/sw.js`**: bắt buộc trả về `Cache-Control: no-cache` (hoặc `max-age=0, must-revalidate`) trên Nginx/Cloudflare để trình duyệt luôn kiểm tra xem `/sw.js` có thay đổi dù chỉ 1 byte mỗi khi người dùng quay lại web.',
          'Kỷ luật số 2 là **không tự viết tay từ đầu cho dự án lớn**: hãy sử dụng **Workbox** (thư viện chính chủ từ Google, tích hợp sẵn qua `vite-plugin-pwa` hoặc `@serwist/next`) để tự động tạo bảng Precache Manifest có revision hash chính xác cho từng build và gắn `ExpirationPlugin` giới hạn số lượng ảnh cache (ví dụ tối đa 150 ảnh hoặc 7 ngày theo LRU) tránh làm đầy bộ nhớ điện thoại khách.',
        ],
        code: {
          language: 'nginx',
          caption: 'Cấu hình Nginx bắt buộc cho /sw.js và file Kill-Switch SW dùng để cứu hỏa khẩn cấp',
          content: `# 1. Nginx: Tuyet doi KHONG cache dai han cho file /sw.js!
location = /sw.js {
  add_header Cache-Control "no-cache, no-store, must-revalidate";
  try_files $uri =404;
}

# 2. Kill-Switch sw.js (Deploy file nay de go bo khan cap SW bi loi tren may khach)
# self.addEventListener('install', () => self.skipWaiting());
# self.addEventListener('activate', async () => {
#   await self.registration.unregister();
#   const clients = await self.clients.matchAll({ type: 'window' });
#   clients.forEach((client) => client.navigate(client.url));
# });`,
        },
      },
      {
        heading: '5. Nâng tầm trải nghiệm Offline: Background Sync & Web App Manifest (PWA)',
        paragraphs: [
          'Đọc được dữ liệu khi mất mạng mới chỉ là một nửa của trải nghiệm Offline-first. Nửa còn lại là **người dùng vẫn thao tác ghi/gửi dữ liệu được khi mất sóng** (như bấm nút Gửi bình luận, tạo đơn bán hàng tại quầy POS hoặc bấm Thích bài viết).',
          'Thay vì hiện thông báo lỗi đỏ, ứng dụng lưu yêu cầu `POST` vào hàng đợi trong **`IndexedDB`** và đăng ký **Background Sync** (`registration.sync.register("sync-orders")`) — ngay khi điện thoại vừa bước ra khỏi thang máy và bắt lại sóng 4G, trình duyệt tự đánh thức Service Worker đẩy toàn bộ đơn hàng chờ lên Server (kèm **Idempotency-Key** để không tạo trùng đơn)!',
          'Cuối cùng, bổ sung tệp **`manifest.json`** khai báo `name`, `icons`, `start_url` và `display: "standalone"` giúp trình duyệt hiển thị lời mời *"Thêm vào màn hình chính"* — biến web của bạn thành ứng dụng PWA thực thụ chạy toàn màn hình không thanh địa chỉ và hỗ trợ đầy đủ Web Push trên cả Android, Desktop lẫn **Safari iOS 16.4+**.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Thảm họa "Zombie Service Worker" — Khách bị kẹt vĩnh viễn ở phiên bản web bị lỗi!',
        scenario: 'Kỹ sư đặt nhầm `Cache-Control: public, max-age=31536000` (1 năm) cho toàn bộ file `.js` trên CDN bao gồm cả `/sw.js`, rồi lỡ deploy một bản `sw.js` bị lỗi cache hỏng `index.html`.',
        impact: 'Trình duyệt của khách tin rằng `/sw.js` còn tươi tận 1 năm nên không chịu tải bản vá lỗi về, trong khi SW lỗi chặn cứng mọi request ra server — khách hàng bị kẹt vĩnh viễn ở trang web trắng xóa kể cả khi họ bấm `F5` liên tục!',
        mitigation: 'TUYỆT ĐỐI cấu hình `Cache-Control: no-cache` riêng cho `/sw.js` trên Nginx/Cloudflare (dù trình duyệt hiện đại có giới hạn trần kiểm tra lại 24h cho SW script nhưng tuyệt đối không được trông chờ vào ngoại lệ đó). Luôn có sẵn quy trình deploy **Kill-Switch Service Worker** để giải cứu ngay khi xảy ra sự cố.',
      },
      {
        title: 'Trắng màn hình vì gọi `self.skipWaiting()` mù quáng trên ứng dụng Code-Splitting!',
        scenario: 'Ứng dụng React/Vite tách code thành nhiều chunk có hash (`chunk-a1b2.js`). Bản `sw.js` mới gọi thẳng `self.skipWaiting()` trong pha `install` và xóa sạch cache `v1` ngay trong pha `activate`.',
        impact: 'Khách đang mở sẵn Tab chạy `index.html` của bản `v1`. Khi SW `v2` cướp quyền giữa chừng và xóa cache `v1`, khách bấm sang trang Giỏ hàng → trình duyệt gọi tải `chunk-a1b2.js` bị `404 Not Found` (đã bị xóa trên server lẫn cache) → **ứng dụng sập trắng trang ngay trước mắt khách**!',
        mitigation: 'Không tự động gọi `skipWaiting()` + xóa cache cũ ngay lập tức. Chỉ kích hoạt SW mới khi khách bấm nút *"Cập nhật phiên bản mới"* (gửi `postMessage` rồi `window.location.reload()`), hoặc giữ lại các chunk cũ trên CDN trong ít nhất vài ngày.',
      },
      {
        title: 'Bẫy `Response.clone()` & Cache nhầm trang lỗi `500` hoặc Opaque Response (`status: 0`)',
        scenario: 'Code viết `cache.put(req, res)` rồi `return res` mà quên `.clone()`, hoặc cache mọi phản hồi từ mạng mà không kiểm tra `res.ok`.',
        impact: 'Quên `.clone()` gây lỗi `TypeError: Failed to execute put: Response body is already used` vì ReadableStream chỉ đọc được 1 lần. Còn nếu cache nhầm phản hồi lỗi `500 Internal Server Error` hay `401 Unauthorized` trong chiến lược Cache-First, khách sẽ bị kẹt màn hình lỗi vĩnh viễn dù Server đã hồi phục! Ngoài ra, lưu **Opaque Response** (request `no-cors` từ domain ngoài, `status: 0`) có thể bị trình duyệt tính phồng dung lượng **~7 MB/file** (padding chống rò rỉ kích thước) làm cạn sạch Origin Quota rất nhanh!',
        mitigation: 'Luôn kiểm tra `if (res.ok && (res.type === "basic" || res.type === "cors"))` trước khi `cache.put(req, res.clone())`, và dùng `ExpirationPlugin` để giới hạn số lượng + dung lượng cache.',
      },
      {
        title: 'Hiệu ứng "Lie-Fi" (Có sóng Wi-Fi/4G giả nhưng mạng treo cứng) làm đơ Network-First',
        scenario: 'Điện thoại kết nối Wi-Fi quán cà phê bị đứt cáp quang (biểu tượng Wi-Fi vẫn đầy 3 vạch nên trình duyệt tưởng còn mạng) — chiến lược Network-First gọi `fetch()` và bị treo 45 giây chờ TCP timeout!',
        impact: 'Dù bản Cache đã nằm sẵn trong máy, người dùng vẫn phải nhìn vòng xoay loading suốt 45 giây cực kỳ bực bội.',
        mitigation: 'Trong chiến lược Network-First (hoặc Workbox `NetworkFirst`), luôn đặt **`networkTimeoutSeconds: 3`** — nếu quá 3 giây mạng không trả về thì lập tức bỏ qua chờ đợi và trả ngay bản Cache cho người dùng!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thời điểm gọi `Notification.requestPermission()` để xin quyền Web Push',
        junior: 'Gọi ngay `Notification.requestPermission()` trong `useEffect` lúc trang web vừa tải xong ở giây đầu tiên — hơn 90% người dùng phản xạ bấm **Chặn (Block)** vĩnh viễn khiến sau này không thể xin lại được nữa!',
        senior: 'Không bao giờ hiện popup trình duyệt đột ngột! Thiết kế một **Soft Prompt** (hộp thoại UI nhẹ nhàng giải thích lợi ích như *"Bật thông báo để biết khi tài xế sắp giao tới"*) và chỉ gọi `requestPermission()` bên trong sự kiện click của người dùng (trên Safari iOS, yêu cầu có user gesture còn là điều kiện kỹ thuật bắt buộc!).',
      },
      {
        topic: 'Triển khai Service Worker cho ứng dụng Production',
        junior: 'Tự viết tay hàng trăm dòng code `sw.js` quản lý danh sách precache thủ công, không giới hạn kích thước cache ảnh và quên xóa cache phiên bản cũ.',
        senior: 'Hiểu sâu vòng đời SW, `Response.clone()` và 3 chiến lược cache để debug chuẩn xác, nhưng lên Production sử dụng **Workbox** (`vite-plugin-pwa` / `serwist`) để tự động sinh revision hash chuẩn xác, áp dụng `ExpirationPlugin` (LRU) và kiểm soát cập nhật an toàn.',
      },
      {
        topic: 'Xử lý các `PushSubscription` hết hạn trên Backend (`410 Gone` / `404`)',
        junior: 'Cứ lưu mãi hàng triệu endpoint Push cũ trong Database và bắn lặp lại mỗi ngày bất chấp FCM/APNs trả về lỗi `410 Gone` — làm chậm hàng đợi gửi tin và bị Push Service bóp băng thông (rate-limit).',
        senior: 'Khi gọi gửi Push gặp mã phản hồi **`410 Gone`** hoặc **`404 Not Found`** (do người dùng đã gỡ PWA, xóa dữ liệu trình duyệt hoặc thu hồi quyền), lập tức xóa bản ghi `PushSubscription` đó khỏi Database và lắng nghe sự kiện `pushsubscriptionchange` trên SW để đồng bộ khóa mới.',
      },
      {
        topic: 'Lưu biến trạng thái tạm bên trong file `sw.js`',
        junior: 'Khai báo `let retryCount = 0` hoặc `const userToken = "..."` ở đầu file `sw.js` với niềm tin biến đó sẽ sống suốt cả ngày.',
        senior: 'Biết rõ trình duyệt **tự động giết (terminate) Service Worker khi rảnh ~30 giây** và khởi động mới hoàn toàn khi có sự kiện kế tiếp — mọi trạng thái cần tồn tại bền bỉ trong SW đều phải lưu xuống **`IndexedDB`** hoặc **`Cache Storage`**.',
      },
    ],
    myths: [
      {
        myth: 'Web Push hoạt động bằng cách Service Worker mở sẵn kết nối WebSocket 24/7 tới máy chủ của bạn.',
        truth:
          'Hoàn toàn sai! Mở hàng chục kết nối WebSocket nền sẽ vắt kiệt pin điện thoại trong vài giờ. Trình duyệt và hệ điều hành chỉ duy trì **1 kết nối nền siêu tiết kiệm pin duy nhất** tới Push Service tập trung (**Google FCM, Apple APNs, Mozilla Autopush**). Server của bạn gửi tin đã mã hóa tới FCM/APNs để chuyển tiếp và đánh thức Service Worker.',
      },
      {
        myth: 'iPhone / Safari iOS không hỗ trợ Web Push cho ứng dụng web (PWA).',
        truth:
          'Thông tin này đã lỗi thời! Từ **iOS 16.4 (tháng 3/2023)** trở đi, Apple chính thức hỗ trợ đầy đủ **Web Push API + Badging API qua APNs** cho các ứng dụng PWA đã được người dùng thêm vào màn hình chính (*Add to Home Screen*) và bấm nút xin quyền chủ động.',
      },
      {
        myth: 'Service Worker có thể trực tiếp sửa giao diện HTML bằng `document.querySelector()` hoặc đọc cấu hình từ `localStorage`.',
        truth:
          'Không! Service Worker chạy trên một luồng Worker độc lập không gắn với bất kỳ Tab cụ thể nào (1 SW có thể phục vụ cùng lúc 5 Tab mở song song), nên nó **không có quyền truy cập DOM (`document`, `window`) lẫn `localStorage`** (vốn là API đồng bộ). Để giao tiếp với các Tab đang mở, SW dùng `clients.matchAll()` + `postMessage()` hoặc `BroadcastChannel`.',
      },
      {
        myth: 'Đã có Service Worker rồi thì không cần cấu hình HTTP `Cache-Control` trên Server nữa.',
        truth:
          'Ngược lại! Chính bản thân file `/sw.js` bắt buộc phải có `Cache-Control: no-cache` trên Server để tránh thảm họa Zombie SW. Ngoài ra, lần đầu tiên khách ghé web (khi SW chưa kịp cài xong) và các tầng CDN Edge phía trước vẫn hoàn toàn dựa vào HTTP `Cache-Control` để tăng tốc!',
      },
    ],
    references: [
      { label: 'MDN — Service Worker API & Lifecycle', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API' },
      { label: 'web.dev — The Service Worker Lifecycle & Caching Strategies', url: 'https://web.dev/articles/service-worker-lifecycle' },
      { label: 'MDN — Push API & RFC 8292 (VAPID) / RFC 8291 (Encryption)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Push_API' },
      { label: 'Chrome Developers — Workbox Caching Strategies & ExpirationPlugin', url: 'https://developer.chrome.com/docs/workbox/caching-strategies-overview' },
    ],
  },
  realWorld: [
    {
      app: 'X (Twitter) Lite / Pinterest PWA',
      tag: 'PWA Offline & Tốc độ trên mạng 3G/4G',
      title: 'Cách Service Worker giúp giảm 70% dung lượng dữ liệu và tăng mạnh tỷ lệ tương tác trên mạng di động yếu',
      story:
        'Khi mở rộng sang các thị trường có mạng di động 3G/4G chập chờn như Đông Nam Á và Ấn Độ, Twitter Lite (PWA) sử dụng **Service Worker** để Precache toàn bộ App Shell (~600 KB so với hơn 50 MB của app native), kết hợp **Cache-First** cho icon/emoji và **Stale-While-Revalidate** cho dòng thời gian. Kết quả: thời gian mở lại trang chỉ còn dưới 1 giây, giảm 70% lượng dữ liệu tải lại và tăng hơn 65% số trang xem mỗi phiên, kể cả khi người dùng di chuyển qua khu vực mất sóng ngắn!',
      takeaway: 'Service Worker biến sự chập chờn của mạng di động thành lợi thế trải nghiệm — mở trang tức thì từ Cache ngay cả trước khi 4G kịp kết nối lại.',
    },
    {
      app: 'KiotViet / Sapo POS & Ứng dụng Quản lý bán hàng Web',
      tag: 'Offline-first POS với SW + IndexedDB',
      title: 'Cửa hàng vẫn in hóa đơn và bán hàng liên tục khi mạng cáp quang bị đứt đột ngột',
      story:
        'Trong giờ cao điểm 12h trưa tại quán cà phê hay cửa hàng tạp hóa, nếu mất Internet mà phần mềm bán hàng web đứng hình thì cả cửa hàng tê liệt. Các nền tảng POS nền web hiện đại kết hợp **Service Worker (`Cache Storage`)** để mở giao diện thanh toán không cần mạng, lưu toàn bộ danh mục sản phẩm & đơn hàng phát sinh trong **`IndexedDB`**, rồi tự động kích hoạt **Background Sync** đẩy hóa đơn lên máy chủ kế toán ngay khi Wi-Fi có lại (mỗi hóa đơn gắn một `UUID` chống ghi trùng).',
      takeaway: 'Bộ ba `Service Worker + Cache Storage + IndexedDB` giúp ứng dụng web đạt độ tin cậy cao ngang phần mềm cài đặt nội bộ.',
    },
    {
      app: 'Spotify Web / Starbucks PWA & Squoosh.app',
      tag: 'Cài lên màn hình chính & Xử lý cục bộ',
      title: 'Trải nghiệm ứng dụng toàn màn hình và xử lý ảnh ngay cả khi bật chế độ máy bay',
      story:
        'Công cụ nén ảnh `squoosh.app` của đội ngũ Google Chrome là ví dụ kinh điển nhất về sức mạnh của **Service Worker + WebAssembly**: sau lần truy cập đầu tiên, toàn bộ giao diện và bộ mã hóa ảnh WebP/AVIF được Precache hoàn toàn vào `Cache Storage`. Từ lần sau trở đi, bạn có thể rút dây mạng, bật chế độ máy bay mà vẫn mở `squoosh.app` tức thì từ màn hình chính và nén hàng trăm bức ảnh hoàn toàn ngoại tuyến!',
      takeaway: 'Khi tài nguyên cốt lõi đã nằm trong `Cache Storage`, ranh giới giữa "trang web" và "ứng dụng cài máy" gần như bị xóa nhòa.',
    },
  ],
  lab: {
    summary: 'Tự tay kiểm tra một Service Worker đang chạy thật trong Chrome DevTools, bật chế độ giả lập **Offline** để chứng kiến web chạy không cần Internet, truy vấn danh sách Service Worker và Cache bằng JS Console, và kiểm tra header `Cache-Control` của file `sw.js` trên Windows PowerShell.',
    tools: ['Chrome DevTools (Application & Console)', 'PowerShell trên Windows 10/11 (`curl.exe`)'],
    steps: [
      {
        title: 'Trải nghiệm một PWA chạy 100% Offline trong Chrome DevTools',
        instruction: 'Mở một trang PWA chuẩn (ví dụ `https://squoosh.app` hoặc `https://web.dev`) → đợi trang tải xong hoàn toàn → nhấn `F12` → chọn tab **Application** → mục **Service Workers** ở thanh bên trái. Tích chọn ô **Offline** rồi bấm `F5` tải lại trang!',
        expectedOutput: 'Du mang da ngat hoan toan (khong con ket noi Internet), trang web PWA van tai day du giao dien tu Cache Storage trong tich tac thay vi hien con khung long mat mang!',
      },
      {
        title: 'Kiểm tra các Service Worker đang đăng ký bằng JS Console API',
        instruction: 'Chuyển sang tab **Console** của DevTools trên cùng trang PWA đó và chạy lệnh `navigator.serviceWorker.getRegistrations()` để xem `scope`, trạng thái `active` và đường dẫn file script của Service Worker.',
        command: `navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => console.log('Scope:', r.scope, '| Active:', r.active?.scriptURL, '| State:', r.active?.state)));`,
        expectedOutput: 'Scope: https://squoosh.app/ | Active: https://squoosh.app/sw.js | State: activated',
      },
      {
        title: 'Liệt kê toàn bộ kho `Cache Storage` và số lượng tệp đã Precache',
        instruction: 'Vẫn trong tab **Console**, chạy API `caches.keys()` để xem tất cả các kho cache mà Service Worker đã tạo ra và đếm số file lưu bên trong kho đầu tiên.',
        command: `window.caches.keys().then(async (names) => { console.log('Cache names:', names); if (names[0]) { const c = await window.caches.open(names[0]); const reqs = await c.keys(); console.log('Files in', names[0], ':', reqs.length); } });`,
        expectedOutput: 'Cache names: ["workbox-precache-v2-https://squoosh.app/"]\nFiles in workbox-precache-v2-https://squoosh.app/ : 18',
      },
      {
        title: 'Dùng `curl.exe` trên Windows PowerShell kiểm tra header `Cache-Control` của file `sw.js`',
        instruction: 'Mở Windows PowerShell và gửi yêu cầu `HEAD` bằng `curl.exe -sI` tới file `/sw.js` của một PWA thật để kiểm chứng quy tắc chống Zombie Service Worker (xem server có trả `cache-control` ngắn hoặc `no-cache` hay không).',
        command: `curl.exe -sI https://squoosh.app/sw.js | Select-String -Pattern "HTTP/|cache-control|content-type"`,
        expectedOutput: 'HTTP/1.1 200 OK\ncache-control: no-cache\ncontent-type: application/javascript; charset=utf-8',
        tip: 'Trên Windows PowerShell, luôn gõ rõ `curl.exe` để tránh gọi nhầm alias `Invoke-WebRequest`.',
      },
      {
        title: 'Thử các nút debug thần thánh: `Update on reload`, `Bypass for network` & mô phỏng `Push`',
        instruction: 'Quay lại Chrome DevTools → **Application → Service Workers**. Quan sát thanh công cụ debug: tích thử **Update on reload** (ép kích hoạt SW mới mỗi lần F5 khi đang dev), kiểm tra nút **Unregister** (gỡ bỏ SW sạch sẽ) và ô **Push** (cho phép bắn thử 1 sự kiện `push` giả lập thẳng vào Service Worker mà không cần thiết lập backend FCM!).',
        expectedOutput: 'Nhan nut Push gia lap se kich hoat truc tiep su kien self.addEventListener("push") trong Service Worker ma khong can server gui qua FCM/APNs.',
      },
    ],
    reflectionQuestions: [
      'Tại sao trình duyệt bắt buộc Service Worker chỉ chạy trên **HTTPS** (ngoại trừ `localhost`), trong khi `localStorage` lại vẫn dùng được trên HTTP?',
      'Nếu bạn đăng ký Service Worker tại đường dẫn `/shop/sw.js` mà không đặt header `Service-Worker-Allowed`, nó có thể chặn được request của trang chủ `/` hay trang `/cart` không? Vì sao?',
      'Điều gì sẽ xảy ra nếu trong một ứng dụng PWA có chia nhỏ code (Code-Splitting), bạn đặt `self.skipWaiting()` chạy tự động ngay pha `install` và xóa ngay cache cũ ở pha `activate`?',
      'Vì sao khi lập trình web thực tế, bạn KHÔNG NÊN khai báo một biến đếm hay lưu token người dùng trong biến toàn cục RAM ở đầu file `sw.js`?',
    ],
  },
  quiz: [
    {
      id: 'm3-07-q1',
      kind: 'single',
      prompt: 'Vì sao trình duyệt **bắt buộc** Service Worker chỉ được hoạt động qua kết nối **HTTPS** (ngoại trừ `localhost` để lập trình)?',
      options: [
        'Vì trình duyệt chỉ cho phép khởi tạo `Cache Storage` và `IndexedDB` trên cổng mặc định 443 của TLS',
        'Vì SW chặn sửa được mọi request/response, chạy HTTP dễ bị MITM cấy mã độc kiểm soát lâu dài',
        'Vì giao thức HTTP/1.1 không hỗ trợ tải song song file `sw.js` cùng lúc với các tài nguyên giao diện HTML',
        'Vì chuẩn Web Push và JSON bắt buộc phải đi qua tầng mã hóa TLS',
      ],
      correctIndex: 1,
      explanation: 'Nếu tin tặc đánh tráo file `sw.js` qua Wi-Fi công cộng HTTP (MITM), đoạn SW độc hại sẽ nằm lại trên máy nạn nhân và kiểm soát mọi request về sau ngay cả khi nạn nhân đã về nhà. HTTPS chặn đứng rủi ro này.',
    },
    {
      id: 'm3-07-q2',
      kind: 'single',
      prompt: 'Chiến lược caching nào của Service Worker trả về ngay lập tức bản lưu sẵn trong `Cache Storage` (≈ 1–2 ms) đồng thời âm thầm gọi ra mạng ở nền để cập nhật bản mới cho lần mở sau?',
      options: [
        'Cache-Only',
        'Network-First có đặt ngưỡng timeout ngắn',
        'Stale-While-Revalidate',
        'Cache-First có kiểm tra hạn bằng ETag',
      ],
      correctIndex: 2,
      explanation: '**Stale-While-Revalidate** mang lại cả 2 lợi ích: tốc độ hiển thị tức thì cho lần mở hiện tại và dữ liệu tự động tươi mới cho lần mở kế tiếp.',
    },
    {
      id: 'm3-07-q3',
      kind: 'incident',
      context: 'Đội Web vừa phát hành `sw.js` phiên bản 1 với cấu hình Nginx `Cache-Control: public, max-age=31536000` (1 năm). Sau đó họ phát hiện một lỗi nghiêm trọng khiến `sw.js` chặn hỏng trang thanh toán nên lập tức deploy bản `sw.js` mới sửa lỗi, nhưng hàng nghìn khách hàng cũ vẫn bị kẹt bản hỏng suốt nhiều ngày!',
      prompt: 'Nguyên nhân gốc rễ của sự cố "Zombie Service Worker" này và cách phòng tránh đúng là gì?',
      options: [
        'Vì trình duyệt chỉ cài Service Worker đúng một lần và buộc người dùng phải tự gỡ thủ công trong cài đặt',
        'Vì `/sw.js` bị HTTP Cache giữ lâu → cần đặt `Cache-Control: no-cache` để luôn kiểm tra bản mới',
        'Vì thiếu lệnh `self.skipWaiting()` bên trong sự kiện `fetch` khiến phiên bản mới không bao giờ tải xuống',
        'Vì mã nguồn Service Worker phải lưu trong `localStorage` để tránh CDN cache',
      ],
      correctIndex: 1,
      explanation: 'File kịch bản `/sw.js` LUÔN phải phục vụ với `Cache-Control: no-cache` (hoặc `max-age=0`) để trình duyệt lập tức phát hiện thay đổi khi có bản vá hoặc Kill-Switch.',
    },
    {
      id: 'm3-07-q4',
      kind: 'incident',
      context: 'Một lập trình viên viết handler `fetch` trong `sw.js` để lưu cache cho API danh mục sản phẩm: `const res = await fetch(req); await cache.put(req, res); return res;`. Ngay khi chạy thử, mọi request đều sập với lỗi `TypeError: Failed to execute put on Cache: Response body is already used` (hoặc trang nhận response lỗi).',
      prompt: 'Vì sao đoạn code trên văng lỗi và cách sửa chuẩn xác là gì?',
      options: [
        'Vì `Cache Storage` chỉ lưu file tĩnh, từ chối lưu phản hồi API JSON',
        'Vì stream body của `Response` chỉ đọc 1 lần → cần kiểm tra `res.ok` rồi gọi `res.clone()`',
        'Vì phải chuyển đổi đối tượng `Response` bằng `JSON.stringify(res)` trước khi ghi xuống `Cache Storage`',
        'Vì Service Worker không hỗ trợ cú pháp `async/await` bên trong sự kiện `fetch` mà phải dùng `Promise.then`',
      ],
      correctIndex: 1,
      explanation: 'Luồng body của `Response` chỉ consume được 1 lần; muốn vừa ghi vào `Cache Storage` vừa trả về cho trang web thì bắt buộc phải nhân bản bằng `res.clone()`, đồng thời kiểm tra `res.ok` để tránh cache nhầm trang lỗi `500`!',
    },
    {
      id: 'm3-07-q5',
      kind: 'single',
      prompt: 'Trong kiến trúc **Web Push API**, vai trò cốt lõi của cặp khóa **VAPID** là gì?',
      options: [
        'Mã hóa toàn bộ tệp tĩnh lưu trong `Cache Storage` để chống mã độc đọc dữ liệu khi người dùng ngoại tuyến',
        'Xác thực danh tính App Server với Push Service (FCM/APNs) bằng chữ ký JWT để chặn gửi spam giả mạo',
        'Duy trì kết nối WebSocket nền 24/7 giữa Service Worker và máy chủ ứng dụng ngay cả khi đã đóng trình duyệt',
        'Thay thế chứng chỉ TLS/HTTPS để đăng ký Service Worker trên mạng HTTP',
      ],
      correctIndex: 1,
      explanation: 'VAPID (RFC 8292) dùng cặp khóa bất đối xứng để App Server chứng minh danh tính với Push Service khi đẩy tin, chống bên thứ 3 giả mạo gửi spam.',
    },
    {
      id: 'm3-07-q6',
      kind: 'single',
      prompt: 'Nhận định nào sau đây là **SAI** về môi trường thực thi của Service Worker?',
      options: [
        'Service Worker có thể đọc ghi bất đồng bộ với cả `Cache Storage` lẫn cơ sở dữ liệu `IndexedDB`',
        'Service Worker có thể gọi trực tiếp `document.getElementById()` và `localStorage.getItem()`',
        'Service Worker có thể bị trình duyệt tạm tắt (terminate) khi nhàn rỗi và tự đánh thức lại khi có sự kiện `fetch` hoặc `push`',
        'Service Worker có thể nhận sự kiện `push` và hiển thị thông báo ngay cả khi tất cả các Tab của trang web đã đóng',
      ],
      correctIndex: 1,
      explanation: 'Service Worker chạy trong Worker Context tách biệt hoàn toàn với DOM của Tab, nên **KHÔNG thể truy cập `document`, `window` hay `localStorage`** (vốn đồng bộ).',
    },
  ],
  interview: [
    {
      question: 'Trình bày toàn bộ quy trình 4 bước để gửi một thông báo **Web Push** tới điện thoại người dùng ngay cả khi họ đã đóng sạch trình duyệt.',
      answer:
        '1) **Đăng ký**: Sau khi người dùng bấm nút đồng ý trên Soft Prompt, Frontend gọi `Notification.requestPermission()` rồi gọi `swReg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidPublicKey })`. 2) **Lưu thuê bao**: Trình duyệt làm việc với FCM/APNs trả về đối tượng `PushSubscription` (chứa URL endpoint + 2 khóa mã hóa `p256dh` & `auth`); Frontend gửi lưu đối tượng này về Backend DB gắn với `userId`. 3) **Đẩy tin**: Khi có sự kiện (ví dụ đơn hàng giao tới), Backend mã hóa payload bằng khóa `p256dh`/`auth` (RFC 8291), ký header xác thực bằng `vapidPrivateKey` (RFC 8292) rồi gửi HTTP POST tới endpoint của FCM/APNs. 4) **Hiển thị**: FCM/APNs đẩy gói tin qua kết nối nền cấp OS xuống thiết bị, đánh thức Service Worker chạy `self.addEventListener("push")` và gọi `event.waitUntil(self.registration.showNotification(...))`.',
    },
    {
      question: 'Khi nào nên dùng **Network-First** có timeout ngắn, khi nào dùng **Stale-While-Revalidate (SWR)** và tại sao tuyệt đối không cache `POST` thanh toán?',
      answer:
        'Dùng **Network-First** (kèm `networkTimeoutSeconds: 3` chống mạng "lie-fi") cho dữ liệu cần độ chính xác mới nhất như bài báo mới, trạng thái đơn hàng hay `index.html`. Dùng **SWR** cho dữ liệu ít nhạy cảm sai lệch 1 nhịp nhưng cần cảm giác mở 0 ms như avatar, thực đơn quán ăn, danh sách sản phẩm. Tuyệt đối **KHÔNG cache `POST` thanh toán** (`Network-Only`) vì `Cache Storage` chỉ thiết kế cho `GET`, và việc phát lại hay trả giả kết quả thanh toán cũ sẽ gây sai lệch giao dịch tài chính nghiêm trọng (nếu cần hỗ trợ offline cho hành động ghi, phải lưu hàng đợi trong `IndexedDB` + Background Sync kèm `Idempotency-Key`).',
    },
    {
      question: 'Tại sao sau khi deploy bản `sw.js` mới, người dùng bấm `F5` (Reload) một lần vẫn thấy phiên bản cũ chạy mà phải đóng hết Tab hoặc bấm nút Cập nhật mới sang bản mới?',
      answer:
        'Đó là cơ chế bảo vệ có chủ đích của vòng đời Service Worker (**Trạng thái `waiting`**)! Khi bạn bấm `F5` bình thường, kết nối điều hướng mới vẫn chồng lấn một khoảnh khắc với Tab cũ trước khi Tab cũ kịp hủy hoàn toàn, nên SW `v1` vẫn giữ quyền kiểm soát còn SW `v2` đứng đợi ở `waiting` để không làm gãy các file chunk cũ của Tab. Để cập nhật mượt mà và an toàn cho người dùng, UX chuẩn là lắng nghe sự kiện `updatefound` → khi SW mới vào trạng thái `installed` (waiting), hiện thanh toast *"Đã có phiên bản mới — Nhấn để làm mới"*; khi khách nhấn, gọi `waitingWorker.postMessage({ type: "SKIP_WAITING" })` rồi lắng nghe `controllerchange` để `window.location.reload()`.',
    },
  ],
  deliverable: {
    title: 'Thiết kế Ma trận Caching, Cập nhật & Offline Fallback cho ứng dụng PWA Giao đồ ăn',
    brief: `Bạn được giao thiết kế kiến trúc Service Worker (sử dụng Workbox / SW chuẩn) cho một ứng dụng PWA Giao đồ ăn gồm 5 nhóm tài nguyên và luồng nghiệp vụ sau:
1) Vỏ ứng dụng & tài nguyên tĩnh có hash (\`/assets/app.8f2c.js\`, \`/fonts/inter.woff2\`)
2) Ảnh món ăn chất lượng cao từ CDN (\`https://cdn.food.vn/dishes/*.webp\`)
3) API thực đơn quán ăn (\`GET /api/restaurants/:id/menu\`)
4) API trạng thái giao hàng trực tiếp & thanh toán (\`GET /api/orders/:id/status\`, \`POST /api/checkout\`)
5) Điều hướng trang HTML khi khách rơi vào thang máy mất 4G hoàn toàn (\`navigation request\`).

Hãy chỉ định chiến lược SW cho từng nhóm (kèm chính sách giới hạn dung lượng cache / xử lý mạng "lie-fi" / kiểm tra \`res.ok\`), thiết kế luồng cập nhật SW không gây trắng trang khi code-splitting và nêu rõ cấu hình HTTP header cho chính file \`/sw.js\`.`,
    rubric: [
      '30% Chọn đúng chiến lược cho cả 5 nhóm: Precache + Cache-First (assets), Cache-First + LRU (ảnh), SWR (menu), Network-First/Network-Only (trạng thái đơn/POST thanh toán) và Offline Fallback (navigation)',
      '25% Có chính sách bảo vệ bộ nhớ & an toàn: giới hạn số lượng/thời gian ảnh (ExpirationPlugin LRU), kiểm tra `res.ok` + `res.clone()`, timeout chống mạng "lie-fi" và tuyệt đối không cache `POST`',
      '25% Thiết kế quy trình cập nhật SW an toàn (`waiting` + banner thông báo người dùng trước khi `skipWaiting` + dọn cache cũ ở `activate`) tránh sập 404 code-splitting',
      '20% Chỉ rõ `Cache-Control: no-cache` cho `/sw.js` trên Server/CDN và phương án Kill-Switch giải cứu khẩn cấp khi SW lỗi',
    ],
    sampleSolution: `### Ma trận Caching & Vận hành Service Worker cho PWA Giao đồ ăn

1) **Vỏ ứng dụng & file tĩnh có hash (\`/assets/*.js\`, \`/fonts/*.woff2\`)** → **Precache (Workbox Manifest) + Cache-First**
- Lý do: Tên file đã chứa content hash nên bất biến (immutable). Trả ngay trong ~1 ms từ \`Cache Storage\`, chạy 100% offline.

2) **Ảnh món ăn từ CDN (\`https://cdn.food.vn/dishes/*.webp\`)** → **Cache-First + \`ExpirationPlugin\` (tối đa 150 ảnh / 7 ngày theo LRU)**
- Lý do: Ảnh món ăn ít đổi và tốn 4G nếu tải lại liên tục. Bắt buộc bật CORS đúng chuẩn (tránh Opaque Response bị phình quota ~7 MB/ảnh), kiểm tra \`res.ok\` trước khi lưu \`res.clone()\` và đặt trần LRU 150 ảnh để không làm đầy ổ đĩa điện thoại khách.

3) **API thực đơn quán (\`GET /api/restaurants/:id/menu\`)** → **Stale-While-Revalidate (SWR)**
- Lý do: Khách bấm vào quán thấy thực đơn ngay trong ~2 ms không cần chờ loading, đồng thời SW âm thầm gọi mạng cập nhật giá mới / món hết hàng vào Cache cho lần xem tiếp theo.

4) **Trạng thái đơn trực tiếp & Thanh toán**
- \`GET /api/orders/:id/status\` → **Network-First (với \`networkTimeoutSeconds: 3\` chống "lie-fi")**: Luôn ưu tiên vị trí tài xế mới nhất; nếu mất sóng mới trả trạng thái gần nhất kèm banner *"Đang mất mạng — hiển thị dữ liệu 2 phút trước"*.
- \`POST /api/checkout\` → **Network-Only**: Tuyệt đối không cache thao tác tài chính! Khi mất mạng báo rõ trạng thái hoặc khóa nút chống bấm đúp, mọi request gửi lại đều kèm \`Idempotency-Key\`.

5) **Navigation khi rớt mạng hoàn toàn** → **Network-First fallback về \`/offline.html\`** đã được Precache từ pha \`install\`, hiển thị giao diện đẹp cùng danh sách quán đã xem gần đây từ \`IndexedDB\`.

### Kỷ luật Cập nhật & Chống Zombie SW trên Production
- **Cấu hình Nginx / CDN cho \`/sw.js\`**: Bắt buộc \`Cache-Control: no-cache, no-store, must-revalidate\` để mọi máy khách luôn nhận bản vá mới ngay lập tức.
- **Chống trắng trang do Code-Splitting**: Không tự gọi \`skipWaiting()\` mù quáng ở pha \`install\`. Khi phát hiện bản SW mới vào trạng thái \`waiting\`, hiện thanh thông báo *"Có bản cập nhật mới — Bấm để tải lại"*; chỉ gửi \`SKIP_WAITING\` khi khách xác nhận rồi reload sạch sẽ và xóa các cache phiên bản cũ ở pha \`activate\`.
- **Kill-Switch dự phòng**: Luôn lưu sẵn script \`sw-kill.js\` gọi \`unregister()\` để deploy ngay trong 1 phút nếu phát hiện lỗi nghiêm trọng trên production.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Trong ứng dụng React/Vite có bật tách file (Code-Splitting), tại sao việc gọi `self.skipWaiting()` tự động ngay trong sự kiện `install` và xóa cache cũ trong `activate` lại có thể làm khách hàng gặp màn hình trắng?',
      expectedPoints: 'Vì các Tab đang mở sẵn vẫn đang chạy `index.html` của phiên bản `v1`, bên trong tham chiếu tới các file JS lười tải như `checkout-a1b2.js`. Khi SW `v2` nhảy vào chiếm quyền điều khiển ngay giữa phiên (`skipWaiting`) và xóa sạch cache `v1` ở bước `activate`, lúc khách bấm sang màn hình Thanh toán thì trình duyệt gọi tải `checkout-a1b2.js` và dính `404 Not Found` (vì server lẫn cache đều chỉ còn bản `v2`) → văng lỗi ChunkLoadError gây trắng màn hình! Giải pháp chuẩn là để SW mới đứng đợi ở `waiting`, hiện nút mời người dùng cập nhật rồi mới `skipWaiting()` + reload đồng bộ, kết hợp giữ các chunk cũ trên CDN thêm vài ngày.',
    },
    {
      role: 'Security Lead',
      question: 'Trong luồng gửi thông báo Web Push chứa thông tin nhạy cảm (ví dụ *"Tài khoản vừa nhận 15.000.000 VND"*), máy chủ của Google (FCM) hay Apple (APNs) có thể đọc được nội dung tin nhắn này không? Và điều gì ngăn kẻ xấu lấy URL endpoint của người dùng để gửi thông báo giả mạo?',
      expectedPoints: 'Google FCM và Apple APNs **KHÔNG thể đọc được nội dung** vì theo chuẩn **RFC 8291 (Message Encryption for Web Push)**, App Server mã hóa đầu cuối (End-to-End Encrypted) toàn bộ payload bằng khóa công khai `p256dh` và bí mật `auth` do chính trình duyệt nạn nhân tạo ra — Push Service chỉ vận chuyển một khối byte mã hóa vô nghĩa. Đồng thời, để ngăn kẻ xấu mạo danh gửi spam tới endpoint, chuẩn **VAPID (RFC 8292)** bắt buộc App Server ký yêu cầu bằng `vapidPrivateKey` khớp với `vapidPublicKey` đã đăng ký ban đầu; Push Service sẽ từ chối ngay mọi request thiếu chữ ký hợp lệ. (Lưu ý thêm ở tầng UX: với thông tin ngân hàng cực nhạy cảm, vẫn nên cân nhắc ẩn số tiền trên màn hình khóa trừ khi người dùng bật cho phép.)',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Sự cố khẩn cấp: Một phiên bản `sw.js` bị lỗi vòng lặp vô hạn khi chặn `fetch` vừa được deploy lên production khiến 20% khách hàng không thể mở được website nữa. Quy trình cứu hỏa từng bước của bạn là gì?',
      expectedPoints: '1) **Kiểm tra nguyên nhân chặn cập nhật**: Xác nhận `/sw.js` đang trả `Cache-Control: no-cache` (nếu bị CDN cache nhầm thì lập tức Purge Cache URL `/sw.js` trên Cloudflare/CloudFront ngay!). 2) **Deploy ngay Kill-Switch Service Worker** tại đúng đường dẫn `/sw.js` cũ: file tối giản gọi `self.skipWaiting()` ở `install`, rồi ở `activate` gọi `caches.keys()` xóa sạch mọi cache bị nhiễm bẩn, gọi `self.registration.unregister()` và điều hướng reload lại toàn bộ `clients` đang mở. 3) **Xác minh & Giám sát**: Theo dõi tỷ lệ request `/sw.js` trả 200 (không bị 304/cache cũ) và tỷ lệ lỗi tải trang giảm về 0; sau sự cố viết post-mortem bổ sung test E2E cho luồng nâng cấp SW và tự động kiểm tra header `Cache-Control` của `/sw.js` trong CI/CD.',
    },
  ],
};

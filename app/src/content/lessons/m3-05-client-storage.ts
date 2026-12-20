import type { Lesson } from '../../types';

export const m3_05_client_storage: Lesson = {
  slug: 'm3-05-client-storage',
  module: 3,
  order: 5,
  code: '3.5',
  title: 'Lưu trữ phía client',
  subtitle: 'Chọn đúng kho lưu trữ trên trình duyệt: Cookie, localStorage, sessionStorage, IndexedDB và Cache Storage — dung lượng, hiệu năng và bảo mật XSS.',
  minutes: 16,
  level: 'beginner',
  outcomes: [
    'So sánh chuẩn xác 5 kho lưu trữ trình duyệt: Cookie, localStorage, sessionStorage, IndexedDB và Cache Storage',
    'Hiểu vì sao lưu JWT Access Token / Refresh Token vào `localStorage` dễ bị đánh cắp khi gặp lỗ hổng XSS',
    'Biết vì sao `localStorage` chạy đồng bộ (synchronous) có thể làm khựng Main Thread nếu ghi JSON quá lớn',
    'Chọn đúng công cụ cho từng bài toán: Theme sáng/tối, Form nháp theo tab, Phiên đăng nhập, Tin nhắn offline lớn',
  ],
  nodes: [
    { id: 'app', kind: 'browser', label: 'Web App (JS)', sublabel: 'Đang chạy trên Tab', x: 140, y: 235 },
    { id: 'cookie', kind: 'cache', label: 'Cookie (4 KB)', sublabel: 'Tự gửi lên Server', x: 500, y: 95 },
    { id: 'webstorage', kind: 'cache', label: 'local / sessionStorage', sublabel: '5–10 MB • Key-Value đồng bộ', x: 500, y: 235 },
    { id: 'idb', kind: 'db', label: 'IndexedDB & Cache API', sublabel: 'Hàng trăm MB • Bất đồng bộ', x: 500, y: 375 },
    { id: 'server', kind: 'server', label: 'Backend Server', sublabel: 'Chỉ nhận Cookie tự động', x: 840, y: 95 },
    { id: 'attacker', kind: 'attacker', label: 'Mã XSS độc hại', sublabel: 'Đọc được mọi kho JS!', x: 840, y: 280 },
  ],
  edges: [
    { from: 'app', to: 'cookie', label: 'Set-Cookie / HttpOnly' },
    { from: 'app', to: 'webstorage', label: 'getItem / setItem' },
    { from: 'app', to: 'idb', label: 'Async Promise / Worker' },
    { from: 'cookie', to: 'server', label: 'Tự gắn vào mọi HTTP Request' },
    { from: 'attacker', to: 'webstorage', label: 'Đọc trộm dễ dàng!', dashed: true },
    { from: 'attacker', to: 'cookie', label: 'Bị chặn nếu có HttpOnly', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: F5 tải lại trang là mất sạch giỏ hàng, chế độ Dark Mode & bản nháp!',
      shortTitle: 'Mất dữ liệu',
      phase: 'problem',
      body: 'Biến JavaScript trong RAM (`let cart = [...]`) sẽ bốc hơi ngay lập tức khi người dùng tải lại trang hoặc tắt trình duyệt. Ta cần một nơi lưu dữ liệu ngay trên máy khách — nhưng lưu vào đâu cho đúng?',
      visibleNodes: ['app', 'webstorage'],
      highlight: ['app'],
      packets: [
        { from: 'app', to: 'webstorage', type: 'error', label: 'Reload trang → RAM xóa trắng!' },
      ],
      metrics: { 'Biến RAM': 'Mất ngay khi F5', 'Nhu cầu': 'Lưu bền bỉ phía trình duyệt' },
    },
    {
      title: '`Cookie` (~4 KB): Nhỏ gọn, tự gửi theo mọi HTTP Request, có lá chắn `HttpOnly`',
      shortTitle: 'Cookie',
      phase: 'solution',
      body: 'Cookie không sinh ra để chứa dữ liệu lớn, mà để **trao đổi danh tính (Session ID) giữa trình duyệt và server**. Điểm ăn tiền nhất: cờ `HttpOnly` khóa không cho JS đọc trộm khi bị XSS!',
      visibleNodes: ['app', 'cookie', 'server'],
      highlight: ['cookie', 'server'],
      packets: [
        { from: 'cookie', to: 'server', type: 'request', label: 'Cookie: sid=9f82a1 (Tự động gửi!)' },
      ],
      metrics: { 'Dung lượng': '≈ 4 KB / cookie', 'Chống XSS đọc': 'Có (nhờ HttpOnly)' },
    },
    {
      title: '`localStorage` vs `sessionStorage` (~5 MB): Dễ dùng nhưng đồng bộ & theo phạm vi Tab',
      shortTitle: 'Web Storage',
      phase: 'solution',
      body: 'Cả hai đều lưu chuỗi `key → value` cực dễ gọi. **`localStorage`** chia sẻ chung mọi tab cùng Origin và sống mãi sau khi tắt trình duyệt (hợp lưu Dark Mode, ngôn ngữ). **`sessionStorage`** cô lập riêng từng Tab và tự xóa khi đóng Tab (hợp lưu bước form thanh toán).',
      visibleNodes: ['app', 'webstorage'],
      highlight: ['webstorage'],
      packets: [
        { from: 'app', to: 'webstorage', type: 'event', label: 'localStorage.setItem("theme", "dark")' },
      ],
      metrics: { 'Dung lượng': '≈ 5–10 MB', 'Kiểu chạy': 'Đồng bộ (chặn Main Thread)' },
    },
    {
      title: '`IndexedDB` & `Cache Storage`: Kho khổng lồ bất đồng bộ cho dữ liệu lớn & Offline',
      shortTitle: 'IDB & Cache',
      phase: 'solution',
      body: 'Khi cần lưu hàng nghìn tin nhắn Zalo, ảnh, file PDF hoặc chạy web không cần mạng, `localStorage` sẽ quá tải và làm đơ trang. **`IndexedDB`** là cơ sở dữ liệu NoSQL hỗ trợ tìm kiếm theo index, chạy **bất đồng bộ** (không đơ UI) với dung lượng hàng trăm MB–GB!',
      visibleNodes: ['app', 'idb'],
      highlight: ['idb'],
      packets: [
        { from: 'app', to: 'idb', type: 'request', label: 'Async query 10.000 tin nhắn' },
        { from: 'idb', to: 'app', type: 'response', label: 'Trả kết quả (UI vẫn 60 FPS!)' },
      ],
      metrics: { 'Dung lượng': 'Tới ~60% ổ trống (Origin quota)', 'Service Worker': 'Truy cập được!' },
    },
    {
      title: 'Cảnh báo bảo mật XSS: KHÔNG cất mật khẩu hay Token nhạy cảm trong `localStorage`!',
      shortTitle: 'Bẫy XSS',
      phase: 'problem',
      body: 'Bất kỳ đoạn script nào chạy trên trang (kể cả thư viện bên thứ 3 bị chèn mã độc XSS) đều có thể chạy 1 dòng `localStorage.getItem("token")` rồi gửi thẳng về máy chủ hacker! Riêng Cookie `HttpOnly` thì hacker không thể đọc trộm chuỗi bí mật ra ngoài.',
      callouts: [
        {
          kind: 'key',
          title: 'Quy tắc vàng bảo mật lưu trữ',
          text: 'Dữ liệu đăng nhập (Session ID / Refresh Token) ưu tiên để trong **`HttpOnly; Secure; SameSite` Cookie** — tuyệt đối không phơi trong `localStorage`!',
        },
      ],
      visibleNodes: ['webstorage', 'cookie', 'attacker'],
      highlight: ['attacker', 'webstorage'],
      packets: [
        { from: 'attacker', to: 'webstorage', type: 'error', label: 'Đọc sạch localStorage.token!' },
        { from: 'attacker', to: 'cookie', type: 'lost', label: 'Cookie HttpOnly → Không đọc được!' },
      ],
      metrics: { 'localStorage': 'Lộ hoàn toàn khi bị XSS', 'HttpOnly Cookie': 'Bảo vệ bí mật tốt hơn' },
    },
    {
      title: 'Tóm tắt: Bản đồ chọn đúng kho lưu trữ trong 5 giây',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Phiên đăng nhập → **`HttpOnly` Cookie**. Cài đặt UI nhỏ (`theme`, `lang`) → **`localStorage`**. Trạng thái tạm 1 tab (bước wizard) → **`sessionStorage`**. Dữ liệu cấu trúc lớn / chat offline → **`IndexedDB`**. File HTTP tĩnh (ảnh, JS, HTML) cho PWA → **`Cache Storage`**.',
      visibleNodes: ['app', 'cookie', 'webstorage', 'idb', 'server'],
      packets: [
        { from: 'app', to: 'cookie', type: 'response', label: 'Auth' },
        { from: 'app', to: 'webstorage', type: 'response', label: 'UI Prefs' },
        { from: 'app', to: 'idb', type: 'response', label: 'Offline Data' },
      ],
      metrics: { 'Nguyên tắc': 'Đúng việc — Đúng dung lượng — An toàn' },
    },
  ],
  theory: {
    intro:
      'Trình duyệt hiện đại không chỉ có một nơi lưu trữ mà cung cấp tới **5 cơ chế lưu trữ phía client** khác nhau. Chọn sai kho lưu trữ có thể khiến website bị giật lag, tràn bộ nhớ, mất dữ liệu bất ngờ hoặc mở toang lỗ hổng đánh cắp tài khoản.',
    beginnerAnalogy: {
      headline: '5 kho lưu trữ trên trình duyệt giống như 5 chỗ cất đồ trong một chuyến đi làm hàng ngày!',
      story:
        '- **`Cookie` (4 KB)**: Chiếc **thẻ nhân viên đeo trước ngực** — rất nhỏ, đi qua cổng công ty nào (`HTTP Request`) bảo vệ (`Server`) cũng tự động nhìn thấy, có lớp vỏ chống chụp trộm (`HttpOnly`).\n- **`sessionStorage` (~5 MB)**: Tờ **giấy nháp trên bàn làm việc** — tiện ghi nhanh vài con số cho riêng công việc hôm nay (1 Tab), nhưng cuối buổi đóng bàn (đóng Tab) là vứt luôn.\n- **`localStorage` (~5 MB)**: **Ngăn kéo bàn làm việc** — cất mấy món nhỏ hay dùng như kính mắt, chế độ đèn bàn (`theme: dark`), hôm sau quay lại vẫn còn nguyên, nhưng đừng nhét cả tủ hồ sơ vào vì ngăn kéo nhỏ và kẹt cứng tay (`synchronous`).\n- **`IndexedDB` (Hàng trăm MB–GB)**: **Tủ hồ sơ lưu trữ có mục lục tra cứu** — chứa cả chục nghìn hồ sơ tin nhắn, có thư ký chạy đi tìm giùm (`asynchronous`) nên bạn vẫn làm việc trơn tru không bị ngắt quãng.\n- **`Cache Storage`**: **Kho chứa các tập tài liệu photo sẵn** (nguyên bản phản hồi HTTP: ảnh, trang web, file JS) để khi mất mạng vẫn lấy ra đọc ngay.',
      mapping: [
        { realLife: 'Thẻ nhân viên đeo cổ tự xuất trình qua cổng', techConcept: 'Cookie (`HttpOnly`)', meaning: 'Rất nhỏ (≤ 4 KB), tự đính kèm mọi HTTP request, dùng cho xác thực phiên.' },
        { realLife: 'Tờ giấy nháp bỏ đi khi đóng tab', techConcept: '`sessionStorage`', meaning: 'Sống theo vòng đời 1 Tab duy nhất, không chia sẻ sang Tab khác.' },
        { realLife: 'Ngăn kéo nhỏ đựng sở thích cá nhân', techConcept: '`localStorage`', meaning: 'Key-value chuỗi đơn giản, tồn tại lâu dài giữa các lần mở trình duyệt.' },
        { realLife: 'Tủ hồ sơ lớn có chỉ mục + thư ký tìm giúp', techConcept: '`IndexedDB`', meaning: 'Database NoSQL bất đồng bộ dung lượng lớn, hỗ trợ cả Web Worker & Service Worker.' },
      ],
    },
    sections: [
      {
        heading: 'Bảng so sánh toàn diện 5 cơ chế lưu trữ trên Trình duyệt',
        paragraphs: ['Bảng đối chiếu này tổng hợp đầy đủ 7 tiêu chí kỹ thuật hay gặp nhất trong thực chiến và phỏng vấn:'],
        table: {
          headers: ['Tiêu chí', 'Cookie', 'localStorage', 'sessionStorage', 'IndexedDB', 'Cache Storage'],
          rows: [
            ['**Dung lượng**', '≈ 4 KB / cookie', '≈ 5–10 MB / origin', '≈ 5–10 MB / origin', 'Rất lớn (tới hàng trăm MB–GB)', 'Rất lớn (chung hạn mức Origin)'],
            ['**Kiểu dữ liệu**', 'Chuỗi (String)', 'Chuỗi (Key-Value)', 'Chuỗi (Key-Value)', 'Object, File, Blob, ArrayBuffer', 'Cặp HTTP `Request → Response`'],
            ['**Tự gửi kèm HTTP?**', '**Có** (mọi request)', 'Không', 'Không', 'Không', 'Không (dùng bởi Service Worker)'],
            ['**Phạm vi sống**', 'Theo `Max-Age` / Session', 'Vĩnh viễn (mọi Tab cùng Origin)', '**Chỉ 1 Tab** (đóng Tab là xóa)', 'Vĩnh viễn (mọi Tab cùng Origin)', 'Vĩnh viễn cho đến khi xóa/evict'],
            ['**Thực thi JS**', 'Đồng bộ (`document.cookie`)', '**Đồng bộ** (chặn Main Thread)', '**Đồng bộ** (chặn Main Thread)', '**Bất đồng bộ** (không đơ UI)', '**Bất đồng bộ** (Promise)'],
            ['**Service Worker dùng được?**', 'Qua Cookie Store API', '**Không**', '**Không**', '**Có**', '**Có** (sinh ra cho SW)'],
            ['**An toàn trước XSS đọc trộm?**', '**Cao nếu có `HttpOnly`**', '**Thấp** (JS đọc tự do)', '**Thấp** (JS đọc tự do)', '**Thấp** (JS đọc tự do)', '**Thấp** (JS đọc tự do)'],
          ],
        },
      },
      {
        heading: 'Ghi/đọc an toàn với `localStorage` & tránh lỗi tràn bộ nhớ (`QuotaExceededError`)',
        paragraphs: [
          'Rất nhiều web bị sập trắng trang trên chế độ ẩn danh hoặc Safari cũ khi gọi thẳng `localStorage.setItem()` mà không bọc `try/catch`:',
        ],
        code: {
          language: 'typescript',
          caption: 'Wrapper an toàn cho localStorage & lắng nghe đồng bộ giữa nhiều Tab',
          content: `function safeSetItem(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    // QuotaExceededError (đầy 5MB) hoặc SecurityError (người dùng chặn storage)
    console.warn('Không thể ghi localStorage:', err);
    return false;
  }
}

// Đồng bộ trạng thái (ví dụ: đổi Dark Mode hoặc đăng xuất) giữa các Tab đang mở cùng lúc!
window.addEventListener('storage', (event) => {
  if (event.key === 'theme' && event.newValue) {
    document.documentElement.dataset.theme = JSON.parse(event.newValue);
  }
});`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Safari ITP tự động xóa sạch `localStorage` & `IndexedDB` sau 7 ngày không truy cập!',
        scenario: 'Ứng dụng ghi chú offline chỉ lưu dữ liệu trong `IndexedDB` trên iPhone Safari mà không đồng bộ lên server.',
        impact: 'Theo chính sách Intelligent Tracking Prevention (ITP) của Safari, nếu người dùng không mở lại trang trong 7 ngày, Safari có thể **xóa trắng toàn bộ dữ liệu script-writable storage** (trừ khi cài thành PWA lên màn hình chính)!',
        mitigation: 'Luôn coi lưu trữ phía client là **bộ đệm tạm / bản sao cục bộ**, không phải kho lưu trữ duy nhất (source of truth); phải đồng bộ dữ liệu quan trọng lên Backend và có thể xin quyền `navigator.storage.persist()`.',
      },
      {
        title: 'Nhét cả danh sách 5.000 sản phẩm (4 MB JSON) vào `localStorage` làm đơ trang',
        scenario: 'Mỗi lần khách mở trang, code gọi `JSON.parse(localStorage.getItem("catalog"))` cho chuỗi nặng 4 MB.',
        impact: 'Vì `localStorage` chạy **đồng bộ (synchronous)** trên Main Thread, việc đọc đĩa + `JSON.parse` 4 MB chặn cứng giao diện 150–300 ms, giết chết chỉ số INP và kéo tụt tốc độ khởi động!',
        mitigation: 'Dữ liệu lớn hơn vài chục KB hoặc cần truy vấn lọc/tìm kiếm bắt buộc chuyển sang **`IndexedDB`** (có thể dùng thư viện siêu nhẹ `idb` ~1 KB để viết gọn bằng `async/await`).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Nơi lưu trữ JWT sau khi người dùng đăng nhập',
        junior: 'Lưu thẳng `access_token` và `refresh_token` vào `localStorage` vì gọi `localStorage.getItem("token")` gắn vào header `Authorization` rất tiện.',
        senior: 'Đặt `Refresh Token` (hoặc `Session ID`) trong **`HttpOnly; Secure; SameSite=Lax` Cookie** để JS không bao giờ chạm tới được; nếu dùng kiến trúc SPA + JWT thì chỉ giữ `Access Token` ngắn hạn (5–15 phút) trong **biến RAM** (in-memory) hoặc dùng mô hình BFF (Backend-for-Frontend).',
      },
      {
        topic: 'Dùng `sessionStorage` để lưu dữ liệu chia sẻ giữa 2 Tab',
        junior: 'Tưởng `sessionStorage` chia sẻ cho cả phiên làm việc của trình duyệt như Session Cookie — mở link sang Tab mới thấy dữ liệu biến mất sạch!',
        senior: 'Hiểu rõ `sessionStorage` gắn chặt với **từng Tab (Top-level Browsing Context)** riêng biệt; muốn chia sẻ tức thì giữa các Tab cùng Origin thì dùng `localStorage` (kèm sự kiện `storage`) hoặc `BroadcastChannel API`.',
      },
    ],
    myths: [
      {
        myth: 'Dữ liệu trong `localStorage` an toàn hơn `Cookie` vì nó không bao giờ tự gửi qua mạng.',
        truth:
          'Chỉ đúng một nửa! `localStorage` miễn nhiễm với tấn công **CSRF** (vì không tự đính kèm request), nhưng lại **hoàn toàn phơi bày trước tấn công XSS** (chỉ 1 dòng JS độc hại là lấy sạch token). Ngược lại Cookie có cờ `HttpOnly` chống XSS đọc trộm và cờ `SameSite=Lax/Strict` chống luôn CSRF!',
      },
      {
        myth: '`IndexedDB` chậm hơn `localStorage` trong mọi trường hợp.',
        truth:
          'Với một chuỗi nhỏ 20 byte như `theme="dark"`, `localStorage` nhanh gọn hơn. Nhưng với dữ liệu lớn (hàng trăm KB đến hàng chục MB) hoặc dữ liệu nhị phân (Blob/Ảnh), `IndexedDB` nhanh hơn nhiều và đặc biệt **không bao giờ làm đóng băng giao diện** vì chạy hoàn toàn bất đồng bộ.',
      },
    ],
    references: [
      { label: 'MDN — Storage quotas and eviction criteria', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria' },
      { label: 'MDN — Using IndexedDB', url: 'https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB' },
      { label: 'OWASP — HTML5 Security Cheat Sheet (Local Storage)', url: 'https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage' },
    ],
  },
  realWorld: [
    {
      app: 'Zalo Web / Messenger Web',
      tag: 'IndexedDB cho lịch sử tin nhắn',
      title: 'Tại sao mở Zalo Web lại hiện ngay hàng trăm cuộc trò chuyện trong chưa đầy 1 giây?',
      story:
        'Nếu mỗi lần mở trình duyệt Zalo Web phải tải lại toàn bộ lịch sử tin nhắn và danh bạ từ server thì vừa chậm vừa tốn băng thông. Zalo Web lưu bộ đệm tin nhắn, danh bạ và hình thu nhỏ trong **`IndexedDB`** ngay trên trình duyệt — khi bạn mở tab, giao diện hiển thị dữ liệu cục bộ ngay lập tức rồi mới đồng bộ các tin nhắn mới nhất qua WebSocket!',
      takeaway: '`IndexedDB` là trái tim của các ứng dụng web phức tạp (Chat, Email, Figma, Notion) để đạt tốc độ mượt như ứng dụng cài máy.',
    },
  ],
  lab: {
    summary: 'Mở tab **Application** trong Chrome DevTools để khám phá tất cả 5 kho lưu trữ của một trang web thật và thử sự kiện đồng bộ `storage` giữa 2 Tab.',
    tools: ['Chrome DevTools (Application & Console)'],
    steps: [
      {
        title: 'Khảo sát 5 kho lưu trữ trên một ứng dụng web lớn',
        instruction: 'Mở một trang web quen thuộc (ví dụ `youtube.com` hoặc `shopee.vn`) → nhấn `F12` → tab **Application** → nhìn thanh bên trái mục **Storage** (Local Storage, Session Storage, IndexedDB, Cookies, Cache Storage).',
        expectedOutput: 'Thấy rõ Cookie có cột tích `HttpOnly`/`Secure`/`SameSite`, `localStorage` lưu tùy chọn UI, còn `IndexedDB` lưu các bảng dữ liệu lớn và log ứng dụng.',
      },
      {
        title: 'Kiểm tra dung lượng hạn mức Storage trên máy bạn',
        instruction: 'Vào tab **Console** và chạy API `navigator.storage.estimate()` để xem trình duyệt cấp bao nhiêu MB cho Origin hiện tại.',
        command: `navigator.storage.estimate().then(({ usage, quota }) =>
  console.log(\`Đang dùng: \${(usage / 1e6).toFixed(2)} MB / Hạn mức: \${(quota / 1e9).toFixed(2)} GB\`)
);`,
        expectedOutput: 'In ra số MB đang dùng và hạn mức hàng GB mà trình duyệt cho phép Origin đó sử dụng.',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi bạn mở tab Ẩn danh (Incognito), `localStorage` lại trống trơn và bị xóa sạch ngay khi đóng cửa sổ ẩn danh?',
      'Nếu bạn đang mở 2 tab cùng một ứng dụng, thay đổi `localStorage` ở Tab 1 thì sự kiện `window.onstorage` sẽ bắn ở Tab 1 hay Tab 2?',
    ],
  },
  quiz: [
    {
      id: 'm3-05-q1',
      kind: 'single',
      prompt: 'Sự khác biệt lớn nhất về vòng đời và phạm vi giữa `localStorage` và `sessionStorage` là gì?',
      options: [
        '`localStorage` lưu được 1 GB còn `sessionStorage` chỉ lưu 4 KB',
        '`localStorage` tồn tại lâu dài và chia sẻ chung mọi Tab cùng Origin; `sessionStorage` cô lập riêng từng Tab và tự xóa khi đóng Tab đó',
        '`sessionStorage` tự động gửi lên Server trong mỗi HTTP Request',
        '`localStorage` chạy bất đồng bộ còn `sessionStorage` chạy đồng bộ',
      ],
      correctIndex: 1,
      explanation: '`sessionStorage` chỉ sống trong đúng 1 Tab duy nhất và biến mất ngay khi đóng Tab; `localStorage` vẫn còn sau khi tắt mở lại trình duyệt.',
    },
    {
      id: 'm3-05-q2',
      kind: 'incident',
      context: 'Một ứng dụng ví điện tử lưu `refresh_token` có hạn 30 ngày trong `localStorage`. Sau khi nhúng 1 thư viện biểu đồ bên thứ 3 bị chèn mã XSS, kẻ tấn công đã đánh cắp hàng nghìn tài khoản dù người dùng đã thoát trang web!',
      prompt: 'Tại sao kẻ tấn công có thể lấy trộm token mang về máy chủ của chúng và thiết kế nào an toàn hơn?',
      options: [
        'Vì `localStorage` không dùng HTTPS → chuyển sang HTTP/3 là hết',
        'Vì mọi đoạn JS chạy trên trang đều đọc tự do `localStorage` → nên lưu Refresh Token / Session ID trong Cookie có cờ `HttpOnly; Secure; SameSite` và vá triệt để XSS',
        'Vì `localStorage` hết dung lượng 5 MB → chuyển sang `IndexedDB` để chống XSS',
        'Vì thiếu header `Cache-Control: no-store`',
      ],
      correctIndex: 1,
      explanation: 'Cả `localStorage`, `sessionStorage` lẫn `IndexedDB` đều bị JS đọc tự do khi gặp XSS. Chỉ có Cookie gắn cờ `HttpOnly` mới ngăn được JS đọc trộm chuỗi bí mật gửi ra ngoài.',
    },
    {
      id: 'm3-05-q3',
      kind: 'single',
      prompt: 'Kho lưu trữ nào phù hợp nhất để lưu 50 MB dữ liệu tin nhắn, tìm kiếm theo chỉ mục và hoạt động mượt trong Service Worker khi mất mạng?',
      options: [
        'Cookie',
        '`localStorage`',
        '`sessionStorage`',
        '`IndexedDB`',
      ],
      correctIndex: 3,
      explanation: '`IndexedDB` hỗ trợ dung lượng lớn, lưu dữ liệu có cấu trúc + index, chạy bất đồng bộ không đơ UI và truy cập được từ Service Worker.',
    },
    {
      id: 'm3-05-q4',
      kind: 'single',
      prompt: 'Vì sao không nên lưu chuỗi JSON nặng 3 MB rồi đọc/ghi liên tục vào `localStorage`?',
      options: [
        'Vì `localStorage` tự gửi 3 MB đó lên server ở mọi request',
        'Vì mọi thao tác đọc/ghi `localStorage` là **đồng bộ (synchronous)** nên sẽ khóa cứng Main Thread gây giật lag giao diện',
        'Vì `localStorage` chỉ lưu được số nguyên, không lưu được chuỗi',
        'Vì `localStorage` tự xóa dữ liệu sau 5 phút',
      ],
      correctIndex: 1,
      explanation: '`localStorage.getItem/setItem` thực thi đồng bộ trên luồng chính; chuỗi lớn gây tắc nghẽn I/O và `JSON.parse`/`stringify` làm tụt FPS/INP.',
    },
    {
      id: 'm3-05-q5',
      kind: 'single',
      prompt: '`Cache Storage` (Cache API) khác với `IndexedDB` ở điểm cốt lõi nào?',
      options: [
        '`Cache Storage` tối ưu để lưu cặp HTTP `Request → Response` (HTML, JS, CSS, ảnh), còn `IndexedDB` tối ưu để lưu dữ liệu ứng dụng có cấu trúc và truy vấn theo khóa/chỉ mục',
        '`Cache Storage` chỉ lưu được tối đa 4 KB',
        '`IndexedDB` không thể dùng trong PWA',
        'Hai API này giống hệt nhau, chỉ khác tên gọi',
      ],
      correctIndex: 0,
      explanation: 'Trong ứng dụng offline/PWA chuẩn, ta thường kết hợp cả hai: `Cache Storage` giữ tài nguyên mạng (Request/Response) và `IndexedDB` giữ dữ liệu ứng dụng (JSON, bản nháp, hàng đợi đồng bộ).',
    },
  ],
  interview: [
    {
      question: 'Nếu người dùng đăng xuất ở Tab 1, làm thế nào để Tab 2 và Tab 3 đang mở cùng trang web đó cũng lập tức chuyển về màn hình đăng nhập mà không cần gọi lại Server?',
      answer:
        'Có 2 cách chuẩn phía client: (1) Ghi một cờ sự kiện như `localStorage.setItem("logout_event", Date.now().toString())` — trình duyệt sẽ tự động phát sự kiện `window.addEventListener("storage", ...)` sang TẤT CẢ các Tab khác cùng Origin; hoặc (2) Dùng **`BroadcastChannel("auth")`** để nhắn tin trực tiếp giữa các Tab và Service Worker (gọn, sạch và không chạm đĩa).',
    },
    {
      question: 'Tại sao giới hạn kích thước mỗi Cookie chỉ quanh mức 4 KB và trình duyệt cũng giới hạn số lượng cookie mỗi domain?',
      answer:
        'Vì Cookie được trình duyệt tự động gắn vào header của **mọi HTTP Request** gửi tới domain đó (bao gồm cả HTML, API, ảnh...). Nếu Cookie phình to vài chục KB, mỗi lần tải trang 50 request sẽ đốt hàng MB băng thông upload vô ích và dễ vượt giới hạn kích thước HTTP Header của máy chủ (thường 8 KB–16 KB ở Nginx/Cloudflare gây lỗi `431 Request Header Fields Too Large`).',
    },
  ],
  deliverable: {
    title: 'Kiến trúc lưu trữ phía Client cho ứng dụng Ghi chú làm việc Offline (giống Notion/Keep)',
    brief: `Bạn được giao thiết kế tầng lưu trữ trình duyệt cho web app ghi chú có các dữ liệu sau:
1) Phiên đăng nhập người dùng (Session/Refresh Token)
2) Tùy chọn giao diện: Dark/Light Mode và kích thước font chữ
3) Vị trí con trỏ & tab đang mở hiện tại (không làm ảnh hưởng tab khác)
4) 2.000 bài ghi chú kèm ảnh đính kèm để tìm kiếm và chỉnh sửa khi mất mạng trên máy bay
5) Bộ file JS/CSS/HTML vỏ ứng dụng để mở được web khi offline.
Hãy chỉ định kho lưu trữ tối ưu cho từng mục và giải thích lý do.`,
    rubric: [
      '40% Chọn đúng 5/5 kho: Cookie (`HttpOnly`), `localStorage`, `sessionStorage`, `IndexedDB`, `Cache Storage`',
      '30% Giải thích rõ lý do về dung lượng, đồng bộ/bất đồng bộ và vòng đời Tab',
      '30% Đề cập ít nhất 2 rủi ro thực tế (XSS với Token, giới hạn quota/eviction trên Safari nên cần đồng bộ Cloud)',
    ],
    sampleSolution: `1) **Phiên đăng nhập** → **Cookie (\`HttpOnly; Secure; SameSite=Lax\`)**: Chống JS/XSS đọc trộm bí mật và tự gửi qua HTTP an toàn.
2) **Dark Mode / cỡ chữ** → **\`localStorage\`**: Nhỏ vài chục byte, đồng bộ siêu nhanh trước khi vẽ trang (tránh nháy trắng), bền bỉ giữa các lần mở trình duyệt.
3) **Trạng thái tạm từng Tab** → **\`sessionStorage\`**: Cô lập từng Tab độc lập, tự dọn sạch khi đóng Tab.
4) **2.000 ghi chú + ảnh offline** → **\`IndexedDB\`**: Dung lượng lớn, hỗ trợ lưu Blob ảnh + đánh index tìm kiếm nhanh, chạy bất đồng bộ không đơ Main Thread; đồng thời có hàng đợi sync lên Cloud để tránh bị trình duyệt xóa (eviction) sau 7 ngày trên Safari.
5) **Vỏ ứng dụng (HTML/JS/CSS)** → **\`Cache Storage\`** kết hợp Service Worker để mở trang tức thì ngay cả khi máy bay tắt mạng.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Có người đề xuất mã hóa JWT bằng AES ở Frontend rồi lưu vào `localStorage` để chống XSS. Bạn đánh giá ý tưởng này thế nào?',
      expectedPoints: 'Vô tác dụng về mặt bảo mật! Vì nếu Frontend có thể giải mã token để gắn vào request, thì khóa giải mã hoặc hàm giải mã cũng nằm ngay trong mã JS trình duyệt — mã độc XSS chỉ cần gọi thẳng hàm đó hoặc đọc trực tiếp khi token được sử dụng. Bảo mật thực sự phải là **tách bí mật khỏi phạm vi đọc của JS** (`HttpOnly` Cookie) và chặn tận gốc XSS (CSP, thoát ký tự đầu ra).',
    },
    {
      role: 'Tech Lead',
      question: 'Làm sao tránh hiện tượng "chớp màn hình sáng (FOUC)" 0.2 giây trước khi chuyển sang Dark Mode khi đọc trạng thái từ `localStorage`?',
      expectedPoints: 'Chèn một thẻ `<script>` nội tuyến cực nhỏ (~5 dòng) ngay đầu `<head>` để đọc đồng bộ `localStorage.getItem("theme")` và gắn class `dark` vào `<html>` **trước khi trình duyệt chạy tới pha Paint**. Đây là một trong số ít trường hợp bản chất đồng bộ của `localStorage` lại trở thành ưu điểm!',
    },
  ],
};

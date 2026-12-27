import type { Lesson } from '../../types';

export const m3_05_client_storage: Lesson = {
  slug: 'm3-05-client-storage',
  module: 3,
  order: 5,
  code: '3.5',
  title: 'Lưu trữ phía client',
  subtitle: 'Chọn đúng kho lưu trữ trên trình duyệt: Cookie, localStorage, sessionStorage, IndexedDB và Cache Storage — dung lượng, hiệu năng Main Thread, vòng đời dữ liệu và bảo mật trước XSS.',
  minutes: 22,
  level: 'beginner',
  practicalGoal: {
    goal: 'Chọn chính xác kho lưu trữ trình duyệt cho từng loại dữ liệu thực tế (từ phiên đăng nhập, giỏ hàng tạm đến hàng chục nghìn tin nhắn offline) mà không gây giật lag UI hay mở lỗ hổng đánh cắp tài khoản.',
    applications: [
      {
        situation: 'Thiết kế luồng đăng nhập cho web thương mại điện tử hoặc ví điện tử',
        howYouUseIt: 'Cất Session ID / Refresh Token trong Cookie có cờ `HttpOnly; Secure; SameSite=Lax` thay vì `localStorage`, giúp chặn kẻ tấn công XSS đọc trộm chuỗi token.',
      },
      {
        situation: 'Điều tra bug "khách mở web bị khựng 0.3 giây" hoặc sập trắng màn hình trên Safari ẩn danh',
        howYouUseIt: 'Kiểm tra tab Application xem có ai nhét JSON nặng vài MB vào `localStorage` (đọc/ghi đồng bộ chặn Main Thread) hoặc quên bọc `try/catch` bắt lỗi `QuotaExceededError` hay không.',
      },
      {
        situation: 'Xây dựng ứng dụng chat, quản lý bán hàng POS hoặc ghi chú làm việc được khi mất Wi-Fi',
        howYouUseIt: 'Kết hợp `IndexedDB` (lưu hàng nghìn bản ghi cấu trúc + ảnh bất đồng bộ) với `Cache Storage` (lưu vỏ HTML/JS/CSS) và đồng bộ ngược lên Backend khi có mạng.',
      },
    ],
    usedBy: ['Frontend Developer', 'Backend Developer', 'Security Engineer', 'QA / Tester'],
  },
  outcomes: [
    'Phân biệt tường minh 5 kho lưu trữ trình duyệt: `Cookie`, `sessionStorage`, `localStorage`, `IndexedDB` và `Cache Storage` theo 7 tiêu chí kỹ thuật',
    'Giải thích từ nguyên lý gốc vì sao lưu JWT / Refresh Token vào `localStorage` dễ bị đánh cắp toàn bộ khi dính lỗ hổng XSS, còn `HttpOnly` Cookie thì ngăn được JS đọc trộm',
    'Nhận diện và xử lý nút thắt hiệu năng đồng bộ (synchronous Main Thread blocking) của Web Storage cũng như chính sách xóa dữ liệu (eviction) 7 ngày trên Safari ITP',
    'Thiết kế hoàn chỉnh kiến trúc lưu trữ phía client (kèm đồng bộ giữa nhiều Tab bằng sự kiện `storage` / `BroadcastChannel`) cho ứng dụng web hiện đại',
  ],
  nodes: [
    { id: 'app', kind: 'browser', label: 'Web App (JS)', sublabel: 'Main Thread trên Tab', x: 135, y: 235 },
    { id: 'cookie', kind: 'cache', label: 'Cookie (≤ 4 KB)', sublabel: 'Tự gửi kèm HTTP', x: 485, y: 95 },
    { id: 'webstorage', kind: 'cache', label: 'local / sessionStorage', sublabel: '5–10 MB • Đồng bộ', x: 485, y: 235 },
    { id: 'idb', kind: 'db', label: 'IndexedDB', sublabel: 'Hàng trăm MB • Async', x: 485, y: 375 },
    { id: 'server', kind: 'server', label: 'Backend Server', sublabel: 'Nhận Cookie tự động', x: 845, y: 95 },
    { id: 'attacker', kind: 'attacker', label: 'Mã XSS độc hại', sublabel: 'Chạy chung quyền JS!', x: 845, y: 235 },
    { id: 'cache', kind: 'cdn', label: 'Cache Storage', sublabel: 'HTTP Request → Response', x: 845, y: 375 },
  ],
  edges: [
    { from: 'app', to: 'cookie', label: 'Set-Cookie / HttpOnly' },
    { from: 'app', to: 'webstorage', label: 'getItem / setItem (Sync)' },
    { from: 'app', to: 'idb', label: 'Async NoSQL Query' },
    { from: 'cookie', to: 'server', label: 'Tự gắn vào mọi HTTP Request' },
    { from: 'idb', to: 'cache', label: 'Cùng hạn mức Origin', dashed: true },
    { from: 'attacker', to: 'webstorage', label: 'Đọc trộm dễ dàng!', dashed: true },
    { from: 'attacker', to: 'cookie', label: 'Bị chặn nếu có HttpOnly', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề mở đầu: Bấm F5 tải lại trang là bay sạch giỏ hàng, Dark Mode và bản nháp!',
      shortTitle: 'Mất dữ liệu',
      phase: 'problem',
      body: 'Khi bạn khai báo biến JavaScript như `let cart = [...]` hay `let theme = "dark"`, chúng chỉ nằm trong **bộ nhớ tạm RAM** của Tab hiện tại. Chỉ cần người dùng lỡ tay bấm `F5` tải lại trang hoặc tắt trình duyệt mở lại, toàn bộ biến trong RAM bị xóa trắng. Trình duyệt cần những kho lưu trữ bền bỉ trên ổ đĩa máy khách.',
      visibleNodes: ['app', 'webstorage'],
      highlight: ['app'],
      packets: [
        { from: 'app', to: 'webstorage', type: 'error', label: 'F5 tải lại trang → Biến RAM bốc hơi!' },
      ],
      metrics: { 'Biến RAM': 'Mất ngay khi F5', 'Nhu cầu': 'Lưu bền bỉ phía trình duyệt' },
    },
    {
      title: 'Kho 1 — `Cookie` (≤ 4 KB): Nhỏ bé nhưng tự động bay lên Server ở mọi Request',
      shortTitle: 'Cookie (4KB)',
      phase: 'solution',
      body: 'Cookie ra đời từ năm 1994 không phải để cất dữ liệu lớn, mà để **trao đổi danh tính (Session ID) giữa trình duyệt và máy chủ**. Trình duyệt sẽ tự động đính kèm Cookie vào header của mọi HTTP Request gửi về đúng tên miền đó. Vì đi qua mạng liên tục nên mỗi Cookie bị giới hạn chặt khoảng 4 KB.',
      callouts: [
        {
          kind: 'good',
          title: 'Siêu năng lực độc quyền của Cookie: cờ `HttpOnly`',
          text: 'Khi Server đặt `Set-Cookie: sid=9f82a1; HttpOnly; Secure; SameSite=Lax`, trình duyệt vẫn tự gửi Cookie lên Server nhưng **khóa tuyệt đối không cho JavaScript đọc** qua `document.cookie`.',
        },
      ],
      visibleNodes: ['app', 'cookie', 'server'],
      highlight: ['cookie', 'server'],
      packets: [
        { from: 'server', to: 'cookie', type: 'response', label: 'Set-Cookie: sid=9f82a1; HttpOnly' },
        { from: 'cookie', to: 'server', type: 'request', label: 'Cookie: sid=9f82a1 (Tự đính kèm!)' },
      ],
      metrics: { 'Dung lượng': '≈ 4 KB / cookie', 'Tự gửi HTTP': 'Có (mọi request cùng domain)' },
    },
    {
      title: 'Kho 2 — `sessionStorage` (~5 MB): Giấy nháp riêng cho từng Tab duy nhất',
      shortTitle: 'sessionStorage',
      phase: 'solution',
      body: '`sessionStorage` lưu cặp `key → value` dạng chuỗi ngay trên trình duyệt mà **không bao giờ tự gửi lên Server**. Điểm đặc biệt nhất của nó là phạm vi sống gắn chặt với **đúng 1 Tab duy nhất**: mở Tab thứ 2 cùng website sẽ có một ngăn `sessionStorage` trống hoàn toàn, và đóng Tab nào là dữ liệu Tab đó bị xóa ngay.',
      visibleNodes: ['app', 'webstorage'],
      highlight: ['webstorage'],
      packets: [
        { from: 'app', to: 'webstorage', type: 'event', label: 'sessionStorage.setItem("step", "2")' },
      ],
      metrics: { 'Phạm vi sống': 'Cô lập riêng từng Tab', 'Hợp nhất với': 'Wizard nhiều bước, bộ lọc tạm' },
    },
    {
      title: 'Kho 3 — `localStorage` (~5–10 MB): Ngăn kéo bền bỉ chia sẻ giữa mọi Tab cùng Origin',
      shortTitle: 'localStorage',
      phase: 'solution',
      body: 'Cú pháp y hệt `sessionStorage`, nhưng **`localStorage` tồn tại vĩnh viễn** ngay cả khi tắt trình duyệt hay khởi động lại máy, và được **chia sẻ chung cho tất cả các Tab cùng Origin** (`scheme + host + port`). Khi Tab 1 đổi `localStorage`, trình duyệt còn tự bắn sự kiện `storage` báo tin cho các Tab khác cập nhật theo!',
      visibleNodes: ['app', 'webstorage'],
      highlight: ['app', 'webstorage'],
      packets: [
        { from: 'app', to: 'webstorage', type: 'request', label: 'localStorage.setItem("theme", "dark")' },
        { from: 'webstorage', to: 'app', type: 'response', label: 'Vẫn còn nguyên sau khi tắt máy!' },
      ],
      metrics: { 'Dung lượng': '≈ 5–10 MB / Origin', 'Đồng bộ Tab': 'Qua sự kiện window storage' },
    },
    {
      title: 'Điểm yếu chí tử của Web Storage: Chạy đồng bộ (Synchronous) dễ làm đơ giao diện!',
      shortTitle: 'Chặn UI (Sync)',
      phase: 'problem',
      body: 'Cả `localStorage` lẫn `sessionStorage` đều là API **đồng bộ (synchronous)** chạy trực tiếp trên Main Thread và chỉ lưu được chuỗi String. Nếu bạn nhét một danh sách 5.000 sản phẩm (nặng 3–4 MB) vào `localStorage`, mỗi lần đọc ổ đĩa + `JSON.parse()` sẽ khóa cứng luồng giao diện 150–300 ms khiến nút bấm đơ hoàn toàn!',
      callouts: [
        {
          kind: 'myth',
          title: 'Đừng biến `localStorage` thành cơ sở dữ liệu!',
          text: 'Web Storage chỉ nên giữ vài chục byte đến vài KB (theme, ngôn ngữ, cờ UI nhỏ). Dữ liệu nặng hoặc cần lọc/tìm kiếm sẽ phá nát chỉ số mượt mà (FPS / INP) và cũng **không thể truy cập được từ Service Worker**.',
        },
      ],
      visibleNodes: ['app', 'webstorage'],
      highlight: ['app', 'webstorage'],
      packets: [
        { from: 'app', to: 'webstorage', type: 'error', label: 'JSON.parse(4 MB) → Đóng băng Main Thread 250 ms!' },
      ],
      metrics: { 'Kiểu chạy': 'Đồng bộ (Blocking)', 'Service Worker': 'Không truy cập được!' },
    },
    {
      title: 'Kho 4 — `IndexedDB`: Cơ sở dữ liệu NoSQL khổng lồ, chạy bất đồng bộ (Async)',
      shortTitle: 'IndexedDB',
      phase: 'solution',
      body: 'Khi ứng dụng như Zalo Web, Gmail hay Figma cần lưu hàng chục nghìn tin nhắn, tệp PDF, ảnh `Blob` ngay trên máy khách mà vẫn mượt 60 FPS, **`IndexedDB`** là câu trả lời. Nó chạy hoàn toàn **bất đồng bộ**, hỗ trợ Transaction, đánh chỉ mục (Index) tìm kiếm siêu nhanh và dung lượng lên tới hàng trăm MB đến hàng GB.',
      visibleNodes: ['app', 'idb'],
      highlight: ['idb'],
      packets: [
        { from: 'app', to: 'idb', type: 'request', label: 'Async query 10.000 tin nhắn theo index' },
        { from: 'idb', to: 'app', type: 'response', label: 'Trả kết quả dần — giao diện vẫn 60 FPS!' },
      ],
      metrics: { 'Dung lượng': 'Lớn (theo hạn mức ổ trống)', 'Kiểu dữ liệu': 'Object, Blob, File, ArrayBuffer' },
    },
    {
      title: 'Kho 5 — `Cache Storage`: Kho lưu nguyên bản HTTP Request → Response cho PWA Offline',
      shortTitle: 'Cache Storage',
      phase: 'solution',
      body: 'Khác với `IndexedDB` (lưu bản ghi dữ liệu ứng dụng), **`Cache Storage`** (Cache API) sinh ra để lưu nguyên cặp tài nguyên mạng `HTTP Request → HTTP Response` (file HTML, JS, CSS, font, ảnh). Nó chạy bất đồng bộ bằng Promise và là cánh tay phải của **Service Worker** giúp mở web ngay cả khi rớt mạng hoàn toàn.',
      callouts: [
        {
          kind: 'changed',
          title: 'Cùng chia sẻ hạn mức Origin Quota với IndexedDB',
          text: 'Trình duyệt gộp dung lượng của `IndexedDB` và `Cache Storage` vào chung một hạn mức Origin (có thể kiểm tra bằng `navigator.storage.estimate()`). Khi ổ đĩa sắp đầy, trình duyệt có thể tự dọn Origin ít dùng nhất (Eviction).',
        },
      ],
      visibleNodes: ['app', 'idb', 'cache'],
      highlight: ['cache'],
      packets: [
        { from: 'app', to: 'cache', type: 'request', label: 'caches.match("/assets/app.js")' },
        { from: 'cache', to: 'app', type: 'response', label: 'Trả Response 200 tức thì (1 ms)!' },
      ],
      metrics: { 'Lưu trữ': 'Cặp HTTP Request → Response', 'Mục đích chính': 'PWA & Tải tài nguyên Offline' },
    },
    {
      title: 'Cảnh báo bảo mật XSS: KHÔNG cất Refresh Token hay bí mật vào `localStorage`!',
      shortTitle: 'Bẫy lộ XSS',
      phase: 'problem',
      body: 'Mọi đoạn mã JavaScript chạy trong trang (bao gồm thư viện quảng cáo, widget chat bên thứ 3 hay đoạn script kẻ tấn công chèn qua lỗ hổng **XSS**) đều có toàn quyền đọc sạch `localStorage`, `sessionStorage` lẫn `IndexedDB`. Chỉ cần 1 dòng `localStorage.getItem("refresh_token")` là hacker chiếm trọn tài khoản người dùng!',
      callouts: [
        {
          kind: 'key',
          title: 'Quy tắc vàng bảo mật lưu trữ trình duyệt',
          text: 'Phiên đăng nhập dài hạn (`Session ID` / `Refresh Token`) phải nằm trong **`HttpOnly; Secure; SameSite` Cookie** để tách khỏi tầm với của JS. Tuyệt đối không phơi bí mật đăng nhập trong `localStorage`!',
        },
      ],
      visibleNodes: ['webstorage', 'cookie', 'attacker'],
      highlight: ['attacker', 'webstorage'],
      packets: [
        { from: 'attacker', to: 'webstorage', type: 'error', label: 'Đọc sạch localStorage.token gửi ra ngoài!' },
        { from: 'attacker', to: 'cookie', type: 'lost', label: 'Cookie HttpOnly → JS bị chặn đọc!' },
      ],
      metrics: { 'localStorage khi XSS': 'Lộ 100% bí mật', 'HttpOnly Cookie': 'JS không thể đọc chuỗi token' },
    },
    {
      title: 'Tóm tắt: Bản đồ chọn đúng kho lưu trữ trong 5 giây cho mọi bài toán',
      shortTitle: 'Bản đồ chọn',
      phase: 'recap',
      body: 'Xác thực phiên đăng nhập → **`HttpOnly` Cookie**. Tùy chọn giao diện nhỏ (`theme`, `lang`) → **`localStorage`**. Trạng thái tạm của riêng 1 Tab (bước form thanh toán) → **`sessionStorage`**. Dữ liệu cấu trúc lớn / chat / ảnh offline → **`IndexedDB`**. Tài nguyên mạng HTML/JS/CSS cho PWA → **`Cache Storage`**.',
      visibleNodes: ['app', 'cookie', 'webstorage', 'idb', 'cache', 'server'],
      highlight: ['app'],
      packets: [
        { from: 'app', to: 'cookie', type: 'response', label: 'Auth (HttpOnly)' },
        { from: 'app', to: 'webstorage', type: 'response', label: 'UI Prefs / Tab Draft' },
        { from: 'app', to: 'idb', type: 'response', label: 'Offline Data & Files' },
      ],
      metrics: { 'Nguyên tắc': 'Đúng việc — Đúng dung lượng — An toàn XSS' },
    },
  ],
  theory: {
    intro:
      'Trình duyệt hiện đại không phải một "chiếc hộp trống chỉ biết hiển thị HTML" mà sở hữu tới **5 hệ thống lưu trữ chuyên biệt** khác nhau về dung lượng, kiểu thực thi, phạm vi chia sẻ giữa các Tab và ranh giới bảo mật. Hiểu rõ nguyên lý thiết kế của từng kho giúp bạn tránh cùng lúc 3 thảm họa phổ biến: đơ giao diện, mất dữ liệu người dùng trên iOS và rò rỉ tài khoản khi bị XSS.',
    beginnerAnalogy: {
      headline: '5 kho lưu trữ trình duyệt giống hệt 5 chỗ cất đồ trong một ngày đi làm ở văn phòng!',
      story:
        'Hãy tưởng tượng bạn đi làm mỗi ngày tại một tòa nhà công ty (Website của bạn) và có 5 chỗ để cất đồ khác nhau tùy công dụng:\n- **`Cookie` (≤ 4 KB)** giống **chiếc thẻ nhân viên đeo trước ngực**: cực kỳ nhỏ gọn, mỗi lần bạn bước qua cổng bảo vệ (`HTTP Request`) thì bảo vệ (`Server`) tự động nhìn thấy ngay để xác nhận danh tính. Nhờ có lớp vỏ bảo mật (`HttpOnly`), người lạ đứng gần cũng không thể chép trộm mã bí mật bên trong.\n- **`sessionStorage` (~5 MB)** giống **tờ giấy nháp trên bàn làm việc hôm nay**: bạn mở 1 dự án (1 Tab), ghi tạm vài con số tính toán cho đỡ quên; sang bàn bên cạnh (Tab khác) không thấy tờ nháp này, và hết giờ thu dọn bàn (đóng Tab) là vứt luôn.\n- **`localStorage` (~5 MB)** giống **ngăn kéo nhỏ dưới mặt bàn**: cất mấy món nhẹ hay dùng như đèn bàn sáng/tối (`theme: dark`) hay ngôn ngữ hiển thị. Hôm sau quay lại vẫn còn nguyên, nhưng ngăn kéo bé và mỗi lần mở phải dừng tay đang làm (`synchronous`) nên không thể nhét cả kho hồ sơ vào.\n- **`IndexedDB` (Hàng trăm MB–GB)** giống **phòng lưu trữ hồ sơ lớn có mục lục tra cứu và có trợ lý tìm giúp**: chứa hàng chục nghìn tin nhắn, hợp đồng, ảnh chụp. Khi cần tìm, bạn nhờ trợ lý chạy đi lấy (`asynchronous`) nên tay bạn vẫn gõ phím làm việc trơn tru.\n- **`Cache Storage`** giống **kệ tài liệu photo sẵn nguyên bộ**: cất sẵn nguyên bản các trang web, file JS, CSS, ảnh đã tải về từ mạng để lỡ mất điện mất Internet vẫn mở lên xem ngay tức thì.',
      mapping: [
        { realLife: 'Thẻ nhân viên đeo ngực tự xuất trình qua mọi cổng', techConcept: '`Cookie` (`HttpOnly`)', meaning: 'Siêu nhỏ (≤ 4 KB), tự gắn theo mọi HTTP Request, sinh ra để xác thực phiên an toàn.' },
        { realLife: 'Tờ giấy nháp chỉ dùng trong 1 buổi, đóng bàn là bỏ', techConcept: '`sessionStorage`', meaning: 'Cô lập hoàn toàn theo từng Tab, tự động xóa sạch ngay khi đóng Tab đó.' },
        { realLife: 'Ngăn kéo nhỏ đựng đồ cá nhân nhẹ, bền bỉ qua nhiều ngày', techConcept: '`localStorage`', meaning: 'Key-value chuỗi đơn giản, chia sẻ mọi Tab cùng Origin, tồn tại sau khi tắt trình duyệt.' },
        { realLife: 'Kho hồ sơ lớn có mục lục + trợ lý chạy tìm hộ', techConcept: '`IndexedDB`', meaning: 'Cơ sở dữ liệu NoSQL bất đồng bộ dung lượng lớn, lưu được Object/Blob, dùng được trong Worker.' },
        { realLife: 'Kệ tài liệu in sẵn nguyên bản để đọc khi cúp mạng', techConcept: '`Cache Storage`', meaning: 'Kho bất đồng bộ lưu cặp HTTP `Request → Response` phục vụ PWA và tải offline.' },
      ],
    },
    sections: [
      {
        heading: '1. Bản đồ đối chiếu toàn diện 5 kho lưu trữ trình duyệt',
        paragraphs: [
          'Tại sao trình duyệt không gộp hết vào một kho duy nhất cho gọn? Bởi mỗi bài toán có yêu cầu trái ngược nhau: xác thực cần **tự gửi kèm HTTP và ẩn khỏi JS**, cấu hình giao diện cần **đọc tức thì trước khi vẽ pixel đầu tiên**, còn ứng dụng chat offline cần **lưu hàng trăm MB nhị phân mà không khóa Main Thread**.',
          'Bảng dưới đây tổng hợp 7 trục kỹ thuật quan trọng nhất giúp bạn ra quyết định ngay khi thiết kế hệ thống hoặc trả lời phỏng vấn:',
        ],
        table: {
          headers: ['Tiêu chí', 'Cookie', 'sessionStorage', 'localStorage', 'IndexedDB', 'Cache Storage'],
          rows: [
            ['**Dung lượng**', '≈ 4 KB / cookie', '≈ 5–10 MB / origin', '≈ 5–10 MB / origin', 'Hàng trăm MB–GB (Origin quota)', 'Hàng trăm MB–GB (chung quota)'],
            ['**Kiểu dữ liệu**', 'Chuỗi (String)', 'Chuỗi (Key-Value)', 'Chuỗi (Key-Value)', 'Object, File, Blob, ArrayBuffer', 'Cặp HTTP `Request → Response`'],
            ['**Tự gửi kèm HTTP?**', '**Có** (mọi request)', 'Không', 'Không', 'Không', 'Không (do Service Worker đọc)'],
            ['**Phạm vi & Vòng đời**', 'Theo `Max-Age` / Session', '**Đúng 1 Tab** (đóng Tab là xóa)', 'Vĩnh viễn (mọi Tab cùng Origin)', 'Vĩnh viễn (mọi Tab cùng Origin)', 'Vĩnh viễn tới khi xóa / evict'],
            ['**Cơ chế thực thi JS**', 'Đồng bộ (`document.cookie`)', '**Đồng bộ** (chặn Main Thread)', '**Đồng bộ** (chặn Main Thread)', '**Bất đồng bộ** (không đơ UI)', '**Bất đồng bộ** (Promise)'],
            ['**Service Worker dùng?**', 'Qua Cookie Store API', '**Không**', '**Không**', '**Có**', '**Có** (thiết kế riêng cho SW)'],
            ['**An toàn trước XSS đọc?**', '**Cao nếu có `HttpOnly`**', '**Thấp** (JS đọc tự do)', '**Thấp** (JS đọc tự do)', '**Thấp** (JS đọc tự do)', '**Thấp** (JS đọc tự do)'],
          ],
        },
      },
      {
        heading: '2. Vì sao `localStorage` bị khóa đồng bộ & cách dùng an toàn không sập ứng dụng',
        paragraphs: [
          'Web Storage (`localStorage` và `sessionStorage`) được thiết kế từ thời HTML5 sơ khai với mục tiêu đơn giản tối đa: gọi `localStorage.getItem("k")` là nhận ngay kết quả mà không cần callback hay `await`. Tuy nhiên, cái giá phải trả của sự đơn giản đó là **tính đồng bộ (synchronous I/O)** — khi trình duyệt phải đọc/ghi xuống đĩa cứng (hoặc giải mã chuỗi JSON nhiều MB), toàn bộ Main Thread bị đóng băng: hoạt ảnh CSS đứng im, cuộn trang khựng, thao tác click bị trễ.',
          'Ngoài ra, nếu người dùng bật chế độ chặn storage nghiêm ngặt, mở web trong `<iframe>` bên thứ 3 bị hạn chế, hoặc ghi vượt quá 5 MB, lệnh `localStorage.setItem()` sẽ **ném ngoại lệ (throw Error)** làm sập luôn cả ứng dụng React/Vue nếu bạn không bọc `try/catch`.',
        ],
        code: {
          language: 'typescript',
          caption: 'Wrapper an toàn cho localStorage + đồng bộ trạng thái đăng xuất / theme giữa các Tab',
          content: `// 1. Luôn bọc try/catch để tránh sập app khi gặp QuotaExceededError hoặc SecurityError
export function safeSetStorage(key: string, value: unknown): boolean {
  try {
    const serialized = JSON.stringify(value);
    localStorage.setItem(key, serialized);
    return true;
  } catch (err) {
    console.warn('[Storage] Ghi thất bại (đầy 5MB hoặc bị chặn):', err);
    return false;
  }
}

// 2. Sự kiện 'storage' tự động bắn sang TẤT CẢ các Tab KHÁC cùng Origin
window.addEventListener('storage', (event) => {
  if (event.key === 'theme' && event.newValue) {
    document.documentElement.dataset.theme = JSON.parse(event.newValue);
  }
  if (event.key === 'auth_logout_at') {
    window.location.replace('/login'); // Tab 1 đăng xuất -> Tab 2, 3 tự đăng xuất theo!
  }
});`,
        },
      },
      {
        heading: '3. Phân ranh giới Bảo mật: XSS vs CSRF khi chọn nơi cất Token đăng nhập',
        paragraphs: [
          'Một trong những cuộc tranh luận kinh điển nhất của giới lập trình web là: *"Lưu JWT vào `localStorage` hay vào `Cookie`?"*. Để trả lời chuẩn xác từ nguyên lý gốc, ta phải nhìn vào **2 kiểu tấn công khác nhau**: **XSS (Cross-Site Scripting)** và **CSRF (Cross-Site Request Forgery)**.',
          'Nếu bạn cất `refresh_token` trong `localStorage`, web của bạn miễn nhiễm với CSRF (vì trình duyệt không tự đính kèm `localStorage` vào request), nhưng lại **mất trắng khi có 1 lỗi XSS** — dù chỉ là một thư viện npm hay script phân tích bị cài mã độc, hacker có thể đọc chuỗi token, gửi về máy chủ của chúng và giả mạo người dùng từ nửa vòng Trái Đất suốt 30 ngày.',
          'Ngược lại, khi cất `Session ID` hoặc `Refresh Token` trong **Cookie có đủ 3 lá chắn `HttpOnly; Secure; SameSite=Lax`**, JavaScript hoàn toàn mù trước giá trị Cookie (chống đánh cắp token qua XSS), còn `SameSite=Lax` (kết hợp CSRF Token cho hành động nhạy cảm) khóa chặt lỗ hổng CSRF.',
          'Nếu dự án bắt buộc dùng kiến trúc SPA gọi nhiều microservice với JWT ngắn hạn, giải pháp chuẩn Senior là **giữ `Access Token` (hạn 5–15 phút) trong biến RAM** và cất `Refresh Token` trong `HttpOnly` Cookie (hoặc dùng mô hình **BFF — Backend-for-Frontend**).',
        ],
        bullets: [
          '**`HttpOnly`**: Cấm tuyệt đối JavaScript (`document.cookie`) đọc hoặc sửa Cookie — bảo vệ chuỗi bí mật khỏi bị rút ruột khi dính XSS.',
          '**`Secure`**: Chỉ cho phép gửi Cookie qua kết nối mã hóa HTTPS, ngăn nghe lén trên Wi-Fi công cộng.',
          '**`SameSite=Lax` (hoặc `Strict`)**: Chặn trình duyệt tự gửi Cookie khi trang web độc hại khác lén gửi form `POST` sang domain của bạn (chống CSRF).',
        ],
      },
      {
        heading: '4. Khi nào buộc phải nâng cấp lên `IndexedDB` và `Cache Storage`?',
        paragraphs: [
          'Đừng đợi đến khi khách hàng than app chậm mới chuyển từ `localStorage` sang `IndexedDB`. Bất cứ khi nào bạn gặp 1 trong 4 dấu hiệu sau, hãy dùng `IndexedDB` ngay từ ngày đầu: (1) dữ liệu dự kiến lớn hơn vài trăm KB, (2) cần lưu file nhị phân như ảnh chụp, bản ghi âm, PDF (`Blob` / `File`), (3) cần tìm kiếm, sắp xếp theo chỉ mục (ví dụ lọc đơn hàng theo ngày hoặc tìm tin nhắn theo từ khóa), hoặc (4) cần đọc/ghi dữ liệu từ **Service Worker / Web Worker**.',
          'API gốc của `IndexedDB` khá dài dòng vì thiết kế theo kiểu sự kiện cũ (`onsuccess`, `onerror`), nhưng trong thực tế sản xuất các kỹ sư thường bọc qua thư viện siêu nhẹ như **`idb` (~1.2 KB gzipped)** hoặc **`Dexie.js`** để viết gọn gàng bằng `async/await`. Còn với tài nguyên HTTP (file JS, ảnh sản phẩm, phản hồi API dạng `Response`), hãy dùng **`Cache Storage`** để trình duyệt lưu đúng nguyên trạng cả HTTP Header lẫn Body.',
        ],
        code: {
          language: 'javascript',
          caption: 'Kiểm tra hạn mức Origin Quota và xin quyền lưu trữ bền bỉ (Persistent Storage)',
          content: `// Kiểm tra đang dùng bao nhiêu MB và được cấp tối đa bao nhiêu GB
const { usage, quota } = await navigator.storage.estimate();
const usedMB = (usage / (1024 * 1024)).toFixed(2);
const quotaGB = (quota / (1024 * 1024 * 1024)).toFixed(2);
console.log('Usage: ' + usedMB + ' MB / Quota: ' + quotaGB + ' GB');

// Xin trình duyệt ưu tiên giữ dữ liệu offline (không tự động evict khi ổ đĩa chật)
if (navigator.storage && navigator.storage.persist) {
  const isPersisted = await navigator.storage.persist();
  console.log('Persistent storage granted:', isPersisted);
}`,
        },
      },
      {
        heading: '5. Quy tắc Vàng về Quyền riêng tư, Origin Isolation & Chính sách Xóa dữ liệu (Eviction)',
        paragraphs: [
          'Mọi kho lưu trữ trình duyệt (ngoại trừ Cookie có thể chia sẻ giữa các subdomain nếu đặt `Domain=.example.com`) đều bị cô lập chặt theo **Same-Origin Policy** (`protocol + host + port`). Nghĩa là `https://shop.vn` không thể đọc `localStorage` hay `IndexedDB` của `https://pay.shop.vn`, và `http://localhost:3000` cũng tách biệt hoàn toàn với `http://localhost:5173`.',
          'Một điểm cực kỳ quan trọng mà người mới hay bỏ qua là **Storage Partitioning (Phân vùng lưu trữ)** và **Storage Eviction (Tự động dọn dẹp)**: các trình duyệt hiện đại (Chrome, Safari, Firefox) đều coi lưu trữ phía client là **Best-Effort (cố gắng giữ tốt nhất có thể)** chứ KHÔNG phải ổ cứng cam kết vĩnh viễn.',
          'Khi điện thoại đầy bộ nhớ hoặc người dùng không vào web lâu ngày (đặc biệt là luật 7 ngày của Safari ITP), trình duyệt có toàn quyền xóa sạch toàn bộ Origin đó mà không cần hỏi ý kiến web app!',
        ],
        bullets: [
          '**Luôn coi Client Storage là bản đệm cục bộ (Local Cache / Working Copy)**: Dữ liệu quan trọng (đơn hàng, bài viết, ghi chú) bắt buộc phải có hàng đợi đồng bộ lên Backend DB.',
          '**Dọn sạch dữ liệu nhạy cảm khi đăng xuất**: Khi user bấm Đăng xuất, ngoài việc hủy Session/Cookie ở Server, hãy xóa sạch dữ liệu cá nhân (danh bạ, lịch sử chat) trong `IndexedDB`, `Cache Storage` và `sessionStorage` để tránh người dùng kế tiếp trên máy công cộng nhìn thấy!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Safari ITP tự động xóa sạch `localStorage` & `IndexedDB` sau 7 ngày không truy cập!',
        scenario: 'Ứng dụng ghi chú offline chỉ lưu dữ liệu trong `IndexedDB` trên iPhone Safari mà không đồng bộ lên server đám mây.',
        impact: 'Theo chính sách Intelligent Tracking Prevention (ITP) của WebKit/Safari, nếu người dùng không tương tác với trang trong **7 ngày liên tiếp**, Safari sẽ xóa trắng toàn bộ dữ liệu do script ghi (`localStorage`, `IndexedDB`, `Cache Storage`) — trừ khi trang được cài lên màn hình chính dạng PWA!',
        mitigation: 'Không bao giờ coi Client Storage là kho duy nhất (Single Source of Truth); luôn đồng bộ dữ liệu quan trọng lên Backend, thông báo trạng thái "Chưa đồng bộ" cho khách và gọi `navigator.storage.persist()` khi cần.',
      },
      {
        title: 'Đóng băng Main Thread vì nhét cả danh mục 5.000 sản phẩm (4 MB JSON) vào `localStorage`',
        scenario: 'Mỗi lần khách mở trang chủ hoặc thêm giỏ hàng, code gọi `JSON.parse(localStorage.getItem("catalog"))` rồi `JSON.stringify` ghi lại toàn bộ 4 MB.',
        impact: 'Thao tác đồng bộ khóa cứng Main Thread từ 150–350 ms mỗi lần gọi, khiến chỉ số tương tác **INP đỏ chót**, cuộn trang giật cục và dễ vượt giới hạn 5 MB gây văng `QuotaExceededError`.',
        mitigation: 'Giữ `localStorage` dưới vài chục KB cho cấu hình nhỏ. Mọi tập dữ liệu lớn, danh sách dài hay bản đệm offline chuyển hoàn toàn sang `IndexedDB` (chạy bất đồng bộ + cập nhật từng bản ghi thay vì ghi đè cả mảng).',
      },
      {
        title: 'Lỗi `431 Request Header Fields Too Large` vì nhồi quá nhiều dữ liệu vào Cookie',
        scenario: 'Nhiều thư viện marketing, A/B testing và tính năng "sản phẩm vừa xem" đều tự tạo hàng chục Cookie trên `.company.vn`, đẩy tổng kích thước header `Cookie:` lên hơn 10 KB.',
        impact: 'Mọi request tải ảnh, API, HTML đều phải cõng theo 10 KB rác upload chậm rì; khi vượt ngưỡng giới hạn header mặc định của Nginx (8 KB) hoặc Node.js (8–16 KB), **toàn bộ khách hàng bị chặn với lỗi HTTP `431` hoặc `400 Bad Request`** không thể vào web được nữa!',
        mitigation: 'Chỉ dùng Cookie cho đúng Session ID / định danh tối thiểu. Mọi dữ liệu lịch sử xem, giỏ hàng chưa đăng nhập hay cờ A/B test cất sang `localStorage` hoặc DB phía server.',
      },
      {
        title: 'Mở 2 Tab cùng lúc gây ghi đè dữ liệu (Lost Update) khi chỉnh sửa `localStorage`',
        scenario: 'Khách mở Tab 1 và Tab 2 của cùng trang giỏ hàng. Tab 1 đọc `cart = [A]`, thêm `[B]` rồi ghi `[A, B]`. Tab 2 trước đó đã đọc `[A]`, thêm `[C]` rồi ghi đè thành `[A, C]` làm biến mất món `[B]`!',
        impact: 'Dữ liệu giỏ hàng hoặc bản nháp bị mất âm thầm mà không hề báo lỗi, gây trải nghiệm cực tệ.',
        mitigation: 'Lắng nghe sự kiện `window.addEventListener("storage", ...)` để cập nhật state ngay khi Tab khác thay đổi, dùng **Web Locks API** (`navigator.locks.request`) hoặc chuyển sang `IndexedDB` có Transaction hỗ trợ cập nhật nguyên tử theo từng dòng.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Nơi lưu trữ JWT sau khi đăng nhập',
        junior: 'Lưu thẳng `access_token` và `refresh_token` vào `localStorage` vì gọi `localStorage.getItem("token")` gắn vào header `Authorization: Bearer ...` rất nhanh và đỡ phải cấu hình CORS Credentials.',
        senior: 'Đặt `Refresh Token` (hoặc `Session ID`) trong **`HttpOnly; Secure; SameSite=Lax` Cookie** để tách khỏi tầm với của JS; giữ `Access Token` ngắn hạn trong RAM hoặc dùng mô hình BFF để vừa an toàn trước XSS lẫn CSRF.',
      },
      {
        topic: 'Phạm vi của `sessionStorage` so với Session Cookie',
        junior: 'Nhầm tưởng `sessionStorage` dùng chung cho cả phiên mở trình duyệt giống Session Cookie — mở link sang Tab mới thấy mất sạch dữ liệu form nên tưởng trình duyệt bị lỗi!',
        senior: 'Hiểu chính xác `sessionStorage` cô lập theo từng Tab (Top-level Browsing Context). Muốn đồng bộ nhanh giữa nhiều Tab cùng Origin thì dùng `localStorage` + sự kiện `storage` hoặc **`BroadcastChannel API`**.',
      },
      {
        topic: 'Xử lý lỗi khi ghi vào `localStorage`',
        junior: 'Gọi trần `localStorage.setItem(k, v)` khắp nơi trong code mà không bọc `try/catch` — khiến ứng dụng sập trắng trang trên trình duyệt có ổ đĩa đầy hoặc chế độ chặn storage trong `iframe`.',
        senior: 'Tạo một tầng trừu tượng (Storage Service) có bọc `try/catch`, tự fallback về bộ nhớ RAM (`Map`) khi trình duyệt từ chối ghi đĩa và kiểm soát kích thước payload trước khi lưu.',
      },
      {
        topic: 'Xử lý dữ liệu nhạy cảm khi người dùng bấm Đăng xuất',
        junior: 'Chỉ gọi API `/logout` và xóa token trong Cookie/RAM, nhưng để quên hàng nghìn tin nhắn hoặc thông tin khách hàng cũ nằm nguyên trong `IndexedDB` và `Cache Storage`.',
        senior: 'Viết quy trình dọn dẹp trọn gói khi đăng xuất: hủy phiên ở Server, xóa `sessionStorage`, xóa các bảng `IndexedDB` chứa dữ liệu riêng tư, xóa cache API cá nhân trong `Cache Storage` và phát tín hiệu `BroadcastChannel` ép mọi Tab khác đăng xuất đồng thời.',
      },
    ],
    myths: [
      {
        myth: 'Dữ liệu lưu trong `localStorage` an toàn hơn `Cookie` vì nó không bao giờ tự gửi qua mạng.',
        truth:
          'Chỉ đúng với tấn công **CSRF**! Trước tấn công **XSS**, `localStorage` hoàn toàn không có lá chắn nào — chỉ 1 dòng JS độc hại là lấy trọn mọi key/value gửi về máy chủ hacker. Trong khi đó, Cookie có cờ `HttpOnly` chặn JS đọc trộm bí mật và cờ `SameSite=Lax/Strict` chặn luôn CSRF.',
      },
      {
        myth: 'Mã hóa JWT bằng AES ở Frontend rồi lưu vào `localStorage` là chống được XSS.',
        truth:
          'Hoàn toàn vô nghĩa! Vì mã JS của ứng dụng chạy ngay trên trình duyệt để giải mã token đó, nên khóa giải mã (hoặc chính hàm giải mã) cũng nằm phơi bày trong môi trường JS. Mã độc XSS chỉ cần gọi đúng hàm đó hoặc đọc trực tiếp giá trị sau khi giải mã!',
      },
      {
        myth: '`IndexedDB` luôn chậm hơn `localStorage` nên chỉ khi nào trên 10 MB mới dùng.',
        truth:
          'Với một chuỗi bé 15 byte như `theme="dark"`, `localStorage` gọn hơn. Nhưng ngay từ vài trăm KB trở lên (hoặc khi lưu mảng nhiều phần tử, ảnh Blob), `IndexedDB` nhanh hơn hẳn vì **bất đồng bộ không khóa Main Thread** và không phải chạy `JSON.stringify/parse` lại toàn bộ chuỗi lớn mỗi lần sửa 1 trường nhỏ.',
      },
      {
        myth: 'Dữ liệu trong `localStorage` và `IndexedDB` đã lưu là tồn tại mãi mãi trừ khi người dùng tự tay bấm "Xóa dữ liệu duyệt web".',
        truth:
          'Sai! Trình duyệt luôn có cơ chế **Storage Eviction** tự dọn dẹp khi bộ nhớ thiết bị sắp cạn, và riêng **Safari trên iOS/macOS (ITP)** có thể tự xóa toàn bộ storage do script tạo ra sau **7 ngày** người dùng không quay lại trang web.',
      },
    ],
    references: [
      { label: 'MDN — Storage quotas and eviction criteria', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria' },
      { label: 'MDN — Using IndexedDB API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB' },
      { label: 'OWASP — HTML5 Security Cheat Sheet (Local Storage)', url: 'https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage' },
      { label: 'web.dev — Storage for the web', url: 'https://web.dev/articles/storage-for-the-web' },
    ],
  },
  realWorld: [
    {
      app: 'Zalo Web / Messenger Web',
      tag: 'IndexedDB cho lịch sử tin nhắn',
      title: 'Tại sao mở Zalo Web lại hiện ngay hàng trăm cuộc trò chuyện trong chưa đầy 1 giây?',
      story:
        'Nếu mỗi lần mở tab Zalo Web phải tải lại toàn bộ danh bạ và lịch sử hàng nghìn tin nhắn từ server thì vừa chậm 3–5 giây vừa ngốn hàng chục MB băng thông. Zalo Web lưu bộ đệm tin nhắn, danh bạ và hình thu nhỏ ngay trong **`IndexedDB`** có đánh chỉ mục theo `conversationId` và thời gian. Khi bạn mở trang, giao diện đọc bất đồng bộ từ `IndexedDB` để hiện ngay lập tức trong ~200 ms rồi mới mở WebSocket kéo các tin nhắn mới nhất về hòa trộn!',
      takeaway: '`IndexedDB` là xương sống của các ứng dụng web phức tạp (Chat, Email, POS bán hàng) để đạt tốc độ phản hồi tức thì như app cài máy.',
    },
    {
      app: 'Shopee / Tiki & Cổng thanh toán',
      tag: 'Bảo mật phiên & Cookie Size',
      title: 'Bài học tách Cookie định danh khỏi dữ liệu giỏ hàng & lịch sử xem sản phẩm',
      story:
        'Ở các sàn TMĐT lớn phục vụ hàng chục triệu lượt truy cập mỗi ngày, mỗi trang tải kéo theo 50–100 request API và tài nguyên phụ. Nếu nhét danh sách 30 sản phẩm vừa xem vào Cookie, mỗi request sẽ gánh thêm 3–4 KB header dư thừa (tốn hàng trăm KB upload vô ích mỗi lượt mở trang và dễ chạm trần `431 Request Header Fields Too Large` của Nginx/CDN). Vì vậy, các sàn luôn giữ Cookie gọn tối đa (chỉ chứa `Session ID` có `HttpOnly; Secure; SameSite` và vài cờ định tuyến), còn lịch sử tìm kiếm, chế độ xem hay giỏ hàng chưa đăng nhập được cất vào `localStorage` hoặc đồng bộ lên Backend.',
      takeaway: 'Giữ Cookie siêu nhỏ và chuyên biệt cho xác thực giúp tiết kiệm băng thông toàn hệ thống và tránh sự cố `431` ở tầng Reverse Proxy.',
    },
    {
      app: 'Figma / Notion Web',
      tag: 'Offline-first với IndexedDB + Cache Storage',
      title: 'Vẫn tiếp tục gõ ghi chú và vẽ thiết kế trơn tru khi mất Wi-Fi trên máy bay',
      story:
        'Notion và Figma kết hợp bộ đôi **`Cache Storage`** (lưu toàn bộ mã vỏ ứng dụng JS/CSS/WASM để mở trang không cần mạng) và **`IndexedDB`** (lưu cấu trúc tài liệu và hàng đợi các thao tác chỉnh sửa cục bộ). Mọi thay đổi của người dùng được ghi vào `IndexedDB` theo transaction bất đồng bộ nên không bao giờ giật khung hình; ngay khi thiết bị có Wi-Fi trở lại, hàng đợi cục bộ tự đẩy các thay đổi lên server và hòa giải xung đột (Conflict Resolution).',
      takeaway: 'Bộ đôi `Cache Storage` (cho tài nguyên mạng) + `IndexedDB` (cho dữ liệu ứng dụng) là công thức chuẩn vàng cho ứng dụng Offline-first.',
    },
  ],
  lab: {
    summary: 'Tự tay khảo sát 5 kho lưu trữ thật trong Chrome DevTools, đo hạn mức bộ nhớ Origin bằng Storage API, thử đồng bộ tức thì giữa 2 Tab bằng sự kiện `storage` và đo độ trễ chặn Main Thread khi ghi JSON lớn vào `localStorage`.',
    tools: ['Chrome DevTools (Application & Console)', 'PowerShell (Windows 10/11)'],
    steps: [
      {
        title: 'Khảo sát 5 kho lưu trữ trên một ứng dụng web thực tế',
        instruction: 'Mở một trang web lớn (ví dụ `youtube.com` hoặc `shopee.vn`) → nhấn `F12` → chọn tab **Application** → nhìn thanh bên trái mục **Storage** (Local Storage, Session Storage, IndexedDB, Cookies, Cache Storage). Click vào mục **Cookies** để quan sát các cột đánh dấu `HttpOnly`, `Secure`, `SameSite` và `Size`.',
        expectedOutput: 'Thấy rõ các Cookie đăng nhập/phiên có dấu tích ở cột HttpOnly và Secure (kích thước chỉ vài chục đến vài trăm byte), Local Storage chứa tùy chọn UI nhỏ, còn IndexedDB chứa nhiều bảng dữ liệu lớn và log ứng dụng.',
      },
      {
        title: 'Đo dung lượng đang dùng và hạn mức Quota trình duyệt cấp cho Origin',
        instruction: 'Chuyển sang tab **Console** trong DevTools và chạy câu lệnh JavaScript gọi `navigator.storage.estimate()` để xem tổng dung lượng `IndexedDB` + `Cache Storage` đang chiếm dụng.',
        command: `navigator.storage.estimate().then(({ usage, quota }) => console.log('Usage MB:', (usage / 1e6).toFixed(2), '| Quota GB:', (quota / 1e9).toFixed(2)));`,
        expectedOutput: 'Usage MB: 12.45 | Quota GB: 48.20',
      },
      {
        title: 'Thử nghiệm đồng bộ thời gian thực giữa 2 Tab bằng sự kiện `storage`',
        instruction: 'Mở 2 Tab cùng trỏ tới một trang (ví dụ `https://example.com`). Ở **Tab 2**, mở DevTools Console và chạy lệnh lắng nghe sự kiện `storage` bên dưới. Sau đó quay sang **Tab 1**, mở Console và gõ `localStorage.setItem("demo_theme", "dark")` rồi quay lại nhìn Console của Tab 2!',
        command: `window.addEventListener('storage', (e) => console.log('Tab khac vua doi:', e.key, e.oldValue, '->', e.newValue));`,
        expectedOutput: 'Tab khac vua doi: demo_theme null -> dark',
        tip: 'Chú ý: Sự kiện `storage` chỉ bắn ở các Tab KHÁC cùng Origin, KHÔNG bắn trên chính Tab vừa gọi `setItem`!',
      },
      {
        title: 'Đo tận mắt thời gian chặn Main Thread khi ghi/đọc chuỗi JSON lớn trong `localStorage`',
        instruction: 'Trong Console của `https://example.com`, tạo thử một mảng 20.000 phần tử (~2 MB) rồi đo thời gian `JSON.stringify + setItem` và `getItem + JSON.parse` (sau đó dọn sạch key thử nghiệm).',
        command: `const big = Array.from({ length: 20000 }, (_, i) => ({ id: i, name: 'San pham ' + i, price: i * 1000 })); const t0 = performance.now(); localStorage.setItem('bench_big', JSON.stringify(big)); const parsed = JSON.parse(localStorage.getItem('bench_big')); console.log('Blocked ms:', (performance.now() - t0).toFixed(1), 'items:', parsed.length); localStorage.removeItem('bench_big');`,
        expectedOutput: 'Blocked ms: 85.4 items: 20000',
      },
      {
        title: 'Kiểm tra header `Set-Cookie` từ server bằng `curl.exe` trên Windows PowerShell',
        instruction: 'Mở Windows PowerShell và dùng `curl.exe -sI` (không dùng `curl` trần của PowerShell) gửi yêu cầu tới một trang web lớn để quan sát các cờ bảo mật `HttpOnly`, `Secure`, `SameSite` mà Server trả về.',
        command: `curl.exe -sI https://github.com | Select-String -Pattern "set-cookie"`,
        expectedOutput: 'set-cookie: _gh_sess=...; Path=/; HttpOnly; Secure; SameSite=Lax\nset-cookie: logged_in=no; Path=/; Domain=github.com; HttpOnly; Secure; SameSite=Lax',
        tip: 'Trên Windows PowerShell, `curl` mặc định là alias của `Invoke-WebRequest`, nên hãy luôn gõ đầy đủ `curl.exe`.',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi bạn mở cửa sổ Ẩn danh (Incognito), `localStorage` lại trống trơn dù trước đó bạn đã lưu ở cửa sổ thường, và vì sao đóng hết cửa sổ ẩn danh là dữ liệu biến mất?',
      'Nếu bạn đang mở 2 Tab cùng một ứng dụng, thay đổi `localStorage` ở Tab 1 thì sự kiện `window.onstorage` bắn ở Tab 1 hay Tab 2? Nếu bạn cần nhắn tin qua lại giữa Tab 1, Tab 2 và cả Service Worker mà không ghi xuống đĩa thì nên dùng API nào?',
      'Vì sao `localStorage` có bản chất đồng bộ (thường bị coi là nhược điểm), nhưng lại là lợi thế hiếm hoi khi bạn muốn đọc `theme="dark"` trước lúc trình duyệt vẽ khung hình đầu tiên để tránh nháy sáng màn hình (FOUC)?',
      'Khi ứng dụng chạy trên iPhone Safari, điều gì sẽ xảy ra nếu dữ liệu ghi chú của khách chỉ lưu trong `IndexedDB` mà 10 ngày sau họ mới mở lại web?',
    ],
  },
  quiz: [
    {
      id: 'm3-05-q1',
      kind: 'single',
      prompt: 'Sự khác biệt cốt lõi nhất về vòng đời và phạm vi giữa `localStorage` và `sessionStorage` là gì?',
      options: [
        '`localStorage` cho phép lưu dữ liệu nhị phân `Blob` lớn hơn 100 MB, còn `sessionStorage` chỉ lưu chuỗi tối đa 4 KB',
        '`localStorage` tồn tại lâu dài và dùng chung các Tab cùng Origin; `sessionStorage` chỉ sống trong 1 Tab',
        '`sessionStorage` tự đính kèm trong HTTP Header, còn `localStorage` chỉ đọc qua JS',
        '`localStorage` đọc ghi bất đồng bộ không chặn Main Thread, còn `sessionStorage` chạy đồng bộ trên luồng chính',
      ],
      correctIndex: 1,
      explanation: 'Cả hai đều có hạn mức ~5–10 MB, chạy đồng bộ và không tự gửi lên Server; khác biệt chính là `sessionStorage` gắn chặt vòng đời đúng 1 Tab duy nhất, còn `localStorage` sống lâu dài và chia sẻ chung mọi Tab cùng Origin.',
    },
    {
      id: 'm3-05-q2',
      kind: 'incident',
      context: 'Một ứng dụng ví điện tử lưu `refresh_token` có hạn 30 ngày trong `localStorage`. Sau khi đội Frontend nhúng một thư viện biểu đồ bên thứ 3 bị cài mã XSS, kẻ tấn công đã âm thầm đánh cắp hàng nghìn tài khoản dù nạn nhân đã tắt trình duyệt!',
      prompt: 'Tại sao kẻ tấn công rút trộm được token về máy chủ của chúng và thiết kế nào an toàn hơn?',
      options: [
        'Vì `localStorage` truyền không mã hóa → nâng cấp HTTP/3 là ngăn được',
        'Vì mọi mã JS trên trang đều đọc được `localStorage` → chuyển token sang Cookie `HttpOnly; Secure; SameSite`',
        'Vì `localStorage` không cô lập theo Origin như `IndexedDB` → chuyển token sang `IndexedDB` để chặn mã độc XSS',
        'Vì trình duyệt lưu `localStorage` dưới dạng văn bản thuần → mã hóa AES-256 ở Frontend trước khi lưu là an toàn',
      ],
      correctIndex: 1,
      explanation: '`localStorage`, `sessionStorage` và `IndexedDB` đều cho phép JavaScript đọc tự do nên bị lộ hoàn toàn khi gặp XSS. Chỉ có Cookie gắn cờ `HttpOnly` mới ngăn được JS đọc trộm chuỗi bí mật gửi ra ngoài.',
    },
    {
      id: 'm3-05-q3',
      kind: 'incident',
      context: 'Đội Marketing cài thêm 6 công cụ theo dõi hành vi lên website `.shopvn.vn` và lưu lịch sử 40 sản phẩm vừa xem vào Cookie. Hai ngày sau, hàng loạt khách hàng trung thành báo không thể truy cập website — màn hình hiện lỗi HTTP `431 Request Header Fields Too Large` từ Nginx.',
      prompt: 'Nguyên nhân gốc rễ của sự cố `431` và cách xử lý đúng đắn là gì?',
      options: [
        'Do các script bên thứ 3 đồng thời ghi dữ liệu vượt ngưỡng 5 MB khiến trình duyệt đẩy `localStorage` sang HTTP Header',
        'Do Cookie tự gửi kèm mọi request vượt trần Header Nginx → rút gọn Cookie và chuyển dữ liệu phụ ra ngoài',
        'Do thiếu cờ `SameSite=Lax` nên Nginx chặn toàn bộ request chống CSRF',
        'Do trình duyệt không nén được danh sách Cookie bằng HPACK trên HTTP/2 khiến bộ đệm thân request của Nginx bị tràn',
      ],
      correctIndex: 1,
      explanation: 'Cookie được tự động đính kèm vào header của mọi HTTP Request. Nhồi quá nhiều dữ liệu vào Cookie sẽ làm header phình vượt ngưỡng `large_client_header_buffers` của Nginx/Proxy gây lỗi `431` (hoặc `400`).',
    },
    {
      id: 'm3-05-q4',
      kind: 'single',
      prompt: 'Kho lưu trữ nào phù hợp nhất để lưu 80 MB dữ liệu tin nhắn kèm ảnh đính kèm (`Blob`), hỗ trợ tìm kiếm theo chỉ mục (Index) và hoạt động mượt bên trong Service Worker khi mất mạng?',
      options: [
        'Cookie',
        '`localStorage`',
        '`sessionStorage`',
        '`IndexedDB`',
      ],
      correctIndex: 3,
      explanation: '`IndexedDB` hỗ trợ dung lượng lớn, lưu trực tiếp Object/Blob nhị phân, có Index + Transaction, chạy hoàn toàn bất đồng bộ không khóa Main Thread và dùng được trong Service Worker.',
    },
    {
      id: 'm3-05-q5',
      kind: 'single',
      prompt: 'Vì sao KHÔNG nên lưu chuỗi JSON danh mục nặng 3–4 MB rồi đọc/ghi liên tục vào `localStorage`?',
      options: [
        'Vì trình duyệt sẽ tự động đính kèm toàn bộ 4 MB đó vào header của mọi HTTP Request gửi lên máy chủ',
        'Vì đọc/ghi `localStorage` và parse JSON chạy đồng bộ trên Main Thread, dễ gây đơ giao diện',
        'Vì `localStorage` chỉ lưu chuỗi ASCII thuần, không lưu được JSON tiếng Việt',
        'Vì trình duyệt mặc định tự động xóa sạch dữ liệu `localStorage` lớn hơn 1 MB sau 5 phút không tương tác',
      ],
      correctIndex: 1,
      explanation: 'Bản chất đồng bộ của Web Storage khiến mỗi lần đọc/ghi dữ liệu lớn khóa cứng luồng chính của trình duyệt. Dữ liệu lớn cần chuyển sang `IndexedDB` bất đồng bộ.',
    },
    {
      id: 'm3-05-q6',
      kind: 'single',
      prompt: 'Điểm khác biệt cốt lõi nhất giữa `Cache Storage` (Cache API) và `IndexedDB` trong một ứng dụng PWA là gì?',
      options: [
        '`Cache Storage` lưu cặp HTTP `Request → Response`; `IndexedDB` lưu dữ liệu có cấu trúc có chỉ mục',
        '`Cache Storage` chạy đồng bộ trên Main Thread và giới hạn 5 MB, còn `IndexedDB` chạy bất đồng bộ theo Origin Quota',
        '`IndexedDB` chỉ dùng được trên giao diện Tab chính, còn `Cache Storage` mới truy cập được từ bên trong Service Worker',
        '`Cache Storage` miễn trừ hoàn toàn khỏi cơ chế tự dọn dẹp bộ nhớ (Storage Eviction) và giới hạn 7 ngày của Safari ITP',
      ],
      correctIndex: 0,
      explanation: 'Trong kiến trúc PWA chuẩn, `Cache Storage` giữ tài nguyên mạng dạng Request/Response còn `IndexedDB` giữ dữ liệu nghiệp vụ có cấu trúc; cả hai đều bất đồng bộ và chia sẻ chung Origin Quota.',
    },
  ],
  interview: [
    {
      question: 'Nếu người dùng bấm Đăng xuất ở Tab 1, làm thế nào để Tab 2 và Tab 3 đang mở cùng trang web đó cũng lập tức chuyển về màn hình đăng nhập mà không cần gọi liên tục lên Server?',
      answer:
        'Có 2 cách chuẩn phía client: (1) Ghi một dấu mốc thời gian vào `localStorage`, ví dụ `localStorage.setItem("logout_event", String(Date.now()))` — trình duyệt sẽ tự động phát sự kiện `window.addEventListener("storage", ...)` sang TẤT CẢ các Tab khác cùng Origin để chúng tự xóa state RAM và điều hướng về `/login`; hoặc (2) Dùng **`BroadcastChannel("auth")`** (chuẩn hiện đại hơn): gửi tin nhắn trực tiếp giữa mọi Tab và cả Service Worker cực gọn, sạch và không cần chạm đĩa cứng.',
    },
    {
      question: 'Tại sao giới hạn kích thước mỗi Cookie chỉ quanh mức 4 KB và trình duyệt cũng giới hạn số lượng Cookie trên mỗi domain?',
      answer:
        'Vì khác với `localStorage` hay `IndexedDB`, Cookie được trình duyệt tự động gắn vào HTTP Request Header của **mọi request gửi tới domain đó** (HTML, API, tài nguyên cùng domain). Nếu Cookie phình to vài chục KB, một trang tải 50 request sẽ đốt hàng MB băng thông upload vô ích (nhất là trên mạng 4G có băng thông upload thấp) và dễ vượt trần kích thước Header của Nginx/Cloudflare/Node.js (thường 8 KB–16 KB), gây lỗi chết trang `431 Request Header Fields Too Large`.',
    },
    {
      question: 'Ứng dụng ghi chú của bạn lưu dữ liệu offline trong `IndexedDB` nhưng khách hàng dùng iPhone Safari phàn nàn rằng đi du lịch 10 ngày quay về mở web thấy mất sạch ghi chú. Chuyện gì đã xảy ra và bạn thiết kế lại thế nào?',
      answer:
        'Khách đã dính chính sách **7-Day Cap của Safari Intelligent Tracking Prevention (ITP)**: nếu người dùng không tương tác với trang web trên Safari trong 7 ngày liên tiếp, WebKit có quyền xóa toàn bộ script-writable storage (`IndexedDB`, `localStorage`, `Cache Storage`) để chống theo dõi, trừ khi trang đã được cài thành PWA lên màn hình chính. Cách khắc phục kiến trúc: (1) Luôn coi `IndexedDB` là **bộ đệm làm việc cục bộ**, đồng bộ nền tự động lên Backend DB ngay khi có mạng; (2) Hiển thị rõ trạng thái "Đã lưu đám mây / Đang chờ đồng bộ"; (3) Gọi `navigator.storage.persist()` và khuyến khích người dùng thêm PWA vào màn hình chính nếu dùng offline thường xuyên.',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc lưu trữ phía Client cho ứng dụng Ghi chú & Bán hàng Offline',
    brief: `Bạn được giao thiết kế tầng lưu trữ trình duyệt cho một ứng dụng web Ghi chú làm việc Offline (tương tự Notion / Keep) có 5 nhóm dữ liệu sau:
1) Phiên đăng nhập người dùng (Session ID / Refresh Token để duy trì đăng nhập 14 ngày)
2) Tùy chọn giao diện: chế độ Sáng/Tối (Dark Mode) và cỡ chữ hiển thị
3) Vị trí thanh cuộn, tab con đang chọn và ô tìm kiếm tạm trong từng cửa sổ mở độc lập (mở 2 tab không được đè lên nhau)
4) 2.500 bài ghi chú kèm ảnh chụp đính kèm cần tìm kiếm nhanh theo từ khóa và chỉnh sửa được khi mất mạng trên máy bay
5) Bộ vỏ ứng dụng (HTML, JS, CSS, font chữ) để mở được ứng dụng tức thì khi không có Internet.

Hãy chỉ định kho lưu trữ tối ưu cho từng nhóm, giải thích lý do kỹ thuật (dung lượng, đồng bộ/bất đồng bộ, bảo mật, vòng đời) và nêu phương án xử lý 2 rủi ro thực tế (XSS và Safari 7-day eviction / đồng bộ nhiều Tab).`,
    rubric: [
      '30% Chỉ định chính xác 5/5 kho lưu trữ: Cookie (`HttpOnly`), `localStorage`, `sessionStorage`, `IndexedDB`, `Cache Storage`',
      '25% Phân tích rõ lý do theo dung lượng, cơ chế đồng bộ/bất đồng bộ trên Main Thread và phạm vi vòng đời Tab',
      '25% Thiết kế bảo mật chuẩn (chống XSS đọc token, chống CSRF bằng `SameSite`, dọn sạch dữ liệu cá nhân khi đăng xuất)',
      '20% Xử lý tốt các tình huống biên: Safari ITP 7-day eviction (đồng bộ Cloud), lỗi `QuotaExceededError` và đồng bộ giữa nhiều Tab',
    ],
    sampleSolution: `### Kiến trúc lưu trữ 5 tầng cho ứng dụng Ghi chú Offline

1) **Phiên đăng nhập (14 ngày)** → **Cookie (\`HttpOnly; Secure; SameSite=Lax\`)**
- Lý do: Kích thước nhỏ (< 200 byte), tự đính kèm lên Backend khi xác thực. Cờ \`HttpOnly\` chặn tuyệt đối JS/XSS đọc trộm chuỗi bí mật; \`Secure\` buộc đi qua HTTPS; \`SameSite=Lax\` giảm thiểu tấn công CSRF.

2) **Chế độ Dark Mode & cỡ chữ** → **\`localStorage\`**
- Lý do: Dữ liệu rất nhỏ (~50 byte), cần tồn tại lâu dài và chia sẻ chung mọi Tab. Đặc biệt có thể dùng 1 đoạn \`<script>\` nội tuyến ~5 dòng trong \`<head>\` đọc đồng bộ trước lúc Paint để loại bỏ hoàn toàn hiện tượng nháy màn hình trắng (FOUC). Luôn bọc \`try/catch\` tránh lỗi ở chế độ chặn storage.

3) **Vị trí cuộn, tab con & bộ lọc tạm** → **\`sessionStorage\`**
- Lý do: Gắn chặt với từng Tab độc lập nên người dùng mở 2 ghi chú ở 2 Tab song song không bao giờ làm nhiễu trạng thái của nhau; đóng Tab là tự dọn sạch rác.

4) **2.500 ghi chú + ảnh đính kèm offline** → **\`IndexedDB\` (bọc qua thư viện \`idb\` hoặc \`Dexie.js\`)**
- Lý do: Dung lượng lớn (hàng trăm MB), hỗ trợ lưu trực tiếp ảnh dạng \`Blob\`, đánh Index tìm kiếm nhanh và chạy hoàn toàn **bất đồng bộ** nên không khóa Main Thread (giữ 60 FPS). Đồng thời lưu bảng \`sync_queue\` chứa các thay đổi chưa đẩy lên server.

5) **Vỏ ứng dụng (HTML/JS/CSS/Font)** → **\`Cache Storage\` + Service Worker**
- Lý do: Tối ưu lưu nguyên cặp HTTP \`Request → Response\`, tải ứng dụng trong vài mili-giây kể cả khi bật chế độ máy bay.

### Xử lý rủi ro thực tế (Production Hardening)
- **Chống mất dữ liệu do Safari ITP 7 ngày / ổ đĩa đầy**: Coi \`IndexedDB\` là bản sao làm việc cục bộ; tự đồng bộ \`sync_queue\` lên Backend ngay khi có mạng và xin \`navigator.storage.persist()\`.
- **Đồng bộ nhiều Tab & Đăng xuất an toàn**: Dùng \`BroadcastChannel("app-sync")\` thông báo khi có ghi chú cập nhật hoặc khi người dùng bấm Đăng xuất — lập tức xóa toàn bộ dữ liệu cá nhân trong \`IndexedDB\`, \`Cache Storage\` và \`sessionStorage\` trên mọi Tab.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Làm thế nào để tránh hiện tượng "nháy màn hình sáng (FOUC)" kéo dài 0.2 giây trước khi chuyển sang Dark Mode khi đọc tùy chọn từ `localStorage`?',
      expectedPoints: 'Chèn một thẻ `<script>` nội tuyến cực nhỏ (~5 dòng) ngay trong `<head>` (trước khi trình duyệt parse `<body>`) để đọc đồng bộ `localStorage.getItem("theme")` (bọc trong `try/catch`) và gắn ngay class `dark` vào `document.documentElement` trước pha Paint đầu tiên. Đây là một trong số ít trường hợp bản chất đồng bộ của `localStorage` lại trở thành ưu điểm vượt trội so với `IndexedDB` bất đồng bộ.',
    },
    {
      role: 'Security Lead',
      question: 'Một lập trình viên đề xuất mã hóa JWT bằng thuật toán AES-256 ở Frontend rồi mới lưu vào `localStorage` để chống hacker XSS. Bạn đánh giá phương án này như thế nào?',
      expectedPoints: 'Hoàn toàn không có tác dụng bảo mật! Bởi nếu code Frontend hợp lệ có thể giải mã JWT để gắn vào header `Authorization`, thì khóa giải mã hoặc hàm giải mã cũng tồn tại ngay trong bộ nhớ/mã nguồn JS trên trình duyệt. Mã độc XSS chạy cùng môi trường thực thi chỉ cần gọi thẳng hàm giải mã đó hoặc chặn `window.fetch` để đọc token rõ ngay lúc gửi đi. Muốn bảo vệ bí mật trước XSS phải tách bí mật ra khỏi tầm với của JS bằng `HttpOnly` Cookie và phòng thủ tận gốc XSS (CSP, sanitize/escape đầu ra).',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Hệ thống đang chạy ổn định bỗng phát sinh hàng loạt lỗi HTTP `431 Request Header Fields Too Large` ở tầng Load Balancer/Nginx chỉ trên nhóm khách hàng cũ quay lại trang. Bạn khoanh vùng và xử lý sự cố này như thế nào?',
      expectedPoints: 'Nghi ngờ ngay hiện tượng **Cookie Bloat** (Cookie phình to do nhiều script tracking, tính năng mới hoặc cookie cũ không hết hạn tích tụ trên nhóm user lâu năm, đẩy tổng kích thước header `Cookie:` vượt ngưỡng mặc định 8 KB của Nginx). Cách xử lý: (1) Tạm thời kiểm tra log/tái hiện qua DevTools để xem danh sách Cookie nào đang chiếm dung lượng lớn; (2) Khẩn cấp cấu hình dọn/expire các Cookie rác bằng `Set-Cookie: bad_cookie=; Max-Age=0` ở tầng Edge/Proxy (hoặc tạm nới `large_client_header_buffers` nếu cần cứu hỏa trước khi phát hành bản vá dọn Cookie); (3) Dài hạn: đặt ngân sách kiểm soát tổng kích thước Cookie trong CI/CD và chuyển dữ liệu phi xác thực sang `localStorage` / Backend.',
    },
  ],
};

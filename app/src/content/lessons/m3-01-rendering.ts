import type { Lesson } from '../../types';

export const m3_01_rendering: Lesson = {
  slug: 'm3-01-rendering',
  module: 3,
  order: 1,
  code: '3.1',
  title: 'Trình duyệt tải & hiển thị trang',
  subtitle: 'Từ byte HTML thô đến 60 khung hình/giây: DOM, CSSOM, Render Tree, Layout, Paint, async/defer và Core Web Vitals.',
  minutes: 18,
  level: 'intermediate',
  outcomes: [
    'Mô tả chính xác 5 bước của Critical Rendering Path: DOM → CSSOM → Render Tree → Layout → Paint/Composite',
    'Phân biệt `<script>`, `<script async>` và `<script defer>` để tránh chặn hiển thị (render-blocking)',
    'Đọc hiểu và tối ưu 3 chỉ số Core Web Vitals thực tế: LCP, INP và CLS',
    'Biết vì sao sửa `transform`/`opacity` mượt 60 FPS còn sửa `width`/`top` lại gây giật (Layout Thrashing)',
  ],
  nodes: [
    { id: 'server', kind: 'server', label: 'Origin Server', sublabel: 'Trả HTML / API', x: 140, y: 150 },
    { id: 'cdn', kind: 'cdn', label: 'CDN Assets', sublabel: 'CSS, JS, Font, Ảnh', x: 140, y: 340 },
    { id: 'parser', kind: 'browser', label: 'HTML & CSS Parser', sublabel: 'Dựng DOM + CSSOM', x: 470, y: 150 },
    { id: 'js', kind: 'terminal', label: 'JS Engine (V8)', sublabel: 'Chạy <script>', x: 470, y: 340 },
    { id: 'paint', kind: 'browser', label: 'Layout & GPU Paint', sublabel: 'Render Tree → Pixel', x: 820, y: 245 },
  ],
  edges: [
    { from: 'server', to: 'parser', label: 'HTML Stream' },
    { from: 'cdn', to: 'parser', label: 'style.css' },
    { from: 'cdn', to: 'js', label: 'app.js' },
    { from: 'parser', to: 'js', label: 'Chặn / Nhường', dashed: true },
    { from: 'parser', to: 'paint', label: 'Render Tree' },
    { from: 'js', to: 'paint', label: 'Sửa DOM/CSSOM', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Màn hình trắng xóa 3 giây dù HTML đã tải xong!',
      shortTitle: 'Màn trắng',
      phase: 'problem',
      body: 'Trang web đặt `<link rel="stylesheet">` nặng 500 KB và `<script src="bundle.js">` đồng bộ ngay trong `<head>`. Trình duyệt phải **dừng đọc HTML** để chờ tải và chạy JS xong mới dám vẽ chữ đầu tiên.',
      callouts: [
        {
          kind: 'key',
          title: 'Render-blocking vs Parser-blocking',
          text: 'CSS chặn việc **vẽ (Render)**; thẻ `<script>` thường chặn luôn cả **đọc HTML (Parser)** vì JS có thể gọi `document.write()` hoặc sửa DOM.',
        },
      ],
      visibleNodes: ['server', 'cdn', 'parser', 'js'],
      highlight: ['parser', 'js'],
      packets: [
        { from: 'server', to: 'parser', type: 'response', label: '200 index.html (18 KB)' },
        { from: 'cdn', to: 'js', type: 'request', label: 'Đợi bundle.js (800 KB)...' },
        { from: 'parser', to: 'js', type: 'error', label: 'Tạm dừng HTML Parser!' },
      ],
      metrics: { 'First Paint': '3.2 giây (quá chậm)', 'Trạng thái': 'Trắng xóa' },
    },
    {
      title: 'Bước 1: Đọc HTML → cây `DOM`, đọc CSS → cây `CSSOM`',
      shortTitle: 'DOM & CSSOM',
      phase: 'setup',
      body: 'Khi các byte HTML chảy về theo từng gói TCP, trình duyệt vừa tải vừa phân tích (streaming) để dựng cây **DOM** (cấu trúc thẻ). Gặp file CSS, nó tải song song và dựng cây **CSSOM** (quy tắc màu, cỡ chữ, vị trí).',
      visibleNodes: ['server', 'cdn', 'parser'],
      highlight: ['parser'],
      packets: [
        { from: 'server', to: 'parser', type: 'response', label: 'Bytes → Tokens → DOM Tree' },
        { from: 'cdn', to: 'parser', type: 'response', label: 'style.css → CSSOM Tree' },
      ],
      metrics: { 'DOM': 'Cấu trúc nội dung', 'CSSOM': 'Quy tắc giao diện' },
    },
    {
      title: 'Bước 2: Ghép DOM + CSSOM = `Render Tree` (chỉ giữ thứ nhìn thấy)',
      shortTitle: 'Render Tree',
      phase: 'setup',
      body: 'Trình duyệt kết hợp DOM và CSSOM thành **Render Tree**. Các thẻ ẩn như `<head>`, `<script>`, hay phần tử có `display: none` bị loại bỏ hoàn toàn khỏi cây này (riêng `visibility: hidden` vẫn giữ chỗ!).',
      visibleNodes: ['parser', 'paint'],
      highlight: ['parser', 'paint'],
      packets: [
        { from: 'parser', to: 'paint', type: 'event', label: 'DOM + CSSOM → Render Tree' },
      ],
      metrics: { 'display: none': 'Bị loại khỏi Render Tree', 'visibility: hidden': 'Vẫn chiếm chỗ Layout' },
    },
    {
      title: 'Bước 3: `Layout` (tính tọa độ) → `Paint` (tô màu) → `Composite` (GPU)',
      shortTitle: 'Layout & Paint',
      phase: 'solution',
      body: '**Layout (Reflow)** tính chính xác tọa độ `(x, y)` và kích thước `(width, height)` từng hộp theo khung nhìn. **Paint** tô chữ, màu nền, viền ra các lớp (layers). Cuối cùng **GPU Composite** ghép các lớp thành khung hình hiển thị 60 lần/giây.',
      visibleNodes: ['parser', 'paint'],
      highlight: ['paint'],
      packets: [
        { from: 'parser', to: 'paint', type: 'response', label: 'Layout (1.2 ms) → Paint → GPU 60 FPS' },
      ],
      metrics: { 'Ngân sách 60 FPS': '16.6 ms / khung hình', 'GPU Composite': 'Siêu nhanh' },
    },
    {
      title: 'Tối ưu: Dùng `defer` cho JS và nhúng CSS cốt lõi (Critical CSS)',
      shortTitle: 'Tối ưu CRP',
      phase: 'solution',
      body: 'Gắn `<script defer>` giúp JS tải **song song** ở nền mà không chặn đọc HTML, rồi chạy theo đúng thứ tự ngay sau khi DOM sẵn sàng. Ảnh hero thêm `width/height` và `fetchpriority="high"` giúp hết giật nhảy bố cục (CLS ≈ 0).',
      visibleNodes: ['server', 'cdn', 'parser', 'js', 'paint'],
      highlight: ['paint'],
      packets: [
        { from: 'server', to: 'parser', type: 'response', label: 'HTML + Critical CSS' },
        { from: 'cdn', to: 'js', type: 'request', label: 'app.js (defer — tải nền)' },
        { from: 'parser', to: 'paint', type: 'response', label: 'Vẽ ngay trang đầu (0.6 s)!' },
      ],
      metrics: { 'LCP': '0.9 s (Tốt ≤ 2.5 s)', 'CLS': '0.01 (Tốt ≤ 0.1)' },
    },
    {
      title: 'Tóm tắt: Bảo vệ luồng chính (Main Thread) & Core Web Vitals',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Mọi bước DOM, CSSOM, JS, Layout đều dùng chung **1 Main Thread**. Rút ngắn Critical Rendering Path giúp **LCP** nhanh, chia nhỏ tác vụ JS giúp **INP** nhạy, và đặt sẵn kích thước ảnh/quảng cáo giữ **CLS** bằng 0.',
      visibleNodes: ['server', 'cdn', 'parser', 'js', 'paint'],
      packets: [
        { from: 'parser', to: 'paint', type: 'response', label: 'LCP ≤ 2.5 s • INP ≤ 200 ms • CLS ≤ 0.1' },
      ],
      metrics: { 'LCP': 'Tốc độ hiển thị', 'INP': 'Độ nhạy tương tác', 'CLS': 'Ổn định bố cục' },
    },
  ],
  theory: {
    intro:
      'Mỗi khi bạn mở một trang web, trình duyệt không chỉ "tải ảnh về xem" mà vận hành cả một dây chuyền biên dịch và đồ họa phức tạp gọi là **Critical Rendering Path (CRP)** — con đường tối thiểu từ byte HTML đến điểm ảnh đầu tiên trên màn hình.',
    beginnerAnalogy: {
      headline: 'Trình duyệt dựng trang web giống hệt đội thi công xây & trang trí một căn hộ mẫu!',
      story:
        '- **HTML → DOM** là bản vẽ khung tường: phòng khách ở đâu, mấy cửa sổ, mấy cái bàn.\n- **CSS → CSSOM** là bảng phối màu nội thất: tường sơn kem, ghế sofa rộng 2 mét, chữ treo tường màu xanh.\n- **Render Tree** là danh sách những món thực sự đặt trong phòng (món nào ghi `display: none` tức là cất kho, không bày ra).\n- **Layout** là công đoạn lấy thước dây đo đạc chính xác từng centimet xem bàn ghế đặt tọa độ nào để không đè lên nhau.\n- **Paint & Composite** là thợ sơn tô màu từng mảng rồi ghép các tấm kính/lớp trang trí lại thành căn phòng hoàn chỉnh.\n- Nếu giữa chừng ông kiến trúc sư (**JavaScript đồng bộ**) bảo *"Dừng hết lại, chờ tôi đi mua thêm bộ bàn ghế mới rồi mới đo tiếp!"* thì cả công trường đứng hình — đó chính là hiện tượng màn hình trắng!',
      mapping: [
        { realLife: 'Bản vẽ khung phòng & danh sách đồ đạc', techConcept: 'Cây DOM (Document Object Model)', meaning: 'Cấu trúc phân cấp các thẻ HTML như `<body>`, `<h1>`, `<img>`.' },
        { realLife: 'Bảng màu sơn & kích thước nội thất', techConcept: 'Cây CSSOM (CSS Object Model)', meaning: 'Tập quy tắc màu sắc, font chữ, margin, flexbox áp cho từng nút DOM.' },
        { realLife: 'Cầm thước dây đo vị trí chính xác từng món', techConcept: 'Layout (Reflow)', meaning: 'Tính tọa độ `(x, y)` và kích thước pixel của từng hộp trên màn hình.' },
        { realLife: 'Thợ sơn tô màu + ghép các lớp kính trong suốt', techConcept: 'Paint & GPU Composite', meaning: 'Tô pixel từng layer rồi để card đồ họa ghép nhanh 60 khung hình/giây.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh `<script>`, `<script async>` và `<script defer>`',
        paragraphs: [
          'Cách nhúng thẻ `<script>` quyết định trực tiếp việc HTML Parser có bị chặn đứng giữa chừng hay không. Dưới đây là so sánh chuẩn theo đặc tả HTML:',
        ],
        table: {
          headers: ['Cách viết', 'Khi tải file JS', 'Khi chạy file JS', 'Thứ tự chạy', 'Dùng khi nào?'],
          rows: [
            ['`<script src="a.js">`', '**Chặn** HTML Parser', '**Chặn** HTML Parser', 'Đúng thứ tự xuất hiện', 'Hầu như tránh dùng trong `<head>`'],
            ['`<script async src="a.js">`', 'Tải song song nền', '**Chặn** ngay khi tải xong', 'Không đảm bảo (ai xong trước chạy trước)', 'Script độc lập như Google Analytics, quảng cáo'],
            ['`<script defer src="a.js">`', 'Tải song song nền', 'Chạy **sau khi đọc xong HTML**, trước `DOMContentLoaded`', 'Đúng thứ tự xuất hiện', '**Khuyên dùng mặc định** cho code ứng dụng'],
          ],
        },
      },
      {
        heading: 'Pipeline đồ họa & 3 chỉ số Core Web Vitals của Google',
        paragraphs: [
          'Không phải thuộc tính CSS nào thay đổi cũng tốn chi phí như nhau. Thay đổi `width`, `height`, `top` kích hoạt lại cả **Layout → Paint → Composite** (rất nặng). Thay đổi `color`, `background` bỏ qua Layout nhưng vẫn phải **Paint**. Chỉ riêng `transform` và `opacity` nhảy thẳng xuống **GPU Composite** nên luôn mượt 60–120 FPS.',
        ],
        code: {
          language: 'text',
          caption: 'So sánh 3 con đường cập nhật khung hình trên trình duyệt',
          content: `Đổi width / top / font-size  : JS → Style → Layout → Paint → Composite  (CHẬM - dễ tụt FPS)
Đổi color / background-color : JS → Style ──────────→ Paint → Composite  (TRUNG BÌNH)
Đổi transform / opacity      : JS → Style ───────────────────→ Composite (SIÊU NHANH - GPU)`,
        },
        table: {
          headers: ['Chỉ số', 'Tên đầy đủ', 'Đo điều gì?', 'Ngưỡng TỐT (Google)'],
          rows: [
            ['**LCP**', 'Largest Contentful Paint', 'Thời gian hiển thị phần tử lớn nhất (ảnh hero / tiêu đề chính) trong khung nhìn', '≤ 2.5 giây'],
            ['**INP**', 'Interaction to Next Paint', 'Độ trễ từ lúc người dùng bấm/gõ đến khung hình phản hồi tiếp theo (thay FID từ 2024)', '≤ 200 ms'],
            ['**CLS**', 'Cumulative Layout Shift', 'Mức độ nhảy giật bố cục bất ngờ khi ảnh/quảng cáo/font tải trễ chèn vào trang', '≤ 0.1'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Layout Thrashing (Ép trình duyệt tính Layout hàng trăm lần trong 1 vòng lặp)',
        scenario: 'Trong vòng `for` 100 phần tử, mỗi vòng bạn đọc `el.offsetHeight` rồi ngay lập tức gán `el.style.height = ...`.',
        impact: 'Trình duyệt buộc phải tính toán lại toàn bộ Layout đồng bộ 100 lần liên tiếp (Forced Synchronous Layout), làm đóng băng Main Thread 200–500 ms gây giật khựng rõ rệt.',
        mitigation: 'Gom tất cả thao tác **đọc** kích thước vào một lượt trước, rồi mới gom tất cả thao tác **ghi** style vào một lượt (hoặc bọc trong `requestAnimationFrame`).',
      },
      {
        title: 'FOIT / FOUT và CLS nhảy nút do quên kích thước ảnh & Web Font',
        scenario: 'Trang báo gắn thẻ `<img src="banner.jpg">` không có `width`/`height` và dùng font tải từ CDN không đặt `font-display: swap`.',
        impact: 'Người dùng đang định bấm nút "Đọc tiếp" thì banner đột ngột bung ra đẩy nút xuống dưới làm họ bấm nhầm vào quảng cáo (CLS tăng vọt > 0.35), còn chữ thì tàng hình 2 giây đợi font.',
        mitigation: 'Luôn khai báo `width`, `height` (hoặc CSS `aspect-ratio`) cho mọi ảnh/khung quảng cáo và đặt `font-display: swap` cùng `<link rel="preload">` cho font chính.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Làm hiệu ứng trượt menu (Sidebar Slide-in)',
        junior: 'Animate thuộc tính `left: -300px` sang `left: 0px` bằng CSS transition — trên điện thoại Android tầm trung trượt bị giật từng nấc.',
        senior: 'Dùng `transform: translateX(-100%)` sang `translateX(0)` để đẩy toàn bộ hiệu ứng sang luồng GPU Compositor, giữ vững 60 FPS kể cả khi Main Thread đang bận.',
      },
      {
        topic: 'Tối ưu ảnh Hero cho chỉ số LCP',
        junior: 'Gắn `loading="lazy"` cho TẤT CẢ mọi thẻ `<img>` trên trang, kể cả ảnh banner đầu tiên!',
        senior: 'TUYỆT ĐỐI không lazy-load ảnh LCP nằm trong màn hình đầu tiên; ngược lại gắn `fetchpriority="high"` và `decoding="async"`, chỉ dùng `loading="lazy"` cho ảnh nằm dưới nếp gấp (below the fold).',
      },
    ],
    myths: [
      {
        myth: 'Đặt CSS ở cuối thẻ `<body>` sẽ làm trang web hiển thị nhanh hơn.',
        truth:
          'Sai! Đặt CSS ở cuối `<body>` khiến trình duyệt vẽ trang thô xấu xí (FOUC — Flash of Unstyled Content), rồi khi đọc tới CSS lại phải tính Layout và tô lại toàn bộ màn hình từ đầu. Chuẩn là đặt CSS ở `<head>` và giữ Critical CSS thật gọn.',
      },
      {
        myth: 'Ảnh dung lượng nhẹ là chắc chắn điểm LCP sẽ xanh.',
        truth:
          'Chưa chắc! Nếu ảnh hero được tải qua JavaScript (client-side fetch) hoặc nằm trong CSS `background-image` của một file CSS tải muộn, trình duyệt chỉ phát hiện ra ảnh sau 2–3 vòng mạng, khiến LCP vẫn chậm dù ảnh chỉ 30 KB.',
      },
    ],
    references: [
      { label: 'web.dev — Critical Rendering Path', url: 'https://web.dev/articles/critical-rendering-path' },
      { label: 'web.dev — Core Web Vitals (LCP, INP, CLS)', url: 'https://web.dev/articles/vitals' },
      { label: 'MDN — Populating the page: how browsers work', url: 'https://developer.mozilla.org/en-US/docs/Web/Performance/How_browsers_work' },
    ],
  },
  realWorld: [
    {
      app: 'VNExpress / Báo điện tử',
      tag: 'CLS & Trải nghiệm đọc',
      title: 'Tại sao khung quảng cáo báo mạng luôn chừa sẵn hộp xám trước khi ảnh hiện?',
      story:
        'Các tòa soạn lớn từng bị độc giả phàn nàn vì đang đọc nửa bài thì quảng cáo tải xong đẩy đoạn chữ tụt xuống 300 pixel (CLS cực xấu, còn bị Google hạ hạng SEO). Giải pháp của họ là đặt sẵn `min-height: 250px` cho khung quảng cáo ngay từ HTML/CSS ban đầu để khi ảnh đổ vào không làm dịch chuyển dòng chữ nào.',
      takeaway: 'Giữ chỗ trước bằng `width`/`height` hoặc `min-height` là cách đơn giản và hiệu quả nhất để triệt tiêu CLS.',
    },
    {
      app: 'Shopee Web',
      tag: 'Tối ưu LCP Mobile 4G',
      title: 'Biến trang sản phẩm hiện ảnh trong < 1.5 giây trên mạng 4G',
      story:
        'Trên trang chi tiết sản phẩm, ảnh sản phẩm chính (LCP) được gắn `<link rel="preload" as="image" fetchpriority="high">` ngay trong `<head>`, còn toàn bộ script đánh giá, gợi ý sản phẩm tương tự và khung chat đều được trì hoãn (`defer` / lazy-load) để nhường băng thông và Main Thread cho ảnh chính hiện lên trước.',
      takeaway: 'Thứ tự ưu tiên tài nguyên quan trọng không kém việc nén dung lượng file.',
    },
  ],
  lab: {
    folderPath: 'labs/m3-01-render-blocking',
    summary: 'Dùng Chrome DevTools (Tab **Performance** và **Lighthouse**) để tận mắt nhìn thấy từng pha Parse HTML, Layout, Paint và đo 3 chỉ số LCP, INP, CLS trên một trang web thực tế.',
    tools: ['Chrome DevTools (Performance, Network, Lighthouse)'],
    steps: [
      {
        title: 'Ghi hình quá trình tải trang trong Performance Panel',
        instruction: 'Mở Chrome → nhấn `F12` → chọn tab **Performance** → bật throttling CPU `4x slowdown` và mạng `Fast 3G` → bấm biểu tượng **Record and reload page** (`Ctrl+Shift+E`).',
        expectedOutput: 'Biểu đồ Flame Chart hiển thị rõ các khối màu xanh dương (Parse HTML), tím (Recalculate Style / Layout), xanh lá (Paint) và vàng (Evaluate Script).',
        tip: 'Nhìn vào đường dọc đánh dấu `FCP` và `LCP` ở hàng Timings để biết ảnh nào đang là phần tử LCP.',
      },
      {
        title: 'Bật Paint Flashing để săn lỗi vẽ thừa',
        instruction: 'Nhấn `Ctrl+Shift+P` trong DevTools → gõ `Show Rendering` → tích chọn **Paint flashing** và **Layout Shift Regions**. Sau đó cuộn trang và rê chuột qua menu.',
        expectedOutput: 'Mỗi vùng bị vẽ lại sẽ nháy xanh lá; vùng nào nhảy bố cục sẽ nháy xanh dương. Một menu animate tốt bằng `transform` sẽ KHÔNG nháy xanh lá liên tục khi trượt.',
      },
    ],
    reflectionQuestions: [
      'Khi bạn bật CPU `4x slowdown`, tổng thời gian chạy JavaScript (màu vàng) chiếm bao nhiêu phần trăm thời gian tải trang?',
      'Vì sao Google thay thế chỉ số FID (chỉ đo cú click đầu tiên) bằng INP (đo toàn bộ phiên tương tác)?',
    ],
  },
  quiz: [
    {
      id: 'm3-01-q1',
      kind: 'single',
      prompt: 'Thứ tự chính xác của Critical Rendering Path trên trình duyệt là gì?',
      options: [
        'HTML → Paint → DOM → CSSOM → Layout',
        'DOM + CSSOM → Render Tree → Layout → Paint → Composite',
        'JavaScript → Layout → DOM → Render Tree → Paint',
        'CSSOM → Layout → DOM → Composite → Paint',
      ],
      correctIndex: 1,
      explanation: 'Trình duyệt dựng DOM và CSSOM, gộp lại thành Render Tree (chỉ gồm nút hiển thị), tính tọa độ ở bước Layout, tô màu ở Paint rồi ghép lớp ở GPU Composite.',
    },
    {
      id: 'm3-01-q2',
      kind: 'single',
      prompt: 'Phần tử nào dưới đây KHÔNG có mặt trong `Render Tree`?',
      options: [
        'Thẻ `<div style="visibility: hidden">`',
        'Thẻ `<div style="opacity: 0">`',
        'Thẻ `<div style="display: none">` và thẻ `<head>`',
        'Thẻ `<img>` chưa tải xong ảnh',
      ],
      correctIndex: 2,
      explanation: '`display: none` và các thẻ metadata như `<head>`, `<meta>`, `<script>` bị loại hoàn toàn khỏi Render Tree. Ngược lại `visibility: hidden` và `opacity: 0` vẫn chiếm không gian hình học nên vẫn nằm trong Render Tree.',
    },
    {
      id: 'm3-01-q3',
      kind: 'incident',
      context: 'Trang tin tức vừa bổ sung widget tỷ giá tải bằng JS sau 1.2 giây và chèn vào đầu bài viết. Khách dùng điện thoại liên tục bấm nhầm vào banner quảng cáo và báo cáo điểm Core Web Vitals tụt mạnh.',
      prompt: 'Chỉ số Core Web Vitals nào bị hỏng nặng nhất và cách sửa triệt để là gì?',
      options: [
        'LCP bị hỏng; cần nén ảnh xuống WebP',
        'CLS bị hỏng; cần chừa sẵn không gian cố định (`min-height` / skeleton) cho widget tỷ giá ngay từ đầu',
        'INP bị hỏng; cần đổi từ HTTP/1.1 sang HTTP/2',
        'TTFB bị hỏng; cần thêm Redis cache',
      ],
      correctIndex: 1,
      explanation: 'Nội dung chèn muộn đẩy phần tử bên dưới tụt xuống chính là Layout Shift làm tăng điểm **CLS**. Đặt sẵn khung `min-height` hoặc skeleton giúp vị trí các phần tử khác giữ nguyên không dịch chuyển.',
    },
    {
      id: 'm3-01-q4',
      kind: 'single',
      prompt: 'Điểm khác biệt quan trọng giữa `<script async>` và `<script defer>` là gì?',
      options: [
        '`async` tải đồng bộ còn `defer` tải bất đồng bộ',
        '`async` chạy ngay khi tải xong (có thể chặn HTML Parser và chạy lộn thứ tự); `defer` đợi đọc xong HTML và chạy đúng thứ tự khai báo',
        '`defer` chỉ chạy được trên Chrome còn `async` chạy mọi trình duyệt',
        '`async` không thể truy cập vào DOM',
      ],
      correctIndex: 1,
      explanation: 'Cả hai đều tải song song ở nền, nhưng `defer` tôn trọng thứ tự thẻ `<script>` và đợi HTML parse xong mới chạy, rất an toàn cho code phụ thuộc DOM hoặc phụ thuộc lẫn nhau.',
    },
    {
      id: 'm3-01-q5',
      kind: 'single',
      prompt: 'Để làm hiệu ứng di chuyển một thẻ bài viết mượt 60 FPS mà KHÔNG kích hoạt lại Layout và Paint, nên animate thuộc tính CSS nào?',
      options: [
        '`margin-left` và `top`',
        '`width` và `height`',
        '`transform` và `opacity`',
        '`padding` và `border-width`',
      ],
      correctIndex: 2,
      explanation: '`transform` và `opacity` được xử lý trực tiếp ở pha GPU Composite, bỏ qua hoàn toàn Layout và Paint trên Main Thread.',
    },
  ],
  interview: [
    {
      question: 'Tại sao CSS lại được gọi là tài nguyên "render-blocking", trong khi JS không có `async`/`defer` gọi là "parser-blocking"?',
      answer:
        'Vì nếu trình duyệt vẽ DOM trước khi có CSSOM, người dùng sẽ thấy trang vỡ bố cục rồi nhảy loạn xạ (FOUC) — nên trình duyệt chờ CSS tải xong mới vẽ (render-blocking), nhưng vẫn tiếp tục đọc HTML phía sau. Còn JS có thể gọi `document.write()` hoặc sửa cấu trúc DOM ngay tại chỗ, nên HTML Parser buộc phải dừng đọc hẳn cho tới khi tải và chạy xong script (parser-blocking).',
    },
    {
      question: 'Bạn sẽ làm gì khi một trang React có chỉ số INP lên tới 480 ms (mức kém) mỗi khi người dùng bấm lọc sản phẩm?',
      answer:
        'Dùng Chrome DevTools Performance tìm "Long Tasks" (> 50 ms) chặn Main Thread. Sau đó tối ưu bằng cách: chia nhỏ tính toán nặng (yield về Main Thread bằng `scheduler.yield()` hoặc `setTimeout`), dùng `useTransition` để tách cập nhật danh sách lớn khỏi phản hồi tức thì của nút bấm, ảo hóa danh sách dài (virtualization) và đẩy xử lý dữ liệu nặng sang Web Worker.',
    },
  ],
  deliverable: {
    title: 'Kiểm toán & tối ưu thẻ `<head>` cho trang Landing Page thương mại điện tử',
    brief: `Cho đoạn HTML sau đang bị LCP = 4.8 s và CLS = 0.28:
\`\`\`html
<head>
  <script src="/analytics.js"></script>
  <script src="/vendor-react.js"></script>
  <script src="/app.js"></script>
  <link rel="stylesheet" href="/all-styles-400kb.css">
</head>
<body>
  <img src="/hero-banner.jpg" loading="lazy">
</body>
\`\`\`
Hãy viết lại đoạn HTML tối ưu để kéo LCP ≤ 2.0 s và CLS ≈ 0, kèm giải thích từng thay đổi.`,
    rubric: [
      '30% Chuyển `analytics.js` sang `async`, và `vendor-react.js` + `app.js` sang `defer` giữ đúng thứ tự',
      '35% Bỏ `loading="lazy"` ở ảnh hero, thêm `width`, `height`, `fetchpriority="high"` và `<link rel="preload" as="image">`',
      '35% Tách Critical CSS (hoặc preload CSS không quan trọng) và giải thích đúng tác động lên CRP, LCP, CLS',
    ],
    sampleSolution: `\`\`\`html
<head>
  <!-- 1. Khám phá & ưu tiên ảnh Hero LCP ngay từ đầu -->
  <link rel="preload" as="image" href="/hero-banner.webp" fetchpriority="high">
  <!-- 2. Inline Critical CSS cho phần màn hình đầu tiên, tải phần còn lại sau -->
  <style>/* CSS tối thiểu cho Header + Hero */</style>
  <link rel="stylesheet" href="/non-critical.css" media="print" onload="this.media='all'">
  <!-- 3. Không chặn HTML Parser; giữ đúng thứ tự vendor → app -->
  <script defer src="/vendor-react.js"></script>
  <script defer src="/app.js"></script>
  <!-- 4. Script độc lập chạy ngay khi xong -->
  <script async src="/analytics.js"></script>
</head>
<body>
  <!-- 5. Đặt sẵn width/height chống CLS, KHÔNG lazy-load ảnh LCP -->
  <img src="/hero-banner.webp" width="1200" height="600" fetchpriority="high" alt="Khuyến mãi">
</body>
\`\`\``,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Trình duyệt có tính năng Preload Scanner hoạt động song song với HTML Parser — nó giúp gì khi gặp thẻ `<script>` chặn Parser?',
      expectedPoints: 'Khi HTML Parser bị tạm dừng vì 1 thẻ `<script>` đồng bộ, bộ **Preload Scanner** (nhẹ hơn) vẫn quét lướt qua phần HTML phía sau để phát hiện sớm các file CSS, JS, ảnh và tải trước chúng về mạng song song. Tuy nhiên Preload Scanner chỉ thấy được tài nguyên khai báo tĩnh trong HTML, KHÔNG thấy được ảnh/JS sinh động bằng JavaScript.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao điểm Lighthouse trên laptop công ty đạt 98/100 nhưng dữ liệu người dùng thật (CrUX / RUM) báo LCP tới 3.8 giây?',
      expectedPoints: 'Lighthouse là dữ liệu **Lab Data** chạy trên máy mạnh, mạng ổn định, không có trạng thái đăng nhập hay quảng cáo thực. Người dùng thật (**Field Data / RUM**) dùng điện thoại tầm trung Android, mạng 4G chập chờn, vị trí địa lý xa server (TTFB cao) và phải trải qua redirect đăng nhập. Luôn ưu tiên tối ưu theo Field Data phân vị p75.',
    },
  ],
};

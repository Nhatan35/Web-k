import type { Lesson } from '../../types';

export const m3_06_csr_ssr_ssg: Lesson = {
  slug: 'm3-06-csr-ssr-ssg',
  module: 3,
  order: 6,
  code: '3.6',
  simulator: 'render-strategy',
  title: 'CSR, SSR, SSG — cách web được tạo ra',
  subtitle: 'So sánh tận gốc Client-Side Rendering, Server-Side Rendering, Static Site Generation, cơ chế Hydration, SEO và sự đánh đổi giữa TTFB và FCP.',
  minutes: 18,
  level: 'intermediate',
  outcomes: [
    'Phân biệt chính xác nơi sinh HTML của 3 mô hình: CSR (tại trình duyệt), SSR (mỗi request tại server), SSG (từ lúc build trên CDN)',
    'Hiểu rõ quá trình **Hydration** (gắn sự kiện JS vào HTML tĩnh) và lý do đôi khi trang hiện ra rồi nhưng bấm chưa ăn',
    'Phân tích đánh đổi giữa **TTFB** (Time to First Byte), **FCP/LCP**, chi phí server và khả năng **SEO**',
    'Chọn đúng kiến trúc kết hợp (Hybrid Rendering / ISR) cho từng loại trang: Blog, Sàn TMĐT, Dashboard nội bộ',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt', sublabel: 'Hiển thị & Hydration', x: 140, y: 235 },
    { id: 'cdn', kind: 'cdn', label: 'CDN Edge', sublabel: 'HTML tĩnh (SSG)', x: 460, y: 115 },
    { id: 'server', kind: 'server', label: 'Web Server (SSR)', sublabel: 'Render HTML động', x: 460, y: 345 },
    { id: 'db', kind: 'db', label: 'Database / API', sublabel: 'Dữ liệu sản phẩm', x: 830, y: 235 },
  ],
  edges: [
    { from: 'browser', to: 'cdn', label: 'Lấy file tĩnh / JS' },
    { from: 'browser', to: 'server', label: 'Request HTML (SSR)' },
    { from: 'browser', to: 'db', label: 'Fetch API (CSR)', dashed: true },
    { from: 'server', to: 'db', label: 'Query nội bộ' },
  ],
  steps: [
    {
      title: '`CSR` (Client-Side Rendering): Server trả vỏ `<div id="root"></div>` rỗng!',
      shortTitle: 'CSR — Vỏ rỗng',
      phase: 'problem',
      body: 'Trong SPA thuần (React/Vite CSR), trình duyệt nhận file `index.html` rỗng tuếch (`TTFB` siêu nhanh), nhưng phải tải xong `bundle.js` (500 KB), chạy JS, rồi mới gọi tiếp API lấy dữ liệu. Suốt 2–3 giây đó khách chỉ thấy màn hình trắng hoặc vòng xoay loading!',
      visibleNodes: ['browser', 'cdn', 'db'],
      highlight: ['browser'],
      packets: [
        { from: 'cdn', to: 'browser', type: 'response', label: '1. index.html (<div id="root"></div>)' },
        { from: 'cdn', to: 'browser', type: 'response', label: '2. bundle.js (500 KB — đợi chạy!)' },
        { from: 'browser', to: 'db', type: 'request', label: '3. fetch(/api/products)' },
      ],
      metrics: { 'TTFB': 'Rất nhanh (~30 ms)', 'FCP / SEO': 'Chậm (phải chờ JS + API)' },
    },
    {
      title: '`SSR` (Server-Side Rendering): Server ghép sẵn HTML đầy đủ ở mỗi lượt truy cập',
      shortTitle: 'SSR — Server',
      phase: 'solution',
      body: 'Khi khách mở `/iphone-16`, Server lập tức truy vấn DB nội bộ (< 20 ms), chạy React/Vue trên server để sinh ra **HTML đã có sẵn tên, giá, ảnh sản phẩm** rồi gửi ngay về trình duyệt. Khách & Google Bot thấy nội dung ngay lập tức!',
      visibleNodes: ['browser', 'server', 'db'],
      highlight: ['server', 'db'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'GET /iphone-16' },
        { from: 'server', to: 'db', type: 'request', label: 'Query sản phẩm #16 (15 ms)' },
        { from: 'server', to: 'browser', type: 'response', label: '200 HTML đầy đủ chữ + ảnh!' },
      ],
      metrics: { 'TTFB': 'Chậm hơn CSR (~150 ms)', 'FCP & SEO': 'Rất tốt (có HTML ngay!)' },
    },
    {
      title: 'Giai đoạn `Hydration`: Thổi "linh hồn" JavaScript vào khung HTML tĩnh',
      shortTitle: 'Hydration',
      phase: 'setup',
      body: 'HTML từ SSR giúp người dùng **đọc được ngay** nhưng các nút "Thêm giỏ hàng" chưa hoạt động. Trình duyệt tải tiếp file JS ở nền và chạy **Hydration** để gắn event listener vào đúng DOM có sẵn — từ lúc này trang hoạt động mượt như SPA!',
      callouts: [
        {
          kind: 'key',
          title: 'Uncanny Valley (Vùng bấm chưa ăn)',
          text: 'Nếu file JS quá nặng, sẽ có 1–2 giây trang **đã hiện rõ ràng** (FCP nhanh) nhưng bấm nút chưa phản hồi (INP xấu) cho tới khi Hydration chạy xong!',
        },
      ],
      visibleNodes: ['browser', 'cdn'],
      highlight: ['browser'],
      packets: [
        { from: 'cdn', to: 'browser', type: 'response', label: 'Tải JS Hydration → gắn onClick()' },
      ],
      metrics: { 'Trước Hydration': 'Đọc được, chưa bấm được', 'Sau Hydration': 'Tương tác hoàn chỉnh' },
    },
    {
      title: '`SSG` (Static Site Generation): Xây sẵn 100% HTML từ lúc Build, phát từ CDN!',
      shortTitle: 'SSG — Build',
      phase: 'solution',
      body: 'Với blog, trang tài liệu hay landing page ít thay đổi, ta sinh sẵn toàn bộ file `.html` từ lúc **Build (CI/CD)** rồi đẩy lên **CDN Edge** gần nhà người dùng. Lúc khách vào web, **không cần động tới Server hay Database** — tốc độ 20 ms, chịu tải hàng triệu người miễn phí!',
      visibleNodes: ['browser', 'cdn'],
      highlight: ['cdn'],
      packets: [
        { from: 'browser', to: 'cdn', type: 'request', label: 'GET /blog/cors-la-gi' },
        { from: 'cdn', to: 'browser', type: 'response', label: '200 HTML dựng sẵn (25 ms!)' },
      ],
      metrics: { 'TTFB & FCP': 'Siêu nhanh (~25 ms)', 'Chi phí Server': 'Gần như 0 đồng' },
    },
    {
      title: '`ISR` & `Streaming SSR`: Kết hợp tinh hoa cho website quy mô lớn',
      shortTitle: 'ISR & Stream',
      phase: 'solution',
      body: 'Sàn TMĐT có 5 triệu sản phẩm thì không thể SSG build trước tất cả (mất cả ngày!). **ISR** (Incremental Static Regeneration) chỉ build trang khi có người xem rồi cache trên CDN 60 giây và âm thầm làm mới. **Streaming SSR** thì gửi từng mảnh HTML (Header trước, sản phẩm sau) để hạ TTFB xuống sát 0.',
      visibleNodes: ['browser', 'cdn', 'server', 'db'],
      highlight: ['cdn', 'server'],
      packets: [
        { from: 'browser', to: 'cdn', type: 'request', label: 'GET /san-pham-A' },
        { from: 'cdn', to: 'browser', type: 'response', label: 'Trả bản cache ngay (30 ms)' },
        { from: 'cdn', to: 'server', type: 'event', label: 'Âm thầm tái tạo bản mới ở nền' },
      ],
      metrics: { 'Tốc độ': 'Như SSG', 'Độ mới dữ liệu': 'Gần như SSR' },
    },
    {
      title: 'Tóm tắt: Không có công nghệ "tốt nhất", chỉ có công nghệ "đúng trang"!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Trang nội bộ sau đăng nhập (Admin, CRM, Figma) → **CSR**. Blog, Docs, Landing Page → **SSG**. Trang cá nhân hóa theo user cần SEO (Shopee, báo chí, tìm kiếm) → **SSR / ISR**. Các framework hiện đại (Next.js, Nuxt, Astro) cho phép trộn cả 3 trên cùng 1 dự án!',
      visibleNodes: ['browser', 'cdn', 'server', 'db'],
      packets: [
        { from: 'cdn', to: 'browser', type: 'response', label: 'SSG (Docs) + CSR (Admin)' },
        { from: 'server', to: 'browser', type: 'response', label: 'SSR/ISR (Trang sản phẩm)' },
      ],
      metrics: { 'Kiến trúc hiện đại': 'Hybrid Rendering theo từng route' },
    },
  ],
  theory: {
    intro:
      'Một trang web cuối cùng đều hiển thị bằng HTML, CSS và JavaScript trên trình duyệt. Sự khác biệt giữa **CSR, SSR và SSG** nằm ở đúng 2 câu hỏi: **AI là người tạo ra chuỗi HTML đó** và **tạo vào THỜI ĐIỂM NÀO** (lúc build, lúc có request, hay trên máy người dùng)?',
    beginnerAnalogy: {
      headline: 'CSR, SSR và SSG giống hệt 3 cách bán món bánh mì cho khách hàng!',
      story:
        '- **CSR (Tự lắp ráp tại nhà — như bộ kit nấu ăn)**: Quán đưa cho bạn 1 chiếc hộp rỗng kèm hướng dẫn (JS) và bảo *"Về nhà tự ra chợ mua thịt (API), tự kẹp bánh rồi ăn nhé!"*. Quán giao hộp cực nhanh (`TTFB` thấp), nhưng bạn phải loay hoay 15 phút mới có miếng đầu tiên ăn (`FCP` chậm)!\n- **SSR (Bếp làm nóng tại chỗ khi khách gọi)**: Khách vào gọi *"1 bánh mì thịt nướng không hành"*. Đầu bếp (`Server`) lấy thịt trong tủ (`Database`), nướng nóng hổi đúng khẩu vị riêng của bạn rồi đưa ra. Chờ bếp 2 phút (`TTFB` cao hơn chút) nhưng cầm lên là ăn được ngay (`FCP` nhanh) và luôn đúng sở thích từng người!\n- **SSG (Làm sẵn hàng loạt đóng hộp từ sáng sớm)**: Với món bánh ngọt tiêu chuẩn ai ăn cũng giống nhau, tiệm làm sẵn 1.000 hộp từ 5 giờ sáng (`Build time`) xếp đầy ở các quầy ven đường (`CDN Edge`). Khách tấp xe vào là lấy ngay trong 3 giây (`TTFB` & `FCP` siêu tốc), quán không cần bật bếp!',
      mapping: [
        { realLife: 'Đưa hộp nguyên liệu + tờ hướng dẫn về nhà tự làm', techConcept: 'CSR (Client-Side Rendering)', meaning: 'Server trả HTML rỗng; trình duyệt tải JS, gọi API rồi tự vẽ DOM.' },
        { realLife: 'Khách gọi mới nướng nóng đúng khẩu vị riêng', techConcept: 'SSR (Server-Side Rendering)', meaning: 'Server truy vấn DB và sinh HTML đầy đủ ở mỗi request — luôn mới & chuẩn SEO.' },
        { realLife: 'Làm sẵn từ sáng bày khắp các quầy gần nhà khách', techConcept: 'SSG (Static Site Generation)', meaning: 'Build sẵn HTML thành file tĩnh đẩy lên CDN — nhanh nhất, rẻ nhất, chịu tải cực lớn.' },
        { realLife: 'Đồ ăn bày sẵn nhưng phải tháo nắp hộp mới ăn được', techConcept: 'Hydration', meaning: 'Trình duyệt tải JS gắn sự kiện tương tác lên phần HTML tĩnh đã hiển thị sẵn.' },
      ],
    },
    sections: [
      {
        heading: 'Bảng so sánh 4 chiến lược Rendering (CSR vs SSR vs SSG vs ISR)',
        paragraphs: ['Mọi quyết định kiến trúc Frontend đều xoay quanh bảng đánh đổi 6 chiều dưới đây:'],
        table: {
          headers: ['Tiêu chí', 'CSR (SPA thuần)', 'SSR (Động mỗi request)', 'SSG (Tĩnh lúc build)', 'ISR (Tĩnh + làm mới nền)'],
          rows: [
            ['**HTML tạo ở đâu & khi nào?**', 'Trình duyệt (Runtime)', 'Server (Mỗi Request)', 'CI/CD (Lúc Build)', 'CDN + Server (Theo chu kỳ TTL)'],
            ['**TTFB** (Byte đầu tiên)', 'Rất nhanh (HTML rỗng)', 'Trung bình (đợi DB + render)', '**Siêu nhanh** (CDN Edge)', '**Siêu nhanh** (CDN Edge)'],
            ['**FCP / LCP** (Thấy nội dung)', 'Chậm (đợi JS → API → vẽ)', '**Nhanh** (có HTML ngay)', '**Nhanh nhất**', '**Nhanh nhất**'],
            ['**SEO & Share link FB/Zalo**', 'Kém (nhiều bot không chạy JS)', '**Xuất sắc**', '**Xuất sắc**', '**Xuất sắc**'],
            ['**Dữ liệu cá nhân hóa / Real-time**', 'Rất tốt', '**Rất tốt**', 'Kém (phải fetch thêm CSR)', 'Trung bình (dữ liệu chung)'],
            ['**Chi phí & Chịu tải Server**', 'Rất rẻ (chỉ phục vụ file tĩnh)', '**Tốn CPU Server** nhất', 'Gần như 0 đồng (CDN)', 'Thấp (Server chỉ render định kỳ)'],
          ],
        },
      },
      {
        heading: 'Hiểu sâu `TTFB` vs `FCP` và cách `Streaming SSR` giải quyết nút thắt cổ chai',
        paragraphs: [
          'Nhược điểm lớn nhất của SSR truyền thống là **"tất cả hoặc không có gì"**: nếu trên trang sản phẩm có 1 API "Gợi ý sản phẩm" bị chậm 1.5 giây, Server phải chờ nó xong mới gửi được byte HTML đầu tiên (kéo TTFB lên 1.5 giây). **Streaming SSR** (React 18 `<Suspense>`) giải quyết bằng cách xả ngay phần khung + thông tin chính về trước, còn phần gợi ý truyền tiếp qua cùng kết nối HTTP ngay khi có dữ liệu:',
        ],
        code: {
          language: 'text',
          caption: 'Dòng thời gian (Timeline) so sánh CSR vs SSR truyền thống vs Streaming SSR',
          content: `CSR:           [HTML rỗng] → [Tải & chạy JS......] → [Gọi API...] → [FCP/LCP] (Tương tác)
SSR cổ điển:   [Server đợi DB + API chậm.......] → [HTML đầy đủ = FCP] → [Tải JS → Hydration]
Streaming SSR: [Khung + Ảnh chính = FCP 200ms!] → [Stream gợi ý...] + [Hydration từng phần]`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Lỗi "Hydration Mismatch" làm nháy giao diện và mất sạch hiệu năng SSR',
        scenario: 'Component hiển thị `new Date().toLocaleTimeString()` hoặc kiểm tra `typeof window !== "undefined"` trực tiếp khi render.',
        impact: 'HTML sinh ra ở Server (múi giờ UTC) khác với HTML tính toán lại khi Hydrate trên trình duyệt khách (múi giờ GMT+7). React báo lỗi đỏ **Hydration failed**, hủy bỏ toàn bộ cây DOM SSR và buộc vẽ lại từ đầu bằng CSR!',
        mitigation: 'Đảm bảo đầu ra lần render đầu tiên ở Server và Client **giống nhau 100%**. Mọi logic phụ thuộc múi giờ trình duyệt, `localStorage` hay `Math.random()` chỉ chạy trong `useEffect` (sau khi mount).',
      },
      {
        title: 'Sập Server Node.js vì lưu lượng Flash Sale đâm thẳng vào SSR không có lớp Cache',
        scenario: 'Trang chủ và trang Flash Sale dùng SSR động hoàn toàn cho 200.000 người truy cập cùng lúc lúc 0h00.',
        impact: 'Hàm `renderToString` trên Node.js rất tốn CPU đơn luồng (~10–30 ms/request). 200.000 người tràn vào khiến Event Loop nghẽn cứng, TTFB nhảy vọt lên 15 giây rồi sập `502 Bad Gateway`!',
        mitigation: 'Gắn CDN cache phía trước (`Cache-Control: s-maxage=30, stale-while-revalidate=60`) cho các trang nội dung chung (ISR/Edge Cache), và chỉ chạy SSR động không cache cho dữ liệu thực sự riêng tư.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Khi nào nên chọn CSR (SPA) thay vì ép dùng SSR?',
        junior: 'Nghe đồn Next.js / SSR là xu hướng nên chuyển cả trang Admin nội bộ, bảng điều khiển kế toán cần đăng nhập sang SSR — làm tăng độ phức tạp gấp 3 lần và tốn thêm tiền server chạy Node.js!',
        senior: 'Chọn theo yêu cầu kinh doanh: trang sau màn hình đăng nhập (Admin, SaaS Dashboard, ERP) **không cần Google SEO**, nên dùng **CSR** thuần hosted trên S3/CDN siêu rẻ, đơn giản, không bao giờ gặp lỗi Hydration!',
      },
      {
        topic: 'Chia sẻ link sản phẩm lên Zalo / Facebook hiện ảnh thumbnail & tiêu đề đẹp',
        junior: 'Dùng CSR thuần rồi dùng JS cập nhật thẻ `<meta property="og:image">` sau khi gọi API — nhưng khi gửi link lên Zalo/Facebook chỉ hiện ô xám trơn không có ảnh!',
        senior: 'Biết rõ **Crawler của Facebook, Zalo, Telegram, X KHÔNG chạy JavaScript** — chúng chỉ đọc thẻ `<meta og:*>` có sẵn trong phản hồi HTML ban đầu! Do đó mọi trang cần chia sẻ mạng xã hội bắt buộc phải trả thẻ meta từ **SSR hoặc SSG**.',
      },
    ],
    myths: [
      {
        myth: 'Googlebot ngày nay chạy được JavaScript nên làm CSR thuần là SEO giống hệt SSR/SSG.',
        truth:
          'Googlebot đúng là có thể chạy JS, nhưng nó chia thành **2 đợt (Two-wave indexing)** với ngân sách crawl (crawl budget) hạn chế — trang CSR thường bị index chậm hơn nhiều ngày, dễ rớt Core Web Vitals (LCP chậm), và các bot khác như **Zalo, Facebook, Bing, AI crawlers** gần như không chạy JS để lấy ảnh preview!',
      },
      {
        myth: 'Cứ bật SSR là trang web mặc nhiên nhanh hơn CSR ở mọi thao tác.',
        truth:
          'SSR giúp **lần tải đầu tiên (FCP/LCP)** nhanh hơn CSR, nhưng `TTFB` thường cao hơn và nếu Server quá tải CPU thì SSR thậm chí còn chậm hơn CSR. Sau khi đã Hydrate xong, chuyển trang nội bộ trong Next.js/Nuxt thực chất lại hoạt động theo cơ chế **CSR mềm mại** để giữ cảm giác mượt mà!',
      },
    ],
    references: [
      { label: 'web.dev — Rendering on the Web (CSR, SSR, SSG, Hydration)', url: 'https://web.dev/articles/rendering-on-the-web' },
      { label: 'Next.js Docs — Rendering & Caching', url: 'https://nextjs.org/docs/app/building-your-application/rendering' },
    ],
  },
  realWorld: [
    {
      app: 'VNExpress / Báo chí & Tiki / Shopee',
      tag: 'Hybrid Rendering',
      title: 'Tại sao đọc bài báo mở phát ăn ngay (SSR/ISR), còn giỏ hàng & thanh toán lại xoay nhẹ (CSR)?',
      story:
        'Trên một trang bán hàng lớn, phần **thông tin sản phẩm, mô tả, ảnh và thẻ SEO `og:image`** được sinh sẵn từ **SSR + CDN Cache (ISR)** để 10 triệu khách và Googlebot mở lên trong 200 ms. Còn các phần riêng tư của từng khách như **tên tài khoản góc phải, số sản phẩm trong giỏ hàng, voucher cá nhân** lại được trình duyệt tải bằng **CSR** sau khi trang hiện ra để tránh làm hỏng lớp cache chung trên CDN!',
      takeaway: 'Tách biệt phần công khai (SSR/SSG có cache) và phần cá nhân hóa (CSR) là chìa khóa đạt cả tốc độ lẫn khả năng chịu tải.',
    },
  ],
  lab: {
    summary: 'Tự tay phân biệt một trang web bất kỳ đang dùng **CSR** hay **SSR/SSG** chỉ trong 5 giây bằng tính năng **View Page Source** (`Ctrl+U`) của trình duyệt.',
    tools: ['Chrome Browser (View Page Source & DevTools)'],
    steps: [
      {
        title: 'Soi HTML gốc trả về từ Server bằng `Ctrl + U`',
        instruction: 'Mở 2 trang: (1) một trang tin tức như `vnexpress.net` và (2) một web app thuần CSR (như trang dashboard SPA). Nhấn `Ctrl + U` (View Page Source) ở cả 2 trang — KHÔNG dùng Inspect Elements!',
        expectedOutput: 'Trang SSR/SSG (`vnexpress.net`) hiển thị đầy đủ tiêu đề bài viết, đoạn văn và thẻ `<meta property="og:title">` ngay trong HTML gốc. Trang CSR chỉ hiện vài dòng vỏ `<div id="root"></div>` kèm `<script src="/assets/index.js">`.',
        tip: 'Bạn cũng có thể dùng lệnh `curl -s https://vnexpress.net | head -n 40` trong Terminal vì `curl` không bao giờ chạy JavaScript!',
      },
      {
        title: 'Thử tắt JavaScript trong DevTools để kiểm tra độ phụ thuộc JS',
        instruction: 'Mở DevTools (`F12`) → `Ctrl+Shift+P` → gõ `Disable JavaScript` → tải lại trang.',
        expectedOutput: 'Trang SSR/SSG vẫn hiển thị nguyên nội dung chữ và ảnh để đọc; trang CSR thuần sẽ hiện màn hình trắng trơn!',
      },
    ],
    reflectionQuestions: [
      'Tại sao kiểm tra bằng **Inspect Elements** không phân biệt được CSR hay SSR, mà phải dùng **View Page Source** (`Ctrl+U`) hoặc `curl`?',
      'Khi bạn chia sẻ một đường dẫn từ web CSR lên nhóm Zalo mà không thấy hiện ảnh thumbnail sản phẩm, bạn sẽ giải thích nguyên nhân cho đồng đội thế nào?',
    ],
  },
  quiz: [
    {
      id: 'm3-06-q1',
      kind: 'single',
      prompt: 'Điểm khác biệt cốt lõi nhất giữa **SSR (Server-Side Rendering)** và **SSG (Static Site Generation)** là gì?',
      options: [
        'SSR dùng React còn SSG chỉ dùng HTML viết tay',
        'SSR sinh HTML **động ở mỗi lượt request** trên server; SSG sinh sẵn toàn bộ file HTML **một lần lúc Build** rồi phát qua CDN',
        'SSG không thể chạy được JavaScript trên trình duyệt',
        'SSR không hỗ trợ SEO còn SSG có hỗ trợ SEO',
      ],
      correctIndex: 1,
      explanation: 'Cả SSR và SSG đều gửi HTML đầy đủ về trình duyệt (tốt cho SEO & FCP), nhưng khác nhau ở **thời điểm tạo HTML**: lúc runtime mỗi request (SSR) vs lúc build trước (SSG).',
    },
    {
      id: 'm3-06-q2',
      kind: 'single',
      prompt: 'Quá trình **Hydration** trên trình duyệt sau khi nhận HTML từ SSR/SSG làm nhiệm vụ gì?',
      options: [
        'Nén ảnh sang định dạng WebP',
        'Tải mã JavaScript để gắn các bộ lắng nghe sự kiện (`onClick`, state) vào cây DOM tĩnh đã hiển thị sẵn, giúp trang tương tác được',
        'Xóa toàn bộ HTML do server gửi về rồi tải lại từ API',
        'Mã hóa đường truyền HTTPS',
      ],
      correctIndex: 1,
      explanation: 'Hydration "đánh thức" HTML tĩnh do server dựng sẵn bằng cách tái sử dụng DOM hiện có và gắn state + event listener của framework.',
    },
    {
      id: 'm3-06-q3',
      kind: 'incident',
      context: 'Công ty bạn vừa ra mắt sàn rao vặt bất động sản làm bằng React SPA (CSR thuần). Marketing kêu trời vì cứ dán link tin đăng nhà đất lên Facebook/Zalo là chỉ ra ảnh logo mặc định, không hiện ảnh ngôi nhà và giá bán, còn lượt tìm kiếm từ Google bằng 0.',
      prompt: 'Nguyên nhân chính xác và giải pháp kiến trúc phù hợp nhất cho trang chi tiết tin đăng là gì?',
      options: [
        'Do ảnh nhà đất quá nặng → chỉ cần nén ảnh lại là Facebook sẽ hiện',
        'Vì CSR trả về `<div id="root"></div>` rỗng nên bot Facebook/Zalo (không chạy JS) không thấy thẻ `<meta og:*>` và nội dung → chuyển trang chi tiết tin đăng sang **SSR hoặc ISR** để trả sẵn HTML + thẻ Open Graph từ server',
        'Do thiếu CORS header ở Backend API',
        'Do chưa dùng `localStorage` lưu ảnh nhà đất',
      ],
      correctIndex: 1,
      explanation: 'Crawler chia sẻ link (Zalo, Facebook, Telegram) chỉ đọc HTML thô trả về ban đầu mà không thực thi JS. Dùng SSR/ISR giải quyết triệt để cả thẻ Open Graph lẫn SEO.',
    },
    {
      id: 'm3-06-q4',
      kind: 'single',
      prompt: 'Vì sao một hệ thống Quản trị nội bộ (Admin ERP/CRM bắt buộc đăng nhập) thường chọn **CSR** thay vì **SSR**?',
      options: [
        'Vì CSR bảo mật hơn SSR tuyệt đối',
        'Vì trang nội bộ không cần SEO hay chia sẻ link công khai; dùng CSR tiết kiệm chi phí CPU server render, kiến trúc đơn giản và tương tác mượt sau lần tải đầu',
        'Vì SSR không hỗ trợ xác thực Cookie',
        'Vì trình duyệt không thể gọi `fetch` trong ứng dụng SSR',
      ],
      correctIndex: 1,
      explanation: 'Khi không cần SEO và người dùng làm việc lâu trong 1 phiên, CSR đơn giản hóa hạ tầng (deploy tĩnh lên CDN) và loại bỏ gánh nặng render CPU phía server.',
    },
    {
      id: 'm3-06-q5',
      kind: 'single',
      prompt: 'So với CSR (phục vụ `index.html` rỗng từ CDN), nhược điểm điển hình của **SSR không có cache** là gì?',
      options: [
        'Không thể hiển thị ảnh trên Safari',
        '**TTFB cao hơn** (trình duyệt phải chờ server truy vấn DB và sinh HTML) và **tốn tài nguyên CPU server** khi lưu lượng tăng đột biến',
        'Không thể dùng CSS Flexbox',
        'Trình duyệt không thể tải file JavaScript',
      ],
      correctIndex: 1,
      explanation: 'Mỗi lượt truy cập SSR đều buộc server làm việc (query DB + render template) trước khi xả byte đầu tiên, làm TTFB tăng và dễ quá tải nếu không kết hợp cache/ISR.',
    },
  ],
  interview: [
    {
      question: 'Giải thích **React Server Components (RSC)** khác gì với **SSR truyền thống**?',
      answer:
        'SSR truyền thống sinh HTML trên server NHƯNG sau đó vẫn phải gửi toàn bộ mã JS của các component đó xuống trình duyệt để chạy **Hydration** (làm phình bundle JS). **React Server Components** chạy độc quyền trên server, truy cập thẳng DB và **không bao giờ gửi 1 byte JS nào của component đó xuống trình duyệt** — giảm mạnh kích thước bundle JS và thời gian Hydration.',
    },
    {
      question: 'Nếu một trang tin tức dùng SSG có 500.000 bài viết, tại sao không nên build lại toàn bộ 500.000 trang mỗi khi phóng viên sửa 1 lỗi chính tả?',
      answer:
        'Vì build 500.000 trang có thể mất hàng giờ, làm tắc nghẽn quy trình xuất bản tin nóng! Thay vào đó nên dùng **ISR (Incremental Static Regeneration)** hoặc **On-Demand Revalidation** (chỉ tái tạo đúng 1 URL bài viết vừa sửa qua Webhook khi phóng viên bấm Lưu, mất chưa tới 1 giây).',
    },
  ],
  deliverable: {
    title: 'Đề xuất kiến trúc Hybrid Rendering cho 4 phân hệ của nền tảng Học trực tuyến',
    brief: `Bạn thiết kế lại một nền tảng EdTech gồm 4 nhóm trang:
1) Trang giới thiệu khóa học & Blog kiến thức (\`/courses/network-101\`, \`/blog/*\`) — ít sửa, cần top 1 Google & share Zalo đẹp.
2) Trang tìm kiếm & lọc khóa học (\`/search?q=docker&price=free\`) — hàng nghìn tổ hợp bộ lọc, giá khuyến mãi đổi hàng giờ.
3) Phòng học trực tuyến & trình soạn thảo code tương tác (\`/learn/lesson-5\`) — yêu cầu đăng nhập, tương tác nặng.
4) Bảng điều khiển giảng viên quản lý doanh thu (\`/studio/analytics\`) — nội bộ, bảo mật cao.
Hãy chọn mô hình (**SSG / ISR / SSR / CSR**) cho từng phân hệ và giải thích đánh đổi về TTFB, FCP, SEO và chi phí server.`,
    rubric: [
      '40% Chọn hợp lý cho cả 4 nhóm trang (SSG/ISR cho Landing/Blog, SSR/ISR cho Search, CSR hoặc SSR+CSR cho phòng học & Studio)',
      '30% Giải thích rõ lý do về SEO, độ tươi dữ liệu, cá nhân hóa và chi phí vận hành server',
      '30% Chỉ ra được cách xử lý Hydration hoặc tách dữ liệu cá nhân (ví dụ trạng thái đã mua khóa học) trên trang cache tĩnh',
    ],
    sampleSolution: `1) **Trang khóa học & Blog** → **SSG / ISR (On-Demand Revalidate)**: Tốc độ CDN ~30 ms, SEO và thẻ \`og:image\` hoàn hảo, gần như 0 chi phí server. Khi biên tập viên sửa bài thì kích hoạt revalidate đúng 1 trang đó. Nút "Vào học ngay / Mua ngay" kiểm tra trạng thái riêng của user bằng CSR nhẹ sau khi tải.
2) **Trang tìm kiếm & bộ lọc** → **SSR (có ngắn hạn Edge Cache cho các từ khóa phổ biến)**: Không thể build trước vô số tổ hợp query \`?q=...&price=...\`, lại cần giá khuyến mãi tươi và hỗ trợ SEO cho các trang danh mục chính.
3) **Phòng học & trình soạn thảo code** → **CSR (hoặc Shell SSR + CSR)**: Sau màn hình đăng nhập, không cần SEO, tương tác state cực dày nên CSR giúp mượt mà, tránh gánh nặng CPU server.
4) **Studio doanh thu giảng viên** → **CSR**: Tuyệt đối không SEO, dữ liệu tài chính riêng tư (không cache CDN), dùng CSR gọn nhẹ và dễ bảo mật qua API có xác thực.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao nhiều dự án dùng SSR xong điểm LCP đẹp nhưng chỉ số **INP** lại đỏ chót trong 2 giây đầu tiên?',
      expectedPoints: 'Vì **Hydration Blocking**: HTML hiện ra sớm nhưng trình duyệt vẫn phải tải, parse và thực thi gói JavaScript Hydration nặng hàng trăm KB trên Main Thread. Trong lúc Main Thread bận Hydrate toàn trang, mọi cú click của người dùng bị xếp hàng chờ (tạo độ trễ tương tác INP > 500 ms). Khắc phục bằng Code Splitting, Selective Hydration (`<Suspense>`), Server Components hoặc kiến trúc Islands (Astro).',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Một bug rò rỉ bộ nhớ (Memory Leak) trong biến toàn cục phía server SSR nguy hiểm hơn CSR ở điểm nào?',
      expectedPoints: 'Ở CSR, nếu 1 tab trình duyệt rò rỉ RAM thì chỉ ảnh hưởng đúng 1 người dùng đó (và họ đóng tab là hết). Ở SSR, hàng nghìn người dùng dùng chung **1 tiến trình Node.js server**: chỉ 1 biến toàn cục (ví dụ `let currentUser` hoặc cache không giới hạn kích thước) vừa có thể gây **OOM crash sập toàn bộ hệ thống**, vừa có nguy cơ **trộn lẫn dữ liệu (cross-request data leak)** giữa khách hàng A và khách hàng B!',
    },
  ],
};

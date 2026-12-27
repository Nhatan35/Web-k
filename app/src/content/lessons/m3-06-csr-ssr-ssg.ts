import type { Lesson } from '../../types';

export const m3_06_csr_ssr_ssg: Lesson = {
  slug: 'm3-06-csr-ssr-ssg',
  module: 3,
  order: 6,
  code: '3.6',
  simulator: 'render-strategy',
  title: 'CSR, SSR, SSG — cách web được tạo ra',
  subtitle: 'So sánh tận gốc Client-Side Rendering, Server-Side Rendering, Static Site Generation, ISR, Streaming SSR, cơ chế Hydration, SEO và sự đánh đổi giữa TTFB, FCP và chi phí máy chủ.',
  minutes: 24,
  level: 'intermediate',
  practicalGoal: {
    goal: 'Phân tích và lựa chọn đúng chiến lược dựng trang (CSR, SSR, SSG, ISR hay Streaming SSR) cho từng loại màn hình sản phẩm, đồng thời chẩn đoán nhanh lỗi mất ảnh chia sẻ Zalo/Facebook, lỗi Hydration và nghẽn cổ chai TTFB.',
    applications: [
      {
        situation: 'Gửi link sản phẩm hoặc bài viết lên nhóm Zalo/Facebook nhưng chỉ hiện ô xám trống không có ảnh và tiêu đề',
        howYouUseIt: 'Dùng `Ctrl + U` hoặc `curl.exe` soi HTML gốc để kiểm chứng ngay web đang trả vỏ rỗng CSR, từ đó chuyển trang công khai sang SSR/SSG để trả sẵn thẻ Open Graph `<meta property="og:*">`.',
      },
      {
        situation: 'Thiết kế kiến trúc cho một website quy mô lớn có cả trang bán hàng công khai lẫn trang quản trị Admin',
        howYouUseIt: 'Áp dụng Hybrid Rendering: dùng SSG/ISR có CDN cache cho trang blog và sản phẩm (tốc độ < 50 ms, SEO tốt), dùng CSR gọn nhẹ cho Dashboard Admin sau đăng nhập để tiết kiệm 100% chi phí CPU render.',
      },
      {
        situation: 'Điều tra sự cố website SSR hiện nội dung rất nhanh nhưng khách bấm nút "Mua ngay" trong 2 giây đầu không ăn (INP đỏ)',
        howYouUseIt: 'Nhận diện ngay hiện tượng "Hydration Blocking" (Uncanny Valley) do gói JS Hydration quá nặng, từ đó áp dụng Code Splitting, Streaming `<Suspense>` hoặc React Server Components.',
      },
    ],
    usedBy: ['Frontend Developer', 'Full-Stack Developer', 'Technical SEO / Growth Engineer', 'Solutions Architect'],
  },
  outcomes: [
    'Phân biệt chính xác 2 trục quyết định mọi chiến lược Render: **AI tạo ra HTML** (Trình duyệt, Server hay CI/CD) và **tạo vào THỜI ĐIỂM NÀO** (lúc Build, lúc Request hay Runtime)',
    'Giải thích tường tận quá trình **Hydration**, hiện tượng "Uncanny Valley" (thấy nút nhưng bấm chưa ăn) và lỗi **Hydration Mismatch** thường gặp trong thực tế',
    'Đánh giá chuẩn xác sự đánh đổi giữa **TTFB**, **FCP/LCP**, **INP**, **SEO/Open Graph** và **chi phí chịu tải CPU Server** giữa CSR, SSR, SSG, ISR và Streaming SSR',
    'Thiết kế kiến trúc **Hybrid Rendering** (kết hợp tĩnh + động trên từng route và từng vùng dữ liệu) cho các nền tảng thương mại điện tử, báo chí và SaaS',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt khách', sublabel: 'Hiển thị & Hydration', x: 135, y: 165 },
    { id: 'bot', kind: 'router', label: 'Zalo / Google Bot', sublabel: 'Đọc HTML & thẻ og:*', x: 135, y: 345 },
    { id: 'cdn', kind: 'cdn', label: 'CDN Edge', sublabel: 'HTML tĩnh (SSG / ISR)', x: 485, y: 110 },
    { id: 'server', kind: 'server', label: 'Web Server (SSR)', sublabel: 'Render HTML động', x: 485, y: 345 },
    { id: 'db', kind: 'db', label: 'Database / API', sublabel: 'Dữ liệu sản phẩm', x: 845, y: 230 },
  ],
  edges: [
    { from: 'browser', to: 'cdn', label: 'Tải file tĩnh / JS / HTML' },
    { from: 'browser', to: 'server', label: 'Request HTML động' },
    { from: 'browser', to: 'db', label: 'Fetch API (CSR)', dashed: true },
    { from: 'bot', to: 'server', label: 'Thu thập HTML & SEO', dashed: true },
    { from: 'cdn', to: 'server', label: 'Làm mới nền (ISR)', dashed: true },
    { from: 'server', to: 'db', label: 'Query nội bộ (< 20 ms)' },
  ],
  steps: [
    {
      title: 'Câu hỏi gốc rễ: Trình duyệt cuối cùng vẫn chỉ hiển thị HTML — vậy AI tạo ra nó?',
      shortTitle: 'Ai vẽ HTML?',
      phase: 'setup',
      body: 'Dù bạn viết bằng React, Vue, Next.js hay HTML thuần, thứ trình duyệt cần để vẽ lên màn hình vẫn là **cây DOM HTML**. Sự khác nhau giữa CSR, SSR và SSG hoàn toàn nằm ở việc: HTML chứa chữ, giá bán và ảnh sản phẩm được lắp ráp **trên máy khách**, **trên máy chủ lúc khách vào**, hay **dựng sẵn từ lúc Build**?',
      visibleNodes: ['browser', 'cdn', 'server', 'db'],
      highlight: ['browser', 'cdn', 'server'],
      packets: [
        { from: 'browser', to: 'cdn', type: 'request', label: 'GET /iphone-16 (File tĩnh?)' },
        { from: 'browser', to: 'server', type: 'request', label: 'GET /iphone-16 (Render động?)' },
      ],
      metrics: { 'Đầu ra cuối': 'HTML + CSS + JS', 'Khác biệt cốt lõi': 'Nơi tạo & thời điểm tạo HTML' },
    },
    {
      title: '`CSR` (Client-Side Rendering): Server chỉ gửi một chiếc vỏ `<div id="root"></div>` rỗng!',
      shortTitle: 'CSR — Vỏ rỗng',
      phase: 'problem',
      body: 'Trong mô hình SPA thuần (React + Vite mặc định), CDN trả về file `index.html` gần như trống rỗng nên byte đầu tiên (`TTFB`) cực nhanh (~30 ms). Nhưng màn hình vẫn trắng trơn! Trình duyệt phải tải xong `bundle.js` (300–600 KB), chạy JavaScript, rồi mới gọi tiếp API lấy dữ liệu sản phẩm và tự lắp ráp HTML.',
      visibleNodes: ['browser', 'cdn', 'db'],
      highlight: ['browser'],
      packets: [
        { from: 'cdn', to: 'browser', type: 'response', label: '1. index.html (<div id="root"></div>)' },
        { from: 'cdn', to: 'browser', type: 'response', label: '2. bundle.js (500 KB — đợi tải & chạy)' },
        { from: 'browser', to: 'db', type: 'request', label: '3. fetch(/api/products/16)' },
      ],
      metrics: { 'TTFB': 'Siêu nhanh (~30 ms)', 'FCP / LCP': 'Chậm (1.5–3.5 giây trên 4G)' },
    },
    {
      title: 'Hậu quả của vỏ rỗng CSR: Bot Zalo, Facebook chia sẻ link không thấy ảnh & SEO chậm!',
      shortTitle: 'Bẫy SEO & Bot',
      phase: 'problem',
      body: 'Khi khách dán link trang web CSR vào nhóm Zalo, Facebook hay Telegram, bot của các nền tảng này chỉ tải file HTML ban đầu để đọc thẻ `<meta property="og:title">` và `<meta property="og:image">` — **chúng KHÔNG chạy JavaScript**! Thấy vỏ rỗng `<div id="root"></div>`, link chia sẻ biến thành ô xám nhạt nhẽo mất sạch lượt bấm!',
      callouts: [
        {
          kind: 'myth',
          title: 'Googlebot chạy được JS nhưng không có nghĩa CSR bằng SSR!',
          text: 'Googlebot xử lý JS theo cơ chế 2 đợt (Two-wave indexing) chậm hơn và tốn ngân sách crawl hơn. Còn bot **Zalo, Facebook, X, Telegram và nhiều AI crawler** hầu như chỉ đọc HTML thô trả về ngay lần đầu!',
        },
      ],
      visibleNodes: ['bot', 'cdn'],
      highlight: ['bot'],
      packets: [
        { from: 'bot', to: 'cdn', type: 'request', label: 'Zalo Bot: GET /nha-dat-quan-1' },
        { from: 'cdn', to: 'bot', type: 'error', label: 'Chỉ thấy <div id="root"></div> → Mất ảnh preview!' },
      ],
      metrics: { 'Bot Zalo / FB': 'Không chạy JS', 'SEO CSR thuần': 'Chậm index & LCP kém' },
    },
    {
      title: '`SSR` (Server-Side Rendering): Server ghép sẵn HTML đầy đủ ở mỗi lượt truy cập',
      shortTitle: 'SSR — Server',
      phase: 'solution',
      body: 'Với SSR (Next.js, Nuxt, Remix), khi khách hoặc Bot yêu cầu `/iphone-16`, Web Server lập tức gọi Database nội bộ (~15 ms), chạy component ngay trên Server để sinh ra **chuỗi HTML hoàn chỉnh đã có đủ tên, giá, ảnh và thẻ `og:image`** rồi trả về. Trình duyệt và Bot đọc thấy nội dung ngay lập tức!',
      visibleNodes: ['browser', 'bot', 'server', 'db'],
      highlight: ['server', 'db'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'GET /iphone-16' },
        { from: 'server', to: 'db', type: 'request', label: 'Query DB nội bộ (15 ms)' },
        { from: 'server', to: 'browser', type: 'response', label: '200 HTML đầy đủ chữ + ảnh + og:*!' },
      ],
      metrics: { 'TTFB': 'Trung bình (~120–250 ms)', 'FCP & SEO': 'Rất tốt (có nội dung ngay!)' },
    },
    {
      title: 'Giai đoạn `Hydration`: Thổi "linh hồn" JavaScript vào khung HTML tĩnh vừa hiện',
      shortTitle: 'Hydration',
      phase: 'setup',
      body: 'HTML từ SSR giúp người dùng **nhìn thấy và đọc được ngay**, nhưng nút "Thêm vào giỏ" hay ô chọn màu chưa thể bấm vì chưa có sự kiện JavaScript. Trình duyệt tải tiếp gói JS xuống và chạy **Hydration** — duyệt khớp cây DOM sẵn có để gắn `onClick` và state vào, biến trang tĩnh thành ứng dụng tương tác mượt mà.',
      callouts: [
        {
          kind: 'key',
          title: 'Cạm bẫy "Uncanny Valley" (Nhìn thấy nhưng bấm chưa ăn)',
          text: 'Nếu gói JS Hydration nặng tới 400 KB, sẽ có khoảng trống 1–2 giây trang **đã hiển thị đẹp đẽ** nhưng người dùng bấm nút liên tục mà không phản hồi — kéo chỉ số tương tác **INP** tụt thảm hại!',
        },
      ],
      visibleNodes: ['browser', 'cdn'],
      highlight: ['browser'],
      packets: [
        { from: 'cdn', to: 'browser', type: 'response', label: 'Tải JS Hydration → gắn onClick() vào DOM có sẵn' },
      ],
      metrics: { 'Trước Hydration': 'Đọc được, chưa bấm được', 'Sau Hydration': 'Tương tác hoàn chỉnh' },
    },
    {
      title: '`SSG` (Static Site Generation): Xây sẵn 100% file HTML lúc Build, phát từ CDN Edge!',
      shortTitle: 'SSG — Build',
      phase: 'solution',
      body: 'Với blog, trang tài liệu hay landing page ít thay đổi từng giây, tại sao phải bắt Server render lặp đi lặp lại cùng 1 nội dung cho 100.000 người? **SSG** dựng sẵn toàn bộ file `.html` ngay từ bước **CI/CD Build** rồi phát tán ra các trạm **CDN Edge** gần nhà người dùng nhất — tốc độ ~25 ms và chi phí Server gần như bằng 0!',
      callouts: [
        {
          kind: 'good',
          title: 'Chịu tải bão truy cập (Flash Traffic) miễn phí',
          text: 'Vì không hề gọi tới Node.js Server hay Database khi có khách vào, một trang SSG nằm trên CDN có thể gánh hàng triệu lượt truy cập cùng lúc mà không bao giờ sập `502 Bad Gateway`!',
        },
      ],
      visibleNodes: ['browser', 'cdn'],
      highlight: ['cdn'],
      packets: [
        { from: 'browser', to: 'cdn', type: 'request', label: 'GET /blog/cors-la-gi' },
        { from: 'cdn', to: 'browser', type: 'response', label: '200 HTML dựng sẵn từ CDN (25 ms!)' },
      ],
      metrics: { 'TTFB & FCP': 'Siêu nhanh (~25 ms)', 'Chi phí CPU Server': 'Gần như 0 đồng' },
    },
    {
      title: '`ISR` (Incremental Static Regeneration): Nhanh như SSG, tươi gần như SSR!',
      shortTitle: 'ISR — Lai tạo',
      phase: 'solution',
      body: 'Nếu sàn TMĐT có 2 triệu trang sản phẩm thì không thể SSG build hết trước (mất cả ngày!). **ISR** kết hợp cả hai: trang được lưu cache dạng tĩnh trên CDN Edge (ví dụ `s-maxage=60, stale-while-revalidate`). Khách vào nhận ngay bản tĩnh trong 30 ms, còn CDN âm thầm gọi Server tái tạo bản mới ở nền khi hết hạn hoặc khi kho hàng báo đổi giá!',
      visibleNodes: ['browser', 'cdn', 'server', 'db'],
      highlight: ['cdn', 'server'],
      packets: [
        { from: 'browser', to: 'cdn', type: 'request', label: 'GET /san-pham-A' },
        { from: 'cdn', to: 'browser', type: 'response', label: '1. Trả HTML cache ngay (30 ms!)' },
        { from: 'cdn', to: 'server', type: 'event', label: '2. Âm thầm build lại bản mới ở nền' },
      ],
      metrics: { 'Tốc độ': 'Như SSG (~30 ms)', 'Độ mới dữ liệu': 'Cập nhật theo TTL / Webhook' },
    },
    {
      title: '`Streaming SSR`: Xả từng mảnh HTML ngay lập tức thay vì chờ API chậm nhất!',
      shortTitle: 'Streaming SSR',
      phase: 'solution',
      body: 'SSR cổ điển mắc bệnh "tất cả hoặc không có gì": nếu phần "Bình luận & Gợi ý" truy vấn mất 1.2 giây, toàn bộ trang phải đứng đợi 1.2 giây mới gửi byte đầu tiên! **Streaming SSR** (với React `<Suspense>`) giữ mở 1 luồng HTTP và đẩy ngay Header + Ảnh + Giá sản phẩm trong 150 ms, rồi tự bơm tiếp phần Bình luận ngay khi DB trả xong.',
      callouts: [
        {
          kind: 'changed',
          title: 'Tiến hóa mới: React Server Components (RSC)',
          text: 'Các component chỉ đọc DB và hiển thị tĩnh (như mô tả sản phẩm, bảng thông số) nay chạy hẳn trên Server và **không gửi 1 byte JS nào xuống trình duyệt**, giảm mạnh thời gian Hydration!',
        },
      ],
      visibleNodes: ['browser', 'server', 'db'],
      highlight: ['server', 'browser'],
      packets: [
        { from: 'server', to: 'browser', type: 'response', label: 'Chunk 1 (150 ms): Khung + Giá + Ảnh chính' },
        { from: 'server', to: 'db', type: 'request', label: 'Đợi API Gợi ý (1.2 s)...' },
        { from: 'server', to: 'browser', type: 'response', label: 'Chunk 2 (1.2 s): Bơm tiếp mục Gợi ý!' },
      ],
      metrics: { 'TTFB': 'Giảm mạnh (< 150 ms)', 'Trải nghiệm': 'Thấy phần chính ngay lập tức' },
    },
    {
      title: 'Tóm tắt: Không có chiến lược "vô địch" — chỉ có chiến lược ĐÚNG CHO TỪNG TRANG!',
      shortTitle: 'Chọn đúng chỗ',
      phase: 'recap',
      body: 'Trang nội bộ sau đăng nhập (Admin, CRM, Figma) → **CSR** (rẻ, không cần SEO). Blog, Docs, Landing Page → **SSG** (nhanh nhất, miễn phí chịu tải). Trang sản phẩm, tin tức nhiều biến động cần SEO & share Zalo đẹp → **ISR / Streaming SSR**. Framework hiện đại cho phép phối hợp cả 4 trong cùng 1 dự án!',
      visibleNodes: ['browser', 'bot', 'cdn', 'server', 'db'],
      highlight: ['cdn', 'server'],
      packets: [
        { from: 'cdn', to: 'browser', type: 'response', label: 'SSG (Blog) + CSR (Admin)' },
        { from: 'server', to: 'browser', type: 'response', label: 'SSR / ISR (Sản phẩm & Tìm kiếm)' },
      ],
      metrics: { 'Kiến trúc chuẩn': 'Hybrid Rendering theo từng route' },
    },
  ],
  theory: {
    intro:
      'Mọi trang web hiện đại đều kết thúc bằng việc vẽ cây DOM HTML trên trình duyệt người dùng. Toàn bộ thế giới **CSR, SSR, SSG, ISR và Streaming SSR** thực chất chỉ xoay quanh 2 câu hỏi kiến trúc cực kỳ thực tế: **HTML được lắp ráp ở đâu (Client, Server hay CI/CD)?** và **Vào thời điểm nào (Build time hay Request time)?** Mỗi lựa chọn mang theo một sự đánh đổi trực diện giữa tốc độ hiển thị, SEO, độ tươi của dữ liệu và hóa đơn tiền máy chủ.',
    beginnerAnalogy: {
      headline: 'CSR, SSR, SSG và ISR giống hệt 4 cách phục vụ món bánh mì thịt nướng cho thực khách!',
      story:
        'Hãy hình dung bạn mở một chuỗi tiệm bánh mì nổi tiếng và có 4 mô hình phục vụ khách hàng khác nhau:\n- **CSR (Bộ kit tự làm tại nhà)**: Khách tới quầy, quán đưa ngay một chiếc hộp giấy rỗng kèm tờ công thức (`index.html + bundle.js`) rồi dặn *"Về nhà tự ghé siêu thị mua thịt (`fetch API`), tự nướng kẹp bánh rồi ăn nhé!"*. Quán giao hộp trong 3 giây (`TTFB` siêu nhanh) và quán chẳng tốn tiền bếp (`Server` siêu rẻ), nhưng khách phải loay hoay 15 phút mới có miếng đầu tiên ăn (`FCP` chậm)!\n- **SSR (Bếp nướng nóng tại chỗ theo từng đơn)**: Khách gọi *"1 bánh mì thịt nướng ít ớt, nhiều hành"*. Đầu bếp (`Web Server`) lấy nguyên liệu trong tủ lạnh (`Database`), nướng nóng hổi đúng khẩu vị riêng từng người rồi trao tận tay. Khách phải chờ bếp nướng 2 phút (`TTFB` cao hơn), nhưng cầm lên là cắn ngay (`FCP` nhanh) và luôn nóng hổi mới nhất!\n- **SSG (Làm sẵn hàng loạt đóng hộp từ 5 giờ sáng)**: Với món bánh ngọt tiêu chuẩn ai ăn cũng giống hệt nhau, tiệm nướng sẵn 5.000 hộp từ sáng sớm (`Build time`) rồi gửi ra bày khắp các ki-ốt gần nhà khách (`CDN Edge`). Khách tấp xe vào lấy trong 3 giây (`TTFB` & `FCP` siêu tốc), quán không cần bật bếp suốt cả ngày!\n- **ISR (Quầy giữ nóng tự động châm thêm)**: Quán có 10.000 món khác nhau nên không thể làm sẵn hết lúc 5 giờ sáng. Món nào có người hỏi lần đầu thì bếp làm 1 mẻ để sẵn ngoài quầy giữ nóng 10 phút (`CDN Cache`); khách kế tiếp tới lấy ngay lập tức trong 3 giây, và cứ sau 10 phút bếp lại âm thầm làm mẻ mới thay thế để bánh luôn nóng giòn!',
      mapping: [
        { realLife: 'Giao hộp rỗng + tờ hướng dẫn về nhà tự đi chợ nấu', techConcept: 'CSR (Client-Side Rendering)', meaning: 'Server trả HTML rỗng; trình duyệt tải JS, gọi API rồi tự tạo DOM.' },
        { realLife: 'Khách gọi mới bật bếp nướng nóng đúng yêu cầu riêng', techConcept: 'SSR (Server-Side Rendering)', meaning: 'Server query DB và sinh HTML đầy đủ ở mỗi request — luôn mới & chuẩn SEO.' },
        { realLife: 'Làm sẵn từ sáng sớm bày ở mọi ki-ốt đầu ngõ', techConcept: 'SSG (Static Site Generation)', meaning: 'Build sẵn 100% file HTML tĩnh đẩy lên CDN — nhanh nhất, rẻ nhất, chịu tải khủng.' },
        { realLife: 'Quầy giữ nóng tự châm mẻ mới theo chu kỳ', techConcept: 'ISR (Incremental Static Regeneration)', meaning: 'Phát HTML cache từ CDN cực nhanh, âm thầm tái tạo bản mới ở nền khi hết TTL.' },
        { realLife: 'Hộp bánh bày sẵn nhưng cần bóc lớp giấy gói mới ăn được', techConcept: 'Hydration', meaning: 'Trình duyệt tải JS gắn sự kiện tương tác (`onClick`, state) vào DOM HTML tĩnh.' },
      ],
    },
    sections: [
      {
        heading: '1. Bảng so sánh 4 chiến lược Rendering kinh điển theo 7 tiêu chí thực chiến',
        paragraphs: [
          'Không có mô hình nào thắng tuyệt đối trên mọi tiêu chí: tăng độ tươi dữ liệu và cá nhân hóa thì phải trả giá bằng CPU Server và TTFB; tối ưu tốc độ tuyệt đối trên CDN thì đánh đổi khả năng tùy biến theo từng người dùng. Bảng sau giúp bạn nhìn rõ toàn bộ ma trận đánh đổi:',
        ],
        table: {
          headers: ['Tiêu chí', 'CSR (SPA thuần)', 'SSR (Động mỗi request)', 'SSG (Tĩnh lúc Build)', 'ISR (Tĩnh + làm mới nền)'],
          rows: [
            ['**HTML tạo ở đâu & lúc nào?**', 'Trình duyệt (Runtime)', 'Web Server (Mỗi Request)', 'CI/CD (Lúc Build)', 'CDN Edge + Server (Theo TTL / Webhook)'],
            ['**TTFB** (Byte đầu tiên)', 'Rất nhanh (~30 ms)', 'Trung bình (120–400 ms)', '**Siêu nhanh** (~20–40 ms)', '**Siêu nhanh** (~25–50 ms)'],
            ['**FCP / LCP** (Thấy nội dung)', 'Chậm (đợi JS → API → vẽ)', '**Nhanh** (có HTML ngay)', '**Nhanh nhất**', '**Nhanh nhất**'],
            ['**SEO & Share link Zalo/FB**', 'Kém (bot xã hội không chạy JS)', '**Xuất sắc**', '**Xuất sắc**', '**Xuất sắc**'],
            ['**Cá nhân hóa theo User**', 'Rất tốt', '**Rất tốt**', 'Kém (phải fetch thêm CSR)', 'Trung bình (chung cho mọi user)'],
            ['**Khả năng chịu bão Traffic**', 'Rất cao (host file tĩnh)', 'Thấp nếu không có Cache', '**Vô đối** (CDN gánh 100%)', '**Rất cao** (CDN gánh 99%)'],
            ['**Chi phí vận hành Server**', 'Rất rẻ (S3 / CDN)', '**Đắt nhất** (tốn CPU Node.js)', 'Gần như 0 đồng', 'Thấp (chỉ render định kỳ)'],
          ],
        },
      },
      {
        heading: '2. Dòng thời gian mạng: `TTFB`, `FCP`, `LCP`, `Hydration` và nút thắt của SSR cổ điển',
        paragraphs: [
          'Rất nhiều lập trình viên nhầm lẫn giữa **TTFB (Time to First Byte)** và **FCP (First Contentful Paint)**. Ở CSR, `TTFB` cực nhỏ (30 ms) vì Server chỉ xả ngay file `index.html` dài 400 byte, nhưng người dùng phải chờ thêm 2 giây tải `bundle.js` + gọi API thì `FCP` mới xảy ra. Ngược lại, ở SSR, `TTFB` chậm hơn một chút (vì Server bận query DB và sinh HTML), nhưng ngay khi gói HTML tới nơi là trình duyệt vẽ được ngay nên `FCP/LCP` sớm hơn CSR rất nhiều!',
          'Tuy nhiên, SSR truyền thống gặp một nút thắt lớn: **nếu trên trang có 1 API phụ bị chậm 1.5 giây** (ví dụ API gợi ý sản phẩm từ hệ thống AI), toàn bộ luồng SSR bị tắc lại chờ nó xong mới gửi được byte HTML đầu tiên. **Streaming SSR** (sử dụng HTTP Chunked Transfer Encoding kết hợp `<Suspense>`) phá vỡ nút thắt này bằng cách gửi trước phần khung + nội dung chính, rồi đẩy tiếp phần chậm hơn ngay trên cùng một kết nối TCP:',
        ],
        code: {
          language: 'text',
          caption: 'So sánh dòng thời gian (Timeline) giữa CSR, SSR cổ điển và Streaming SSR',
          content: `CSR:           [TTFB 30ms] -> [Tai & chay JS 900ms.....] -> [Fetch API 500ms] -> [FCP/LCP & Tuong tac: 1.5s]

SSR co dien:   [Server doi DB + API cham 1.2s..........] -> [TTFB + FCP: 1.25s] -> [Tai JS -> Hydration: 1.7s]

Streaming SSR: [TTFB + Khung & Anh chinh = FCP: 180ms!] -> [Stream goi y 1.2s] + [Selective Hydration tung phan]`,
        },
      },
      {
        heading: '3. Hiểu đúng bản chất `Hydration`, `Uncanny Valley` và cách tránh lỗi `Hydration Mismatch`',
        paragraphs: [
          'Tại sao SSR xong trình duyệt vẫn phải tải JavaScript? Bởi HTML chỉ là văn bản đánh dấu tĩnh — nó không chứa các hàm xử lý sự kiện (`onClick`, `onChange`) hay trạng thái động (`useState`). Khi trình duyệt nhận HTML từ Server, nó vẽ lên màn hình trước cho khách đọc, sau đó tải gói JS xuống và chạy quy trình **Hydration**: framework duyệt lại cây component ảo trong bộ nhớ, khớp từng thẻ với cây DOM có sẵn (không vẽ lại từ đầu) rồi gắn event listener vào đúng các nút bấm.',
          'Nếu mã nguồn sinh ra một giá trị **khác nhau giữa Server và Client ở lần render đầu tiên** (ví dụ định dạng ngày giờ theo múi giờ máy, gọi `Math.random()`, hoặc đọc `localStorage` trực tiếp trong thân component), kết quả HTML của Server và Client lệch nhau — React/Vue sẽ báo lỗi đỏ **`Hydration failed`**, vứt bỏ toàn bộ cây DOM SSR và buộc vẽ lại bằng CSR làm giật tung màn hình!',
        ],
        code: {
          language: 'tsx',
          caption: 'Lỗi Hydration Mismatch kinh điển & cách sửa chuẩn xác với useEffect',
          content: `// SAI: Server chay mui gio UTC, trinh duyet khach chay GMT+7 -> Lech HTML -> Hydration Error!
export function BadClock() {
  return <span>{new Date().toLocaleTimeString()}</span>;
}

// DUNG: Lan render dau tien tren Server & Client giong nhau 100%, cap nhat mui gio sau khi mount
export function SafeClock() {
  const [timeText, setTimeText] = useState<string>('--:--');

  useEffect(() => {
    setTimeText(new Date().toLocaleTimeString('vi-VN'));
  }, []);

  return <span suppressHydrationWarning>{timeText}</span>;
}`,
        },
      },
      {
        heading: '4. Kiến trúc hiện đại: `React Server Components (RSC)` & `Islands Architecture`',
        paragraphs: [
          'Một nghịch lý của SSR truyền thống là **gửi dữ liệu 2 lần (Double Data Payload)**: Server đã render sẵn 50 KB HTML bài viết (ví dụ dùng thư viện `marked` + `highlight.js` nặng 120 KB), nhưng sau đó trình duyệt vẫn phải tải toàn bộ 120 KB JS thư viện đó xuống chỉ để chạy Hydration cho một bài viết tĩnh không hề có tương tác nào!',
          'Hai hướng kiến trúc thế hệ mới đã giải quyết triệt để vấn đề "phình JS Hydration" này:',
        ],
        bullets: [
          '**React Server Components (RSC — Next.js App Router)**: Component mặc định chạy **độc quyền trên Server**, gọi thẳng DB, dùng thư viện nặng tùy thích và **gửi 0 byte JavaScript** của component đó xuống trình duyệt. Chỉ những nút bấm có tương tác (`"use client"`) mới cần gửi JS để Hydrate!',
          '**Islands Architecture (Astro, Fresh)**: Toàn bộ trang mặc định xuất ra HTML/CSS tĩnh 100% không có JS; chỉ những "hòn đảo tương tác" nhỏ (như thanh tìm kiếm, giỏ hàng, slide ảnh) mới được nạp JS riêng biệt khi người dùng cuộn tới (`client:visible`).',
        ],
      },
      {
        heading: '5. Quy tắc Vàng thiết kế Hybrid Rendering cho dự án thực tế',
        paragraphs: [
          'Một kỹ sư Senior không bao giờ tranh cãi cực đoan kiểu *"Dự án này 100% CSR"* hay *"Dự án này 100% SSR"*. Trong thực tế, ngay trên **cùng một trang chi tiết sản phẩm**, ta thường tách thành 2 lớp rõ rệt: lớp **khung công khai chung cho mọi khách hàng** (tên sản phẩm, ảnh, giá niêm yết, mô tả, thẻ SEO `og:*`) được render bằng **ISR / SSG + CDN Cache** để phục vụ 10 triệu người ở tốc độ 30 ms; còn lớp **dữ liệu cá nhân hóa riêng từng tài khoản** (avatar góc phải, số món trong giỏ hàng, voucher riêng) được nạp bằng **CSR nhẹ sau khi trang hiện ra**.',
          'Cách tách "Public Shell (SSG/ISR)" và "Personal Island (CSR)" này đảm bảo bạn đạt cả 3 mục tiêu tưởng chừng đối nghịch: tốc độ CDN siêu nhanh, SEO/Share link hoàn hảo, và tuyệt đối không bao giờ xảy ra thảm họa lộ cache tài khoản khách A sang màn hình khách B!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Sập Server Node.js lúc 0h00 Flash Sale vì SSR động không có lớp CDN Cache',
        scenario: 'Trang chủ và trang Flash Sale dùng SSR động hoàn toàn (mỗi request chạy `renderToString` + query DB) đón 150.000 người truy cập đồng thời lúc 0h00 ngày 11/11.',
        impact: 'Hàm render SSR trên Node.js rất nặng CPU đơn luồng (~15–30 ms CPU/request). Event Loop lập tức quá tải 100%, TTFB tăng vọt lên 15 giây, kết nối xếp hàng tràn bộ nhớ rồi đồng loạt sập `502 Bad Gateway`!',
        mitigation: 'Đặt CDN Cache / ISR phía trước bằng header `Cache-Control: public, s-maxage=30, stale-while-revalidate=60` cho các trang nội dung chung để CDN hấp thụ 99.9% lưu lượng; bật Request Collapsing để tránh 10.000 request cùng đâm xuống origin khi cache hết hạn.',
      },
      {
        title: 'Rò rỉ dữ liệu giữa 2 người dùng (Cross-Request Data Leak) do biến toàn cục trong SSR!',
        scenario: 'Lập trình viên quen viết SPA tạo một Redux/Zustand store hoặc biến `let currentUser = null` ở cấp module toàn cục rồi dùng chung khi render SSR trên server Node.js.',
        impact: 'Trên trình duyệt (CSR), mỗi khách có 1 máy riêng nên biến toàn cục không sao. Nhưng trên Server SSR, **hàng nghìn khách dùng chung 1 tiến trình Node.js**: khi request của khách A đang `await` DB, request của khách B ghi đè `currentUser = B`, khiến HTML trả về cho khách A chứa tên, số điện thoại và đơn hàng của khách B — sự cố bảo mật cực nghiêm trọng!',
        mitigation: 'TUYỆT ĐỐI không lưu trạng thái người dùng (state, store, token) trong biến module toàn cục ở code SSR. Phải khởi tạo một instance store mới cho từng request độc lập.',
      },
      {
        title: 'Bẫy Cache nhầm HTML chứa dữ liệu cá nhân lên CDN công khai',
        scenario: 'Trang sản phẩm SSR render sẵn luôn tên *"Xin chào Nguyễn Văn A"* vào HTML, đồng thời kỹ sư cấu hình nhầm `Cache-Control: public, s-maxage=300` trên Cloudflare CDN.',
        impact: 'Khách hàng A mở trang đầu tiên, Cloudflare lưu nguyên bản HTML có tên và giỏ hàng của A vào cache rồi phát bản đó cho 50.000 người tiếp theo!',
        mitigation: 'Mọi trang gắn `Cache-Control: public, s-maxage=...` TUYỆT ĐỐI không được đọc Cookie đăng nhập hay nhúng dữ liệu riêng tư trong HTML SSR — phần cá nhân hóa phải tách ra gọi bằng CSR (hoặc dùng `Cache-Control: private, no-store` nếu bắt buộc render SSR có dữ liệu riêng).',
      },
      {
        title: 'Lỗi "Hydration Mismatch" làm nháy giao diện và vô hiệu hóa lợi ích hiệu năng SSR',
        scenario: 'Component đọc trực tiếp `window.innerWidth`, `localStorage.getItem("theme")` hoặc `new Date().toLocaleTimeString()` ngay trong thân hàm render.',
        impact: 'HTML trên Server khác với HTML tính lại trên Client khi Hydrate → React văng lỗi đỏ `Hydration failed`, phá bỏ DOM sẵn có và vẽ lại toàn bộ bằng CSR, gây giật khung hình (CLS xấu) và tăng tải CPU điện thoại.',
        mitigation: 'Giữ lần render đầu tiên 100% đồng nhất (deterministic) giữa Server và Client; đưa mọi logic phụ thuộc trình duyệt vào `useEffect` (sau khi mount).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Chọn chiến lược Render cho trang Admin nội bộ (CRM / ERP)',
        junior: 'Thấy Next.js SSR đang nổi nên chuyển toàn bộ trang Quản trị nội bộ (bắt buộc đăng nhập, 0 nhu cầu SEO) sang SSR — phải nuôi thêm cụm server Node.js, gánh thêm lỗi Hydration và phức tạp hóa triển khai.',
        senior: 'Chọn theo mục tiêu sản phẩm: trang sau màn hình đăng nhập không cần SEO hay share link công khai nên ưu tiên **CSR thuần** host trên S3/Cloudflare Pages siêu rẻ, đơn giản, không có rủi ro rò rỉ state giữa các request trên Server.',
      },
      {
        topic: 'Xử lý ảnh thumbnail đẹp khi gửi link sản phẩm qua Zalo / Facebook',
        junior: 'Vẫn giữ SPA CSR rồi dùng `document.title = ...` và chèn thẻ `<meta property="og:image">` bằng JavaScript sau khi `fetch` API xong — kết quả gửi link lên Zalo vẫn trống trơn!',
        senior: 'Biết rõ crawler của Zalo, Facebook, Telegram, X chỉ đọc phản hồi HTML thô ban đầu mà không chạy JS. Luôn cấp thẻ `<meta og:*>` từ **SSR, SSG hoặc ISR** (hoặc Edge Worker bơm thẻ meta động).',
      },
      {
        topic: 'Tối ưu tốc độ trang SSR có 1 widget dữ liệu chậm (ví dụ Gợi ý AI mất 1.5 giây)',
        junior: 'Dùng `await Promise.all([getProduct(), getSlowAIRecommendations()])` ở đầu hàm SSR — khiến toàn bộ trang sản phẩm bị kéo TTFB chậm theo lên 1.6 giây!',
        senior: 'Ưu tiên đường dẫn quan trọng (Critical Path): chỉ `await` dữ liệu cốt lõi (tên, giá, ảnh chính) để trả HTML trong 150 ms; bọc phần Gợi ý AI trong **Streaming `<Suspense>`** hoặc tải chậm bằng CSR khi khách cuộn xuống.',
      },
      {
        topic: 'Build website tin tức có 300.000 bài viết cũ bằng SSG',
        junior: 'Cố gắng SSG build lại toàn bộ 300.000 file HTML mỗi khi phóng viên đăng 1 bài mới — quy trình CI/CD chạy mất 45 phút, tin nóng thành tin nguội!',
        senior: 'Chỉ build sẵn top ~1.000 trang nóng nhất lúc build, còn lại dùng **ISR (On-Demand Revalidation)** — khi phóng viên bấm Xuất bản hoặc Sửa bài, CMS gọi Webhook tái tạo đúng duy nhất 1 URL bài viết đó trong chưa đầy 1 giây.',
      },
    ],
    myths: [
      {
        myth: 'Googlebot bây giờ chạy được JavaScript rồi nên làm CSR thuần có kết quả SEO giống hệt SSR/SSG.',
        truth:
          'Googlebot đúng là có khả năng render JS, nhưng chạy theo quy trình **2 đợt (Two-wave indexing)** với ngân sách crawl (crawl budget) giới hạn — trang CSR bị index chậm hơn, dễ rớt điểm Core Web Vitals (LCP chậm do chuỗi tải JS → API), và đặc biệt các bot mạng xã hội (**Zalo, Facebook, Telegram, LinkedIn**) cùng nhiều trình thu thập AI gần như KHÔNG chạy JS để lấy nội dung và ảnh preview!',
      },
      {
        myth: 'Cứ bật SSR là website mặc định nhanh hơn CSR ở mọi tương tác.',
        truth:
          'SSR giúp **lần mở trang đầu tiên (FCP/LCP)** hiện nội dung sớm hơn, nhưng `TTFB` thường cao hơn và nếu Server quá tải CPU thì SSR chậm hơn cả CSR! Hơn nữa, nếu gói JS Hydration quá nặng thì trang hiện lên nhưng bấm không ăn (INP xấu). Thú vị hơn: sau khi Hydrate xong, khi bạn bấm chuyển trang nội bộ trong Next.js/Nuxt thì thực chất nó lại chuyển mượt theo kiểu **CSR**!',
      },
      {
        myth: 'Trang dùng SSG (Static Site Generation) là trang "tĩnh chết", không thể có nút bấm tương tác hay giỏ hàng.',
        truth:
          'Sai hoàn toàn! "Tĩnh" trong SSG chỉ có nghĩa là **file HTML ban đầu được tạo sẵn ở thời điểm Build**. Sau khi trình duyệt tải file HTML đó từ CDN trong 25 ms, JavaScript vẫn chạy Hydration bình thường và bạn có thể gắn đầy đủ giỏ hàng, tìm kiếm tức thì, đăng nhập hay gọi API động hoàn toàn mượt mà!',
      },
      {
        myth: 'Đã dùng SSR thì không cần quan tâm đến kích thước gói JavaScript (JS Bundle Size) nữa.',
        truth:
          'Ngược lại mới đúng! Trong SSR cổ điển, trình duyệt vẫn phải tải, parse và thực thi toàn bộ JS Bundle để **Hydrate** trang web. Bundle càng phình to thì khoảng thời gian "nhìn thấy nhưng bấm chưa ăn" (Uncanny Valley) càng dài và điểm INP càng tệ — đó là lý do ngành web sinh ra Code Splitting, Islands và React Server Components.',
      },
    ],
    references: [
      { label: 'web.dev — Rendering on the Web (CSR, SSR, SSG, Hydration)', url: 'https://web.dev/articles/rendering-on-the-web' },
      { label: 'Next.js Docs — Rendering Strategies & Server Components', url: 'https://nextjs.org/docs/app/building-your-application/rendering' },
      { label: 'Patterns.dev — Rendering Patterns (Streaming SSR, ISR, Islands)', url: 'https://www.patterns.dev/react/rendering-patterns' },
      { label: 'MDN — Core Web Vitals & Performance Metrics (TTFB, FCP, LCP, INP)', url: 'https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work' },
    ],
  },
  realWorld: [
    {
      app: 'VNExpress / Dân Trí & Tiki / Shopee',
      tag: 'Hybrid Rendering + CDN Cache',
      title: 'Tại sao mở bài báo hay trang sản phẩm hiện ngay trong 200 ms, còn giỏ hàng & tên tài khoản góc phải lại hiện sau 1 nhịp?',
      story:
        'Trên một sàn TMĐT hay trang báo lớn ở Việt Nam, phần **nội dung công khai** (tiêu đề bài báo, ảnh sản phẩm, giá niêm yết, thẻ SEO `og:image`) được sinh sẵn bằng **SSR kết hợp CDN Cache / ISR** để hàng triệu người đọc và Zalo/Google Bot nhận HTML hoàn chỉnh chỉ trong ~50–200 ms mà không đánh sập Server gốc. Riêng các thành phần **cá nhân hóa theo từng người dùng** (tên tài khoản góc trên, số sản phẩm trong giỏ hàng, mã giảm giá cá nhân) được tách ra tải bằng **CSR** sau khi khung trang hiện lên, vừa bảo vệ tuyệt đối lớp cache chung trên CDN vừa giữ trải nghiệm tức thì.',
      takeaway: 'Tách rõ phần Công khai (SSR/ISR + CDN Cache) và phần Cá nhân hóa (CSR) là bí quyết vàng để vừa nhanh, vừa chuẩn SEO, vừa không bao giờ rò rỉ cache giữa các khách hàng.',
    },
    {
      app: 'Vercel / Cloudflare Docs & Astro Blogs',
      tag: 'SSG + On-Demand ISR',
      title: 'Phục vụ hàng chục triệu lượt đọc tài liệu kỹ thuật mỗi tháng với chi phí Server gần bằng 0',
      story:
        'Các hệ thống tài liệu kỹ thuật lớn như MDN, Next.js Docs hay trang chủ các sản phẩm SaaS gần như không thay đổi theo từng giây. Bằng cách dùng **SSG** biên dịch sẵn hàng nghìn trang Markdown thành HTML/CSS tĩnh đẩy lên hơn 300 điểm **CDN Edge** toàn cầu, người dùng tại Hà Nội hay TP.HCM nhận toàn bộ trang web với `TTFB` chỉ ~20–35 ms. Khi kỹ sư sửa một đoạn tài liệu trên GitHub, hệ thống chỉ cần **On-Demand Revalidate** đúng trang vừa sửa thay vì build lại toàn bộ kho tài liệu.',
      takeaway: 'Đừng đốt tiền chạy Server SSR động cho những trang nội dung mà 10.000 người xem đều thấy giống hệt nhau!',
    },
    {
      app: 'Figma / Linear / Jira & Hệ thống ERP nội bộ',
      tag: 'CSR (SPA) đúng chỗ',
      title: 'Tại sao các ứng dụng làm việc chuyên sâu sau đăng nhập vẫn chọn CSR làm chủ đạo?',
      story:
        'Khi người dùng đã đăng nhập vào trang bảng công việc Linear, phần mềm kế toán MISA hay bảng điều khiển quản trị nội bộ, họ ở lại trong tab đó suốt 4–8 tiếng liên tục với hàng nghìn thao tác kéo thả, lọc dữ liệu phức tạp. Những màn hình này **hoàn toàn không cần Google SEO hay chia sẻ link công khai**. Chọn **CSR** (tải vỏ ứng dụng tĩnh từ CDN + gọi API JSON tốc độ cao) giúp loại bỏ hoàn toàn chi phí CPU render trên server, không bao giờ gặp lỗi Hydration Mismatch và cho phản hồi thao tác mượt như phần mềm cài máy.',
      takeaway: 'CSR không hề lỗi thời — nó là lựa chọn số 1 cho ứng dụng giàu tương tác nằm sau cổng đăng nhập!',
    },
  ],
  lab: {
    summary: 'Kết hợp trải nghiệm **bộ mô phỏng Chiến lược Render (`CSR / SSR / SSG`)** ngay trong bài học với 4 bài thực hành thực tế bằng `curl.exe` trên Windows PowerShell và Chrome DevTools để tự tay kiểm chứng một website bất kỳ đang dùng CSR hay SSR/SSG chỉ trong 5 giây!',
    tools: ['Chrome Browser (View Page Source & DevTools)', 'PowerShell trên Windows 10/11 (`curl.exe`)'],
    steps: [
      {
        title: 'Phân biệt nhanh CSR vs SSR/SSG bằng `curl.exe` trên Windows PowerShell',
        instruction: 'Vì `curl.exe` KHÔNG BAO GIỜ chạy JavaScript, kết quả nó tải về chính là thứ mà Bot Zalo/Facebook nhìn thấy! Mở Windows PowerShell và tải 20 dòng HTML đầu tiên của một trang báo SSR/ISR như `vnexpress.net` để kiểm tra thẻ tiêu đề và thẻ Open Graph `og:title`.',
        command: `curl.exe -sL https://vnexpress.net | Select-String -Pattern "<title>|og:title|og:image" | Select-Object -First 5`,
        expectedOutput: '<title>VnExpress - Bao tieng Viet nhieu nguoi xem nhat</title>\n<meta property="og:title" content="VnExpress - Bao tieng Viet nhieu nguoi xem nhat"/>\n<meta property="og:image" content="https://s1.vnecdn.net/vnexpress/restruct/i/v950/logo_default.jpg"/>',
        tip: 'Trên Windows PowerShell luôn gõ `curl.exe` (có đuôi `.exe`) để tránh gọi nhầm alias `Invoke-WebRequest` của PowerShell.',
      },
      {
        title: 'Đo trực tiếp chỉ số `TTFB` và tốc độ phản hồi Header Cache bằng `curl.exe`',
        instruction: 'Chạy lệnh `curl.exe` với cờ `-w` (write-out) để đo chính xác `time_starttransfer` (chính là chỉ số **TTFB**) của một trang web phát qua CDN/SSR.',
        command: `curl.exe -s -o NUL -w "HTTP: %{http_code} | TTFB: %{time_starttransfer}s | Total: %{time_total}s\\n" https://vnexpress.net`,
        expectedOutput: 'HTTP: 200 | TTFB: 0.082s | Total: 0.145s',
      },
      {
        title: 'Soi HTML gốc bằng `Ctrl + U` (View Page Source) thay vì Inspect Elements',
        instruction: 'Mở 2 trang trên Chrome: (1) một trang tin tức hoặc sản phẩm (`vnexpress.net`) và (2) một ứng dụng SPA CSR thuần (ví dụ ứng dụng học tập này hoặc một React Vite dashboard). Ở cả 2 trang, bấm **`Ctrl + U`** để xem HTML thô Server trả về (KHÔNG dùng `Inspect Elements` vì Inspect hiển thị DOM sau khi JS đã chạy xong!).',
        expectedOutput: 'Trang SSR/SSG hien thi day du tieu de, noi dung bai viet va the meta og:* ngay trong ma nguon HTML goc. Trang CSR chi hien vai chuc dong voi khung <div id="root"></div> va the <script type="module" src="/assets/index.js"></script>.',
      },
      {
        title: 'Thử nghiệm "Tắt JavaScript" trong Chrome DevTools để thấy sự khác biệt sống còn',
        instruction: 'Mở Chrome DevTools (`F12`) → bấm `Ctrl + Shift + P` mở Command Menu → gõ `Disable JavaScript` rồi nhấn Enter → bấm `F5` tải lại cả 2 trang trên. Đừng quên bật lại `Enable JavaScript` sau khi thử xong!',
        expectedOutput: 'Trang SSR/SSG van hien thi day du chu va anh de doc binh thuong (chi cac nut tuong tac JS la tam ngung). Trang CSR thuan bien thanh man hinh trang tron (hoac hien thong bao yeu cau bat JavaScript)!',
      },
      {
        title: 'Đo nhanh chỉ số `TTFB` và `FCP` thực tế của trang hiện tại bằng Performance API',
        instruction: 'Mở tab **Console** trong Chrome DevTools trên bất kỳ trang web nào và chạy đoạn JS sau để đọc chỉ số `TTFB` và `FCP` thật mà trình duyệt vừa đo được.',
        command: `const nav = performance.getEntriesByType('navigation')[0]; const fcp = performance.getEntriesByName('first-contentful-paint')[0]; console.log('TTFB ms:', Math.round(nav.responseStart - nav.requestStart), '| FCP ms:', fcp ? Math.round(fcp.startTime) : 'N/A');`,
        expectedOutput: 'TTFB ms: 64 | FCP ms: 310',
      },
    ],
    reflectionQuestions: [
      'Tại sao công cụ **Inspect Elements** (`F12 → Elements`) KHÔNG thể phân biệt được một trang web là CSR hay SSR, mà ta bắt buộc phải dùng **View Page Source** (`Ctrl + U`) hoặc `curl.exe`?',
      'Nếu bạn dùng **bộ mô phỏng Chiến lược Render (`CSR / SSR / SSG`)** ở trên và tăng độ trễ API/Database lên 1.000 ms, chiến lược nào bị chậm TTFB nặng nhất và chiến lược nào gần như không bị ảnh hưởng?',
      'Vì sao trang SSR cho điểm `FCP` rất nhanh (200 ms) nhưng nếu gói JS Hydration quá nặng thì trải nghiệm thực tế của khách vẫn bị đánh giá là "lag / đơ"?',
      'Khi thiết kế một trang chi tiết sản phẩm có 2 triệu mặt hàng cần SEO tốt, tại sao **ISR** thường được chọn thay vì **SSG thuần** hay **SSR không cache**?',
    ],
  },
  quiz: [
    {
      id: 'm3-06-q1',
      kind: 'single',
      prompt: 'Điểm khác biệt cốt lõi nhất giữa **SSR (Server-Side Rendering)** và **SSG (Static Site Generation)** là gì?',
      options: [
        'SSR dùng framework React/Next.js, còn SSG chỉ viết bằng HTML/CSS thuần',
        'SSR sinh HTML động ở mỗi request trên Server; SSG sinh sẵn HTML một lần lúc Build rồi phát qua CDN',
        'SSG chỉ phục vụ trang tĩnh cố định không thể chạy JavaScript, còn SSR hỗ trợ đầy đủ nút bấm và gọi API',
        'SSR cho `TTFB` luôn thấp hơn SSG nhờ bỏ qua lớp CDN Edge và kết nối trực tiếp tới Database trung tâm',
      ],
      correctIndex: 1,
      explanation: 'Cả SSR và SSG đều gửi HTML đầy đủ về trình duyệt (tốt cho SEO & FCP), nhưng khác nhau căn bản ở **thời điểm tạo HTML**: lúc có request trên server (SSR) so với dựng sẵn từ lúc Build đẩy lên CDN (SSG).',
    },
    {
      id: 'm3-06-q2',
      kind: 'single',
      prompt: 'Quá trình **Hydration** trên trình duyệt sau khi nhận HTML từ SSR/SSG làm nhiệm vụ gì?',
      options: [
        'Nén ảnh sang WebP và tải trước liên kết để cải thiện chỉ số LCP',
        'Gắn state và bộ lắng nghe sự kiện JS vào cây DOM tĩnh đã có sẵn để trang tương tác được',
        'Xóa sạch cây HTML tĩnh do server trả về rồi gọi lại toàn bộ API dữ liệu để dựng lại giao diện từ đầu',
        'Đồng bộ hóa múi giờ hệ thống và xóa bỏ khác biệt giữa `localStorage` với dữ liệu HTML từ máy chủ',
      ],
      correctIndex: 1,
      explanation: 'Hydration "đánh thức" khung HTML tĩnh bằng cách tái sử dụng cây DOM đã có và gắn state + event listener của framework vào đúng các phần tử.',
    },
    {
      id: 'm3-06-q3',
      kind: 'incident',
      context: 'Công ty bạn vừa ra mắt sàn rao vặt bất động sản làm bằng React SPA (CSR thuần). Đội Marketing báo khẩn vì mỗi khi dán link tin đăng nhà đất lên nhóm Zalo và Facebook thì chỉ hiện ảnh logo mặc định màu xám (không thấy ảnh ngôi nhà và giá bán), còn lượt tìm kiếm từ Google sau 2 tuần vẫn bằng 0.',
      prompt: 'Nguyên nhân gốc rễ và giải pháp kiến trúc phù hợp nhất cho trang chi tiết tin đăng là gì?',
      options: [
        'Do ảnh tin đăng nặng trên 1 MB khiến crawler Zalo hết thời gian chờ → nén ảnh sang WebP và bật HTTP/3 là khắc phục được',
        'Vì CSR trả HTML rỗng nên crawler không thấy thẻ `<meta og:*>` → chuyển trang tin đăng sang SSR hoặc ISR',
        'Do Backend thiếu header `Access-Control-Allow-Origin` cho Zalo/Google Bot nên các crawler không gọi được API lấy tiêu đề',
        'Do chưa đăng ký Service Worker lưu ảnh đại diện vào `Cache Storage`',
      ],
      correctIndex: 1,
      explanation: 'Crawler mạng xã hội (Zalo, Facebook, Telegram, X) chỉ đọc HTML thô ở phản hồi HTTP đầu tiên mà không thực thi JavaScript. Dùng SSR hoặc ISR trả sẵn HTML cùng thẻ Open Graph giải quyết triệt để cả chia sẻ link lẫn SEO.',
    },
    {
      id: 'm3-06-q4',
      kind: 'incident',
      context: 'Đội Frontend vừa chuyển trang Chi tiết Sản phẩm sang SSR (Next.js) và cấu hình `Cache-Control: public, s-maxage=300` trên Cloudflare CDN để gánh bão Flash Sale. 5 phút sau, tổng đài nổ máy vì hàng trăm khách hàng vào xem sản phẩm bỗng thấy góc trên màn hình hiện tên *"Xin chào Trần Văn B"* và giỏ hàng của người lạ!',
      prompt: 'Sai lầm kiến trúc nghiêm trọng nào vừa xảy ra và cách khắc phục triệt để là gì?',
      options: [
        'Do lỗ hổng XSS trên Cloudflare CDN cho phép ghi đè cookie phiên giữa các khách hàng cùng nhà mạng → cần tắt hẳn CDN',
        'Do nhúng dữ liệu cá nhân vào HTML cache chung → giữ HTML SSR công khai và tải phần cá nhân bằng CSR',
        'Do lỗi Hydration Mismatch giữa Node.js và `localStorage` trình duyệt',
        'Do thiếu header `Vary: Accept-Encoding` trên Cloudflare khiến CDN trả nhầm bản nén Brotli của người này cho người kia',
      ],
      correctIndex: 1,
      explanation: 'Không bao giờ được bật CDN Public Cache cho một phản hồi HTML SSR có chứa dữ liệu riêng tư của người dùng! Giải pháp chuẩn là giữ HTML SSR/ISR 100% công khai dùng chung, còn thông tin tài khoản/giỏ hàng fetch riêng ở phía Client (CSR).',
    },
    {
      id: 'm3-06-q5',
      kind: 'single',
      prompt: 'Vì sao một hệ thống Quản trị doanh nghiệp nội bộ (Admin ERP / CRM bắt buộc đăng nhập) thường chọn **CSR** thay vì **SSR**?',
      options: [
        'Vì ứng dụng CSR không bao giờ bị lỗ hổng XSS và tự động ẩn toàn bộ mã nguồn nghiệp vụ khỏi trình duyệt',
        'Vì không cần SEO công khai, giảm tải CPU render trên server, deploy tĩnh rẻ và tránh lỗi Hydration',
        'Vì các framework SSR không hỗ trợ xác thực bằng Cookie `HttpOnly`',
        'Vì trình duyệt bị chặn gọi API bất đồng bộ bằng `fetch` sau khi trang đã hoàn tất quá trình Hydration của SSR',
      ],
      correctIndex: 1,
      explanation: 'Khi ứng dụng nằm sau màn hình đăng nhập, không cần SEO và giàu tương tác dài hơi trong 1 phiên, CSR đơn giản hóa hạ tầng và tiết kiệm tối đa chi phí máy chủ.',
    },
    {
      id: 'm3-06-q6',
      kind: 'single',
      prompt: 'Ưu điểm lớn nhất của **Streaming SSR** (với React `<Suspense>`) so với SSR truyền thống là gì?',
      options: [
        'Cho phép trang web hoạt động hoàn toàn ngoại tuyến mà không cần đăng ký thêm Service Worker hay `Cache Storage`',
        'Xả sớm khung trang và phần chính về trình duyệt thay vì chờ API chậm nhất xong mới gửi byte đầu tiên',
        'Loại bỏ hoàn toàn pha Hydration JavaScript ở trình duyệt nên ứng dụng đạt 0 KB JS bundle cho mọi trang',
        'Biến toàn bộ trang động thành file HTML tĩnh lưu vĩnh viễn trên CDN Edge mà không cần máy chủ Node.js',
      ],
      correctIndex: 1,
      explanation: 'Streaming SSR phá vỡ điểm nghẽn "all-or-nothing" của SSR cổ điển bằng cách gửi từng mảnh HTML qua cùng 1 luồng HTTP ngay khi dữ liệu từng phần sẵn sàng.',
    },
  ],
  interview: [
    {
      question: 'Giải thích **React Server Components (RSC)** khác gì với **SSR truyền thống**?',
      answer:
        'Trong **SSR truyền thống**, Server chạy component để sinh chuỗi HTML gửi xuống trình duyệt cho FCP nhanh, NHƯNG sau đó trình duyệt vẫn phải tải toàn bộ mã JavaScript (cùng các thư viện như `moment`, `marked`, `highlight.js`) của các component đó xuống để chạy **Hydration** — làm phình JS bundle và tăng thời gian đơ nút bấm. **React Server Components** chạy độc quyền trên Server, truy cập thẳng DB/File System và **không gửi 1 byte JavaScript nào của component đó xuống trình duyệt**, giúp giảm mạnh kích thước bundle JS và rút ngắn tối đa pha Hydration.',
    },
    {
      question: 'Nếu một trang báo điện tử có 500.000 bài viết cũ và mỗi ngày đăng 300 bài mới, tại sao không nên dùng SSG build lại toàn bộ 500.000 trang mỗi khi phóng viên sửa 1 lỗi chính tả?',
      answer:
        'Vì thời gian build 500.000 trang tĩnh có thể kéo dài từ vài chục phút tới hàng giờ, làm tê liệt khả năng đưa tin nóng và đốt tài nguyên CI/CD khủng khiếp. Giải pháp chuẩn là dùng **ISR (Incremental Static Regeneration)** kết hợp **On-Demand Revalidation**: chỉ build sẵn trang chủ và top chuyên mục nóng lúc deploy, còn các bài chi tiết được sinh tĩnh khi có lượt xem đầu tiên rồi cache trên CDN; mỗi khi phóng viên bấm Lưu sửa lỗi chính tả, CMS bắn một Webhook gọi API revalidate đúng duy nhất 1 URL bài viết đó trong chưa đầy 1 giây.',
    },
    {
      question: 'Giải thích sự khác nhau giữa lỗi **Hydration Mismatch** và hiện tượng **Hydration Blocking (Uncanny Valley)** — cách phòng tránh từng lỗi?',
      answer:
        '**Hydration Mismatch** là lỗi sai lệch cấu trúc/nội dung HTML giữa lần render trên Server và lần Hydrate trên trình duyệt (thường do dùng `Date.now()`, múi giờ cục bộ, `Math.random()` hay đọc `localStorage` trực tiếp trong render), khiến framework phải hủy DOM SSR vẽ lại từ đầu. Cách tránh: giữ render đầu tiên 100% đồng nhất, đẩy logic riêng của trình duyệt vào `useEffect`. Còn **Hydration Blocking (Uncanny Valley)** là vấn đề hiệu năng: HTML đã hiện rõ nhưng Main Thread bị khóa cứng 1–2 giây để chạy gói JS Hydration quá lớn khiến khách bấm nút chưa ăn (INP xấu). Cách khắc phục: Code Splitting, Streaming `<Suspense>` (Selective Hydration), React Server Components hoặc Islands Architecture.',
    },
  ],
  deliverable: {
    title: 'Đề xuất kiến trúc Hybrid Rendering cho 4 phân hệ của nền tảng Học trực tuyến (EdTech)',
    brief: `Bạn được giao thiết kế kiến trúc Rendering cho nền tảng EdTech quy mô lớn gồm 4 phân hệ sau:
1) Trang giới thiệu khóa học & Blog kiến thức (\`/courses/network-101\`, \`/blog/*\`) — 10.000 trang, nội dung ít thay đổi, cần top 1 Google và chia sẻ link Zalo/Facebook hiện ảnh bìa đẹp.
2) Trang tìm kiếm & lọc khóa học (\`/search?q=docker&price=free&level=beginner\`) — hàng trăm nghìn tổ hợp bộ lọc, giá khuyến mãi thay đổi theo giờ.
3) Phòng học trực tuyến có trình soạn thảo code & video tương tác (\`/learn/lesson-5\`) — bắt buộc đăng nhập, tương tác trạng thái dày đặc.
4) Bảng điều khiển quản trị doanh thu giảng viên (\`/studio/analytics\`) — nội bộ, dữ liệu tài chính nhạy cảm, yêu cầu đăng nhập.

Hãy chọn mô hình (**SSG / ISR / SSR / Streaming SSR / CSR**) cho từng phân hệ, giải thích rõ sự đánh đổi về TTFB, FCP, SEO, chi phí Server và trình bày cách xử lý nút "Mua ngay / Vào học" (dữ liệu cá nhân) trên trang khóa học được cache công khai.`,
    rubric: [
      '30% Chọn mô hình tối ưu cho cả 4 phân hệ (SSG/ISR cho Khóa học & Blog, SSR/Streaming SSR cho Tìm kiếm, CSR cho Phòng học & Studio)',
      '25% Phân tích đầy đủ 4 trục đánh đổi: TTFB, FCP/LCP, SEO/Open Graph và chi phí chịu tải CPU Server',
      '25% Thiết kế chuẩn cách tách phần Công khai (CDN Cache) và phần Cá nhân hóa (nút Mua ngay / Vào học qua CSR) để không lộ cache',
      '20% Đề xuất giải pháp chống nghẽn Hydration / cập nhật nội dung kịp thời (On-Demand Revalidation, Streaming `<Suspense>`)',
    ],
    sampleSolution: `### Kiến trúc Hybrid Rendering cho nền tảng EdTech (4 phân hệ)

1) **Trang khóa học & Blog (\`/courses/*\`, \`/blog/*\`)** → **ISR (On-Demand Revalidation) + CDN Edge**
- **Lý do**: Có 10.000 trang nên SSG build lại toàn bộ sẽ chậm; ISR giúp phát HTML từ CDN Edge với \`TTFB ~30 ms\`, \`FCP\` tức thì, SEO và thẻ \`og:image\` hoàn hảo khi share Zalo/Facebook, chi phí CPU Server gần bằng 0. Khi biên tập viên sửa nội dung khóa học, CMS bắn Webhook gọi \`revalidatePath('/courses/network-101')\` cập nhật trong < 1 giây.
- **Tách dữ liệu cá nhân (Chống lộ cache)**: HTML lưu trên CDN 100% công khai không đọc Cookie đăng nhập. Riêng nút "Mua ngay / Vào học ngay" và avatar góc phải được render dạng skeleton nhẹ rồi kiểm tra quyền sở hữu khóa học bằng **CSR** (\`GET /api/me/enrollments\`) sau khi trang mở.

2) **Trang tìm kiếm & bộ lọc (\`/search?q=...\`)** → **Streaming SSR (kèm Edge Cache ngắn 30–60s cho các danh mục gốc phổ biến)**
- **Lý do**: Không thể build tĩnh hàng trăm nghìn tổ hợp query động và giá flash sale đổi liên tục. Dùng **Streaming SSR** với \`<Suspense>\` trả ngay khung bộ lọc và kết quả chính (\`TTFB < 200 ms\`), trong khi mục "Khóa học gợi ý cho bạn" stream về sau để không kéo chậm toàn trang.

3) **Phòng học & trình soạn thảo code (\`/learn/*\`)** → **CSR (SPA)**
- **Lý do**: Nằm hoàn toàn sau cổng đăng nhập, 0 nhu cầu SEO, người dùng tương tác liên tục hàng giờ trên trình soạn thảo code và video. CSR giữ trải nghiệm mượt mà, không tốn CPU render phía server và tránh hoàn toàn lỗi Hydration với editor phức tạp.

4) **Studio doanh thu giảng viên (\`/studio/analytics\`)** → **CSR (SPA) + API xác thực \`HttpOnly\` Cookie**
- **Lý do**: Dữ liệu tài chính tuyệt mật, tuyệt đối không SEO và tuyệt đối không đi qua CDN public cache. CSR đơn giản, an toàn, giảm tối đa nguy cơ rò rỉ dữ liệu cross-request trên server SSR.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao rất nhiều dự án chuyển từ CSR sang SSR xong thấy điểm LCP xanh mướt nhưng chỉ số tương tác **INP** lại đỏ chót trong 2 giây đầu tiên?',
      expectedPoints: 'Do hiện tượng **Hydration Blocking (Uncanny Valley)**: HTML từ SSR giúp trình duyệt vẽ nội dung sớm (LCP đẹp), nhưng ngay sau đó Main Thread phải tải, parse và thực thi một gói JavaScript Hydration nặng hàng trăm KB để gắn sự kiện vào toàn bộ DOM. Suốt 1–2 giây Main Thread bị khóa cứng này, mọi cú click nút của người dùng bị xếp hàng chờ nên độ trễ tương tác INP vọt quá 500 ms. Khắc phục bằng Code Splitting, Selective Hydration (`<Suspense>`), React Server Components (0 KB JS cho phần tĩnh) hoặc Islands Architecture.',
    },
    {
      role: 'Security Lead',
      question: 'Một bug tạo biến toàn cục (ví dụ `let activeUser` hoặc một singleton store ở cấp module) nguy hiểm hơn gấp nhiều lần trong ứng dụng SSR so với ứng dụng CSR ở điểm nào?',
      expectedPoints: 'Ở **CSR**, mỗi người dùng chạy trên một trình duyệt và tiến trình hoàn toàn cô lập trên thiết bị cá nhân — biến toàn cục chỉ ảnh hưởng đúng 1 người dùng đó. Ngược lại, ở **SSR**, hàng nghìn người dùng đồng thời dùng chung **1 tiến trình Node.js server**: bất kỳ trạng thái nào lưu trong biến toàn cục cấp module đều có thể bị ghi đè chéo giữa các request đang `await` bất đồng bộ, dẫn tới lỗ hổng bảo mật nghiêm trọng **Cross-Request Data Leak** (hiển thị thông tin cá nhân, đơn hàng hoặc token của khách A sang trình duyệt của khách B)!',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Vào đợt Flash Sale 0h00, lưu lượng vào trang SSR tăng gấp 30 lần trong 10 giây khiến CPU cụm Node.js chạm 100% và trả về hàng loạt `502 Bad Gateway`. Bạn làm gì ngay lập tức để cứu hệ thống và giải pháp kiến trúc dài hạn là gì?',
      expectedPoints: 'Cứu hỏa tức thời: (1) Bật lớp **CDN Edge Cache / Micro-caching** (`s-maxage=15, stale-while-revalidate=60`) cho các route công khai (trang chủ, trang Flash Sale, chi tiết sản phẩm) để CDN gánh > 99% request và bật Request Collapsing (Origin Shield) chặn hiệu ứng Cache Stampede; (2) Nếu cần, bật chế độ hạ cấp tĩnh (Static Fallback / Degradation) tạm tắt các widget SSR tốn CPU. Dài hạn: chuyển các trang công khai sang **ISR**, tách dữ liệu cá nhân ra CSR, thiết lập Auto-Scaling sớm theo lịch Flash Sale và load-test riêng hàm `renderToString` trước sự kiện.',
    },
  ],
};

import type { Lesson } from '../../types';

export const m9_04_payload_opt: Lesson = {
  slug: 'm9-04-payload-opt',
  module: 9,
  order: 4,
  code: '9.4',
  title: 'Tối ưu Payload & tốc độ tải trang',
  subtitle: 'Giảm dung lượng truyền tải tới 80% nhờ nén Brotli/Gzip, ảnh WebP/AVIF & srcset, Lazy Loading, Code Splitting và gợi ý trình duyệt bằng preconnect/preload.',
  minutes: 15,
  level: 'beginner',
  outcomes: [
    'Hiểu cơ chế thương lượng nén `Accept-Encoding` ↔ `Content-Encoding` và vì sao Brotli vượt trội Gzip cho file text',
    'Biết cách chọn định dạng ảnh hiện đại (WebP/AVIF), dùng `srcset` đúng kích thước màn hình và `loading="lazy"`',
    'Áp dụng Code Splitting chia nhỏ gói JavaScript và gợi ý tài nguyên ưu tiên với `preconnect` / `preload`',
    'Biết tối ưu payload JSON API (loại bỏ field thừa, phân trang) để web mượt ngay cả trên mạng 3G/4G yếu',
  ],
  nodes: [
    { id: 'phone', kind: 'phone', label: 'Điện thoại 4G', sublabel: 'Màn hình 390px', x: 140, y: 230 },
    { id: 'cdn', kind: 'cdn', label: 'CDN / Edge', sublabel: 'Nén Brotli • Resize WebP', x: 480, y: 150 },
    { id: 'api', kind: 'server', label: 'Origin Server', sublabel: 'HTML / JS / JSON', x: 830, y: 230 },
    { id: 'storage', kind: 'db', label: 'Kho ảnh gốc', sublabel: 'Ảnh PNG 4 MB', x: 830, y: 360 },
  ],
  edges: [
    { from: 'phone', to: 'cdn', label: 'Accept-Encoding: br, gzip' },
    { from: 'cdn', to: 'api', label: 'Lấy bản gốc nếu cache miss' },
    { from: 'api', to: 'storage', label: 'Đọc ảnh gốc' },
  ],
  steps: [
    {
      title: 'Vấn đề: Trang web nặng 12 MB — mở trên 4G chờ 9 giây màn hình trắng!',
      shortTitle: 'Web nặng 12MB',
      phase: 'problem',
      body: 'Một trang bán hàng gửi nguyên cục `bundle.js` chưa nén (3 MB), 15 tấm ảnh chụp bằng iPhone định dạng PNG (mỗi ảnh 600 KB) và API trả về cả 200 trường JSON thừa. Khách mở trên 4G trong thang máy mất 9 giây mới thấy chữ — **53% khách bỏ đi sau 3 giây**!',
      visibleNodes: ['phone', 'api', 'storage'],
      highlight: ['phone', 'storage'],
      packets: [
        { from: 'api', to: 'phone', type: 'error', label: 'bundle.js (3.0 MB thô!)' },
        { from: 'storage', to: 'phone', type: 'error', label: '15 ảnh PNG (9.0 MB!)' },
      ],
      metrics: { 'Tổng tải xuống': '12.0 MB', 'Thời gian thấy ảnh (LCP)': '9.2 giây (Quá chậm!)' },
    },
    {
      title: 'Chiêu 1: Nén chữ bằng Brotli (`br`) / Gzip — giảm ngay 75–85% dung lượng!',
      shortTitle: 'Nén Brotli',
      phase: 'solution',
      body: 'Trình duyệt tự gửi `Accept-Encoding: br, gzip`. CDN/Server nén HTML, CSS, JS và JSON bằng **Brotli** (`Content-Encoding: br`) — gọn hơn Gzip thêm 15–25%. File `bundle.js` 3 MB lập tức thu nhỏ còn **~550 KB**!',
      visibleNodes: ['phone', 'cdn', 'api'],
      highlight: ['cdn'],
      packets: [
        { from: 'phone', to: 'cdn', type: 'request', label: 'Accept-Encoding: br, gzip' },
        { from: 'cdn', to: 'phone', type: 'response', label: 'Content-Encoding: br (550 KB!)' },
      ],
      metrics: { 'Trước nén': '3.0 MB', 'Sau Brotli': '550 KB (-82%)' },
    },
    {
      title: 'Chiêu 2: Đổi sang ảnh WebP/AVIF + `srcset` đúng cỡ màn hình + Lazy Load',
      shortTitle: 'WebP & Lazy',
      phase: 'solution',
      body: 'Điện thoại rộng 390px KHÔNG cần tải ảnh rộng 4.000px! Dùng `<img srcset>` kèm chuyển sang **WebP/AVIF** giúp ảnh 600 KB chỉ còn **35 KB**. Thêm `loading="lazy"` cho các ảnh nằm dưới màn hình (nhưng KHÔNG lazy-load ảnh banner đầu trang để tránh làm chậm LCP!).',
      visibleNodes: ['phone', 'cdn', 'storage'],
      highlight: ['cdn', 'phone'],
      packets: [
        { from: 'phone', to: 'cdn', type: 'request', label: 'GET /shoe.avif?w=400' },
        { from: 'cdn', to: 'phone', type: 'response', label: 'AVIF 35 KB (Chỉ tải 3 ảnh đầu!)' },
      ],
      metrics: { 'Ảnh PNG gốc': '600 KB/ảnh', 'AVIF đúng cỡ': '35 KB/ảnh (-94%)' },
    },
    {
      title: 'Chiêu 3: Code Splitting & `<link rel="preconnect">` / `preload`',
      shortTitle: 'Split & Hint',
      phase: 'solution',
      body: 'Khách vào Trang chủ KHÔNG cần tải ngay code của trang Admin hay thư viện vẽ biểu đồ! **Code Splitting** tách JS theo từng trang (chỉ tải ~120 KB ban đầu). Đồng thời `<link rel="preconnect">` mở sẵn kết nối TCP+TLS tới CDN ảnh/API trước khi trình duyệt kịp đọc tới thẻ `<img>`.',
      visibleNodes: ['phone', 'cdn', 'api'],
      highlight: ['phone'],
      packets: [
        { from: 'phone', to: 'cdn', type: 'syn', label: 'preconnect sớm TCP+TLS' },
        { from: 'cdn', to: 'phone', type: 'response', label: 'home.chunk.js (120 KB)' },
      ],
      metrics: { 'JS tải ban đầu': '120 KB (gọn hơn 25×)', 'Tiết kiệm bắt tay': '~100–200ms' },
    },
    {
      title: 'Chiêu 4: Cắt mỡ JSON API — Chỉ gửi đúng thứ màn hình cần',
      shortTitle: 'JSON gọn nhẹ',
      phase: 'solution',
      body: 'API danh sách sản phẩm trả về 100 sản phẩm với cả mô tả HTML dài 5 trang là quá lãng phí! Dùng **phân trang (Pagination)** (20 món/lần) và **Projection** (chỉ lấy `id, name, price, thumb`) thu gọn JSON từ 400 KB xuống còn **8 KB** (sau nén Brotli chỉ còn 2 KB!).',
      visibleNodes: ['phone', 'cdn', 'api'],
      highlight: ['api'],
      packets: [
        { from: 'phone', to: 'api', type: 'request', label: 'GET /products?limit=20&fields=id,name,price' },
        { from: 'api', to: 'phone', type: 'response', label: 'JSON nén br: 2 KB!' },
      ],
      metrics: { 'JSON trước tối ưu': '400 KB', 'JSON sau tối ưu': '2 KB (nhanh gấp 200×)' },
    },
    {
      title: 'Tóm tắt: Từ 12 MB / 9.2s xuống còn 350 KB / 1.1s!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Gói tin nhanh nhất là gói tin không phải gửi (hoặc nhỏ nhất có thể). Kết hợp **Brotli + WebP/AVIF + Lazy Load + Code Splitting + JSON gọn** giúp trang web tải chớp nhoáng ngay cả trên 4G chập chờn.',
      visibleNodes: ['phone', 'cdn', 'api'],
      highlight: ['phone', 'cdn'],
      packets: [
        { from: 'phone', to: 'cdn', type: 'request', label: 'Trang chủ tối ưu toàn diện' },
        { from: 'cdn', to: 'phone', type: 'response', label: 'Tổng 350 KB • LCP = 1.1s!' },
      ],
      metrics: { 'Tổng tải xuống': '350 KB (-97%)', 'LCP trên 4G': '1.1 giây (Đạt chuẩn Xanh!)' },
    },
  ],
  theory: {
    intro:
      'Trên thiết bị di động ở Việt Nam, phần lớn độ chậm của trang web không đến từ thuật toán phức tạp mà đến từ việc truyền tải quá nhiều byte thừa (ảnh gốc chưa nén, file JS khổng lồ và JSON phình to).',
    beginnerAnalogy: {
      headline: 'Tối ưu Payload giống như "đóng hành lý đi du lịch bằng túi hút chân không"!',
      story:
        '- Nếu bạn mang cả tủ quần áo mùa đông nhét vào 5 vali to (12 MB) đi máy bay, riêng công kéo và ký gửi đã mất nửa ngày.\n- **Brotli / Gzip** là chiếc **túi hút chân không**: quần áo vẫn nguyên vẹn không mất một sợi chỉ, nhưng thể tích xẹp xuống còn 1/5!\n- **Code Splitting & Lazy Loading** là nguyên tắc **chỉ mang đồ dùng cho chuyến đi này**: đi biển Đà Nẵng thì để áo phao mùa đông ở nhà (chỉ tải trang nào khách mở, chỉ tải ảnh nào khách cuộn tới).\n- **`preconnect`** giống như việc bạn gọi điện đặt sẵn taxi ra đợi trước cửa sân bay khi máy bay vừa hạ cánh — bước ra là lên xe đi ngay!',
      mapping: [
        { realLife: 'Túi hút chân không ép gọn quần áo', techConcept: 'Brotli (`br`) / Gzip', meaning: 'Nén không mất dữ liệu (lossless) cho HTML, CSS, JS, JSON, SVG.' },
        { realLife: 'Chỉ mang đồ vừa người thay vì mang 3 cỡ S/M/L', techConcept: 'Ảnh WebP/AVIF + `srcset`', meaning: 'Gửi đúng định dạng nhẹ nhất và đúng độ phân giải của màn hình khách.' },
        { realLife: 'Không mang hành lý cho chặng sau ngay từ đầu', techConcept: 'Code Splitting & `loading="lazy"`', meaning: 'Trì hoãn tải mã JS phụ và ảnh dưới màn hình cho đến khi thực sự cần.' },
        { realLife: 'Đặt sẵn taxi đợi trước cửa sân bay', techConcept: '`<link rel="preconnect">` / `preload`', meaning: 'Mở sớm kết nối DNS+TCP+TLS hoặc tải sớm tài nguyên quan trọng (font, ảnh hero).' },
      ],
    },
    sections: [
      {
        heading: 'Bảng chọn chiến lược tối ưu theo từng loại tài nguyên',
        paragraphs: [
          'Mỗi loại file có bản chất nén khác nhau — đặc biệt KHÔNG nén lại những file vốn đã bị nén (như JPEG, WebP, MP4, ZIP) vì chỉ tốn CPU vô ích!',
        ],
        table: {
          headers: ['Loại tài nguyên', 'Chiến lược tối ưu tốt nhất', 'Mức giảm thường đạt'],
          rows: [
            ['HTML, CSS, JS, JSON, SVG', 'Minify + nén **Brotli** (`br`) (fallback Gzip)', 'Giảm **70 – 85%**'],
            ['Ảnh chụp sản phẩm / banner', 'Chuyển sang **AVIF** / **WebP** + `srcset` đúng chiều rộng', 'Giảm **50 – 85%** so với JPEG/PNG'],
            ['Ảnh nằm phía dưới màn hình', 'Thêm `loading="lazy"` và `decoding="async"`', 'Tiết kiệm 100% lúc tải đầu'],
            ['Ảnh Hero (LCP) đầu trang', '**KHÔNG** lazy-load! Dùng `fetchpriority="high"` + `<link rel="preload">`', 'Giảm LCP **300 – 800ms**'],
            ['Font chữ (`.woff2`)', 'Dùng định dạng `WOFF2` + subset chỉ giữ bộ chữ Latin/Tiếng Việt + `font-display: swap`', 'Giảm **60 – 80%**, không bị tàng hình chữ'],
          ],
        },
      },
      {
        heading: 'Mẫu HTML chuẩn tối ưu tốc độ tải trang (Core Web Vitals)',
        paragraphs: [
          'Kết hợp `preconnect`, `preload`, `srcset` và `fetchpriority` đúng chỗ ngay trong phần `<head>` và `<body>`:',
        ],
        code: {
          language: 'html',
          caption: 'Đoạn HTML tối ưu chuẩn sản xuất cho trang thương mại điện tử',
          content: `<head>
  <!-- 1. Mở sẵn TCP+TLS tới CDN ảnh và API domain -->
  <link rel="preconnect" href="https://cdn.shop.vn" crossorigin>
  <!-- 2. Ưu tiên tải sớm ảnh banner chính (LCP) -->
  <link rel="preload" as="image" href="https://cdn.shop.vn/hero-800.avif" fetchpriority="high">
</head>
<body>
  <!-- Ảnh đầu trang: KHÔNG đặt loading="lazy", khai báo sẵn width/height chống nhảy layout (CLS) -->
  <img src="https://cdn.shop.vn/hero-800.avif"
       srcset="https://cdn.shop.vn/hero-400.avif 400w, https://cdn.shop.vn/hero-800.avif 800w"
       sizes="(max-width: 600px) 100vw, 800px"
       width="800" height="400" fetchpriority="high" alt="Khuyến mãi">

  <!-- Ảnh sản phẩm phía dưới: bật lazy-load -->
  <img src="https://cdn.shop.vn/item-1.webp" loading="lazy" decoding="async" width="300" height="300" alt="Giày thể thao">
</body>`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Đặt nhầm `loading="lazy"` lên ảnh Hero Banner đầu trang',
        scenario: 'Lập trình viên thấy `loading="lazy"` hay quá nên gắn tự động cho TẤT CẢ thẻ `<img>` trong toàn bộ ứng dụng.',
        impact: 'Trình duyệt trì hoãn tải ảnh chính (Hero) cho đến khi tính xong layout và chạy JS → chỉ số **LCP (Largest Contentful Paint)** xấu đi thêm 500ms–1.5 giây!',
        mitigation: 'Tuyệt đối KHÔNG dùng `loading="lazy"` cho các ảnh nằm trong khung nhìn đầu tiên (above the fold); ngược lại hãy gắn `fetchpriority="high"`.',
      },
      {
        title: 'Bật Brotli level 11 (nén tối đa) theo thời gian thực (on-the-fly) trên Nginx',
        scenario: 'Admin cấu hình `brotli_comp_level 11;` nén động cho mọi JSON response trên server API.',
        impact: 'Brotli level 11 cực kỳ tốn CPU — nén 1 file 500 KB có thể mất 200ms CPU, làm server chậm đi thay vì nhanh lên!',
        mitigation: 'Chỉ dùng **Brotli level 11 khi nén trước lúc build (pre-compressed)** cho file tĩnh (JS/CSS); còn nén động cho API/HTML chỉ nên để **level 4–5** (nhanh tương đương Gzip nhưng vẫn nén gọn hơn).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Tối ưu dung lượng ảnh người dùng upload',
        junior: 'Lưu nguyên file ảnh 5 MB khách chụp từ điện thoại rồi hiển thị thu nhỏ bằng CSS `width: 200px`.',
        senior: 'Resize & convert tự động qua Image CDN (Cloudflare Images / Imgproxy / Sharp) thành nhiều cỡ `srcset` ở định dạng **AVIF/WebP**, giảm 95% băng thông.',
      },
    ],
    myths: [
      {
        myth: 'Nén ảnh JPEG/PNG bằng Gzip hoặc Brotli trên server web sẽ giúp ảnh nhẹ hơn nữa.',
        truth: 'Hoàn toàn vô ích (thậm chí làm file phình thêm vài byte và đốt CPU server)! JPEG, PNG, WebP, AVIF, MP4 đều là các định dạng **đã được nén sẵn**. Chỉ cấu hình Gzip/Brotli cho các loại MIME dạng văn bản (`text/*`, `application/javascript`, `application/json`, `image/svg+xml`).',
      },
    ],
    references: [
      { label: 'web.dev — Optimize Largest Contentful Paint (LCP)', url: 'https://web.dev/articles/optimize-lcp' },
      { label: 'MDN — HTTP Compression & Content-Encoding', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Compression' },
    ],
  },
  realWorld: [
    {
      app: 'VNExpress / Shopee Mobile Web',
      tag: 'Core Web Vitals & WebP',
      title: 'Cắt giảm 70% dung lượng ảnh để khách 4G vùng sâu vẫn lướt mượt',
      story:
        'Trên một trang danh mục Shopee có hơn 50 ảnh sản phẩm. Nếu dùng ảnh JPEG gốc 200 KB thì riêng ảnh đã tốn 10 MB! Shopee tự động chuyển đổi sang **WebP** đúng kích thước ô vuông nhỏ (~15–25 KB/ảnh), bật `loading="lazy"` cho hàng dưới và nén toàn bộ API JSON bằng **Brotli**, giúp thời gian hiển thị trên mạng 4G trung bình chỉ còn dưới 1.5 giây.',
      takeaway: 'Cứ giảm được 100ms tốc độ tải trang trên thương mại điện tử có thể tăng thêm ~1% tỷ lệ chuyển đổi mua hàng.',
    },
  ],
  lab: {
    summary: 'Kiểm tra trực tiếp nén Brotli/Gzip và dung lượng thực tế của một website Việt Nam bằng DevTools và `curl`.',
    tools: ['Chrome DevTools (Network & Lighthouse)', 'Terminal', 'curl'],
    steps: [
      {
        title: 'So sánh dung lượng có nén Brotli vs không nén bằng `curl`',
        instruction: 'Chạy 2 lệnh sau để thấy sự chênh lệch byte truyền qua mạng khi có và không có `Accept-Encoding: br`.',
        command: 'curl.exe -s -o /dev/null -w "Khong nen: %{size_download} bytes\\n" https://vnexpress.net && curl -s -H "Accept-Encoding: br" -o /dev/null -w "Nen Brotli: %{size_download} bytes\\n" https://vnexpress.net',
        expectedOutput: 'Khong nen: ~250.000 bytes | Nen Brotli: ~50.000 bytes (giảm ~80%!).',
      },
      {
        title: 'Soi kích thước "Transferred" vs "Resource Size" trong Chrome DevTools',
        instruction: 'Mở Chrome → F12 → Tab Network → bật cột **Size** → tải lại trang. Số dòng trên là dung lượng thật truyền qua mạng (đã nén), số dòng dưới là dung lượng sau khi giải nén.',
      },
    ],
    reflectionQuestions: [
      'Tại sao phải đặt sẵn thuộc tính `width` và `height` (hoặc `aspect-ratio`) cho thẻ `<img>` dù đã tối ưu sang WebP?',
      'Sự khác nhau giữa `<link rel="preconnect">` và `<link rel="preload">` là gì?',
    ],
  },
  quiz: [
    {
      id: 'm9-04-q1',
      kind: 'single',
      prompt: 'Cặp HTTP Header nào dùng để trình duyệt và máy chủ thỏa thuận nén dữ liệu bằng Brotli (`br`) hoặc Gzip?',
      options: [
        'Content-Type và Accept-Language',
        'Accept-Encoding (Client gửi) và Content-Encoding (Server trả)',
        'Cache-Control và ETag',
        'Upgrade và Connection',
      ],
      correctIndex: 1,
      explanation: 'Client báo các thuật toán nó hiểu qua `Accept-Encoding: br, gzip`, Server nén xong và khai báo thuật toán đã dùng trong `Content-Encoding: br`.',
    },
    {
      id: 'm9-04-q2',
      kind: 'single',
      prompt: 'Loại tài nguyên nào sau đây **KHÔNG NÊN** bật nén Gzip/Brotli trên Nginx/CDN vì vô tác dụng và lãng phí CPU?',
      options: ['application/json', 'text/javascript', 'image/webp và video/mp4', 'image/svg+xml'],
      correctIndex: 2,
      explanation: 'WebP, AVIF, JPEG, MP4 là các định dạng nhị phân đã được nén sẵn; nén thêm bằng Gzip/Brotli hầu như không giảm được byte nào mà còn đốt CPU.',
    },
    {
      id: 'm9-04-q3',
      kind: 'incident',
      context: 'Đội Frontend vừa thêm `loading="lazy"` cho toàn bộ 100% ảnh trên trang chủ. Điểm tốc độ Google Lighthouse không tăng mà chỉ số LCP (Largest Contentful Paint) lại tụt thảm hại từ 1.8s xuống 3.4s!',
      prompt: 'Nguyên nhân gây tụt LCP là gì?',
      options: [
        'Trình duyệt không hỗ trợ `loading="lazy"`',
        'Đã gắn nhầm `loading="lazy"` lên cả ảnh banner chính (Hero Image) ở ngay màn hình đầu tiên, làm trình duyệt trì hoãn tải nó',
        'Thuộc tính `loading="lazy"` làm ảnh biến thành định dạng BMP',
        'Do bật Brotli xung đột với lazy loading',
      ],
      correctIndex: 1,
      explanation: 'Ảnh nằm trong khung nhìn đầu tiên (above the fold / ảnh LCP) phải được tải ngay lập tức (`fetchpriority="high"`), tuyệt đối không đặt `loading="lazy"`.',
    },
    {
      id: 'm9-04-q4',
      kind: 'single',
      prompt: 'Thẻ `<link rel="preconnect" href="https://cdn.example.com">` giúp tiết kiệm thời gian ở công đoạn nào?',
      options: [
        'Tự động nén ảnh từ PNG sang AVIF',
        'Thực hiện sớm các bước DNS Lookup, TCP Handshake và TLS Handshake tới domain đó trước khi trình duyệt cần tải tài nguyên',
        'Xóa bộ nhớ đệm của trình duyệt',
        'Bỏ qua kiểm tra CORS',
      ],
      correctIndex: 1,
      explanation: '`preconnect` khởi tạo trước kết nối mạng (DNS + TCP + TLS) tới một origin quan trọng, giúp tiết kiệm 100–300ms khi tài nguyên thật sự được yêu cầu.',
    },
    {
      id: 'm9-04-q5',
      kind: 'single',
      prompt: 'Kỹ thuật **Code Splitting** trong các ứng dụng React/Vue/Next.js giải quyết vấn đề gì?',
      options: [
        'Chia nhỏ 1 gói JavaScript khổng lồ thành nhiều chunk nhỏ theo từng trang/tính năng để trình duyệt chỉ tải phần cần thiết lúc ban đầu',
        'Tách mật khẩu người dùng thành 2 nửa',
        'Chia đôi cơ sở dữ liệu SQL',
        'Chuyển mã JavaScript sang chạy trên DNS',
      ],
      correctIndex: 0,
      explanation: 'Code Splitting giảm mạnh lượng JS phải tải, giải mã và thực thi ở lần mở trang đầu tiên, cải thiện cả thời gian tải lẫn độ mượt tương tác (INP).',
    },
  ],
  interview: [
    {
      question: 'Tại sao nén ảnh giảm được dung lượng mạng, nhưng nén quá nhiều JavaScript bằng Brotli vẫn có thể khiến điện thoại giá rẻ bị giật lag?',
      answer:
        'Brotli chỉ giảm **dung lượng truyền tải qua mạng** (byte over the wire). Khi tới điện thoại, trình duyệt vẫn phải giải nén, **parse (phân tích cú pháp), biên dịch và thực thi** toàn bộ kích thước gốc của JavaScript trên CPU chính (Main Thread). Do đó **1 MB JavaScript chậm hơn nhiều lần so với 1 MB ảnh** — bắt buộc phải giảm lượng JS gốc bằng Tree Shaking và Code Splitting!',
    },
  ],
  deliverable: {
    title: 'Kế hoạch "giảm cân" cho một trang tin tức nặng 8.5 MB',
    brief: `Một trang tin tức hiện tại tải mất 7 giây trên 4G với số liệu DevTools:
- \`app.js\`: 2.4 MB (chưa nén, chứa cả thư viện biểu đồ & trình soạn thảo admin)
- 1 ảnh bìa bài báo (Hero): JPEG 1.8 MB (kích thước 3000×2000px), đang đặt \`loading="lazy"\`
- 12 ảnh minh họa bên dưới: tổng 4.0 MB PNG
- API \`GET /article/123\`: 300 KB JSON (trả kèm toàn bộ 500 bình luận cũ).
Viết kế hoạch tối ưu gồm 4 bước cụ thể kèm ước tính dung lượng mới.`,
    rubric: [
      '25% Áp dụng Code Splitting (tách phần admin/biểu đồ) + bật Brotli cho `app.js`',
      '25% Tối ưu ảnh Hero sang AVIF/WebP đúng cỡ (~800px), BỎ `loading="lazy"` và thêm `fetchpriority="high"`',
      '25% Đổi 12 ảnh dưới sang WebP + bật `loading="lazy"` + `srcset`',
      '25% Phân trang bình luận (chỉ tải 10 bình luận đầu) + nén Brotli cho JSON API',
    ],
    sampleSolution: `- **1) JavaScript:** Tách code admin & biểu đồ bằng Code Splitting (giảm còn ~400 KB gốc) + nén Brotli → còn **~95 KB**.\n- **2) Ảnh Hero (LCP):** Resize về 800px + đổi sang AVIF/WebP → còn **~45 KB**. **Xóa \`loading="lazy"\`**, thêm \`<link rel="preload">\` và \`fetchpriority="high"\`.\n- **3) 12 ảnh bên dưới:** Chuyển sang WebP đúng cỡ (~40 KB/ảnh) và gắn **\`loading="lazy"\`** → lúc tải ban đầu tốn **0 KB**.\n- **4) API bài viết:** Tách bình luận sang endpoint phân trang \`GET /comments?limit=10\`, nén Brotli → giảm từ 300 KB xuống **~8 KB**.\n- **Kết quả:** Tổng tải ban đầu giảm từ **8.5 MB → ~180 KB**, LCP trên 4G tụt từ 7s xuống còn **~1.2s**!`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu đặt `<link rel="preconnect">` tới 10 domain khác nhau trong thẻ `<head>`, trang web có nhanh gấp 10 lần không?',
      expectedPoints: 'NGƯỢC LẠI! Mở 10 kết nối TCP+TLS cùng lúc sẽ tranh giành băng thông và CPU ngay giây đầu tiên với chính các file CSS/JS cốt lõi, thậm chí các kết nối mở ra mà không dùng trong vài giây sẽ bị trình duyệt tự đóng lãng phí. Chỉ nên `preconnect` tới tối đa **2–4 domain thực sự thiết yếu** (như CDN ảnh/font và API chính).',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao nếu server trả về bản nén Brotli nhưng lại quên đặt header `Vary: Accept-Encoding`, hệ thống CDN có thể gây lỗi trắng trang cho một số người dùng?',
      expectedPoints: 'Nếu thiếu `Vary: Accept-Encoding`, CDN cache bản đã nén Brotli của người dùng Chrome rồi lỡ phục vụ nguyên cục nhị phân Brotli đó cho một client cũ chỉ hỗ trợ Gzip/không nén → client không giải nén được và hiển thị toàn ký tự rác!',
    },
  ],
};

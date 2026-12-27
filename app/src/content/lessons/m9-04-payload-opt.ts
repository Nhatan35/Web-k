import type { Lesson } from '../../types';

export const m9_04_payload_opt: Lesson = {
  slug: 'm9-04-payload-opt',
  module: 9,
  order: 4,
  code: '9.4',
  title: 'Tối ưu Payload & tốc độ tải trang',
  subtitle: 'Giảm tới 80–97% dung lượng truyền tải nhờ nén Brotli/Gzip, ảnh AVIF/WebP & srcset, Lazy Loading đúng cách, Code Splitting, Resource Hints (preconnect/preload) và cắt gọn JSON API.',
  minutes: 22,
  level: 'beginner',
  practicalGoal: {
    goal: 'Sau bài này, bạn biết chẩn đoán chính xác vì sao một trang web chậm trên mạng 4G và áp dụng trọn bộ 5 lớp tối ưu từ tầng mạng (Brotli), hình ảnh (AVIF/WebP), JavaScript (Code Splitting), Resource Hints tới API JSON để đạt chuẩn Xanh Core Web Vitals.',
    applications: [
      {
        situation: 'Trang thương mại điện tử hoặc landing page mở trên điện thoại 4G mất 6–9 giây mới hiện ảnh sản phẩm khiến khách thoát ngay',
        howYouUseIt: 'Mở Chrome DevTools (Network + Lighthouse) tìm file nặng nhất, đổi ảnh sang AVIF/WebP + `srcset`, bỏ `loading="lazy"` khỏi ảnh Hero LCP và bật nén Brotli trên CDN/Nginx.',
      },
      {
        situation: 'Ứng dụng React/Next.js vừa thêm vài thư viện biểu đồ & trình soạn thảo khiến điện thoại Android tầm trung giật lag khi mở trang chủ',
        howYouUseIt: 'Dùng Bundle Analyzer tách các trang phụ bằng Code Splitting (`React.lazy` / dynamic `import()`) và Tree Shaking để giảm kích thước JS chạy trên Main Thread.',
      },
      {
        situation: 'API danh sách sản phẩm hoặc đơn hàng trả về JSON nặng 500 KB gây chậm cả Web lẫn Mobile App và đốt băng thông Cloud',
        howYouUseIt: 'Áp dụng Pagination (20 phần tử/trang), Projection (chỉ SELECT đúng field màn hình cần), xóa N+1 Query và bật nén `Content-Encoding: br` cho JSON.',
      },
    ],
    usedBy: ['Frontend Developer', 'Backend Developer', 'QA / Performance Engineer', 'DevOps / SRE'],
  },
  outcomes: [
    'Giải thích được cơ chế thương lượng nén `Accept-Encoding` ↔ `Content-Encoding`, vai trò header `Vary` và lý do không nén lại file nhị phân (JPEG/WebP/MP4)',
    'Chọn đúng định dạng ảnh hiện đại (AVIF/WebP), cấu hình `srcset`/`sizes`, phân biệt rõ ảnh Hero LCP (`fetchpriority="high"`) với ảnh dưới màn hình (`loading="lazy"`)',
    'Hiểu vì sao 1 MB JavaScript đắt gấp nhiều lần 1 MB ảnh và áp dụng Code Splitting cùng `<link rel="preconnect">` / `<link rel="preload">` đúng liều lượng',
    'Thiết kế JSON API gọn nhẹ bằng Projection, Pagination và xử lý N+1 Query để trang tải mượt ngay cả trên mạng 3G/4G yếu',
  ],
  nodes: [
    { id: 'phone', kind: 'phone', label: 'Điện thoại 4G', sublabel: 'Màn hình 390px • 4G yếu', x: 130, y: 220 },
    { id: 'cdn', kind: 'cdn', label: 'CDN / Image Edge', sublabel: 'Nén Brotli • Resize AVIF', x: 450, y: 120 },
    { id: 'api', kind: 'server', label: 'Origin Server', sublabel: 'HTML / JS / JSON API', x: 810, y: 120 },
    { id: 'storage', kind: 'cache', label: 'Kho ảnh gốc (S3)', sublabel: 'Ảnh gốc PNG 4 MB', x: 450, y: 350 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'Sản phẩm & Bình luận', x: 810, y: 350 },
  ],
  edges: [
    { from: 'phone', to: 'cdn', label: 'Accept-Encoding: br, gzip' },
    { from: 'cdn', to: 'api', label: 'Cache miss → Lấy gốc' },
    { from: 'cdn', to: 'storage', label: 'Lấy ảnh gốc → Đổi AVIF' },
    { from: 'api', to: 'db', label: 'SELECT gọn + LIMIT 20' },
    { from: 'phone', to: 'api', label: 'Tải trực tiếp (chưa tối ưu)', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Trang web nặng 12 MB — mở trên 4G chờ 9.2 giây màn hình trắng!',
      shortTitle: 'Web nặng 12MB',
      phase: 'problem',
      body: 'Một trang bán hàng gửi nguyên cục `bundle.js` chưa nén (3.0 MB), 15 tấm ảnh chụp iPhone định dạng PNG (8.6 MB) và API trả 400 KB JSON thừa. Khách mở trên 4G trong thang máy mất 9.2 giây mới thấy ảnh chính — **53% người dùng di động rời đi nếu phải đợi quá 3 giây**!',
      callouts: [
        {
          kind: 'key',
          title: 'Thực tế mạng di động Việt Nam',
          text: 'Dù cáp quang văn phòng tải 12 MB chỉ mất 1 giây, người dùng thật thường mở web trên 4G yếu, xe buýt hoặc hầm chung cư — mỗi 1 MB thừa là thêm gần 1 giây chờ đợi.',
        },
      ],
      visibleNodes: ['phone', 'api', 'storage', 'db'],
      highlight: ['phone', 'storage'],
      packets: [
        { from: 'api', to: 'phone', type: 'error', label: 'bundle.js thô (3.0 MB!)' },
        { from: 'storage', to: 'phone', type: 'error', label: '15 ảnh PNG gốc (8.6 MB!)' },
        { from: 'db', to: 'api', type: 'error', label: 'SELECT * (200 cột thừa!)' },
      ],
      metrics: { 'Tổng tải xuống': '12.0 MB', 'Thời gian thấy ảnh (LCP)': '9.2 giây (Đỏ!)' },
    },
    {
      title: 'Thiết lập thước đo: 3 chỉ số Core Web Vitals trước khi tối ưu',
      shortTitle: 'Thước đo CWV',
      phase: 'setup',
      body: 'Trước khi sửa bất kỳ dòng code nào, kỹ sư cần thước đo chuẩn của Google (**Core Web Vitals**): **LCP** (thời gian hiện phần tử lớn nhất ≤ 2.5s), **INP** (độ phản hồi khi bấm nút ≤ 200ms) và **CLS** (độ nhảy khung hình ≤ 0.1). Tối ưu Payload tác động trực tiếp vào cả 3 chỉ số này.',
      visibleNodes: ['phone', 'cdn', 'api'],
      highlight: ['phone'],
      packets: [
        { from: 'phone', to: 'cdn', type: 'request', label: 'Đo baseline: LCP=9.2s, CLS=0.35' },
      ],
      metrics: { 'Chuẩn Xanh LCP': '≤ 2.5 giây', 'Chuẩn Xanh INP / CLS': '≤ 200ms / ≤ 0.1' },
    },
    {
      title: 'Chiêu 1: Thương lượng nén Brotli (`br`) — giảm ngay 75–85% file văn bản!',
      shortTitle: 'Nén Brotli',
      phase: 'solution',
      body: 'Trình duyệt tự động báo khả năng giải nén qua header `Accept-Encoding: br, gzip`. CDN trả về file HTML, CSS, JS, JSON đã nén bằng **Brotli** (`Content-Encoding: br`) kèm header bắt buộc `Vary: Accept-Encoding`. File `bundle.js` 3.0 MB lập tức xẹp xuống còn **550 KB**!',
      callouts: [
        {
          kind: 'good',
          title: 'Brotli vượt trội Gzip 15–25%',
          text: 'Brotli tích hợp sẵn từ điển các từ khóa web phổ biến (HTML tags, CSS, JS) nên nén nhỏ hơn Gzip rõ rệt mà giải nén phía trình duyệt vẫn cực nhanh.',
        },
      ],
      visibleNodes: ['phone', 'cdn', 'api'],
      highlight: ['cdn'],
      packets: [
        { from: 'phone', to: 'cdn', type: 'request', label: 'Accept-Encoding: br, gzip' },
        { from: 'cdn', to: 'phone', type: 'response', label: 'Content-Encoding: br (550 KB!)' },
      ],
      metrics: { 'JS trước nén': '3.0 MB', 'Sau nén Brotli': '550 KB (-82%)' },
    },
    {
      title: 'Cạm bẫy nén: Đừng bao giờ nén lại ảnh/video và tránh Brotli level 11 động!',
      shortTitle: 'Đừng nén ảnh',
      phase: 'setup',
      body: 'Nhiều người bật Brotli cho MỌI file trên Nginx — đây là sai lầm lớn! JPEG, PNG, WebP, AVIF và MP4 vốn **đã nén nhị phân sẵn**, ép chạy thêm Gzip/Brotli không giảm được byte nào mà còn đốt CPU. Tương tự, nén động (on-the-fly) chỉ nên dùng **Brotli level 4–5**, chỉ dùng **level 11** khi nén sẵn lúc build.',
      callouts: [
        {
          kind: 'myth',
          title: 'Hiểu lầm phổ biến',
          text: 'Không phải bật level nén càng cao càng nhanh: Brotli level 11 nén động 1 file JSON 500 KB có thể tốn 200ms CPU server, làm API chậm đi thay vì nhanh lên!',
        },
      ],
      visibleNodes: ['cdn', 'api', 'storage'],
      highlight: ['cdn', 'api'],
      packets: [
        { from: 'api', to: 'cdn', type: 'response', label: 'Text/JSON → Brotli lv4–5' },
        { from: 'storage', to: 'cdn', type: 'event', label: 'JPEG/AVIF/MP4 → Bỏ qua nén!' },
      ],
      metrics: { 'Nén tĩnh (Build)': 'Brotli level 11', 'Nén động (API)': 'Brotli level 4–5' },
    },
    {
      title: 'Chiêu 2: Đổi sang AVIF/WebP + `srcset` đúng cỡ màn hình + cố định `width/height`',
      shortTitle: 'AVIF & srcset',
      phase: 'solution',
      body: 'Điện thoại rộng 390px hoàn toàn lãng phí nếu tải ảnh gốc 4.000px! Image CDN tự động cắt đúng chiều rộng qua `<img srcset>` và chuyển sang **AVIF/WebP**, thu gọn ảnh 600 KB xuống còn **35 KB (-94%)**. Đồng thời khai báo sẵn `width` và `height` để trình duyệt chừa chỗ trước, kéo chỉ số nhảy trang **CLS về 0**.',
      visibleNodes: ['phone', 'cdn', 'storage'],
      highlight: ['cdn', 'storage'],
      packets: [
        { from: 'phone', to: 'cdn', type: 'request', label: 'GET /shoe.avif?w=400' },
        { from: 'cdn', to: 'storage', type: 'request', label: 'Đọc ảnh gốc (1 lần cache)' },
        { from: 'cdn', to: 'phone', type: 'response', label: 'AVIF 35 KB (width=400)' },
      ],
      metrics: { 'Ảnh PNG gốc': '600 KB/ảnh', 'AVIF đúng cỡ': '35 KB/ảnh (-94%)' },
    },
    {
      title: 'Chiêu 3: `loading="lazy"` cho ảnh dưới — NHƯNG ưu tiên tối đa ảnh Hero LCP!',
      shortTitle: 'Lazy vs Hero',
      phase: 'solution',
      body: '12 tấm ảnh nằm tít bên dưới màn hình được gắn `loading="lazy" decoding="async"` → trình duyệt không tải lúc đầu (tiết kiệm 100% băng thông ban đầu). Ngược lại, **ảnh Hero banner đầu trang TUYỆT ĐỐI không lazy-load** mà phải gắn `fetchpriority="high"` để trình duyệt ưu tiên kéo ngay lập tức!',
      callouts: [
        {
          kind: 'changed',
          title: 'Quy tắc sống còn cho LCP',
          text: 'Gắn nhầm `loading="lazy"` lên ảnh Hero đầu trang làm trình duyệt trì hoãn tải ảnh chính tới tận sau khi tính xong layout → LCP có thể xấu thêm 500ms–1.5 giây!',
        },
      ],
      visibleNodes: ['phone', 'cdn'],
      highlight: ['phone', 'cdn'],
      packets: [
        { from: 'phone', to: 'cdn', type: 'request', label: 'Ưu tiên cao: hero.avif (fetchpriority=high)' },
        { from: 'cdn', to: 'phone', type: 'response', label: 'Ảnh Hero về ngay • 12 ảnh dưới hoãn lại' },
      ],
      metrics: { 'Ảnh tải lúc mở trang': '3 / 15 ảnh', 'Cải thiện LCP': '-600ms đến -1.5s' },
    },
    {
      title: 'Chiêu 4: Code Splitting & Tree Shaking — vì 1 MB JS đắt gấp nhiều lần 1 MB ảnh!',
      shortTitle: 'Code Splitting',
      phase: 'solution',
      body: 'Brotli giúp file JS nhẹ trên đường truyền, nhưng tới điện thoại, CPU vẫn phải giải nén, **parse, biên dịch và thực thi** toàn bộ JS gốc trên Main Thread (gây đơ nút bấm — xấu INP). **Code Splitting** tách code trang Admin, Biểu đồ, Thanh toán ra chunk riêng để Trang chủ chỉ tải **~120 KB** ban đầu.',
      visibleNodes: ['phone', 'cdn', 'api'],
      highlight: ['phone'],
      packets: [
        { from: 'phone', to: 'cdn', type: 'request', label: 'Chỉ tải home.chunk.js' },
        { from: 'cdn', to: 'phone', type: 'response', label: 'home.chunk.js (120 KB sau br)' },
      ],
      metrics: { 'JS tải ban đầu': '120 KB (gọn hơn 25×)', 'Main Thread Parse': 'Giảm từ 1.8s → 90ms' },
    },
    {
      title: 'Chiêu 5: Resource Hints — `<link rel="preconnect">` và `<link rel="preload">`',
      shortTitle: 'Preconnect',
      phase: 'solution',
      body: 'Khi trình duyệt vừa đọc dòng đầu tiên của HTML, thẻ `<link rel="preconnect">` ra lệnh mở sẵn bắt tay **DNS + TCP + TLS** tới CDN ảnh/API (tiết kiệm 100–250ms). Còn `<link rel="preload">` báo trình duyệt tải sớm ảnh Hero và font `.woff2` quan trọng trước khi CSS kịp tải xong.',
      visibleNodes: ['phone', 'cdn', 'api'],
      highlight: ['phone', 'cdn'],
      packets: [
        { from: 'phone', to: 'cdn', type: 'syn', label: 'preconnect sớm DNS+TCP+TLS' },
        { from: 'cdn', to: 'phone', type: 'response', label: 'preload: hero.avif & font.woff2' },
      ],
      metrics: { 'Tiết kiệm bắt tay': '100–250ms', 'Giới hạn preconnect': 'Chỉ 2–4 domain thiết yếu' },
    },
    {
      title: 'Chiêu 6: Cắt mỡ JSON API — Projection, Pagination & xóa N+1 Query',
      shortTitle: 'Cắt mỡ API',
      phase: 'solution',
      body: 'API danh sách sản phẩm trả về 100 món kèm mô tả HTML 5 trang và 500 bình luận là cực kỳ lãng phí. Dùng **Pagination** (`limit=20`), **Projection** (chỉ `SELECT id, name, price, thumb`) và gộp truy vấn tránh **N+1 Query** giúp payload JSON thu gọn từ 400 KB xuống còn **8 KB** (sau Brotli chỉ còn **2 KB**!).',
      callouts: [
        {
          kind: 'good',
          title: 'Tối ưu kép: Nhẹ cả mạng lẫn Database',
          text: 'Bỏ các cột text khổng lồ và sửa N+1 Query không chỉ thu gọn JSON 200× mà còn giảm tải CPU và I/O cho Database lên gấp 10 lần!',
        },
      ],
      visibleNodes: ['phone', 'cdn', 'api', 'db'],
      highlight: ['api', 'db'],
      packets: [
        { from: 'phone', to: 'api', type: 'request', label: 'GET /products?limit=20&fields=id,name,price' },
        { from: 'api', to: 'db', type: 'request', label: '1 query gọn (không N+1!)' },
        { from: 'api', to: 'phone', type: 'response', label: 'JSON nén br: 2 KB!' },
      ],
      metrics: { 'JSON trước tối ưu': '400 KB', 'JSON sau tối ưu': '2 KB (nhẹ hơn 200×)' },
    },
    {
      title: 'Tổng kết: Từ 12.0 MB / 9.2s xuống còn 350 KB / 1.1s (-97% dung lượng)!',
      shortTitle: 'Tổng kết 97%',
      phase: 'recap',
      body: 'Gói tin nhanh nhất là gói tin không phải gửi (hoặc nhỏ nhất có thể). Kết hợp đồng bộ 5 lớp **Brotli + AVIF/srcset + Lazy/Priority + Code Splitting/Preconnect + JSON gọn** giúp website tải chớp nhoáng ngay cả trên 4G chập chờn và đạt toàn bộ chuẩn Xanh Core Web Vitals.',
      visibleNodes: ['phone', 'cdn', 'api', 'storage', 'db'],
      highlight: ['phone', 'cdn'],
      packets: [
        { from: 'phone', to: 'cdn', type: 'request', label: 'Trang chủ tối ưu 5 lớp' },
        { from: 'cdn', to: 'phone', type: 'response', label: 'Tổng 350 KB • LCP = 1.1s!' },
      ],
      metrics: { 'Tổng tải xuống': '350 KB (-97%)', 'LCP trên 4G': '1.1 giây (Chuẩn Xanh!)' },
    },
  ],
  theory: {
    intro:
      'Trên thiết bị di động ở Việt Nam, phần lớn sự chậm chạp của website không đến từ thuật toán backend phức tạp mà đến từ việc bắt đường truyền 4G gánh quá nhiều byte thừa (ảnh gốc 4K, file JavaScript khổng lồ và JSON phình to). Nắm vững kỹ thuật tối ưu Payload giúp bạn giảm 70–95% dung lượng mạng, tiết kiệm hàng nghìn USD chi phí băng thông Cloud và nâng mạnh tỷ lệ chuyển đổi người dùng.',
    beginnerAnalogy: {
      headline: 'Tối ưu Payload giống như "đóng hành lý đi du lịch thông minh bằng túi hút chân không"!',
      story:
        '- Nếu bạn mang cả tủ quần áo mùa đông nhét vào 5 vali to (12 MB) đi máy bay, riêng công kéo và ký gửi đã mất nửa ngày.\n- **Brotli / Gzip** là chiếc **túi hút chân không**: quần áo vẫn nguyên vẹn không mất một sợi chỉ, nhưng thể tích xẹp xuống còn 1/5!\n- **AVIF / WebP & `srcset`** giống như chọn đúng bộ đồ vừa vặn cỡ người mình thay vì vác cả 3 cỡ S, M, L theo dự phòng.\n- **Code Splitting & Lazy Loading** là nguyên tắc **chỉ mang đồ cho chặng này**: đi biển Đà Nẵng thì để áo phao mùa đông ở nhà (chỉ tải trang nào khách mở, chỉ tải ảnh nào khách cuộn tới).\n- **`preconnect`** giống như gọi đặt sẵn taxi ra đợi trước cửa sân bay khi máy bay vừa hạ cánh — bước ra là lên xe đi ngay!',
      mapping: [
        { realLife: 'Túi hút chân không ép gọn quần áo', techConcept: 'Brotli (`br`) / Gzip', meaning: 'Nén không mất dữ liệu (lossless) cho HTML, CSS, JS, JSON, SVG giúp giảm 70–85% dung lượng.' },
        { realLife: 'Chọn đúng bộ đồ vừa cỡ người thay vì mang cả 3 cỡ', techConcept: 'Ảnh AVIF/WebP + `srcset`', meaning: 'Gửi định dạng ảnh nhẹ nhất và đúng chiều rộng pixel mà màn hình khách thực sự cần.' },
        { realLife: 'Không mang áo phao mùa đông khi đi tắm biển', techConcept: 'Code Splitting & `loading="lazy"`', meaning: 'Trì hoãn tải mã JS phụ và ảnh dưới màn hình cho đến khi người dùng thực sự cần tới.' },
        { realLife: 'Đặt sẵn taxi đợi trước cửa sân bay', techConcept: '`<link rel="preconnect">` / `preload`', meaning: 'Mở sớm kết nối DNS+TCP+TLS hoặc kéo sớm tài nguyên trọng yếu (ảnh Hero, font chữ).' },
        { realLife: 'Gọi món ăn vừa đủ ăn thay vì bê cả thực đơn ra bàn', techConcept: 'API Pagination & Projection', meaning: 'Chỉ truy vấn và trả về đúng 20 bản ghi cùng các cột màn hình hiển thị.' },
      ],
    },
    sections: [
      {
        heading: '1. Bản chất độ chậm trên mạng 4G & 3 thước đo Core Web Vitals',
        paragraphs: [
          'Nhiều lập trình viên chỉ kiểm tra web trên máy tính văn phòng dùng cáp quang 300 Mbps và CPU mạnh nên tưởng web mình "nhanh lắm". Nhưng trên mạng 4G di động, hai nút thắt chết người luôn song hành: **băng thông biến động** (tải 10 MB trên 4G yếu mất 6–10 giây) và **độ trễ vòng lặp RTT cao** (mỗi vòng DNS + TCP + TLS tới một domain mới mất thêm 120–300ms).',
          'Để đo lường khách quan trải nghiệm thật của người dùng thay vì cảm giác chủ quan, Google chuẩn hóa 3 chỉ số **Core Web Vitals**: **LCP (Largest Contentful Paint ≤ 2.5s)** đo tốc độ hiện nội dung chính đầu trang (thường là ảnh Hero hoặc tiêu đề lớn); **INP (Interaction to Next Paint ≤ 200ms)** đo độ mượt khi người dùng bấm nút hoặc gõ phím; và **CLS (Cumulative Layout Shift ≤ 0.1)** đo mức độ nội dung bị nhảy lung tung do ảnh/quảng cáo thiếu kích thước cố định.',
        ],
      },
      {
        heading: '2. Nén truyền tải HTTP (Gzip vs Brotli) & Bắt buộc khai báo Vary',
        paragraphs: [
          'Khi trình duyệt gửi request, nó khai báo các thuật toán giải nén mình hỗ trợ trong header `Accept-Encoding: gzip, deflate, br, zstd`. Server hoặc CDN sẽ chọn thuật toán tốt nhất (ưu tiên **Brotli** cho HTTPS), nén payload và phản hồi header `Content-Encoding: br` kèm theo **`Vary: Accept-Encoding`** để báo các bộ nhớ đệm trung gian lưu riêng từng phiên bản nén.',
          'Tại sao phải phân biệt **nén tĩnh (Pre-compression)** và **nén động (On-the-fly)**? Brotli có thang cấp độ từ 0 đến 11. Ở cấp độ 11, Brotli tìm chuỗi lặp cực sâu nên nén siêu nhỏ nhưng tốn CPU khủng khiếp — chỉ thích hợp chạy 1 lần duy nhất lúc build dự án (sinh sẵn file `.js.br`, `.css.br`). Ngược lại, với JSON API hoặc HTML động tạo ra theo từng request, chỉ nên cấu hình Brotli ở **level 4–5** (nhanh tương đương Gzip nhưng vẫn nén gọn hơn 10–15%).',
        ],
        table: {
          headers: ['Thuật toán / Mức nén', 'Dùng cho loại dữ liệu nào?', 'Tỷ lệ nén (so với gốc)', 'Chi phí CPU Server'],
          rows: [
            ['**Gzip (level 6)**', 'Fallback cho client/trình duyệt cũ, API động', 'Giảm **65 – 75%**', 'Thấp, cân bằng tốt'],
            ['**Brotli (level 4–5)**', 'Nén động (on-the-fly) cho HTML SSR và JSON API', 'Giảm **72 – 82%**', 'Thấp – Trung bình (tối ưu cho API)'],
            ['**Brotli (level 11)**', 'Nén trước lúc build (Pre-compressed) cho JS/CSS/SVG tĩnh', 'Giảm **80 – 88%**', '0% lúc phục vụ (đã nén sẵn thành file `.br`)'],
            ['**Zstandard (`zstd`)**', 'Chuẩn nén thế hệ mới (Chrome/Edge/Firefox mới & CDN lớn)', 'Giảm **75 – 84%**', 'Cực thấp, giải nén nhanh gấp 3–4× Gzip'],
            ['**KHÔNG NÉN**', 'Ảnh JPEG/PNG/WebP/AVIF, Video MP4, Font WOFF2, file ZIP', '0% (có thể tăng thêm vài byte)', 'Lãng phí 100% CPU nếu bật nhầm!'],
          ],
        },
      },
      {
        heading: '3. Tối ưu Hình ảnh, Font chữ & Mẫu HTML chuẩn Core Web Vitals',
        paragraphs: [
          'Hình ảnh thường chiếm **50–75% tổng dung lượng** của một trang web. Chuyển từ JPEG/PNG sang **WebP** giảm ngay 25–35%, và sang **AVIF** giảm tới 50% mà mắt thường không thấy suy giảm chất lượng. Kết hợp thuộc tính `srcset` và `sizes` cho phép trình duyệt tự chọn đúng phiên bản ảnh vừa khít độ rộng màn hình thay vì tải ảnh 4K cho màn hình điện thoại 390px.',
          'Đối với font chữ, luôn dùng định dạng nén sẵn **`.woff2`**, cắt bớt các bộ ký tự không dùng tới (**Font Subsetting** — chỉ giữ Latin và Tiếng Việt thay vì mang cả tiếng Trung/Nhật/Ả Rập), và khai báo `font-display: swap` để trình duyệt hiện ngay chữ bằng font hệ thống thay vì để màn hình trắng trơn trong lúc chờ tải font.',
        ],
        table: {
          headers: ['Loại tài nguyên', 'Chiến lược tối ưu tốt nhất', 'Mức cải thiện thực tế'],
          rows: [
            ['HTML, CSS, JS, JSON, SVG', 'Minify + nén **Brotli** (`br`) + `Vary: Accept-Encoding`', 'Giảm **70 – 85%** byte truyền tải'],
            ['Ảnh sản phẩm / bài báo', 'Chuyển sang **AVIF** (fallback WebP) + `srcset` đúng cỡ', 'Giảm **60 – 90%** so với JPEG/PNG gốc'],
            ['Ảnh dưới màn hình (below the fold)', 'Thêm `loading="lazy"` và `decoding="async"`', 'Tiết kiệm **100%** băng thông ở giây đầu'],
            ['Ảnh Hero (LCP) đầu trang', '**KHÔNG** lazy-load! Dùng `fetchpriority="high"` + `<link rel="preload">`', 'Rút ngắn LCP thêm **300 – 1.200ms**'],
            ['Font chữ (`.woff2`)', 'Định dạng `WOFF2` + subset Latin/Tiếng Việt + `font-display: swap`', 'Giảm **60 – 80%**, xóa lỗi tàng hình chữ'],
          ],
        },
        code: {
          language: 'html',
          caption: 'Đoạn HTML chuẩn Production tối ưu đồng thời LCP, CLS và băng thông di động',
          content: `<head>
  <!-- 1. Mở sẵn TCP+TLS tới tối đa 2-4 domain thiết yếu (CDN ảnh & API chính) -->
  <link rel="preconnect" href="https://cdn.shop.vn" crossorigin>
  <!-- 2. Báo trình duyệt kéo ngay ảnh Hero (LCP) với độ ưu tiên cao nhất -->
  <link rel="preload" as="image" href="https://cdn.shop.vn/hero-800.avif" fetchpriority="high">
</head>
<body>
  <!-- Ảnh Hero đầu trang: TUYỆT ĐỐI không lazy-load, đặt sẵn width/height chống nhảy CLS -->
  <picture>
    <source type="image/avif"
            srcset="https://cdn.shop.vn/hero-400.avif 400w, https://cdn.shop.vn/hero-800.avif 800w"
            sizes="(max-width: 600px) 100vw, 800px">
    <img src="https://cdn.shop.vn/hero-800.webp"
         width="800" height="400" fetchpriority="high" alt="Khuyến mãi Flash Sale">
  </picture>

  <!-- Ảnh sản phẩm nằm phía dưới màn hình: bật lazy-load + giải mã bất đồng bộ -->
  <img src="https://cdn.shop.vn/item-1.webp"
       loading="lazy" decoding="async"
       width="300" height="300" alt="Giày chạy bộ">
</body>`,
        },
      },
      {
        heading: '4. Giảm gánh nặng JavaScript (Code Splitting) & Resource Hints đúng liều lượng',
        paragraphs: [
          'Một quy tắc kinh điển của kỹ sư hiệu năng web: **1 MB JavaScript đắt gấp nhiều lần 1 MB ảnh JPEG**. Với ảnh, trình duyệt chỉ cần giải mã pixel trên luồng phụ rồi vẽ lên màn hình. Với JavaScript, sau khi giải nén Brotli, trình duyệt phải **phân tích cú pháp (parse), biên dịch (compile) và thực thi (execute)** toàn bộ mã gốc trên luồng chính (**Main Thread**) — khóa cứng thao tác bấm nút và cuộn trang của người dùng trên điện thoại Android tầm trung.',
          'Cách xử lý tận gốc là **Tree Shaking** (loại bỏ hàm không dùng khi build — ví dụ dùng `date-fns` thay vì ôm cả `moment.js`) và **Route-based Code Splitting** (dùng dynamic `import()` để chỉ tải code của đúng trang khách đang mở). Kết hợp thêm `<link rel="preconnect">` cho 2–4 domain tối quan trọng để triệt tiêu độ trễ bắt tay mạng.',
        ],
      },
      {
        heading: '5. Cắt gọn Payload JSON API, Cấu hình Nginx Brotli & Xóa N+1 Query',
        paragraphs: [
          'Ở tầng Backend, lỗi phổ biến nhất khiến API nặng hàng trăm KB là dùng `SELECT *` trả về cả cột mô tả HTML dài hàng nghìn chữ hoặc nhồi 500 bản ghi vào 1 response không phân trang. Chưa kể lỗi **N+1 Query** (1 query lấy 50 sản phẩm + 50 query lẻ lấy ảnh từng sản phẩm) làm thời gian chờ byte đầu tiên (**TTFB**) phình lên cả giây dù JSON đã nén.',
          'Chuẩn kỹ thuật luôn áp dụng: **Pagination** (Cursor hoặc Offset với `limit=20`), **Field Projection** (chỉ trả đúng field màn hình danh sách cần), dùng `JOIN` hoặc `WHERE id IN (...)` xóa N+1 Query, và cấu hình nén Brotli đúng MIME type ngay trên Nginx/CDN:',
        ],
        code: {
          language: 'nginx',
          caption: 'Cấu hình Nginx Brotli chuẩn Production (nén động lv4 cho API/HTML, phục vụ file .br tĩnh)',
          content: `# Phục vụ file .br đã nén sẵn lúc build (level 11) mà không tốn CPU runtime
brotli_static on;

# Bật nén động cho API JSON & HTML với level 4 (nhanh và gọn)
brotli on;
brotli_comp_level 4;
brotli_min_length 1024; # File < 1 KB không cần nén vì header tốn thêm byte

# CHỈ nén các loại MIME văn bản — TUYỆT ĐỐI loại trừ ảnh JPEG/WebP/AVIF & video MP4
brotli_types
  text/plain text/css text/xml text/javascript
  application/javascript application/json application/xml image/svg+xml;

# Bắt buộc để CDN lưu cache tách biệt giữa bản Brotli, Gzip và bản không nén
gzip_vary on;`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Đặt nhầm `loading="lazy"` lên ảnh Hero Banner đầu trang',
        scenario: 'Đội Frontend viết component `<AppImage>` gắn mặc định `loading="lazy"` cho TẤT CẢ thẻ `<img>` trong toàn bộ dự án để "cho tiện".',
        impact: 'Trình duyệt trì hoãn tải tấm ảnh chính (Hero Banner) cho tới tận sau khi tải xong CSS/JS và tính toán xong khung nhìn → chỉ số **LCP** tụt thảm hại thêm 500ms–1.5 giây!',
        mitigation: 'Component ảnh bắt buộc có prop `priority={true}` cho ảnh đầu trang (bỏ `loading="lazy"`, tự động gắn `fetchpriority="high"`), chỉ bật `loading="lazy"` cho ảnh nằm dưới khung nhìn đầu tiên.',
      },
      {
        title: 'Bật Brotli level 11 nén động (on-the-fly) trên Nginx API Gateway',
        scenario: 'Kỹ sư thấy tài liệu ghi Brotli hỗ trợ tới level 11 nên cấu hình `brotli_comp_level 11;` cho mọi response động.',
        impact: 'Khi lưu lượng Flash Sale tăng lên 2.000 req/s, CPU máy chủ Nginx lập tức chạm ngưỡng 100%, thời gian nén từng JSON tăng vọt lên 150–300ms gây timeout dây chuyền!',
        mitigation: 'Chỉ dùng **Brotli level 11** khi nén trước trong bước CI/CD build (`brotli_static on;`); còn nén động cho HTML/JSON chỉ dùng **level 4–5**.',
      },
      {
        title: 'Trả về bản nén Brotli nhưng quên header `Vary: Accept-Encoding`',
        scenario: 'Origin Server nén Brotli trả qua CDN/Reverse Proxy nhưng không đính kèm header `Vary: Accept-Encoding`.',
        impact: 'CDN cache bản nhị phân Brotli từ request của Chrome rồi vô tình phục vụ nguyên cục nhị phân đó cho một client cũ hoặc bot chỉ hiểu Gzip/không nén → client không giải nén được và hiển thị toàn ký tự rác hoặc trắng trang!',
        mitigation: 'Luôn kiểm tra response từ Origin và CDN có đủ cặp `Content-Encoding` + `Vary: Accept-Encoding`.',
      },
      {
        title: 'Lạm dụng 10+ thẻ `<link rel="preconnect">` và `<link rel="preload">` trong `<head>`',
        scenario: 'Lập trình viên nhét `preconnect` cho mọi domain quảng cáo, chat widget, analytics và `preload` cho 15 ảnh cùng lúc.',
        impact: 'Trình duyệt phải mở hàng loạt phiên TCP+TLS và kéo file không thiết yếu ngay giây đầu tiên, tranh giành băng thông và CPU với chính file CSS và ảnh Hero cốt lõi — làm trang CHẬM hơn!',
        mitigation: 'Chỉ `preconnect` tới tối đa **2–4 origin thiết yếu nhất** (CDN ảnh/font, API chính) và chỉ `preload` đúng 1–2 tài nguyên quyết định LCP.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Xử lý ảnh người dùng upload lên hệ thống',
        junior: 'Lưu nguyên file ảnh 5 MB khách chụp từ điện thoại vào S3 rồi hiển thị thu nhỏ bằng CSS `width: 200px` trên danh sách sản phẩm.',
        senior: 'Đưa ảnh qua Image CDN / Pipeline (Cloudflare Images, Imgproxy, Sharp) tự động resize nhiều kích cỡ `srcset`, bỏ metadata EXIF thừa và chuyển sang **AVIF/WebP**, giảm 95% băng thông.',
      },
      {
        topic: 'Tối ưu JavaScript trên điện thoại cấu hình thấp',
        junior: 'Thấy file `bundle.js` nén Brotli từ 2.5 MB xuống còn 500 KB là yên tâm nghĩ trang đã rất nhẹ.',
        senior: 'Hiểu rằng CPU điện thoại vẫn phải parse & thực thi đủ 2.5 MB JS gốc nên dùng **Bundle Analyzer + Code Splitting + Tree Shaking** để cắt giảm kích thước JS gốc (uncompressed) xuống dưới 300 KB cho màn hình đầu.',
      },
      {
        topic: 'Cấu hình nén Brotli trên Production',
        junior: 'Bật `brotli_comp_level 11` nén động cho mọi loại file kể cả `.jpg`, `.png`, `.mp4`.',
        senior: 'Pre-compress file tĩnh JS/CSS ở level 11 lúc build, dùng level 4–5 cho HTML/JSON động, loại trừ toàn bộ MIME nhị phân đã nén sẵn và đảm bảo có `Vary: Accept-Encoding`.',
      },
      {
        topic: 'Thiết kế API danh sách cho Mobile & Web',
        junior: 'Tái sử dụng API chi tiết trả về nguyên 50 trường dữ liệu kèm cả mảng bình luận cho màn hình danh sách.',
        senior: 'Tách DTO riêng gọn nhẹ cho danh sách (Projection), bắt buộc Pagination (`limit=20`) và xóa sạch N+1 Query bằng `JOIN` hoặc batch loading.',
      },
    ],
    myths: [
      {
        myth: 'Bật nén Gzip hoặc Brotli cho ảnh JPEG/PNG/WebP trên Nginx sẽ giúp ảnh nhẹ hơn nữa.',
        truth: 'Hoàn toàn vô ích và phản tác dụng! JPEG, PNG, WebP, AVIF, WOFF2 và MP4 đều đã được nén bằng thuật toán chuyên dụng; nén thêm bằng Gzip/Brotli hầu như không giảm được byte nào mà còn đốt CPU server.',
      },
      {
        myth: 'Gắn `loading="lazy"` cho 100% ảnh trên trang sẽ luôn giúp trang đạt điểm 100 Lighthouse.',
        truth: 'Sai hoàn toàn với ảnh nằm trong khung nhìn đầu tiên (above the fold)! Gắn lazy-load cho ảnh Hero banner khiến trình duyệt trì hoãn tải nó, làm điểm **LCP** giảm nặng.',
      },
      {
        myth: 'Chỉ cần nén JavaScript bằng Brotli nhỏ lại là điện thoại giá rẻ sẽ hết giật lag.',
        truth: 'Brotli chỉ tiết kiệm thời gian tải qua mạng. Khi tới máy, trình duyệt vẫn phải giải nén và chạy toàn bộ kích thước gốc trên Main Thread — muốn mượt (tốt INP) bắt buộc phải giảm lượng JS gốc bằng Code Splitting.',
      },
      {
        myth: 'Đặt càng nhiều `<link rel="preconnect">` cho mọi domain bên thứ 3 thì trang càng tải nhanh.',
        truth: 'Mỗi kết nối `preconnect` tiêu tốn CPU bắt tay TLS và chiếm băng thông khởi tạo; đặt quá 4 domain sẽ cạnh tranh trực tiếp với CSS/JS cốt lõi, làm chậm tốc độ hiển thị đầu trang.',
      },
    ],
    references: [
      { label: 'web.dev — Optimize Largest Contentful Paint (LCP)', url: 'https://web.dev/articles/optimize-lcp' },
      { label: 'MDN — HTTP Compression & Content-Encoding', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Compression' },
      { label: 'web.dev — Establish network connections early (preconnect)', url: 'https://web.dev/articles/preconnect-and-dns-prefetch' },
      { label: 'web.dev — Choose the right image format (AVIF & WebP)', url: 'https://web.dev/articles/choose-the-right-image-format' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee & Tiki Mobile Web',
      tag: '4G Optimization & WebP/AVIF',
      title: 'Cắt giảm hơn 70% dung lượng trang danh mục để khách 4G vùng nông thôn vẫn lướt mượt',
      story:
        'Trên một trang tìm kiếm Shopee/Tiki hiển thị hơn 50 ảnh sản phẩm cùng lúc. Nếu giữ ảnh JPEG gốc 200 KB thì riêng phần ảnh đã ngốn 10 MB! Các sàn TMĐT tự động chuyển đổi toàn bộ ảnh qua Image CDN sang **WebP/AVIF** cắt đúng ô vuông nhỏ (~15–25 KB/ảnh), bật `loading="lazy"` cho các hàng dưới, chia nhỏ gói JS theo từng luồng (Trang chủ / Chi tiết / Giỏ hàng) và nén toàn bộ API JSON bằng **Brotli**, đưa thời gian LCP trên mạng 4G xuống dưới 1.5 giây.',
      takeaway: 'Trong thương mại điện tử, cứ rút ngắn được 100ms tốc độ tải trang có thể kéo tăng thêm ~1% tỷ lệ chuyển đổi đơn hàng.',
    },
    {
      app: 'VNExpress',
      tag: 'LCP, CLS & Font Subsetting',
      title: 'Giữ màn hình báo điện tử không bị nhảy chữ (CLS) và hiện ảnh bìa tức thì',
      story:
        'Với hàng triệu độc giả đọc báo bằng điện thoại trên mạng di động mỗi sáng, VNExpress tối ưu ảnh đại diện bài viết đầu trang bằng kích thước responsive vừa khung nhìn, không lazy-load ảnh chính, chừa sẵn khung kích thước (`width`/`height` hoặc `aspect-ratio`) cho cả ảnh lẫn khung quảng cáo để tránh trượt dòng chữ lúc đang đọc (CLS), đồng thời nén HTML/CSS/JS bằng Brotli qua CDN.',
      takeaway: 'Tối ưu tốc độ không chỉ là "tải nhanh" (LCP) mà còn phải "ổn định khung hình" (CLS) để người dùng không bấm nhầm nút vì trang bị giật nhảy.',
    },
    {
      app: 'Cloudflare Global Network',
      tag: 'Brotli & Zstd at Scale',
      title: 'Tiết kiệm hàng chục phần trăm băng thông Internet toàn cầu nhờ nén hiện đại ở tầng Edge',
      story:
        'Cloudflare công bố việc chuyển từ Gzip sang **Brotli** (và gần đây là **Zstandard**) ở tầng Edge giúp giảm trung bình thêm 15–25% kích thước payload cho HTML, CSS, JS và JSON trên hàng triệu website. Đặc biệt, Cloudflare áp dụng chiến lược tách bạch: nén động mức trung bình (level 4) cho nội dung tạo theo thời gian thực để giữ độ trễ CPU dưới vài mili-giây, trong khi nén tối đa (level 11) cho tài nguyên tĩnh được lưu cache lâu dài.',
      takeaway: 'Chọn đúng mức nén theo tính chất dữ liệu (Tĩnh = level cao cache lâu; Động = level vừa tối ưu CPU) là bài toán cân bằng kinh điển của hệ thống lớn.',
    },
  ],
  lab: {
    summary: 'Thực hành đo trực tiếp dung lượng nén Brotli vs không nén, kiểm tra header `Content-Encoding` / `Vary` bằng `curl.exe` trên Windows PowerShell và phân tích Transferred Size / Core Web Vitals trên Chrome DevTools.',
    tools: ['Windows PowerShell', 'curl.exe', 'Chrome DevTools (Network & Lighthouse)'],
    steps: [
      {
        title: 'Bước 1: Đo kích thước trang HTML khi KHÔNG yêu cầu nén bằng `curl.exe`',
        instruction: 'Mở Windows PowerShell và chạy lệnh sau để đo chính xác số byte truyền qua mạng khi client không gửi header `Accept-Encoding`.',
        command: 'curl.exe -s -o NUL -w "Khong nen: %{size_download} bytes" https://vnexpress.net',
        expectedOutput: 'Khong nen: 248320 bytes',
        tip: 'Trên Windows PowerShell luôn gõ rõ `curl.exe` (nếu chỉ gõ `curl` PowerShell sẽ chạy nhầm lệnh `Invoke-WebRequest`) và dùng `NUL` thay cho `/dev/null`.',
      },
      {
        title: 'Bước 2: So sánh khi bật nén Brotli (`Accept-Encoding: br`) bằng `curl.exe`',
        instruction: 'Gửi lại đúng URL đó nhưng thêm header `Accept-Encoding: br` để xem dung lượng giảm ngoạn mục tới mức nào.',
        command: 'curl.exe -s -H "Accept-Encoding: br" -o NUL -w "Nen Brotli: %{size_download} bytes" https://vnexpress.net',
        expectedOutput: 'Nen Brotli: 49180 bytes',
        tip: 'Từ ~248 KB tụt xuống ~49 KB — giảm ngay ~80% dung lượng chỉ bằng 1 dòng header thương lượng nén!',
      },
      {
        title: 'Bước 3: Kiểm tra cặp header `Content-Encoding` và `Vary` của máy chủ',
        instruction: 'Dùng `curl.exe -sI` (chỉ lấy HTTP Response Headers) kết hợp `Select-String` của PowerShell để kiểm tra server có khai báo đủ thuật toán nén và `Vary: Accept-Encoding` hay không.',
        command: 'curl.exe -sI -H "Accept-Encoding: br, gzip" https://vnexpress.net | Select-String -Pattern "content-encoding|vary"',
        expectedOutput: 'content-encoding: br\nvary: Accept-Encoding',
        tip: 'Nếu thấy `content-encoding: br` mà thiếu `vary: Accept-Encoding`, hệ thống CDN rất dễ cache nhầm bản nén cho client không hỗ trợ.',
      },
      {
        title: 'Bước 4: Soi "Transferred" vs "Resource Size" và cột Priority trong Chrome DevTools',
        instruction: 'Mở Chrome → nhấn `F12` → chọn tab **Network** → tích **Disable cache** → chuột phải vào tiêu đề bảng chọn thêm cột **Priority** → nhấn `F5` tải lại trang. Ở cột **Size**, số dòng trên là dung lượng thật qua mạng (đã nén), số dòng dưới là dung lượng gốc sau khi giải nén (ví dụ 85 KB / 360 KB).',
      },
      {
        title: 'Bước 5: Đo Core Web Vitals thực tế trên mạng giả lập 4G bằng Lighthouse',
        instruction: 'Chuyển sang tab **Lighthouse** trong Chrome DevTools → chọn chế độ **Mobile** → tích **Performance** → bấm **Analyze page load**. Quan sát chỉ số **LCP**, **CLS**, mục **Serve images in next-gen formats** và **Reduce unused JavaScript** để xem cơ hội cắt giảm byte thực tế.',
      },
    ],
    reflectionQuestions: [
      'Tại sao phải đặt sẵn thuộc tính `width` và `height` (hoặc `aspect-ratio`) cho thẻ `<img>` dù ảnh đã được tối ưu nhẹ sang AVIF?',
      'Sự khác nhau cốt lõi giữa `<link rel="preconnect">` và `<link rel="preload">` là gì, và khi nào dùng cái nào?',
      'Nếu bạn thấy trong Chrome DevTools một file JS có Transferred Size = 180 KB nhưng Resource Size = 950 KB, điều đó cảnh báo gì cho điện thoại Android cấu hình thấp?',
      'Vì sao trên Windows PowerShell ta phải dùng `curl.exe` và `-o NUL` thay vì `curl` và `/dev/null`?',
    ],
  },
  quiz: [
    {
      id: 'm9-04-q1',
      kind: 'single',
      prompt: 'Cặp HTTP Header nào dùng để trình duyệt và máy chủ thương lượng nén dữ liệu bằng Brotli (`br`) hoặc Gzip?',
      options: [
        'Content-Type (Client gửi) và Accept-Charset (Server trả về)',
        'Accept-Encoding (Client) và Content-Encoding (Server)',
        'Cache-Control (Client thương lượng) và ETag (Server xác nhận)',
        'Transfer-Encoding (Client yêu cầu) và Content-Length (Server trả)',
      ],
      correctIndex: 1,
      explanation: 'Client báo các thuật toán nó hiểu qua `Accept-Encoding: br, gzip`; Server chọn thuật toán nén rồi khai báo trong `Content-Encoding: br` (kèm `Vary: Accept-Encoding`).',
    },
    {
      id: 'm9-04-q2',
      kind: 'single',
      prompt: 'Loại tài nguyên nào sau đây **KHÔNG NÊN** bật nén Gzip/Brotli trên Nginx/CDN vì vô tác dụng và lãng phí CPU?',
      options: [
        'application/json và các phản hồi API dạng văn bản thuần',
        'text/javascript, text/css và tài liệu HTML động',
        'image/webp, image/avif và video/mp4',
        'image/svg+xml và các tập tin đồ họa vector dạng XML',
      ],
      correctIndex: 2,
      explanation: 'WebP, AVIF, JPEG, MP4 và WOFF2 là các định dạng nhị phân đã nén sẵn; nén thêm bằng Gzip/Brotli không giảm được byte nào mà còn đốt CPU. Riêng `image/svg+xml` là văn bản XML nên nén Brotli cực kỳ hiệu quả!',
    },
    {
      id: 'm9-04-q3',
      kind: 'incident',
      context: 'Đội Frontend vừa thêm mặc định `loading="lazy"` vào component `<Image>` dùng chung cho 100% ảnh trên toàn bộ trang chủ. Sau khi deploy, điểm Google Lighthouse không tăng mà chỉ số LCP (Largest Contentful Paint) lại tụt thảm hại từ 1.7s xuống 3.3s!',
      prompt: 'Nguyên nhân trực tiếp gây tụt chỉ số LCP là gì?',
      options: [
        'Thuộc tính `loading="lazy"` buộc trình duyệt chuyển đổi định dạng ảnh AVIF sang PNG trước khi vẽ ra màn hình',
        'Gắn nhầm `loading="lazy"` cho ảnh Hero trên màn hình đầu khiến trình duyệt trì hoãn tải nó',
        'Trình duyệt Chrome bỏ qua cơ chế nén Brotli khi phát hiện ảnh có thuộc tính `loading="lazy"` nằm trong thẻ chính',
        'Sử dụng `loading="lazy"` ngăn trình duyệt tạo kết nối HTTP/2 song song nên toàn bộ ảnh phải tải tuần tự từng tấm',
      ],
      correctIndex: 1,
      explanation: 'Ảnh nằm trong khung nhìn đầu tiên (above the fold / ảnh LCP) phải được trình duyệt tải ngay ở độ ưu tiên cao nhất (`fetchpriority="high"`), tuyệt đối không đặt `loading="lazy"`.',
    },
    {
      id: 'm9-04-q4',
      kind: 'single',
      prompt: 'Thẻ `<link rel="preconnect" href="https://cdn.shop.vn">` giúp tiết kiệm thời gian ở công đoạn nào?',
      options: [
        'Tải sẵn toàn bộ ảnh và file JavaScript từ domain đó vào bộ nhớ đệm trình duyệt trước khi phân tích HTML',
        'Mở sớm DNS Lookup, TCP và TLS Handshake tới domain đó trước khi cần tải tài nguyên',
        'Bỏ qua bước kiểm tra CORS Preflight và tái sử dụng chứng chỉ TLS của trang chính cho mọi domain phụ',
        'Tự động nén trước toàn bộ tài nguyên tĩnh trên CDN sang định dạng Brotli ngay khi người dùng vừa vào trang',
      ],
      correctIndex: 1,
      explanation: '`preconnect` khởi tạo sớm kết nối mạng (DNS + TCP + TLS) tới 2–4 origin thiết yếu, giúp tiết kiệm 100–250ms khi trình duyệt phát hiện ảnh hoặc API nằm trên domain đó.',
    },
    {
      id: 'm9-04-q5',
      kind: 'single',
      prompt: 'Kỹ thuật **Code Splitting** trong các ứng dụng React/Vue/Next.js giải quyết vấn đề cốt lõi nào?',
      options: [
        'Tách bundle JS lớn thành các chunk nhỏ theo trang/tính năng để chỉ tải và chạy phần cần dùng',
        'Tự động loại bỏ khoảng trắng và nén mã nguồn JavaScript ở cấp độ nhị phân thay cho thuật toán Brotli',
        'Chuyển toàn bộ đoạn mã xử lý giao diện sang chạy trong Web Worker để tránh dùng bộ nhớ trên Main Thread',
        'Gộp toàn bộ thư viện bên thứ ba vào một tệp duy nhất để giảm số lượng yêu cầu HTTP trong lần tải đầu tiên',
      ],
      correctIndex: 0,
      explanation: 'Code Splitting giảm mạnh lượng JavaScript gốc phải tải và chạy trên Main Thread ở lần mở trang đầu tiên, cải thiện đồng thời tốc độ tải lẫn độ mượt tương tác (INP).',
    },
    {
      id: 'm9-04-q6',
      kind: 'incident',
      context: 'Trong đợt Flash Sale, đội Ops vừa bật `brotli_comp_level 11` nén động cho mọi API JSON trên Nginx và quên cấu hình `Vary: Accept-Encoding`. Lập tức CPU Nginx vọt lên 100% gây timeout 504, đồng thời một số thiết bị IoT/client cũ nhận về toàn ký tự nhị phân rác!',
      prompt: 'Cách khắc phục triệt để cả hai sự cố trên là gì?',
      options: [
        'Tắt hẳn tính năng nén trên Nginx và tăng gấp đôi số lõi CPU để trả thẳng JSON thô cho mọi loại thiết bị',
        'Hạ nén động xuống Brotli level 4–5 (level 11 cho file tĩnh nén sẵn) và thêm `Vary: Accept-Encoding`',
        'Chuyển toàn bộ API sang nén Gzip level 9 động cho mọi request và thêm header `Cache-Control: no-transform`',
        'Nâng mức nén động lên cao nhất kèm giới hạn kích thước JSON tối thiểu 1 MB để tránh nén các gói tin nhỏ',
      ],
      correctIndex: 1,
      explanation: 'Brotli level 11 nén động đốt CPU cực mạnh nên chỉ dùng cho static pre-compression; API động dùng level 4–5 là tối ưu. Đồng thời `Vary: Accept-Encoding` ngăn CDN phục vụ nhầm bản nhị phân Brotli cho client không hỗ trợ.',
    },
  ],
  interview: [
    {
      question: 'Tại sao nén ảnh giảm được dung lượng mạng, nhưng nén file JavaScript khổng lồ bằng Brotli vẫn có thể khiến điện thoại Android tầm trung bị giật lag?',
      answer:
        'Brotli chỉ thu nhỏ **số byte truyền qua mạng** (Transferred Size). Khi tới thiết bị, trình duyệt vẫn phải giải nén, **parse (phân tích cú pháp), compile (biên dịch) và execute (thực thi)** toàn bộ kích thước gốc của JavaScript trên luồng chính (**Main Thread**). Do đó **1 MB JavaScript chậm hơn nhiều lần so với 1 MB ảnh** — bắt buộc phải giảm lượng JS gốc bằng Tree Shaking, Code Splitting và loại bỏ thư viện thừa.',
    },
    {
      question: 'Phân biệt vai trò của `loading="lazy"`, `fetchpriority="high"`, `<link rel="preconnect">` và `<link rel="preload">` khi tối ưu LCP?',
      answer:
        '- `preconnect`: Mở sớm đường ống mạng (DNS+TCP+TLS) tới 2–4 origin thiết yếu (chưa tải file).\n- `preload`: Ép trình duyệt tải sớm 1 tài nguyên cụ thể (như ảnh Hero ẩn trong CSS hoặc font WOFF2) ngay khi đọc `<head>`.\n- `fetchpriority="high"`: Gắn trực tiếp lên thẻ `<img>` Hero để nâng độ ưu tiên tải lên mức cao nhất.\n- `loading="lazy"`: Chỉ dùng cho ảnh nằm dưới màn hình (below the fold) để nhường băng thông cho ảnh Hero; tuyệt đối KHÔNG gắn lên ảnh LCP.',
    },
    {
      question: 'Bạn sẽ xử lý ra sao nếu phát hiện 1 API danh sách sản phẩm trả về JSON 600 KB và mất 900ms TTFB?',
      answer:
        'Tôi sẽ xử lý theo 3 lớp: (1) **Database**: kiểm tra EXPLAIN và loại bỏ N+1 Query (gộp bằng `JOIN` hoặc `IN (...)`), đánh index đúng điều kiện lọc để kéo TTFB xuống dưới 100ms; (2) **Payload Shape**: áp dụng Pagination (20–30 item/lần) và Field Projection (loại bỏ mô tả HTML dài, review, trường nội bộ thừa) thu gọn JSON gốc xuống ~10 KB; (3) **Transport**: bật nén động Brotli level 4–5 kèm `Vary: Accept-Encoding` và cache ngắn ở CDN/Redis nếu là danh sách công khai.',
    },
  ],
  deliverable: {
    title: 'Kế hoạch "giảm cân" toàn diện cho trang tin tức nặng 8.5 MB (LCP 7.0s → ≤ 1.5s)',
    brief: 'Một trang tin tức hiện tại tải mất 7.0 giây trên mạng 4G với số liệu Chrome DevTools:\n- `app.js`: 2.4 MB (chưa nén, chứa cả thư viện vẽ biểu đồ & trình soạn thảo CMS của Admin)\n- 1 ảnh bìa bài báo (Hero): JPEG 1.8 MB (kích thước 3000×2000px), đang bị gắn `loading="lazy"` và thiếu `width`/`height`\n- 12 ảnh minh họa nằm bên dưới bài: tổng 4.0 MB định dạng PNG\n- API `GET /article/123`: 300 KB JSON chưa nén (trả kèm toàn bộ 500 bình luận cũ bằng 500 query lẻ).\nHãy viết kế hoạch tối ưu gồm 4 hạng mục cụ thể kèm ước tính dung lượng mới và tác động lên LCP, INP, CLS.',
    rubric: [
      '25% JavaScript: Áp dụng Code Splitting (tách CMS Admin & Chart) + Tree Shaking + Pre-compress Brotli level 11 cho `app.js`',
      '25% Ảnh Hero (LCP & CLS): Resize về ~800px + AVIF/WebP + `srcset`, BỎ `loading="lazy"`, thêm `fetchpriority="high"`, `<link rel="preload">` và `width`/`height`',
      '25% 12 ảnh dưới bài: Chuyển sang AVIF/WebP đúng kích thước (~35–40 KB/ảnh) + gắn `loading="lazy"` và `decoding="async"`',
      '25% Backend API: Tách bình luận sang phân trang `GET /comments?limit=10`, sửa N+1 Query, bỏ field thừa và bật Brotli động level 4–5 kèm `Vary: Accept-Encoding`',
    ],
    sampleSolution: '1) **JavaScript (`app.js`: 2.4 MB → ~90 KB):**\n- Tách toàn bộ code CMS Admin và thư viện biểu đồ ra chunk riêng bằng Route-based Code Splitting (`dynamic import`), loại bỏ thư viện thừa bằng Tree Shaking → JS gốc còn ~380 KB.\n- Pre-compress bằng Brotli level 11 lúc build (`brotli_static on`) → dung lượng tải xuống chỉ còn **~90 KB**, giảm mạnh thời gian parse trên Main Thread (cải thiện **INP**).\n\n2) **Ảnh bìa Hero (1.8 MB → ~45 KB, tối ưu LCP & CLS):**\n- Đưa qua Image CDN resize nhiều cỡ (`400w`, `800w`) ở định dạng AVIF (fallback WebP) → trên điện thoại chỉ còn **~35–45 KB**.\n- **Xóa ngay `loading="lazy"`**, bổ sung `fetchpriority="high"`, thêm `<link rel="preconnect">` tới Image CDN + `<link rel="preload" as="image">` trong `<head>`.\n- Khai báo rõ `width="800" height="533"` để khóa cứng khung hình (kéo **CLS về 0**).\n\n3) **12 ảnh minh họa dưới bài (4.0 MB → 0 KB lúc tải đầu):**\n- Đổi từ PNG sang AVIF/WebP đúng độ rộng cột bài viết (~35 KB/ảnh).\n- Gắn `loading="lazy" decoding="async"` kèm `width`/`height` → lúc mở trang ban đầu tốn **0 KB**, chỉ tải khi độc giả cuộn xuống gần tới ảnh.\n\n4) **API bài viết (`GET /article/123`: 300 KB → ~6 KB):**\n- Sửa N+1 Query bằng 1 câu truy vấn `JOIN`/`IN`, dùng Projection loại bỏ các trường nội bộ không hiển thị.\n- Tách 500 bình luận sang endpoint phân trang riêng `GET /article/123/comments?limit=10` (chỉ gọi khi khách cuộn tới khu vực bình luận).\n- Bật nén động **Brotli level 4** kèm `Vary: Accept-Encoding` → JSON thu gọn còn **~6 KB**.\n\n**Tổng kết kết quả dự kiến:** Dung lượng tải ban đầu giảm từ **8.5 MB → ~150 KB (-98%)**, chỉ số **LCP** trên mạng 4G tụt từ 7.0 giây xuống còn **~1.1–1.3 giây** (đạt chuẩn Xanh toàn diện)!',
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu đặt `<link rel="preconnect">` tới 10 domain khác nhau trong thẻ `<head>`, trang web có nhanh gấp 10 lần không?',
      expectedPoints: 'NGƯỢC LẠI! Mở 10 kết nối DNS+TCP+TLS cùng lúc ngay giây đầu tiên sẽ tranh giành băng thông và CPU với chính file CSS, JS và ảnh Hero cốt lõi; hơn nữa trình duyệt tự đóng các kết nối không dùng sau vài giây gây lãng phí. Chỉ nên `preconnect` tối đa **2–4 domain thực sự thiết yếu** (như CDN ảnh/font và API chính).',
    },
    {
      role: 'Security Lead',
      question: 'Khi bạn triển khai dịch vụ nén HTTP (Brotli/Gzip) và hệ thống Image Resize tự động cho ảnh người dùng upload, cần đề phòng 2 rủi ro bảo mật nghiêm trọng nào?',
      expectedPoints: '(1) **Decompression Bomb (Image/Zip Bomb) & SSRF ở Image Proxy**: Kẻ tấn công tải lên file PNG nhỏ nhưng giải nén ra kích thước 50.000×50.000px làm tràn RAM server resize, hoặc lợi dụng tham số `?url=...` để dò quét mạng nội bộ → phải giới hạn tối đa số pixel/dung lượng, strip EXIF (xóa GPS người dùng) và ký URL/allow-list domain nguồn. (2) **Tấn công BREACH** khi nén động HTML chứa đồng thời dữ liệu bí mật (CSRF token) và input phản xạ từ người dùng → tách bí mật hoặc dùng kỹ thuật mask CSRF token theo từng request.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao nếu server trả về bản nén Brotli nhưng lại quên đặt header `Vary: Accept-Encoding`, hệ thống CDN có thể gây lỗi trắng trang cho một bộ phận người dùng?',
      expectedPoints: 'Nếu thiếu `Vary: Accept-Encoding`, CDN chỉ lấy URL làm khóa cache → nó lưu bản nhị phân đã nén Brotli từ request của Chrome rồi phục vụ nguyên bản nhị phân đó cho một client/bot cũ chỉ hiểu Gzip hoặc không nén → client không giải nén được và hiển thị ký tự rác hoặc trắng trang! Ngoài ra khi bật nén động phải theo dõi CPU Nginx để tránh đặt nhầm level 11 gây nghẽn toàn cụm.',
    },
  ],
};

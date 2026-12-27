import type { Lesson } from '../../types';

export const m7_04_api_gateway: Lesson = {
  slug: 'm7-04-api-gateway',
  module: 7,
  order: 4,
  code: '7.4',
  title: 'API Gateway & BFF',
  subtitle:
    'Một cửa vào duy nhất cho cả hệ thống Microservices: định tuyến thông minh, xác thực JWT tập trung, Rate Limit, Logging và mẫu BFF (Backend for Frontend) tách riêng cho Web và Mobile.',
  minutes: 22,
  level: 'intermediate',
  simulator: 'rate-limiter',
  practicalGoal: {
    goal: 'Tự tay thiết kế kiến trúc cổng vào API Gateway mỏng nhẹ cho hệ thống nhiều dịch vụ và xây lớp BFF tách biệt cho Web/Mobile giúp giảm độ trễ 4G, tránh lặp code bảo mật và chịu lỗi mượt mà khi dịch vụ phụ gặp sự cố.',
    applications: [
      {
        situation: 'App Mobile (Grab/Shopee/ngân hàng) mở màn hình chính cần gọi 6–10 Microservices cùng lúc trên mạng 4G chập chờn',
        howYouUseIt: 'Dựng Mobile BFF gom song song các lời gọi trong mạng nội bộ (< 5 ms), lọc bỏ 80% trường JSON dư thừa và chỉ trả 1 response gọn nhẹ.',
      },
      {
        situation: 'Hệ thống có 15 Microservices và team nào cũng phải tự viết lại middleware kiểm tra JWT, Rate Limit và CORS',
        howYouUseIt: 'Đưa toàn bộ Cross-Cutting Concerns lên API Gateway (Kong, AWS API Gateway, Envoy), xóa header giả mạo từ ngoài và gắn `X-Request-Id` xuyên suốt.',
      },
      {
        situation: 'Một tính năng phụ (gợi ý mua thêm hoặc đánh giá sao) bị treo 10 giây làm trắng màn hình cả trang sản phẩm',
        howYouUseIt: 'Áp dụng Graceful Degradation trong BFF bằng timeout ngắn + `Promise.allSettled()` để trả dữ liệu cốt lõi ngay lập tức kèm fallback an toàn.',
      },
    ],
    usedBy: ['Backend Developer', 'Mobile / Frontend Developer', 'Solutions Architect', 'DevOps / SRE'],
  },
  outcomes: [
    'Phân biệt chính xác vai trò giữa Reverse Proxy (Nginx), API Gateway (Kong, Envoy, AWS API Gateway) và BFF (Backend for Frontend)',
    'Thiết kế lớp Cross-Cutting Concerns tại API Gateway: xác thực JWT bằng JWKS, Rate Limiting, xóa header giả mạo và Distributed Tracing (`X-Request-Id`)',
    'Xây dựng mẫu BFF tách riêng cho Web Desktop và Mobile App, xử lý API Composition song song có Graceful Degradation khi xảy ra Partial Failure',
    'Nhận diện và phòng tránh bẫy kiến trúc "God Gateway" cũng như chọn đúng thời điểm dùng Monolith + Nginx thay vì Over-engineering',
  ],
  nodes: [
    { id: 'web', kind: 'browser', label: 'Web App (React)', sublabel: 'Màn lớn · cần bảng 50 cột', x: 115, y: 115 },
    { id: 'mobile', kind: 'phone', label: 'Mobile App (4G)', sublabel: 'Mạng di động · cần JSON gọn', x: 115, y: 345 },
    { id: 'auth', kind: 'cache', label: 'JWKS + Redis Limit', sublabel: 'Public Key & Bộ đếm Quota', x: 380, y: 95 },
    { id: 'gw', kind: 'lb', label: 'API Gateway', sublabel: 'Auth · Limit · Trace · Route', x: 380, y: 235 },
    { id: 'bff_web', kind: 'server', label: 'Web BFF', sublabel: 'Gom API cho Desktop', x: 625, y: 115 },
    { id: 'bff_mob', kind: 'server', label: 'Mobile BFF', sublabel: 'Cắt gọn payload 4G', x: 625, y: 345 },
    { id: 'svc_order', kind: 'server', label: 'Microservices nội bộ', sublabel: 'User · Order · Promo · Rating', x: 865, y: 235 },
  ],
  edges: [
    { from: 'web', to: 'gw', label: 'HTTPS + JWT' },
    { from: 'mobile', to: 'gw', label: 'HTTPS + JWT' },
    { from: 'gw', to: 'auth', label: 'Verify JWKS & Quota', dashed: true },
    { from: 'gw', to: 'bff_web', label: '/web/*' },
    { from: 'gw', to: 'bff_mob', label: '/mobile/*' },
    { from: 'bff_web', to: 'svc_order', label: 'gRPC/HTTP gom bảng lớn' },
    { from: 'bff_mob', to: 'svc_order', label: 'gRPC/HTTP song song gọn nhẹ' },
  ],
  steps: [
    {
      title: 'Vấn đề #1: Mobile App phải tự gọi 8 Microservices rời rạc qua mạng 4G!',
      shortTitle: 'Gọi 8 vòng 4G',
      phase: 'problem',
      body: 'Khi công ty tách hệ thống thành nhiều Microservices (`user`, `order`, `promo`, `wallet`, `rating`), nếu để Mobile App gọi thẳng từng địa chỉ riêng lẻ: điện thoại phải mở nhiều kết nối TLS/HTTP qua mạng 4G có độ trễ cao (60–120 ms/vòng), cực kỳ hao pin và mở màn hình chính chậm rì!',
      visibleNodes: ['web', 'mobile', 'svc_order'],
      highlight: ['mobile', 'svc_order'],
      packets: [
        { from: 'mobile', to: 'svc_order', type: 'request', label: '8 request rời rạc qua 4G!' },
        { from: 'svc_order', to: 'mobile', type: 'error', label: 'Mất 800 ms + lộ cấu trúc nội bộ' },
      ],
      metrics: { 'Số request Mobile': '8 request / 1 màn hình', 'Độ trễ mạng 4G': '600–1.200 ms' },
    },
    {
      title: 'Vấn đề #2: Cả 8 Microservices đều phải lặp lại code Auth, Rate Limit & Log!',
      shortTitle: 'Lặp lại Auth',
      phase: 'problem',
      body: 'Không chỉ chậm, mỗi Microservice (viết bằng Go, Java, Node.js, Python khác nhau) đều phải tự cài đặt lại phần kiểm tra chữ ký JWT, giới hạn tốc độ gọi API, xử lý CORS và ghi log truy cập. Chỉ cần 1 đội quên cập nhật luật bảo mật là cả hệ thống hở sườn!',
      visibleNodes: ['web', 'mobile', 'svc_order'],
      highlight: ['svc_order'],
      packets: [
        { from: 'web', to: 'svc_order', type: 'request', label: 'Mỗi service tự check JWT...' },
        { from: 'mobile', to: 'svc_order', type: 'error', label: 'Lặp code bảo mật ở 8 nơi!' },
      ],
      metrics: { 'Code lặp lại': 'Auth + Rate Limit × 8 team', 'Rủi ro bảo mật': 'Rất cao khi đổi chính sách' },
    },
    {
      title: 'Bước 1: Dựng API Gateway làm "Cổng hải quan duy nhất" cho toàn hệ thống',
      shortTitle: 'Cổng duy nhất',
      phase: 'setup',
      body: 'Ta đặt một **API Gateway** (như Kong, Apache APISIX, Envoy hoặc AWS API Gateway) đứng chắn phía trước toàn bộ Microservices. Mọi client bên ngoài chỉ biết duy nhất 1 địa chỉ `https://api.shop.vn` — bên trong bạn đổi IP, đổi cổng hay tách thêm dịch vụ cũng không ảnh hưởng gì tới App!',
      visibleNodes: ['web', 'mobile', 'gw', 'svc_order'],
      highlight: ['gw'],
      packets: [
        { from: 'web', to: 'gw', type: 'request', label: 'GET https://api.shop.vn/web/orders' },
        { from: 'mobile', to: 'gw', type: 'request', label: 'GET https://api.shop.vn/mobile/home' },
        { from: 'gw', to: 'svc_order', type: 'request', label: 'Định tuyến vào mạng riêng VPC' },
      ],
      metrics: { 'Điểm vào (Entry Point)': '1 domain duy nhất', 'Ẩn hạ tầng': 'IP nội bộ khóa kín sau VPC' },
    },
    {
      title: 'Bước 2: Xác thực JWT bằng JWKS & Chặn Rate Limit ngay tại biên',
      shortTitle: 'JWT & Limit',
      phase: 'setup',
      body: 'Trước khi cho phép request đi sâu vào bên trong, API Gateway kiểm tra chữ ký **JWT** bằng Public Key tải từ `/.well-known/jwks.json` (cache ngay trên RAM) và tra hạn mức **Rate Limit** trong Redis. Token giả bị chặn tức thì bằng `401`, spam quá tốc độ bị chặn ngay bằng `429` — Microservices phía sau không tốn 1% CPU nào!',
      callouts: [
        {
          kind: 'key',
          title: 'Xóa sạch Header nội bộ giả mạo (Strip & Overwrite)',
          text: 'API Gateway PHẢI xóa mọi header như `X-User-Id` hay `X-Roles` do hacker cố tình gửi từ ngoài Internet, rồi mới tự ghi giá trị thật trích từ JWT đã xác minh!',
        },
      ],
      visibleNodes: ['mobile', 'auth', 'gw', 'svc_order'],
      highlight: ['gw', 'auth'],
      packets: [
        { from: 'mobile', to: 'gw', type: 'request', label: 'Bearer eyJhbG... (100 req/s)' },
        { from: 'gw', to: 'auth', type: 'dns', label: 'Verify RS256 + Check Redis Quota' },
        { from: 'gw', to: 'mobile', type: 'error', label: '401 / 429 nếu không hợp lệ' },
      ],
      metrics: { 'Xác thực JWT': 'Offline qua JWKS RAM (< 0.2 ms)', 'Chống spam': 'Chặn 429 ngay tại biên' },
    },
    {
      title: 'Bước 3: Gắn `X-Request-Id` để truy vết xuyên suốt mọi Microservice',
      shortTitle: 'Gắn Trace ID',
      phase: 'solution',
      body: 'Với request hợp lệ, API Gateway sinh một mã định danh duy nhất `X-Request-Id: req_9f1a8c` (Correlation ID) rồi đính kèm cùng `X-User-Id: 8841` đẩy xuống bên trong. Nhờ vậy, khi có lỗi xảy ra ở dịch vụ thứ 5, kỹ sư SRE chỉ cần gõ đúng mã đó vào Grafana/Kibana là thấy trọn vẹn đường đi của request trong 1 giây!',
      callouts: [
        {
          kind: 'good',
          title: 'Cross-Cutting Concerns gọn về một mối',
          text: 'Auth, Rate Limit, CORS, TLS, Access Log và Trace ID chỉ cần cấu hình chuẩn xác 1 lần duy nhất ở Gateway.',
        },
      ],
      visibleNodes: ['mobile', 'gw', 'svc_order'],
      highlight: ['gw', 'svc_order'],
      packets: [
        { from: 'mobile', to: 'gw', type: 'request', label: 'GET /orders (JWT hợp lệ)' },
        { from: 'gw', to: 'svc_order', type: 'event', label: 'X-User-Id: 8841 + X-Request-Id: req_9f1a8c' },
        { from: 'svc_order', to: 'gw', type: 'response', label: '200 OK (Ghi log cùng Trace ID)' },
      ],
      metrics: { 'Observability': 'Distributed Tracing toàn trình', 'Header tin cậy': 'X-User-Id đã xác minh' },
    },
    {
      title: 'Vấn đề #3: Web Desktop và Mobile 4G có nhu cầu dữ liệu trái ngược nhau!',
      shortTitle: 'Lệch Web/App',
      phase: 'problem',
      body: 'Có API Gateway rồi nhưng vẫn phát sinh rắc rối lớn: trang quản trị Web trên màn hình 27 inch cần bảng 50 cột dữ liệu chi tiết; trong khi màn hình điện thoại nhỏ xíu chỉ cần đúng 5 trường cơ bản và ảnh thumbnail nhỏ. Dùng chung 1 API khiến Mobile bị **Over-fetching** (tải cục JSON 500 KB thừa 90%!) hoặc **Under-fetching** (phải gọi thêm 4 API phụ).',
      callouts: [
        {
          kind: 'myth',
          title: 'Đừng nhét code gom dữ liệu UI vào trong API Gateway!',
          text: 'Nếu bạn viết hàng nghìn dòng plugin Lua/JS gộp JSON ngay trong Kong/Gateway, Gateway sẽ phình thành một "God Gateway" cực khó test và 1 lỗi nhỏ sẽ đánh sập 100% công ty!',
        },
      ],
      visibleNodes: ['web', 'mobile', 'gw', 'svc_order'],
      highlight: ['web', 'mobile'],
      packets: [
        { from: 'svc_order', to: 'mobile', type: 'error', label: 'JSON 500 KB thừa 90% trên 4G!' },
        { from: 'web', to: 'gw', type: 'request', label: 'Team Web đòi thêm 10 cột mới' },
      ],
      metrics: { 'Mobile 4G': 'Over-fetching hao pin & lag', 'Tổ chức team': 'Web & Mobile giẫm chân nhau' },
    },
    {
      title: 'Giải pháp: Tách lớp BFF (Backend for Frontend) riêng cho Web và Mobile',
      shortTitle: 'Tách lớp BFF',
      phase: 'solution',
      body: 'Thay vì ép 1 API phục vụ tất cả, ta dựng **2 dịch vụ BFF riêng** phía sau API Gateway: `Web BFF` (do team Web quản lý) và `Mobile BFF` (do team Mobile quản lý). Khi mở app, điện thoại chỉ gửi **đúng 1 request** tới `Mobile BFF`; BFF gọi song song 4 Microservices trong mạng nội bộ VPC (< 2 ms/vòng), cắt gọn 45 trường thừa và trả về cục JSON siêu nhẹ chỉ 8 KB!',
      callouts: [
        {
          kind: 'changed',
          title: 'Bước nhảy hiệu năng trên mạng di động',
          text: 'Giảm từ 8 vòng 4G (800 ms, 500 KB) xuống còn 1 vòng duy nhất (85 ms, 8 KB) — cảm giác mở app mượt hơn hẳn!',
        },
      ],
      visibleNodes: ['web', 'mobile', 'gw', 'bff_web', 'bff_mob', 'svc_order'],
      highlight: ['bff_web', 'bff_mob'],
      packets: [
        { from: 'web', to: 'gw', type: 'request', label: '1 req → /web/dashboard' },
        { from: 'gw', to: 'bff_web', type: 'request', label: 'Web BFF gom bảng 50 cột' },
        { from: 'mobile', to: 'gw', type: 'request', label: '1 req → /mobile/home' },
        { from: 'gw', to: 'bff_mob', type: 'request', label: 'Mobile BFF lọc gọn còn 8 KB' },
        { from: 'bff_mob', to: 'svc_order', type: 'request', label: 'Gọi song song nội bộ VPC (1 ms)' },
      ],
      metrics: { 'Payload Mobile': '500 KB → 8 KB (nhẹ gấp 60×)', 'Round-trip 4G': '8 vòng → 1 vòng' },
    },
    {
      title: 'Bước 4: Chịu lỗi từng phần (Graceful Degradation) ngay trong BFF',
      shortTitle: 'Chịu lỗi êm',
      phase: 'solution',
      body: 'Điều gì xảy ra nếu `Mobile BFF` gọi song song 3 dịch vụ `Product` (5 ms), `Price` (6 ms) và `Rating` (đang bị treo 10 giây)? Thay vì dùng `Promise.all()` làm treo trắng cả trang, BFF đặt **timeout ngắn 150 ms** cho dịch vụ phụ và dùng `Promise.allSettled()`: nếu `Rating` lỗi, BFF vẫn trả ngay Sản phẩm + Giá kèm `rating: null` để khách vẫn mua hàng được!',
      callouts: [
        {
          kind: 'good',
          title: 'Dịch vụ phụ tuyệt đối không được kéo chết luồng kiếm tiền!',
          text: 'Mất khung "Gợi ý mua thêm" hay "Số sao đánh giá" chỉ là trải nghiệm hơi thiếu, còn mất nút "Đặt mua" là mất doanh thu thật.',
        },
      ],
      visibleNodes: ['mobile', 'gw', 'bff_mob', 'svc_order'],
      highlight: ['bff_mob'],
      packets: [
        { from: 'bff_mob', to: 'svc_order', type: 'request', label: 'Gọi Product (OK) + Rating (Timeout 150ms)' },
        { from: 'svc_order', to: 'bff_mob', type: 'error', label: 'Rating chậm → bỏ qua fallback []' },
        { from: 'bff_mob', to: 'mobile', type: 'response', label: '200 OK (Vẫn xem & mua hàng ngon!)' },
      ],
      metrics: { 'Chiến lược': 'Timeout ngắn + allSettled()', 'Uptime luồng chính': '99.99% dù service phụ sập' },
    },
    {
      title: 'Tổng kết: Gateway lo Hạ tầng biên — BFF lo Trải nghiệm từng nền tảng',
      shortTitle: 'Gateway + BFF',
      phase: 'recap',
      body: 'Bức tranh kiến trúc hoàn chỉnh rất rạch ròi: **API Gateway** giữ thật mỏng và tổng quát (TLS, JWT Verify, Rate Limit, Strip Header, Trace ID, Routing); **BFF** nằm ngay sau Gateway để gom dữ liệu & tối ưu riêng cho Web/Mobile; còn **Domain Microservices** ở sâu bên trong chỉ tập trung tuyệt đối vào nghiệp vụ cốt lõi!',
      callouts: [
        {
          kind: 'key',
          title: 'Quy tắc vàng chống Over-engineering',
          text: 'Dự án Monolith nhỏ (1 team, 1 Web App) CHỈ CẦN Nginx Reverse Proxy là đủ. Chỉ thêm API Gateway chuyên dụng và BFF khi thực sự có nhiều dịch vụ và nhiều nền tảng client khác biệt!',
        },
      ],
      visibleNodes: ['web', 'mobile', 'auth', 'gw', 'bff_web', 'bff_mob', 'svc_order'],
      highlight: ['gw', 'bff_web', 'bff_mob'],
      packets: [
        { from: 'web', to: 'gw', type: 'response', label: 'Dashboard đầy đủ qua Web BFF' },
        { from: 'mobile', to: 'gw', type: 'response', label: 'JSON 8 KB siêu nhanh qua Mobile BFF' },
      ],
      metrics: { 'API Gateway': 'Mỏng · Nhanh · Không nghiệp vụ', 'BFF': 'Tối ưu UX · Chịu lỗi từng phần' },
    },
  ],
  theory: {
    intro:
      'Trong kiến trúc Microservices hiện đại, **API Gateway** đóng vai trò cổng kiểm soát tập trung giải quyết bài toán hạ tầng biên (bảo mật, giới hạn tải, định tuyến, giám sát), còn **BFF (Backend for Frontend)** là lớp điều phối tối ưu dữ liệu cho từng loại thiết bị (Web Desktop, iOS/Android, Smart TV). Hiểu rõ ranh giới giữa hai tầng này giúp bạn thiết kế hệ thống vừa nhanh, vừa an toàn, vừa không tự tạo ra một "quái vật Monolith mới".',
    beginnerAnalogy: {
      headline: 'API Gateway là "Cổng an ninh sân bay", còn BFF là "Người đóng gói suất ăn riêng cho từng hạng khách"!',
      story:
        '- **API Gateway (Cổng an ninh sân bay)**: Dù bạn bay đi Đà Nẵng, Tokyo hay Paris, ai cũng bắt buộc đi qua đúng 1 cổng an ninh chung: soi hộ chiếu & vé (**JWT Authentication**), kiểm tra hành lý quá cân (**Rate Limiting & Payload Size**), dán tem mã hành trình (**X-Request-Id Tracing**), tịch thu đồ cấm giả mạo (**Strip untrusted headers**) rồi mới chỉ lối sang đúng cửa ra máy bay (**Routing**).\n- **BFF (Backend for Frontend)**: Hành khách vội ra tàu điện (**Mobile App trên mạng 4G**) chỉ cần 1 hộp cơm gọn nhẹ cầm gọn một tay; còn gia đình ngồi bàn lớn ở nhà hàng (**Web Dashboard**) lại cần mâm tiệc 7 món đầy đủ chén đũa. Thay vì bắt khách tự chạy vào 5 gian bếp khác nhau (5 Microservices) tự gắp từng món, nhà hàng bố trí 2 anh phục vụ riêng (**Mobile BFF** và **Web BFF**) chạy vào bếp gom sẵn, bày biện vừa khít nhu cầu rồi bưng ra đúng **1 lượt duy nhất**!',
      mapping: [
        { realLife: 'Cổng an ninh soi hộ chiếu, cân hành lý & phân luồng ra cửa', techConcept: 'API Gateway (Kong / Envoy / AWS APIGW)', meaning: 'Điểm vào duy nhất thực thi Auth JWT, Rate Limit, Strip Header, Logging, Routing.' },
        { realLife: 'Sổ mẫu con dấu chính hãng để kiểm tra hộ chiếu ngay tại quầy', techConcept: 'JWKS Public Key Cache (RAM)', meaning: 'Gateway tự xác minh chữ ký RS256/ES256 cực nhanh mà không cần gọi sang Auth Service mỗi request.' },
        { realLife: 'Anh phục vụ riêng đóng hộp cơm gọn nhẹ cho khách mang đi', techConcept: 'Mobile BFF', meaning: 'Gom song song nhiều API nội bộ thành 1 request, lược trường thừa và nén ảnh cho mạng 4G.' },
        { realLife: 'Anh phục vụ riêng bày mâm tiệc đầy đủ cho khách ngồi bàn lớn', techConcept: 'Web BFF', meaning: 'Tổng hợp dữ liệu bảng biểu, phân trang, báo cáo phong phú cho màn hình Desktop.' },
        { realLife: 'Các gian bếp chuyên môn hóa (bếp nóng, bếp bánh, quầy nước)', techConcept: 'Domain Microservices', meaning: 'Các dịch vụ cốt lõi độc lập (Order, Payment, Inventory) không hề biết giao diện Web hay Mobile trông ra sao.' },
      ],
    },
    sections: [
      {
        heading: '1. Reverse Proxy vs API Gateway vs BFF — Đừng đánh đồng cả ba!',
        paragraphs: [
          'Nhiều lập trình viên mới hay gọi chung mọi máy chủ đứng phía trước là "Proxy" hoặc "Gateway". Trên thực tế, ba thành phần này nằm nối tiếp nhau trên đường đi của một request và giải quyết các bài toán ở ba tầng trừu tượng hoàn toàn khác nhau.',
          'Tại sao phải tách rõ? Vì **tốc độ thay đổi (Rate of Change)** của chúng khác nhau hoàn toàn! Cấu hình Reverse Proxy và API Gateway rất ổn định (cả tháng mới đổi vài luật routing/rate limit), còn giao diện Web/Mobile lại thay đổi liên tục mỗi tuần theo chiến dịch marketing. Tách riêng lớp BFF giúp team Frontend/Mobile tự do phát hành tính năng mới mỗi ngày mà không bao giờ phải đụng chạm vào file cấu hình nhạy cảm của API Gateway.',
        ],
        table: {
          headers: ['Khái niệm', 'Trách nhiệm cốt lõi', 'Có chứa logic gom dữ liệu UI?', 'Ví dụ công nghệ tiêu biểu'],
          rows: [
            ['**Reverse Proxy**', 'TLS Termination, chia tải HTTP/TCP cơ bản, nén Gzip/Brotli, phục vụ file tĩnh, ẩn IP server thật', 'Không', 'Nginx, HAProxy, Caddy'],
            ['**API Gateway**', 'Định tuyến theo đường dẫn/phiên bản API, xác thực JWT/API Key, Rate Limit theo gói user, CORS, gắn `X-Request-Id`, Analytics', 'Rất hạn chế (chỉ chỉnh sửa header nhẹ)', 'Kong, Apache APISIX, Envoy, AWS API Gateway'],
            ['**BFF (Backend for Frontend)**', 'Gom nhiều Microservices (API Composition), cắt gọn/định dạng JSON khớp từng màn hình Web/Mobile, Graceful Degradation', 'Có — chuyên lo logic phục vụ trình bày (UI orchestration)', 'Node.js/TypeScript, Go, NestJS, GraphQL Federation'],
          ],
        },
      },
      {
        heading: '2. Cross-Cutting Concerns: Vì sao phải gom Auth, Rate Limit & Tracing ra cổng biên?',
        paragraphs: [
          'Trong một hệ thống có 20 Microservices do 5 đội kỹ sư viết bằng 3 ngôn ngữ khác nhau (Go, Java, Node.js), các tác vụ cắt ngang (**Cross-Cutting Concerns**) như xác thực token, giới hạn tốc độ chống spam, ghi nhật ký truy cập và thu thập chỉ số Prometheus nếu để mỗi đội tự viết sẽ gây ra 3 thảm họa: **nhân bản code** (sửa 1 lỗi bảo mật phải deploy lại 20 dịch vụ), **lệch hành vi** (dịch vụ này trả `401`, dịch vụ kia lại trả `403` hoặc quên kiểm tra `exp`), và **tốn tài nguyên vô ích** (request rác từ bot đi sâu vào tận tầng ứng dụng mới bị chặn).',
          'Khi gom toàn bộ lên API Gateway, ta áp dụng cơ chế xác thực **bất đối xứng (RS256 hoặc ES256)**: Auth Service giữ Private Key để ký JWT khi user đăng nhập và công khai Public Key tại endpoint `/.well-known/jwks.json`.',
          'API Gateway tải Public Key này về cache trong RAM — từ đó xác minh chữ ký hàng trăm nghìn request mỗi giây mà không tạo nút cổ chai lên Auth Service! Quan trọng nhất, Gateway luôn thực hiện quy tắc **Strip & Overwrite**: xóa sạch mọi header nhạy cảm (`X-User-Id`, `X-User-Role`) do client cố tình gửi từ Internet trước khi tự ghi giá trị thật vừa giải mã được.',
        ],
        bullets: [
          '**Routing & Versioning**: Chuyển `/v1/orders` sang cụm cũ và `/v2/orders` sang cụm mới mượt mà, hỗ trợ Canary Release (đẩy 5% traffic sang bản mới để kiểm thử).',
          '**Rate Limiting đa tầng**: Áp hạn mức khác nhau theo gói khách hàng (VD: Free Tier 60 req/phút, Pro Tier 600 req/phút, Public IP ẩn danh 20 req/phút) dựa trên Redis Token Bucket.',
          '**Distributed Tracing**: Nếu request từ ngoài chưa có `X-Request-Id`, Gateway sinh mới một UUID/ULID và gắn vào cả request chuyển tiếp lẫn response trả về để người dùng có thể gửi mã lỗi đó cho bộ phận CSKH.',
        ],
      },
      {
        heading: '3. Cấu hình thực tế: API Gateway (Kong Declarative YAML) kết hợp Nginx biên',
        paragraphs: [
          'Dưới đây là cấu hình khai báo chuẩn Production của **Kong API Gateway** minh họa cách phân tách đường dẫn `/mobile/*` và `/web/*`, gắn plugin xác thực JWT, giới hạn tốc độ theo Redis, và bắt buộc xóa header giả mạo trước khi đẩy xuống lớp BFF nội bộ:',
        ],
        code: {
          language: 'yaml',
          caption: 'kong.yml — API Gateway mỏng nhẹ: JWT + Rate Limit + Strip Untrusted Headers',
          content: `_format_version: "3.0"

services:
  - name: mobile-bff-service
    url: http://mobile-bff.internal.vpc:4001
    connect_timeout: 2000
    read_timeout: 5000
    routes:
      - name: mobile-routes
        paths: ["/mobile"]
        strip_path: false
    plugins:
      # 1. Xác thực JWT bằng Public Key (RS256) ngay tại Gateway
      - name: jwt
        config:
          claims_to_verify: ["exp"]
      # 2. Xóa mọi header nội bộ giả mạo từ Internet trước khi chuyển tiếp
      - name: request-transformer
        config:
          remove:
            headers: ["X-User-Id", "X-User-Roles", "X-Internal-Auth"]
      # 3. Giới hạn tốc độ 120 req/phút theo từng User trên Redis chung
      - name: rate-limiting
        config:
          minute: 120
          policy: redis
          redis_host: redis-ratelimit.internal.vpc
      # 4. Tự động gắn X-Request-Id để gom log xuyên suốt Microservices
      - name: correlation-id
        config:
          header_name: X-Request-Id
          generator: uuid#counter
          echo_downstream: true

  - name: web-bff-service
    url: http://web-bff.internal.vpc:4002
    routes:
      - name: web-routes
        paths: ["/web"]`,
        },
      },
      {
        heading: '4. Xây dựng Mobile BFF: Gọi song song (API Composition) & Graceful Degradation',
        paragraphs: [
          'Bên trong mạng riêng VPC, độ trễ giữa `Mobile BFF` và các Microservices chỉ vào khoảng 0.5–2 ms (nhanh gấp 50 lần mạng 4G!). Nhờ vậy, BFF có thể bắn đồng thời 3–4 lời gọi gRPC/HTTP song song thay vì nối đuôi nhau: tổng thời gian chờ chỉ bằng thời gian của dịch vụ chậm nhất (`max(4ms, 9ms, 6ms) = 9ms`) thay vì tổng cộng dồn (`4 + 9 + 6 = 19ms`).',
          'Để tránh lỗi dây chuyền khi một dịch vụ phụ bị treo (Partial Failure), kỹ sư Senior luôn phân loại dữ liệu thành 2 nhóm: **Thiết yếu (Critical)** như thông tin sản phẩm, giá bán và **Bổ trợ (Non-Critical)** như đánh giá sao, gợi ý mua thêm, thông báo quảng cáo. Nhóm bổ trợ luôn đi kèm `AbortSignal.timeout(150)` và `Promise.allSettled()` để trả về giá trị mặc định êm ái khi gặp trục trặc:',
        ],
        code: {
          language: 'typescript',
          caption: 'mobile-bff/homeFeed.ts — Gom song song 3 service + cắt gọn JSON + chịu lỗi êm',
          content: `async function getMobileProductScreen(productId: string, reqId: string) {
  const headers = { 'X-Request-Id': reqId };

  // Gọi song song trong mạng nội bộ VPC — đặt timeout riêng cho từng dịch vụ!
  const [productRes, promoRes, ratingRes] = await Promise.allSettled([
    fetchJson(\`http://product.vpc/items/\${productId}\`, { headers, timeoutMs: 600 }),
    fetchJson(\`http://promo.vpc/vouchers?item=\${productId}\`, { headers, timeoutMs: 200 }),
    fetchJson(\`http://rating.vpc/summary/\${productId}\`, { headers, timeoutMs: 150 }),
  ]);

  // 1. Dữ liệu sống còn (Product) lỗi -> báo lỗi thật về Client
  if (productRes.status === 'rejected') {
    throw new ServiceUnavailableError('Không tải được thông tin sản phẩm');
  }

  // 2. Dữ liệu bổ trợ lỗi hoặc quá 150ms -> Graceful Degradation!
  const promo = promoRes.status === 'fulfilled' ? promoRes.value : null;
  const rating = ratingRes.status === 'fulfilled' ? ratingRes.value : null;

  // 3. Lọc đúng 6 trường cần cho màn hình Mobile (giảm 500 KB -> 4 KB!)
  const p = productRes.value;
  return {
    id: p.id,
    name: p.name,
    priceVnd: p.priceVnd,
    thumbUrl: p.images.smallWebp,
    bestVoucherCode: promo?.code ?? null,
    ratingStars: rating?.avgStars ?? null,
  };
}`,
        },
      },
      {
        heading: '5. Phòng chống bẫy "God Gateway" & Cân nhắc REST BFF vs GraphQL BFF',
        paragraphs: [
          'Ranh giới sống còn khi vận hành API Gateway là nguyên tắc **"Smart Endpoints, Dumb Pipes"** (Cổng biên đơn giản, dịch vụ bên trong thông minh). Nếu bạn cho phép nhiều nhóm sản phẩm nhét logic tính giá khuyến mãi, ghép đơn hàng, truy vấn trực tiếp Database vào trong plugin của API Gateway, bạn sẽ vô tình tạo ra một **God Gateway**: khó viết unit test, khó quản lý phiên bản, và trở thành điểm chết đơn lẻ (**Single Point of Failure**) nguy hiểm nhất hệ thống.',
          'Nhiều kỹ sư cũng hỏi: *"Có nên dùng GraphQL thay thế hoàn toàn các dịch vụ REST BFF không?"* Câu trả lời thực tế là tùy bài toán. **GraphQL** tỏa sáng khi bạn có giao diện rất phức tạp, trường dữ liệu thay đổi liên tục và cần ghép đồ thị nhiều tầng; nhưng nó đòi hỏi chi phí bảo vệ chống truy vấn lồng quá sâu (Query Depth/Complexity Limit), giải quyết lỗi N+1 bằng DataLoader và khó tận dụng HTTP Caching ở tầng CDN hơn REST GET truyền thống.',
          'Do đó nhiều hệ thống lớn kết hợp cả hai: **REST BFF** cho các màn hình cốt lõi nhiều lượt đọc cần cache mạnh (Trang chủ, Chi tiết sản phẩm), và **GraphQL** cho các màn hình quản trị/tìm kiếm linh hoạt.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Bẫy "God Gateway" — Nhét nghiệp vụ phức tạp vào API Gateway',
        scenario: 'Các team thi nhau viết hàng nghìn dòng plugin Lua/JS tính khuyến mãi, join dữ liệu đơn hàng thẳng bên trong cấu hình Kong/API Gateway.',
        impact: 'API Gateway biến thành một **Monolith mới cực khó test và khó deploy**: chỉ cần 1 dòng plugin lỗi cú pháp hoặc rò rỉ bộ nhớ là đánh sập 100% toàn bộ lưu lượng của công ty!',
        mitigation: 'Giữ API Gateway hoàn toàn "mỏng và không chứa nghiệp vụ" (**Thin Edge**): chỉ làm Auth, Rate Limit, Strip Header, Routing, Tracing. Đẩy toàn bộ logic gom dữ liệu sang các BFF độc lập.',
      },
      {
        title: 'Hiệu ứng lỗi dây chuyền khi 1 service phụ trong BFF bị treo (Partial Failure)',
        scenario: 'Mobile BFF gọi song song 3 service: `Product` (5 ms), `Price` (6 ms), và `Recommendations` (bị treo 15 giây do khóa bảng DB!).',
        impact: 'Nếu BFF dùng `Promise.all()` mà không đặt timeout riêng cho từng nhánh, toàn bộ trang chi tiết sản phẩm bị treo cứng 15 giây chỉ vì khung "Gợi ý mua thêm" không quan trọng bị lỗi!',
        mitigation: 'Áp dụng **Graceful Degradation** với `Promise.allSettled()` + timeout ngắn (150–200 ms) + Circuit Breaker cho các dịch vụ không sống còn để luôn trả dữ liệu cốt lõi tức thì.',
      },
      {
        title: 'Giả mạo Header nội bộ (`X-User-Id` Spoofing) qua lỗ hổng cấu hình',
        scenario: 'Hệ thống tin tưởng header `X-User-Id` do API Gateway gắn, nhưng một route public quên bật plugin xác thực JWT hoặc Gateway không xóa header cùng tên do client gửi từ ngoài vào.',
        impact: 'Kẻ tấn công chỉ cần chạy `curl.exe -H "X-User-Id: 1"` là chiếm ngay quyền quản trị viên mà không cần mật khẩu!',
        mitigation: 'Bắt buộc cấu hình **Strip & Overwrite** mọi header nội bộ ở tầng biên; khóa Firewall không cho Internet gọi trực tiếp Microservice; với luồng tài chính nhạy cảm dùng thêm mTLS hoặc Internal JWT ký ngắn hạn.',
      },
      {
        title: 'Bùng nổ trùng lặp code khi tạo quá nhiều BFF giống nhau (BFF Sprawl)',
        scenario: 'Công ty tạo riêng 6 BFF cho Web, iOS, Android, iPad, Mobile Web và Mini-App dù iOS và Android dùng chung tới 95% cấu trúc màn hình.',
        impact: 'Mỗi lần đổi 1 trường dữ liệu phải sửa và kiểm thử lặp lại ở 6 kho code khác nhau, khiến tốc độ phát triển giảm mạnh và dễ phát sinh sai lệch nghiệp vụ.',
        mitigation: 'Chỉ tách BFF theo **nhóm trải nghiệm thực sự khác biệt** (VD: gộp iOS + Android chung 1 `Mobile BFF`, tách riêng với `Web Portal BFF` và `Partner API`), đồng thời tách các SDK gọi downstream dùng chung thành thư viện nhỏ.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Xác thực JWT trong hệ thống 20 Microservices',
        junior: 'Cả 20 Microservices đều giữ bản sao khóa bí mật `JWT_SECRET` (HS256) hoặc tự gọi HTTP sang Auth Service ở mỗi request → vừa dễ lộ khóa vừa biến Auth Service thành nút cổ chai!',
        senior: 'API Gateway xác thực chữ ký bất đối xứng (**RS256/ES256**) bằng Public Key lấy từ `/.well-known/jwks.json` (cache trong RAM Gateway), xóa header giả mạo rồi chuyển tiếp danh tính đã xác minh vào mạng riêng.',
      },
      {
        topic: 'Phản ứng khi 1 Microservice phụ trong BFF bị chậm',
        junior: 'Dùng `Promise.all()` mặc định không đặt timeout; khi service phụ lỗi thì quăng luôn `500 Internal Server Error` làm trắng toàn bộ màn hình khách hàng.',
        senior: 'Phân loại rõ nhánh Critical vs Non-Critical; nhánh phụ đặt timeout ngắn (150 ms) + `Promise.allSettled()` + Fallback dữ liệu mặc định/cache gần nhất để bảo vệ trải nghiệm cốt lõi.',
      },
      {
        topic: 'Chia sẻ kiến trúc giữa Web BFF và Mobile BFF',
        junior: 'Cố gom Web, iOS, Android và Partner API vào chung 1 tầng BFF khổng lồ chứa hàng chục câu `if (platform === "ios_v2")` đan xen rối rắm.',
        senior: 'Mỗi trải nghiệm thực sự khác biệt sở hữu **1 BFF độc lập** do chính đội phát triển client đó làm chủ vòng đời release, triển khai tách biệt để lỗi của Web Portal không ảnh hưởng tới App Mobile.',
      },
      {
        topic: 'Áp dụng API Gateway & BFF cho dự án mới',
        junior: 'Dự án MVP mới có 1 team 3 người và 1 Monolith Backend nhưng vẫn cài ngay Kong + 3 BFF + Service Mesh cho "giống Big Tech".',
        senior: 'Bắt đầu đơn giản với **Nginx Reverse Proxy + Modular Monolith**. Chỉ đưa API Gateway chuyên dụng và BFF vào khi xuất hiện nỗi đau thực tế về nhiều dịch vụ, nhiều nền tảng client và nhiều team độc lập.',
      },
    ],
    myths: [
      {
        myth: 'Dự án nhỏ mới khởi tạo (Monolith 1 team 4 người) cũng nên cài ngay Kong API Gateway + 3 BFF cho "chuẩn kiến trúc".',
        truth:
          'Đó là **Over-engineering**! Với hệ thống Monolith nhỏ, một lớp Nginx Reverse Proxy là quá đủ, nhanh và dễ vận hành. Chỉ đầu tư API Gateway chuyên dụng và BFF khi bạn thực sự có nhiều dịch vụ độc lập, nhiều nền tảng client với nhu cầu dữ liệu rất khác nhau và nhiều team phát triển song song.',
      },
      {
        myth: 'API Gateway chính là Load Balancer — có Load Balancer rồi thì không cần API Gateway nữa.',
        truth:
          'Load Balancer (L4/L7) tập trung chia lưu lượng đều tới các bản sao giống hệt nhau của máy chủ; còn API Gateway làm việc sâu hơn ở ngữ nghĩa API: xác thực JWT/OAuth2, áp Quota theo gói thuê bao, chuyển đổi phiên bản API và gom số liệu theo từng endpoint.',
      },
      {
        myth: 'Đã có API Gateway ở ngoài thì mọi Microservices bên trong có thể tin tuyệt đối mọi request mà không cần bảo mật mạng nội bộ.',
        truth:
          'Sai lầm nguy hiểm! Nếu 1 container nội bộ bị xâm nhập hoặc cổng bị lộ ra ngoài VPC, kẻ tấn công có thể gọi thẳng Microservice bỏ qua Gateway. Hệ thống chuẩn luôn khóa chặt Firewall/Security Group (chỉ cho IP của Gateway gọi vào) và bật mTLS cho dịch vụ nhạy cảm.',
      },
      {
        myth: 'Mỗi phiên bản hệ điều hành (iOS, Android, iPad, Mobile Web) bắt buộc phải có 1 BFF hoàn toàn riêng biệt.',
        truth:
          'Sam Newman — tác giả khái niệm BFF — nhấn mạnh nên tách BFF theo **trải nghiệm người dùng và ranh giới đội ngũ**, không tách máy móc theo hệ điều hành. Nếu iOS và Android có cùng màn hình và API thì 1 `Mobile BFF` chung là lựa chọn gọn gàng nhất.',
      },
    ],
    references: [
      { label: 'Sam Newman — Pattern: Backends For Frontends (BFF)', url: 'https://samnewman.io/patterns/architectural/bff/' },
      { label: 'Microservices.io — Pattern: API Gateway / Backends for Frontends', url: 'https://microservices.io/patterns/apigateway.html' },
      { label: 'Microsoft Azure Architecture — Backends for Frontends Pattern', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/backends-for-frontends' },
      { label: 'Kong Docs — Declarative Configuration & Plugins Overview', url: 'https://docs.konghq.com/gateway/latest/production/deployment-topologies/db-less-and-declarative-config/' },
    ],
  },
  realWorld: [
    {
      app: 'Grab / MoMo Super-App',
      tag: 'API Gateway + Mobile BFF quy mô lớn',
      title: 'Màn hình chính Super-App hiển thị hàng chục mini-app trong dưới 300 ms trên mạng 4G',
      story:
        'Khi bạn mở app Grab hay MoMo ở ngoài đường qua mạng 4G, màn hình trang chủ hiển thị đồng thời số dư ví, mã giảm giá, lịch sử chuyến đi gần nhất, dịch vụ giao đồ ăn, hóa đơn điện nước và banner ưu đãi — mỗi khối thuộc một nhóm Microservice khác nhau. Thay vì để điện thoại mở 12 kết nối rời rạc qua mạng di động, **Mobile BFF** gọi song song toàn bộ trong mạng nội bộ VPC (< 2 ms), cắt gọn JSON cho vừa màn hình điện thoại và bỏ qua mượt mà nếu 1 khối quảng cáo phụ bị chậm quá 150 ms.',
      takeaway: 'BFF giải phóng ứng dụng Mobile khỏi độ trễ mạng di động và cô lập hoàn toàn sự phức tạp của hàng chục dịch vụ phía sau.',
    },
    {
      app: 'SoundCloud (Nơi khai sinh thuật ngữ BFF)',
      tag: 'Tiến hóa từ Monolith sang Microservices',
      title: 'Vì sao SoundCloud phải khai tử 1 API chung duy nhất để đẻ ra khái niệm BFF?',
      story:
        'Trước năm 2013, SoundCloud có một API công khai duy nhất phục vụ chung cho cả trang Web, ứng dụng iOS, Android và đối tác bên ngoài. Mọi thay đổi nhỏ của đội Mobile đều phải chờ đội API trung tâm duyệt và sửa mà không làm vỡ giao diện Web, tạo ra nút thắt cổ chai kéo dài nhiều tuần. Khi tách riêng BFF cho từng nhóm trải nghiệm và giao quyền tự chủ thẳng cho đội sản phẩm tương ứng, tốc độ phát hành tính năng tăng gấp nhiều lần và kích thước gói tin Mobile giảm mạnh.',
      takeaway: 'BFF không chỉ tối ưu hiệu năng mạng — nó còn tối ưu cấu trúc tổ chức (Conway’s Law) để các đội Web và Mobile phát triển độc lập.',
    },
    {
      app: 'Shopee / Sàn Thương mại điện tử giờ Flash Sale',
      tag: 'API Gateway bảo vệ biên & Rate Limit đa tầng',
      title: 'Chặn hàng triệu request bot săn mã giảm giá ngay tại cổng API Gateway',
      story:
        'Vào khung giờ 00:00 ngày đôi (11.11, 12.12), hàng trăm nghìn bot tự động bắn request liên tục hòng săn voucher và cào dữ liệu giá. Lớp API Gateway đặt ở biên kiểm tra chữ ký thiết bị, xác thực JWT bằng JWKS cache trên RAM và áp luật Rate Limiting theo User ID + IP trên cụm Redis phân tán. Hàng chục phần trăm lưu lượng bất thường bị từ chối ngay với mã `429 Too Many Requests` ở biên mà không bao giờ chạm tới cụm dịch vụ Đặt hàng hay Database cốt lõi.',
      takeaway: 'API Gateway là lá chắn tuyến đầu giúp bảo vệ CPU và kết nối Database của toàn bộ hệ thống Microservices.',
    },
  ],
  lab: {
    summary:
      'Thực hành trực tiếp trên Windows PowerShell với `curl.exe` và `node`: kiểm tra cách cổng API từ chối `401` khi thiếu Bearer Token, mô phỏng gắn Correlation ID (`X-Request-Id`), chạy kịch bản Mobile BFF gọi song song có Graceful Degradation với `Promise.allSettled()`, và kiểm chứng kích thước payload trước/sau khi BFF lọc gọn JSON.',
    tools: ['Windows PowerShell', 'curl.exe', 'Node.js'],
    steps: [
      {
        title: 'Bước 1: Gửi request thiếu Token để xem cổng API từ chối sớm với mã 401',
        instruction:
          'Dùng `curl.exe -i` gọi endpoint yêu cầu xác thực Bearer Token của `httpbin.org` mà chưa gửi header `Authorization`. Quan sát mã `401` trả về ngay tại cổng.',
        command: 'curl.exe -i https://httpbin.org/bearer',
        expectedOutput: 'HTTP/1.1 401 UNAUTHORIZED\nWWW-Authenticate: bearer\nContent-Length: 0',
        tip: 'Trên Windows PowerShell, luôn gõ `curl.exe` thay vì `curl` (vì `curl` là bí danh của `Invoke-WebRequest`).',
      },
      {
        title: 'Bước 2: Đính kèm Bearer Token và X-Request-Id (Correlation ID) đi qua cổng',
        instruction:
          'Gửi lại request kèm header `Authorization: Bearer demo-jwt-token` và mã theo dõi `X-Request-Id: req-m704-001` để thấy cổng mở khóa trả `200 OK`.',
        command: 'curl.exe -s -H "Authorization: Bearer demo-jwt-token" -H "X-Request-Id: req-m704-001" https://httpbin.org/bearer',
        expectedOutput: '{\n  "authenticated": true,\n  "token": "demo-jwt-token"\n}',
      },
      {
        title: 'Bước 3: Kiểm tra Header được chuyển tiếp (Mô phỏng Tracing qua Gateway)',
        instruction:
          'Gọi endpoint `/headers` kèm `X-Request-Id` để quan sát cách các dịch vụ phía sau nhận được đúng mã truy vết để ghi vào file log chung.',
        command: 'curl.exe -s -H "X-Request-Id: req-m704-001" https://httpbin.org/headers',
        expectedOutput: '{\n  "headers": {\n    "Host": "httpbin.org",\n    "X-Request-Id": "req-m704-001"\n  }\n}',
      },
      {
        title: 'Bước 4: Mô phỏng Mobile BFF gọi song song + Graceful Degradation bằng Node.js',
        instruction:
          'Chạy lệnh `node -e` mô phỏng `Mobile BFF` gọi song song 3 dịch vụ: `Product` (thành công), `Promo` (thành công) và `Rating` (lỗi Timeout). Nhờ `Promise.allSettled()`, BFF vẫn trả trang sản phẩm đầy đủ kèm `rating: null`.',
        command:
          'node -e "Promise.allSettled([Promise.resolve({id:16,name:\'iPhone 16\',price:22990000}), Promise.resolve({code:\'GIAM500K\'}), Promise.reject(\'Rating timeout 150ms\')]).then(r=>console.log(JSON.stringify({product:r[0].value, promo:r[1].status===\'fulfilled\'?r[1].value.code:null, rating:r[2].status===\'fulfilled\'?r[2].value:null})))"',
        expectedOutput: '{"product":{"id":16,"name":"iPhone 16","price":22990000},"promo":"GIAM500K","rating":null}',
      },
      {
        title: 'Bước 5: Đo chênh lệch kích thước Payload trước & sau khi Mobile BFF cắt gọn JSON',
        instruction:
          'So sánh kích thước byte giữa một đối tượng sản phẩm đầy đủ dành cho Web Admin (kèm lịch sử kho, mô tả HTML dài) với cục JSON rút gọn do `Mobile BFF` trả về cho mạng 4G.',
        command:
          'node -e "const raw={id:16,name:\'iPhone 16\',price:22990000,htmlDesc:\'x\'.repeat(4000),auditLogs:Array(50).fill(\'log\')}; const mob={id:raw.id,name:raw.name,price:raw.price}; console.log({rawBytes:JSON.stringify(raw).length, mobileBffBytes:JSON.stringify(mob).length})"',
        expectedOutput: '{ rawBytes: 4462, mobileBffBytes: 44 }',
        tip: 'Chỉ cần lược bỏ các trường không hiển thị trên màn hình điện thoại, kích thước JSON đã giảm hơn 100 lần!',
      },
    ],
    reflectionQuestions: [
      'Vì sao trong mô hình API Gateway, các Microservices bên trong tuyệt đối không được tin header `X-User-Id` nếu Gateway quên bật quy tắc Strip & Overwrite?',
      'Nếu `Mobile BFF` gọi tuần tự 4 Microservices (mỗi dịch vụ 50 ms) so với gọi song song bằng `Promise.allSettled()`, độ trễ khác biệt bao nhiêu và điều gì xảy ra nếu 1 trong 4 dịch vụ bị treo?',
      'Trong trường hợp nào bạn sẽ khuyên nhóm dự án KHÔNG nên dựng thêm Kong API Gateway và BFF mà chỉ dùng Nginx Reverse Proxy?',
      'Khi nào nên cân nhắc dùng GraphQL làm lớp BFF thay cho REST BFF truyền thống, và cần bổ sung lớp bảo vệ gì khi mở GraphQL ra Internet?',
    ],
  },
  quiz: [
    {
      id: 'm7-04-q1',
      kind: 'single',
      prompt: 'Nhóm chức năng nào sau đây là vai trò cốt lõi nhất của một **API Gateway**?',
      options: [
        'Thay thế lớp truy vấn cơ sở dữ liệu bằng cách tự thực hiện lệnh JOIN giữa nhiều bảng của các Microservices khác nhau',
        'Tự động biên dịch mã nguồn của từng Microservice thành một tệp thực thi duy nhất trước khi đẩy ra Internet',
        'Định tuyến API, xác thực tập trung, Rate Limiting, Logging và ẩn kiến trúc Microservices bên trong',
        'Đóng vai trò Message Broker lưu trữ bền bỉ các sự kiện bất đồng bộ thay thế hoàn toàn Kafka và RabbitMQ',
      ],
      correctIndex: 2,
      explanation:
        'API Gateway gom các chức năng cắt ngang (Cross-Cutting Concerns) ở một điểm vào duy nhất để các Microservices phía sau tập trung 100% vào nghiệp vụ cốt lõi.',
    },
    {
      id: 'm7-04-q2',
      kind: 'single',
      prompt: 'Mẫu kiến trúc **BFF (Backend for Frontend)** ra đời để giải quyết vấn đề nào?',
      options: [
        'Gom nhiều lời gọi Microservice và định dạng dữ liệu riêng tối ưu cho từng loại client như Web và Mobile',
        'Loại bỏ hoàn toàn lớp API Gateway ở biên để từng ứng dụng Mobile và Web tự quản lý chứng chỉ TLS và Rate Limit riêng',
        'Nhân bản toàn bộ cơ sở dữ liệu nghiệp vụ ra từng máy chủ riêng cho iOS, Android và Web để tránh tranh chấp khóa',
        'Chuyển toàn bộ logic xử lý giao diện sang chạy phía server nhằm giảm dung lượng bộ nhớ trên trình duyệt',
      ],
      correctIndex: 0,
      explanation:
        'Web Desktop và Mobile 4G có kích thước màn hình, băng thông và tốc độ thay đổi khác nhau; BFF tách lớp điều phối riêng để tránh Over-fetching và Under-fetching.',
    },
    {
      id: 'm7-04-q3',
      kind: 'incident',
      context:
        'Màn hình trang chủ App mua sắm gọi Mobile BFF. BFF gọi song song 4 dịch vụ: `Banner`, `FlashSale`, `UserWallet` và `WeatherWidget` bằng `Promise.all()`. Một hôm dịch vụ `WeatherWidget` (chỉ để hiện nhiệt độ góc màn hình) bị treo 10 giây khiến 100% người dùng mở App lên đều thấy màn hình trắng và lỗi Timeout!',
      prompt: 'Cách sửa kiến trúc nào trong BFF giải quyết triệt để sự cố này?',
      options: [
        'Tăng timeout tại API Gateway và Mobile BFF lên 30 giây để đảm bảo mọi dịch vụ vệ tinh kịp phản hồi đầy đủ',
        'Chuyển 4 lời gọi trong BFF sang chạy tuần tự bằng `for...of` kèm `try/catch` riêng cho từng dịch vụ nhỏ',
        'Bỏ Mobile BFF để ứng dụng điện thoại tự gọi trực tiếp 4 Microservices song song qua mạng di động 4G',
        'Đặt timeout ngắn cho `WeatherWidget` và dùng `Promise.allSettled()` kèm giá trị fallback khi lỗi',
      ],
      correctIndex: 3,
      explanation:
        'Dịch vụ không thiết yếu tuyệt đối không được phép kéo sập luồng chính. Đặt timeout ngắn kết hợp `Promise.allSettled()` giúp trang chủ hiển thị tức thì dù thiếu ô thời tiết.',
    },
    {
      id: 'm7-04-q4',
      kind: 'single',
      prompt: 'Tại sao các kiến trúc sư hệ thống cảnh báo tránh biến API Gateway thành **"God Gateway"**?',
      options: [
        'Các API Gateway như Kong hay Envoy chỉ hỗ trợ cấu hình tĩnh YAML và hoàn toàn không cho phép viết plugin xử lý yêu cầu',
        'Nhét nhiều nghiệp vụ vào Gateway biến nó thành điểm nghẽn khó test và một lỗi nhỏ có thể làm sập cả hệ thống',
        'Thêm logic xử lý JSON ở Gateway làm vô hiệu hóa giao thức HTTP/2 và buộc trình duyệt phải hạ cấp về HTTP/1.1 cũ',
        'API Gateway chạy đơn luồng nên chỉ xử lý được đúng một yêu cầu tại một thời điểm nếu có mã nghiệp vụ bên trong',
      ],
      correctIndex: 1,
      explanation:
        'Gateway phải thật mỏng, ổn định và tổng quát (Thin Edge); logic nghiệp vụ thuộc về Domain Microservices, còn logic gom dữ liệu giao diện thuộc về từng BFF độc lập.',
    },
    {
      id: 'm7-04-q5',
      kind: 'single',
      prompt: 'Trong hệ thống có API Gateway đứng trước Microservices, việc Gateway gắn header `X-Request-Id` (Correlation ID) duy nhất cho mỗi request có tác dụng gì?',
      options: [
        'Đóng vai trò mã khóa phiên thay thế chữ ký JWT giúp các Microservices bên trong không cần xác thực người dùng',
        'Tự động gộp nhiều yêu cầu HTTP nhỏ của cùng một khách hàng vào chung một kết nối TCP để giảm độ trễ mạng',
        'Truy vết xuyên suốt một yêu cầu của người dùng qua log của nhiều Microservices khi điều tra lỗi',
        'Đánh dấu các yêu cầu được phép bỏ qua giới hạn Rate Limit nội bộ khi lưu lượng tăng đột biến',
      ],
      correctIndex: 2,
      explanation:
        'Khi một request đi qua Gateway → BFF → Order → Payment → Inventory, `X-Request-Id` giúp kỹ sư SRE gom toàn bộ dòng log của đúng 1 phiên giao dịch đó chỉ trong 1 giây.',
    },
    {
      id: 'm7-04-q6',
      kind: 'incident',
      context:
        'Sau khi chuyển sang kiến trúc API Gateway, nhóm Backend quy ước các Microservice phía sau chỉ cần đọc header `X-User-Id` mà không tự kiểm tra lại JWT. Một buổi sáng, đội Bảo mật phát hiện hacker vẫn có thể truy cập hồ sơ của Admin (`id = 1`) chỉ bằng cách gửi thêm header `X-User-Id: 1` vào một endpoint mới mở chưa bật plugin xóa header!',
      prompt: 'Hai lớp phòng thủ cốt lõi nào phải triển khai ngay để bịt triệt để lỗ hổng giả mạo danh tính này?',
      options: [
        'Bật Global Strip & Overwrite header nội bộ tại Gateway, khóa mạng VPC chỉ cho Gateway gọi hoặc dùng Internal JWT',
        'Đổi tên header nội bộ từ `X-User-Id` sang chuỗi ngẫu nhiên khó đoán như `X-Internal-Uid-9f2a` và ẩn tài liệu API công khai',
        'Mã hóa Base64 giá trị `X-User-Id` tại API Gateway rồi giải mã ở từng Microservice để ngăn người dùng đọc được ID thật',
        'Cấu hình CORS trên API Gateway chỉ chấp nhận tên miền chính thức để trình duyệt không gửi kèm header `X-User-Id`',
      ],
      correctIndex: 0,
      explanation:
        'Đổi tên header chỉ là che giấu tạm thời (Security by Obscurity). Giải pháp gốc rễ là xóa sạch mọi header nội bộ ở cấp Global trên Gateway, khóa chặt mạng nội bộ theo nguyên tắc Zero-Trust và dùng chữ ký nội bộ/mTLS cho dịch vụ nhạy cảm.',
    },
  ],
  interview: [
    {
      question:
        'Nếu API Gateway tự xác thực JWT rồi truyền header `X-User-Id: 42` xuống các Microservices bên trong, làm sao ngăn kẻ tấn công tự gửi giả mạo header `X-User-Id: 1` (Admin) từ bên ngoài vào?',
      answer:
        'Cần áp dụng đồng thời 3 lớp bảo vệ: (1) **Global Strip & Overwrite tại API Gateway**: cấu hình ở cấp toàn cục luôn xóa sạch mọi header nội bộ (`X-User-Id`, `X-Roles`) do client gửi từ Internet trước khi tự ghi giá trị thật trích từ JWT đã xác minh; (2) **Khóa mạng nội bộ (VPC / Security Group)**: tuyệt đối không mở cổng Microservices ra Internet — chỉ chấp nhận traffic đi từ IP/Subnet của Gateway; (3) **Zero-Trust cho nghiệp vụ nhạy cảm**: bật mTLS giữa Gateway và các service hoặc để Gateway ký lại một Internal JWT ngắn hạn (30 giây) để service bên trong xác minh lại chữ ký.',
    },
    {
      question: 'Khi nào nên dùng **GraphQL** thay cho nhiều dịch vụ REST BFF truyền thống?',
      answer:
        'GraphQL rất mạnh khi có nhiều loại client cần truy vấn đồ thị dữ liệu linh hoạt với tập trường thay đổi liên tục (ví dụ màn hình Dashboard tùy biến hoặc trang hồ sơ phức tạp). Tuy nhiên GraphQL đi kèm chi phí vận hành riêng: phải chặn truy vấn lồng quá sâu (Query Depth & Complexity Limit) chống DoS, xử lý bài toán N+1 bằng DataLoader và khó tận dụng HTTP Caching ở CDN hơn REST `GET`. Thực tế nhiều công ty lớn kết hợp cả hai: REST BFF cho các màn hình cốt lõi nhiều lượt đọc cần cache mạnh, GraphQL cho màn hình linh hoạt.',
    },
    {
      question:
        'API Gateway nằm ở ngay cửa ngõ nên nhận 100% lưu lượng của cả công ty — làm sao đảm bảo chính API Gateway không trở thành nút thắt cổ chai hay Single Point of Failure (SPOF)?',
      answer:
        'Có 4 nguyên tắc kỹ thuật bắt buộc: (1) **Stateless & Scale ngang**: chạy tối thiểu 2–3 node API Gateway trải trên nhiều Availability Zone phía sau một L4/L7 Load Balancer; (2) **Verify JWT Offline bằng JWKS Cache**: không gọi HTTP sang Auth Service ở mỗi request; (3) **Giữ Gateway mỏng (Thin Edge)**: không chạy truy vấn DB hay gom dữ liệu nặng trên Gateway; (4) **Fail-open / Local fallback có kiểm soát cho Rate Limit**: nếu cụm Redis Rate Limit gặp sự cố thoáng qua, Gateway có thể chuyển sang bộ đếm cục bộ ngắn hạn thay vì làm sập 100% giao dịch của khách hàng thật.',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc API Gateway + BFF cho ứng dụng Đặt đồ ăn (Web quản trị + Mobile khách)',
    brief: `Bạn có 4 Microservices nội bộ: \`User\`, \`Restaurant\`, \`Order\`, \`Rating\`. Hệ thống phục vụ 2 loại client rất khác nhau:
- **Mobile App Khách hàng**: cần mở trang Quán ăn thật nhanh trên mạng 4G (chỉ cần tên quán, ảnh đại diện nhỏ, thực đơn rút gọn và điểm sao).
- **Web Portal Chủ quán**: cần xem bảng doanh thu chi tiết 30 ngày có phân trang, quản lý hàng trăm món ăn và xuất lịch sử đơn hàng.

Hãy thiết kế tài liệu kiến trúc gồm 4 phần:
1) Các chức năng đặt tại **API Gateway** (kèm biện pháp chống giả mạo header nội bộ)
2) Thiết kế 2 dịch vụ **BFF** tách biệt (\`Mobile BFF\` & \`Web Portal BFF\`) và danh sách API mỗi BFF gom song song
3) Chiến lược **Graceful Degradation** khi \`Rating Service\` bị treo 10 giây
4) Kế hoạch **Tracing & Observability** để lần ra lỗi khi một đơn hàng đặt thất bại.`,
    rubric: [
      '25% Phân định rạch ròi trách nhiệm API Gateway (TLS, JWT RS256/JWKS, Rate Limit, Strip & Overwrite Header, Routing) không nhét logic nghiệp vụ',
      '30% Tách rõ `Mobile BFF` (gom song song + cắt payload gọn nhẹ cho 4G) và `Web Portal BFF` (phân trang, tổng hợp báo cáo 30 ngày)',
      '25% Thiết kế chi tiết Graceful Degradation cho `Rating Service` (timeout ngắn 150 ms + `Promise.allSettled()` + fallback `null`/cache cũ)',
      '20% Thiết kế cơ chế gắn `X-Request-Id` xuyên suốt Gateway → BFF → Microservices để truy vết log tập trung',
    ],
    sampleSolution: `- **1) Lớp API Gateway (Kong / Envoy đặt sau Load Balancer đa AZ):**
  - Thực hiện TLS Termination (HTTPS), xác thực JWT bằng JWKS cache trên RAM (tách rõ role \`CUSTOMER\` cho \`/mobile/*\` và \`MERCHANT\` cho \`/portal/*\`).
  - Áp **Rate Limit** theo User ID trên Redis (VD: 120 req/phút với khách, 300 req/phút với chủ quán).
  - Bật **Global Strip & Overwrite**: xóa sạch mọi header \`X-User-Id\`, \`X-User-Role\` do client gửi từ Internet rồi tự gắn giá trị đã xác minh.
  - Định tuyến \`/mobile/*\` → \`Mobile BFF\`, \`/portal/*\` → \`Web Portal BFF\` trong mạng VPC khóa kín.
- **2) Lớp BFF tách biệt:**
  - **Mobile BFF (\`GET /mobile/v1/restaurants/:id\`):** Gọi song song \`Restaurant\` + \`Rating\` qua gRPC nội bộ (< 3 ms), lọc giữ đúng 8 trường cốt lõi + URL ảnh thumbnail WebP nhỏ giúp payload chỉ còn ~6 KB trên 4G.
  - **Web Portal BFF (\`GET /portal/v1/dashboard?range=30d&page=1\`):** Gọi \`Order\` + \`Restaurant\` hỗ trợ phân trang, lọc khoảng thời gian và tổng hợp số liệu bảng doanh thu cho màn hình Desktop.
- **3) Chịu lỗi \`Rating Service\` (Graceful Degradation):**
  - Đặt timeout cứng **150 ms** + Circuit Breaker cho nhánh gọi \`Rating\` bên trong \`Mobile BFF\`, dùng \`Promise.allSettled()\`.
  - Nếu \`Rating\` treo hoặc trả lỗi 5xx, \`Mobile BFF\` đọc giá trị điểm sao gần nhất từ Redis cache (nếu có) hoặc trả \`rating: null\` — khách vẫn xem thực đơn và bấm đặt món bình thường!
- **4) Tracing & Observability:**
  - Gateway tạo mã duy nhất \`X-Request-Id\` cho mỗi request, truyền tiếp qua mọi lời gọi HTTP/gRPC tới BFF và 4 Microservices, đồng thời trả lại header này cho client. Mọi log JSON đều in kèm \`requestId\` để SRE lọc trọn vẹn chuỗi giao dịch trong 1 giây.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Nếu công ty của bạn có 5 nền tảng (Web Desktop, iOS, Android, Tablet, Smart TV), bạn có tạo đúng 5 dịch vụ BFF riêng biệt không? Giải thích tiêu chí tách BFF.',
      expectedPoints:
        'Không tách máy móc theo từng thiết bị! Hãy chia BFF theo **mức độ khác biệt thực sự của trải nghiệm người dùng và ranh giới đội ngũ**. Thông thường iOS và Android có màn hình và cấu trúc dữ liệu giống nhau tới 95% nên gom chung vào **1 Mobile BFF**, tách riêng với **Web BFF** và **TV BFF** để tránh nhân bản code bảo trì quá mức (BFF Sprawl).',
    },
    {
      role: 'Security Lead',
      question:
        'Tại sao API Gateway là điểm đặt Rate Limiter lý tưởng cho toàn hệ thống, nhưng đôi khi các Domain Service phía sau vẫn bắt buộc có thêm lớp giới hạn nghiệp vụ riêng?',
      expectedPoints:
        'API Gateway chặn rất tốt lưu lượng rác, DDoS, brute-force theo IP hoặc User ID ngay tại biên trước khi tiêu tốn CPU của Microservices bên trong. Tuy nhiên với các luật gắn chặt với dữ liệu nghiệp vụ (VD: "mỗi số điện thoại chỉ nhận tối đa 3 mã OTP/giờ" hoặc "mỗi tài khoản chỉ đổi voucher Flash Sale 1 lần"), Gateway không nên truy vấn DB nghiệp vụ mà cần Domain Service tự thực thi nguyên tử.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'API Gateway bị nâng cấp nhầm 1 plugin cấu hình làm tăng độ trễ thêm 400 ms cho toàn bộ hệ thống lúc giờ cao điểm — bạn phát hiện và xử lý sự cố này như thế nào?',
      expectedPoints:
        '(1) Dựa trên chỉ số Golden Signals tại Gateway (p95/p99 latency, 5xx rate, CPU/memory) tách biệt giữa **Gateway Overhead Latency** và **Upstream Latency** để khoanh vùng lỗi do Gateway chứ không phải BFF/DB; (2) Rollback ngay cấu hình Declarative YAML về phiên bản ổn định trước đó (GitOps); (3) Áp dụng Canary deployment + test tải cho mọi thay đổi plugin Gateway trước khi đẩy 100% production.',
    },
  ],
};

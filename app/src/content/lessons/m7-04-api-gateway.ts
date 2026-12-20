import type { Lesson } from '../../types';

export const m7_04_api_gateway: Lesson = {
  slug: 'm7-04-api-gateway',
  module: 7,
  order: 4,
  code: '7.4',
  title: 'API Gateway & BFF',
  subtitle: 'Một cửa vào duy nhất cho cả hệ thống Microservices: định tuyến thông minh, xác thực JWT tập trung, Rate Limit, Logging và mẫu BFF (Backend for Frontend) tách riêng cho Web và Mobile.',
  minutes: 17,
  level: 'intermediate',
  outcomes: [
    'Phân biệt rõ Reverse Proxy cơ bản (Nginx) với API Gateway (Kong, AWS API Gateway, Envoy)',
    'Hiểu vai trò gom các chức năng cắt ngang (Cross-Cutting Concerns): JWT Auth, Rate Limiting, Tracing, Request Transformation',
    'Thiết kế mẫu kiến trúc BFF (Backend for Frontend) tách biệt cho Web App và Mobile App',
    'Nhận diện và phòng tránh rủi ro "API Gateway phình to thành Monolith mới" (God Gateway)',
  ],
  nodes: [
    { id: 'web', kind: 'browser', label: 'Web App (React)', sublabel: 'Màn lớn · cần nhiều dữ liệu', x: 115, y: 120 },
    { id: 'mobile', kind: 'phone', label: 'Mobile App (iOS/Android)', sublabel: 'Mạng 4G · cần JSON gọn nhẹ', x: 115, y: 335 },
    { id: 'gw', kind: 'lb', label: 'API Gateway', sublabel: 'Auth JWT · Rate Limit · Log', x: 380, y: 225 },
    { id: 'bff_web', kind: 'server', label: 'Web BFF', sublabel: 'Gom API cho Desktop', x: 615, y: 120 },
    { id: 'bff_mob', kind: 'server', label: 'Mobile BFF', sublabel: 'Cắt gọn payload 4G', x: 615, y: 335 },
    { id: 'svc_order', kind: 'server', label: 'Order / User / Promo', sublabel: 'Microservices nội bộ', x: 860, y: 225 },
  ],
  edges: [
    { from: 'web', to: 'gw', label: 'HTTPS + JWT' },
    { from: 'mobile', to: 'gw', label: 'HTTPS + JWT' },
    { from: 'gw', to: 'bff_web', label: '/web/*' },
    { from: 'gw', to: 'bff_mob', label: '/mobile/*' },
    { from: 'bff_web', to: 'svc_order', label: 'Gọi gRPC/HTTP gom dữ liệu' },
    { from: 'bff_mob', to: 'svc_order', label: 'Gọi gRPC/HTTP gọn nhẹ' },
  ],
  steps: [
    {
      title: 'Vấn đề: Mobile App phải tự gọi 8 Microservice rời rạc qua mạng 4G chập chờn!',
      shortTitle: 'Chạy 8 vòng',
      phase: 'problem',
      body: 'Khi tách thành Microservices (`user`, `order`, `coupon`, `loyalty`, `shipping`), nếu để ứng dụng di động gọi thẳng từng service: mất 8 lần bắt tay TLS/HTTP, lộ cấu trúc nội bộ, và cả 8 service đều phải lặp lại code kiểm tra JWT & Rate Limit!',
      visibleNodes: ['web', 'mobile', 'svc_order'],
      highlight: ['mobile', 'svc_order'],
      packets: [
        { from: 'mobile', to: 'svc_order', type: 'request', label: 'Gọi 8 API rời rạc!' },
        { from: 'svc_order', to: 'mobile', type: 'error', label: 'Chậm, tốn pin & dư dữ liệu' },
      ],
      metrics: { 'Số request từ Mobile': '8 request/màn hình', 'Code Auth/RateLimit': 'Lặp lại ở 8 service' },
    },
    {
      title: 'Bước 1: API Gateway làm "cổng hải quan duy nhất" cho toàn hệ thống',
      shortTitle: 'API Gateway',
      phase: 'setup',
      body: '**API Gateway** (như Kong, Envoy, AWS API Gateway, APISIX) đứng trước toàn bộ Microservices. Mọi client chỉ biết 1 điểm vào duy nhất `api.shop.vn` — Gateway nhận trách nhiệm định tuyến tới đúng dịch vụ đích phía sau.',
      visibleNodes: ['web', 'mobile', 'gw', 'svc_order'],
      highlight: ['gw'],
      packets: [
        { from: 'web', to: 'gw', type: 'request', label: 'GET https://api.shop.vn/orders' },
        { from: 'mobile', to: 'gw', type: 'request', label: 'GET https://api.shop.vn/home' },
        { from: 'gw', to: 'svc_order', type: 'request', label: 'Định tuyến nội bộ' },
      ],
      metrics: { 'Entry Point': 'Duy nhất 1 domain', 'Ẩn kiến trúc': 'Đổi IP/Port nội bộ thoải mái' },
    },
    {
      title: 'Bước 2: Xử lý tập trung các mối quan tâm cắt ngang (Cross-Cutting Concerns)',
      shortTitle: 'Auth & Limit',
      phase: 'solution',
      body: 'Trước khi cho request lọt vào bên trong, API Gateway kiểm tra chữ ký **JWT** (từ chối ngay `401` nếu hết hạn), áp **Rate Limit** theo gói khách hàng (`429`), gắn **`X-Request-Id`** để theo dõi log xuyên suốt (Distributed Tracing) và thu thập metrics.',
      visibleNodes: ['mobile', 'gw', 'svc_order'],
      highlight: ['gw'],
      packets: [
        { from: 'mobile', to: 'gw', type: 'request', label: 'Bearer eyJhbG... (100 req/s)' },
        { from: 'gw', to: 'mobile', type: 'error', label: '429 Too Many Requests (nếu vượt)' },
        { from: 'gw', to: 'svc_order', type: 'event', label: 'X-User-Id: 42 + X-Request-Id' },
      ],
      metrics: { 'Bảo mật': 'Xác thực JWT 1 chỗ', 'Giám sát': 'Trace ID xuyên mọi service' },
    },
    {
      title: 'Vấn đề mới: Web cần bảng thống kê 50 cột, còn Mobile chỉ cần 5 trường siêu nhẹ!',
      shortTitle: 'Lệch nhu cầu',
      phase: 'problem',
      body: 'Nếu Web và Mobile dùng chung 1 API `/home`: hoặc trả về cục JSON nặng 500 KB làm app Mobile mạng 3G/4G lag tung chảo (**Over-fetching**), hoặc Mobile lại phải gọi thêm 4 API phụ mới đủ dữ liệu vẽ màn hình (**Under-fetching**).',
      visibleNodes: ['web', 'mobile', 'gw', 'svc_order'],
      highlight: ['web', 'mobile'],
      packets: [
        { from: 'svc_order', to: 'mobile', type: 'error', label: 'JSON 500 KB thừa 90% trường!' },
      ],
      metrics: { 'Mobile 4G': 'Over-fetching tốn băng thông', 'Team Web & Mobile': 'Giẫm chân nhau sửa API chung' },
    },
    {
      title: 'Giải pháp: Mẫu BFF (Backend for Frontend) tách riêng cho Web & Mobile',
      shortTitle: 'Mẫu BFF',
      phase: 'solution',
      body: 'Mỗi loại giao diện có một **BFF** riêng do chính team Frontend/Mobile làm chủ! Mobile chỉ gọi **1 request duy nhất** tới `Mobile BFF`; BFF gọi song song 4 Microservice trong mạng nội bộ (< 5 ms), lọc đúng 5 trường cần thiết, cắt ảnh nhỏ lại rồi trả về 1 cục JSON gọn 8 KB!',
      visibleNodes: ['web', 'mobile', 'gw', 'bff_web', 'bff_mob', 'svc_order'],
      highlight: ['bff_web', 'bff_mob'],
      packets: [
        { from: 'web', to: 'gw', type: 'request', label: '1 req → Web BFF' },
        { from: 'gw', to: 'bff_web', type: 'request', label: 'Dữ liệu bảng đầy đủ' },
        { from: 'mobile', to: 'gw', type: 'request', label: '1 req → Mobile BFF' },
        { from: 'gw', to: 'bff_mob', type: 'request', label: 'Gom 4 service → JSON 8 KB!' },
        { from: 'bff_mob', to: 'svc_order', type: 'request', label: 'gRPC song song nội bộ' },
      ],
      metrics: { 'Payload Mobile': '500 KB → 8 KB', 'Số round-trip 4G': 'Giảm từ 8 xuống 1' },
    },
    {
      title: 'Tổng kết: Gateway lo Hạ tầng biên — BFF lo Trải nghiệm từng nền tảng',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Giữ **API Gateway** thật mỏng (chỉ lo routing, Auth, Rate Limit, Logging — tuyệt đối không nhét nghiệp vụ tính tiền vào Gateway!), còn việc gom dữ liệu theo màn hình giao cho **BFF** của từng nền tảng Web / Mobile / Partner.',
      visibleNodes: ['web', 'mobile', 'gw', 'bff_web', 'bff_mob', 'svc_order'],
      highlight: ['gw', 'bff_web', 'bff_mob'],
      packets: [
        { from: 'web', to: 'gw', type: 'response', label: 'Gọn đẹp cho Web' },
        { from: 'mobile', to: 'gw', type: 'response', label: 'Siêu nhẹ cho Mobile' },
      ],
      metrics: { 'Gateway': 'Mỏng, nhanh, chuẩn hóa', 'BFF': 'Tối ưu UX từng thiết bị' },
    },
  ],
  theory: {
    intro:
      'Trong kiến trúc Microservices hiện đại, **API Gateway** đóng vai trò cổng kiểm soát tập trung giải quyết bài toán hạ tầng biên, còn **BFF (Backend for Frontend)** là lớp điều phối tối ưu dữ liệu cho từng loại thiết bị (Web, iOS/Android, Smart TV).',
    beginnerAnalogy: {
      headline: 'API Gateway là "Cổng an ninh sân bay", còn BFF là "Người phiên dịch & đóng gói suất ăn riêng cho từng hạng khách"!',
      story:
        '- **API Gateway (Cổng an ninh sân bay)**: Dù bạn bay đi Đà Nẵng, Tokyo hay Paris, ai cũng bắt buộc đi qua đúng 1 cổng an ninh chung: soi hộ chiếu & vé (**JWT Authentication**), kiểm tra hành lý quá cân (**Rate Limiting / Payload size**), đóng dấu mã theo dõi (**Request-ID Logging**) rồi mới chỉ lối sang đúng cửa ra máy bay (**Routing**).\n- **BFF (Backend for Frontend)**: Hành khách đi bộ đường ngắn (**Mobile App**) chỉ cần 1 hộp cơm gọn nhẹ cầm tay; còn đoàn khách ngồi phòng thương gia (**Web Dashboard**) lại cần mâm tiệc 7 món đầy đủ dao nĩa. Thay vì bắt hành khách tự chạy vào 5 gian bếp khác nhau (5 Microservice) tự gắp đồ ăn, có 2 anh phục vụ riêng (**Web BFF** & **Mobile BFF**) chạy vào bếp lấy sẵn, bày biện vừa khít nhu cầu rồi bưng ra đúng 1 lượt duy nhất!',
      mapping: [
        { realLife: 'Cổng an ninh soi hộ chiếu & phân luồng ra cửa', techConcept: 'API Gateway (Kong / Envoy / AWS APIGW)', meaning: 'Điểm vào duy nhất thực thi Auth, Rate Limit, Logging, Routing.' },
        { realLife: 'Anh phục vụ riêng đóng gói hộp gọn nhẹ cho khách mang đi', techConcept: 'Mobile BFF', meaning: 'Gom nhiều API nội bộ thành 1 request, lược bỏ trường thừa cho mạng 4G.' },
        { realLife: 'Anh phục vụ riêng bày mâm đầy đủ cho khách ngồi bàn lớn', techConcept: 'Web BFF', meaning: 'Tổng hợp dữ liệu phong phú cho màn hình Desktop/Dashboard.' },
        { realLife: 'Các gian bếp chuyên môn hóa (bếp nóng, bếp bánh, quầy nước)', techConcept: 'Domain Microservices', meaning: 'Các dịch vụ cốt lõi độc lập (Order, Payment, Inventory) không phụ thuộc UI.' },
      ],
    },
    sections: [
      {
        heading: 'Reverse Proxy vs API Gateway vs BFF — Đừng đánh đồng cả ba!',
        paragraphs: ['Ba khái niệm này nằm nối tiếp nhau trên đường đi của request, nhưng giải quyết các bài toán ở tầng trừu tượng hoàn toàn khác nhau:'],
        table: {
          headers: ['Khái niệm', 'Trách nhiệm cốt lõi', 'Có chứa logic ghép dữ liệu?', 'Ví dụ công nghệ'],
          rows: [
            ['**Reverse Proxy**', 'TLS Termination, chia tải HTTP/TCP cơ bản, nén Gzip, ẩn IP server', 'Không', 'Nginx, HAProxy, Caddy'],
            ['**API Gateway**', 'Routing theo API/Version, xác thực JWT/API Key, Rate Limit theo gói, Analytics, Circuit Breaker biên', 'Rất hạn chế (chỉ transform header nhẹ)', 'Kong, Apache APISIX, AWS API Gateway, Envoy'],
            ['**BFF (Backend for Frontend)**', 'Gom nhiều Microservices (API Composition), cắt gọn/định dạng JSON khớp từng màn hình Web/Mobile', 'Có — logic phục vụ trình bày (UI orchestration)', 'Node.js/TypeScript, Go, GraphQL Federation'],
          ],
        },
      },
      {
        heading: 'Luồng xử lý một Request đi qua API Gateway + Mobile BFF',
        paragraphs: ['Quan sát cách Mobile App chỉ cần thực hiện 1 kết nối HTTPS duy nhất thay vì 3 kết nối rời rạc, giảm mạnh độ trễ trên mạng di động:'],
        code: {
          language: 'text',
          caption: 'Kiến trúc API Composition tại Mobile BFF',
          content: `[Mobile App (4G - RTT 60ms)]
       │
       │  1x GET /mobile/v1/home-feed  (Authorization: Bearer <JWT>)
       ▼
[API Gateway]
  ├─ Verify JWT signature (RSA/JWKS cached in RAM) → userId = 8841
  ├─ Check Rate Limit (Redis Token Bucket: 60 req/min) → OK
  ├─ Attach Headers: X-User-Id: 8841, X-Request-Id: req_9f1a
       │
       ▼
[Mobile BFF (mạng nội bộ VPC - RTT 1ms)]
  ├─ Parallel gRPC call 1 → User Service    (avatar, tier)        [4 ms]
  ├─ Parallel gRPC call 2 → Order Service   (2 đơn gần nhất)      [9 ms]
  └─ Parallel gRPC call 3 → Promo Service   (voucher hợp lệ)      [6 ms]
       │
       │  Gộp kết quả (tổng chỉ ~10 ms thay vì 4+9+6=19 ms),
       │  lược 40 trường thừa → trả 1 JSON gọn 6 KB!
       ▼
[Mobile App] ← 200 OK (Tổng thời gian cực nhanh & tiết kiệm pin!)`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Bẫy "God Gateway" — Nhét nghiệp vụ phức tạp vào API Gateway',
        scenario: 'Các team thi nhau viết hàng nghìn dòng plugin Lua/JS tính khuyến mãi, join dữ liệu đơn hàng thẳng bên trong cấu hình Kong/API Gateway.',
        impact: 'API Gateway biến thành một **Monolith mới cực khó test và khó deploy**: chỉ cần 1 dòng plugin lỗi cú pháp là đánh sập 100% toàn bộ hệ thống của công ty!',
        mitigation: 'Giữ API Gateway hoàn toàn "ngu về nghiệp vụ" (**Dumb Pipe / Thin Edge**): chỉ làm Auth, Rate Limit, Routing, Logging. Đẩy toàn bộ logic gom dữ liệu sang các BFF độc lập.',
      },
      {
        title: 'Hiệu ứng lỗi dây chuyền khi 1 service phụ trong BFF bị chậm (Partial Failure)',
        scenario: 'Mobile BFF gọi song song 3 service: `Product` (5 ms), `Price` (6 ms), và `Recommendations` (bị treo 15 giây!).',
        impact: 'Nếu BFF dùng `Promise.all()` không đặt timeout riêng, toàn bộ trang chi tiết sản phẩm bị treo cứng 15 giây chỉ vì khung "Gợi ý mua thêm" không quan trọng bị lỗi!',
        mitigation: 'Áp dụng **Graceful Degradation** với `Promise.allSettled()` + timeout ngắn (ví dụ 200 ms) cho các dịch vụ không sống còn: nếu `Recommendations` chậm, BFF vẫn trả ngay sản phẩm & giá kèm `recommendations: []`!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Xác thực JWT trong hệ thống 20 Microservices',
        junior: 'Cả 20 Microservices đều giữ bản sao khóa bí mật `JWT_SECRET` (HS256) và tự gọi sang Auth Service ở mỗi request để kiểm tra token → Auth Service quá tải thành nút cổ chai!',
        senior: 'API Gateway xác thực chữ ký bất đối xứng (**RS256/ES256**) bằng Public Key lấy từ `/.well-known/jwks.json` (cache tại RAM Gateway), rồi chuyển tiếp thông tin danh tính (hoặc Internal Token ký ngắn hạn) vào trong mạng riêng.',
      },
      {
        topic: 'Chia sẻ code giữa Web BFF và Mobile BFF',
        junior: 'Cố gom Web, iOS, Android và Partner API vào chung 1 tầng BFF khổng lồ với hàng chục câu `if (platform === "ios_v2")`.',
        senior: 'Mỗi trải nghiệm khác biệt (Web vs Mobile vs Public Partner) sở hữu **1 BFF tách biệt** do chính nhóm phát triển client đó quản lý; chỉ tách thư viện nhỏ dùng chung cho các logic gọi downstream cơ bản, tránh tạo ghép nối chéo.',
      },
    ],
    myths: [
      {
        myth: 'Dự án nhỏ mới khởi tạo (Monolith 1 team 4 người) cũng nên cài ngay Kong API Gateway + 3 BFF cho "chuẩn kiến trúc".',
        truth:
          'Đó là **Over-engineering**! Với hệ thống Monolith nhỏ, một lớp Nginx Reverse Proxy là quá đủ. Chỉ đầu tư API Gateway chuyên dụng và BFF khi bạn thực sự có nhiều dịch vụ độc lập, nhiều nền tảng client với nhu cầu dữ liệu rất khác nhau và nhiều team phát triển song song.',
      },
    ],
    references: [
      { label: 'Sam Newman — Pattern: Backends For Frontends (BFF)', url: 'https://samnewman.io/patterns/architectural/bff/' },
      { label: 'Microservices.io — Pattern: API Gateway / Backends for Frontends', url: 'https://microservices.io/patterns/apigateway.html' },
    ],
  },
  realWorld: [
    {
      app: 'Grab / MoMo Super-App',
      tag: 'API Gateway + BFF quy mô lớn',
      title: 'Màn hình chính Super-App hiển thị hàng chục mini-app trong dưới 300 ms',
      story:
        'Khi bạn mở app Grab hay MoMo, màn hình trang chủ hiển thị đồng thời số dư ví, mã giảm giá, lịch sử chuyến đi gần nhất, dịch vụ giao đồ ăn và tin tức ưu đãi — mỗi thứ thuộc một nhóm Microservice khác nhau. Thay vì để điện thoại gọi 12 API rời rạc qua mạng 4G, Mobile BFF tổng hợp song song tất cả ở tốc độ mạng nội bộ, ưu tiên trả phần thiết yếu trước và bỏ qua mượt mà nếu 1 ô quảng cáo bị chậm.',
      takeaway: 'BFF giải phóng ứng dụng Mobile khỏi độ trễ mạng di động và sự phức tạp của hàng chục dịch vụ phía sau.',
    },
  ],
  lab: {
    summary: 'Mô phỏng luồng đi qua API Gateway kiểm tra header xác thực và thiết kế một endpoint BFF gọi song song nhiều nguồn với cơ chế chịu lỗi (Graceful Degradation).',
    tools: ['Node.js', 'Terminal', 'curl'],
    steps: [
      {
        title: 'Thử gửi request thiếu Token và có Token tới một Gateway/API thực tế',
        instruction: 'Dùng `curl` kiểm tra cách một API chuẩn từ chối sớm bằng mã `401 Unauthorized` ngay tại cổng vào khi thiếu hoặc sai Bearer Token.',
        command: 'curl.exe -i https://httpbin.org/bearer',
        expectedOutput: 'HTTP/2 401\nwww-authenticate: bearer',
        tip: 'Sau đó thử thêm `-H "Authorization: Bearer demo-token"` để thấy cổng mở khóa trả `200 OK`.',
      },
      {
        title: 'Thực hành gọi song song kèm Fallback bằng Promise.allSettled trong Node.js',
        instruction: 'Chạy đoạn script một dòng mô phỏng Mobile BFF gọi dịch vụ `Product` (nhanh 20ms) và `Recommend` (lỗi/timeout) mà vẫn trả trang thành công.',
        command: 'node -e "Promise.allSettled([Promise.resolve({item:\'iPhone\'}), Promise.reject(\'Timeout\')]).then(r=>console.log({product:r[0].value, recs:r[1].status===\'fulfilled\'?r[1].value:[]}))"',
        expectedOutput: '{ product: { item: \'iPhone\' }, recs: [] }',
      },
    ],
    reflectionQuestions: [
      'Vì sao trong mô hình API Gateway, ta không nên tin tuyệt đối header `X-User-Id` gửi trực tiếp từ Internet?',
      'Khi nào nên cân nhắc dùng GraphQL làm lớp BFF thay cho REST BFF truyền thống?',
    ],
  },
  quiz: [
    {
      id: 'm7-04-q1',
      kind: 'single',
      prompt: 'Nhóm chức năng nào sau đây là vai trò cốt lõi nhất của một **API Gateway**?',
      options: [
        'Lưu trữ dữ liệu quan hệ thay cho PostgreSQL',
        'Định tuyến API, xác thực tập trung (JWT/API Key), Rate Limiting, Logging và ẩn cấu trúc Microservices nội bộ',
        'Vẽ giao diện React trên trình duyệt',
        'Thay thế hoàn toàn Firewall hệ điều hành',
      ],
      correctIndex: 1,
      explanation: 'API Gateway gom các chức năng cắt ngang (Cross-Cutting Concerns) ở cổng vào duy nhất để các Microservice phía sau chỉ tập trung vào nghiệp vụ.',
    },
    {
      id: 'm7-04-q2',
      kind: 'single',
      prompt: 'Mẫu kiến trúc **BFF (Backend for Frontend)** ra đời để giải quyết vấn đề nào?',
      options: [
        'Giúp lập trình viên Frontend không cần học HTTP',
        'Tối ưu hóa dữ liệu và gom nhiều lời gọi Microservice thành 1 API phù hợp riêng cho từng nền tảng (Web vs Mobile)',
        'Mã hóa toàn bộ cơ sở dữ liệu',
        'Thay thế DNS Server',
      ],
      correctIndex: 1,
      explanation: 'Web và Mobile có kích thước màn hình, băng thông và vòng đời phát hành khác nhau; BFF tách lớp điều phối riêng để tránh Over-fetching/Under-fetching.',
    },
    {
      id: 'm7-04-q3',
      kind: 'incident',
      context: 'Màn hình trang chủ App mua sắm gọi Mobile BFF. BFF gọi song song 4 dịch vụ: `Banner`, `FlashSale`, `UserWallet` và `WeatherWidget` bằng `Promise.all()`. Một hôm dịch vụ `WeatherWidget` (chỉ để hiện nhiệt độ góc màn hình) bị treo 10 giây khiến 100% người dùng mở App lên đều thấy màn hình trắng và lỗi Timeout!',
      prompt: 'Cách sửa kiến trúc nào trong BFF giải quyết triệt để sự cố này?',
      options: [
        'Tăng timeout của API Gateway lên 60 giây',
        'Đặt timeout ngắn (VD: 150 ms) cho `WeatherWidget` và dùng `Promise.allSettled()` / fallback trả rỗng nếu lỗi (Graceful Degradation)',
        'Chuyển sang gọi tuần tự từng dịch vụ một',
        'Xóa luôn API Gateway để Mobile tự gọi 4 dịch vụ',
      ],
      correctIndex: 1,
      explanation: 'Dịch vụ không thiết yếu tuyệt đối không được phép kéo sập luồng chính. Timeout ngắn + Fallback giúp trang chủ vẫn hiện tức thì dù thiếu ô thời tiết.',
    },
    {
      id: 'm7-04-q4',
      kind: 'single',
      prompt: 'Tại sao các kiến trúc sư hệ thống cảnh báo tránh biến API Gateway thành **"God Gateway"**?',
      options: [
        'Vì API Gateway không hỗ trợ JSON',
        'Vì nhét quá nhiều logic nghiệp vụ phức tạp vào Gateway sẽ biến nó thành nút thắt cổ chai, khó test và một lỗi nhỏ có thể làm sập toàn bộ hệ thống',
        'Vì API Gateway chỉ chạy được trên 1 nhân CPU',
        'Vì chuẩn HTTP cấm Gateway đọc Header',
      ],
      correctIndex: 1,
      explanation: 'Gateway phải thật mỏng, ổn định và dễ mở rộng; logic nghiệp vụ thuộc về các Domain Service, còn logic gom dữ liệu UI thuộc về từng BFF.',
    },
    {
      id: 'm7-04-q5',
      kind: 'single',
      prompt: 'Trong hệ thống có API Gateway đứng trước Microservices, việc Gateway gắn header `X-Request-Id` (Correlation ID) duy nhất cho mỗi request có tác dụng gì?',
      options: [
        'Tăng tốc độ truyền cáp quang',
        'Truy vết (Distributed Tracing) trọn vẹn 1 yêu cầu của người dùng xuyên qua log của hàng chục Microservice khác nhau khi điều tra lỗi',
        'Thay thế hoàn toàn JWT xác thực',
        'Nén kích thước ảnh JPEG',
      ],
      correctIndex: 1,
      explanation: 'Khi một request đi qua Gateway → BFF → Order → Payment → Inventory, `X-Request-Id` giúp SRE gom toàn bộ log của đúng 1 phiên giao dịch đó trong 1 giây.',
    },
  ],
  interview: [
    {
      question: 'Nếu API Gateway tự xác thực JWT rồi truyền header `X-User-Id: 42` xuống các Microservice bên trong, làm sao ngăn kẻ tấn công tự gửi giả mạo header `X-User-Id: 1` (Admin) từ bên ngoài vào?',
      answer:
        'Hai nguyên tắc bắt buộc: (1) **Strip & Overwrite ở Gateway**: API Gateway luôn xóa sạch mọi header nội bộ (`X-User-Id`, `X-Roles`) do Client gửi từ ngoài vào trước khi tự ghi giá trị thật trích từ JWT đã xác minh; (2) **Zero-Trust mạng nội bộ**: khóa Firewall không cho Internet gọi trực tiếp Microservice (chỉ nhận từ Gateway), và với hệ thống nhạy cảm cao thì dùng mTLS hoặc truyền JWT nội bộ ngắn hạn có chữ ký.',
    },
    {
      question: 'Khi nào nên dùng **GraphQL** thay cho nhiều dịch vụ REST BFF truyền thống?',
      answer:
        'GraphQL rất mạnh khi có nhiều loại client cần truy vấn đồ thị dữ liệu linh hoạt với tập trường thay đổi liên tục. Tuy nhiên GraphQL đi kèm chi phí bảo vệ chống truy vấn lồng quá sâu (Query Complexity/Depth Limit), khó tận dụng HTTP Caching ở CDN hơn REST GET. Nhiều công ty lớn kết hợp cả hai: REST BFF cho các màn hình cốt lõi cần cache mạnh, GraphQL cho màn hình linh hoạt.',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc API Gateway + BFF cho ứng dụng Đặt đồ ăn (Web quản trị + Mobile khách)',
    brief: `Bạn có 4 Microservice nội bộ: \`User\`, \`Restaurant\`, \`Order\`, \`Rating\`. Có 2 client:
- **Mobile App Khách hàng**: cần mở trang Quán ăn thật nhanh trên mạng 4G (tên quán, thực đơn rút gọn, điểm sao).
- **Web Portal Chủ quán**: cần xem bảng doanh thu chi tiết 30 ngày, quản lý hàng trăm món và lịch sử đơn hàng.
Hãy mô tả: (1) Các chức năng đặt ở API Gateway; (2) Thiết kế 2 BFF riêng và dữ liệu mỗi BFF gom; (3) Chiến lược xử lý nếu \`Rating Service\` bị sập.`,
    rubric: [
      '35% Phân định rõ trách nhiệm API Gateway (TLS, JWT Verify, Rate Limit, X-Request-Id, Routing) không nhét logic nghiệp vụ',
      '35% Tách rõ `Mobile BFF` (gom song song + cắt payload gọn nhẹ) và `Web Portal BFF` (phân trang, tổng hợp báo cáo)',
      '30% Có phương án Graceful Degradation (timeout ngắn + fallback điểm sao mặc định/cache) khi `Rating Service` lỗi',
    ],
    sampleSolution: `- **1) Lớp API Gateway (Kong/Envoy):** TLS Termination, xác thực JWT (phân tách role \`CUSTOMER\` vs \`MERCHANT\`), Rate Limit (VD: 120 req/phút/user), xóa header nội bộ giả mạo, gắn \`X-Request-Id\` và định tuyến \`/mobile/*\` → Mobile BFF, \`/portal/*\` → Web BFF.\n- **2) Lớp BFF:**\n  - **Mobile BFF (\`GET /mobile/restaurants/:id\`):** Gọi song song \`Restaurant\` + \`Rating\` trong mạng nội bộ, chỉ giữ 8 trường tối cần thiết và URL ảnh thumbnail nhỏ cho 4G.\n  - **Web Portal BFF (\`GET /portal/dashboard\`):** Gọi \`Order\` + \`Restaurant\` hỗ trợ phân trang, lọc ngày và xuất bảng tổng hợp doanh thu.\n- **3) Chịu lỗi \`Rating Service\`:** Đặt timeout 150 ms + Circuit Breaker; nếu \`Rating\` sập thì Mobile BFF vẫn trả thông tin quán & thực đơn bình thường kèm \`rating: null\` (hoặc giá trị đọc từ Redis cache gần nhất) để khách vẫn đặt món được!`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Tại sao API Gateway thường là điểm đặt **Rate Limiter** lý tưởng nhưng đôi khi vẫn cần thêm lớp giới hạn ở tầng sâu hơn?',
      expectedPoints: 'API Gateway chặn sớm traffic rác/DDoS/brute-force theo IP hoặc User ID trước khi tiêu tốn CPU của Microservices bên trong. Tuy nhiên với các luật nghiệp vụ phức tạp (VD: "mỗi tài khoản chỉ được đổi mã voucher 1 lần/ngày" hoặc "chống spam OTP theo số điện thoại"), cần lớp kiểm tra gắn với dữ liệu nghiệp vụ tại Domain Service.',
    },
    {
      role: 'Tech Lead',
      question: 'Nếu một công ty có 5 nền tảng (Web, iOS, Android, Tablet, Smart TV), có nên tạo đúng 5 BFF riêng biệt không?',
      expectedPoints: 'Không máy móc! Hãy chia BFF theo **mức độ khác biệt thực sự của trải nghiệm & đội ngũ phát triển**. Thông thường iOS và Android có giao diện và dữ liệu giống nhau tới 95% nên chỉ cần **1 Mobile BFF chung**, tách riêng với Web BFF và TV BFF để tránh nhân bản code bảo trì quá mức.',
    },
  ],
};

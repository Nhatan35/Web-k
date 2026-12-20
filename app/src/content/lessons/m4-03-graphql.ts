import type { Lesson } from '../../types';

export const m4_03_graphql: Lesson = {
  slug: 'm4-03-graphql',
  module: 4,
  order: 3,
  code: '4.3',
  title: 'GraphQL',
  subtitle: 'Hiểu sâu Schema, Query, Mutation, Subscription — cách GraphQL giải quyết Over-fetching & Under-fetching, bài toán N+1 với DataLoader và cái giá phải trả về HTTP Caching.',
  minutes: 18,
  level: 'intermediate',
  outcomes: [
    'Phân biệt rõ 3 phép toán cốt lõi trong GraphQL: Query (đọc), Mutation (ghi) và Subscription (thời gian thực)',
    'Chứng minh cách GraphQL triệt tiêu Over-fetching và Under-fetching cho ứng dụng Mobile & Web đa màn hình',
    'Nhận diện lỗi hiệu năng kinh điển N+1 Query trong Resolver và cách giải quyết bằng DataLoader (batching + per-request caching)',
    'Phân tích đánh đổi kỹ thuật: vì sao HTTP Caching (CDN) khó áp dụng với GraphQL và các hướng khắc phục (Persisted Queries)',
  ],
  nodes: [
    { id: 'client', kind: 'phone', label: 'Mobile App', sublabel: '1 endpoint /graphql', x: 130, y: 230 },
    { id: 'cdn', kind: 'cdn', label: 'CDN / Cache', sublabel: 'Khó cache POST!', x: 350, y: 110 },
    { id: 'gql', kind: 'server', label: 'GraphQL Server', sublabel: 'Schema + Resolvers', x: 520, y: 230 },
    { id: 'dl', kind: 'cache', label: 'DataLoader', sublabel: 'Gom batch 1 tick', x: 710, y: 230 },
    { id: 'db', kind: 'db', label: 'Database / Services', sublabel: 'Users, Orders, Shops', x: 880, y: 230 },
  ],
  edges: [
    { from: 'client', to: 'cdn', label: 'GET (Persisted)', dashed: true },
    { from: 'client', to: 'gql', label: 'POST /graphql' },
    { from: 'cdn', to: 'gql', label: 'Cache Miss', dashed: true },
    { from: 'gql', to: 'dl', label: 'load(id)' },
    { from: 'dl', to: 'db', label: 'WHERE id IN (...)' },
  ],
  steps: [
    {
      title: 'Vấn đề của REST trên Mobile: Under-fetching & Over-fetching',
      shortTitle: 'Over/Under',
      phase: 'problem',
      body: 'Để vẽ màn hình Chi tiết Đơn hàng trên Mobile, app phải gọi **3 REST API nối tiếp** (`/orders/1`, `/users/9`, `/shops/5` — **Under-fetching**), nhưng mỗi API lại trả về 40 trường thừa thãi trong khi app chỉ cần 4 trường (**Over-fetching** tốn pin và 4G!).',
      visibleNodes: ['client', 'gql', 'db'],
      highlight: ['client'],
      packets: [
        { from: 'client', to: 'gql', type: 'request', label: '3 chuyến REST vòng đi vòng lại' },
        { from: 'gql', to: 'client', type: 'error', label: 'Trả 85 KB (chỉ dùng 4 KB!)' },
      ],
      metrics: { 'Số chuyến mạng': '3 round-trips', 'Dữ liệu thừa': '≈ 95%' },
    },
    {
      title: 'Giải pháp GraphQL: Client gửi đúng "thực đơn" cần lấy trong 1 lần gọi!',
      shortTitle: '1 Query gọn',
      phase: 'solution',
      body: 'GraphQL định nghĩa một **Schema định kiểu chặt chẽ** (Type System). Client gửi duy nhất 1 `POST /graphql` ghi rõ đúng các trường cần lấy (`order { id total shop { name } }`) và nhận về JSON khớp chính xác từng trường!',
      visibleNodes: ['client', 'gql', 'db'],
      highlight: ['gql'],
      packets: [
        { from: 'client', to: 'gql', type: 'request', label: 'POST /graphql { order { id shop { name } } }' },
        { from: 'gql', to: 'db', type: 'request', label: 'Chạy Resolver lấy đúng dữ liệu' },
        { from: 'gql', to: 'client', type: 'response', label: '200 OK (Chỉ 3.8 KB chính xác!)' },
      ],
      metrics: { 'Số chuyến mạng': '1 round-trip', 'Dữ liệu thừa': '0%' },
    },
    {
      title: 'Cái bẫy kinh điển #1: Vấn đề N+1 Query làm sập Database!',
      shortTitle: 'Bẫy N+1',
      phase: 'problem',
      body: 'Client yêu cầu danh sách 50 đơn hàng kèm tên chủ shop. GraphQL chạy 1 câu query lấy 50 đơn, sau đó Resolver của trường `shop` lại chạy **50 lần riêng lẻ** (`SELECT * FROM shops WHERE id = ?`) → tổng cộng **1 + 50 = 51 câu SQL** cho 1 request!',
      callouts: [
        { kind: 'key', title: 'Sát thủ hiệu năng GraphQL', text: 'Vì mỗi trường có một Resolver độc lập, N+1 xảy ra cực kỳ dễ dàng nếu không có chiến lược gom nhóm.' },
      ],
      visibleNodes: ['client', 'gql', 'db'],
      highlight: ['gql', 'db'],
      packets: [
        { from: 'gql', to: 'db', type: 'request', label: '1 SQL lấy 50 orders' },
        { from: 'gql', to: 'db', type: 'error', label: '+ 50 SQL lấy từng shop một!' },
      ],
      metrics: { 'Tổng câu SQL': '51 queries (N+1)', 'Tải DB': 'Quá tải nặng' },
    },
    {
      title: 'Cứu cánh cho N+1: DataLoader gom 50 lời gọi thành 1 câu `IN (...)`',
      shortTitle: 'DataLoader',
      phase: 'solution',
      body: '`DataLoader` đợi trong đúng **1 vòng lặp sự kiện (event-loop tick)**, thu gom toàn bộ 50 lời gọi `shopLoader.load(id)`, loại bỏ ID trùng lặp rồi bắn **duy nhất 1 câu SQL** `SELECT * FROM shops WHERE id IN (1, 2, ...)` và chia kết quả về đúng từng đơn hàng!',
      visibleNodes: ['client', 'gql', 'dl', 'db'],
      highlight: ['dl'],
      packets: [
        { from: 'gql', to: 'dl', type: 'event', label: '50× load(shopId)' },
        { from: 'dl', to: 'db', type: 'request', label: '1 SQL: WHERE id IN (1,5,9...)' },
        { from: 'db', to: 'dl', type: 'response', label: 'Trả lô kết quả' },
        { from: 'gql', to: 'client', type: 'response', label: '200 OK (Nhanh gấp 15×)' },
      ],
      metrics: { 'Tổng câu SQL': 'Chỉ 2 queries!', 'Batching': 'Tự động mỗi request' },
    },
    {
      title: 'Cái bẫy kinh điển #2: Khó khăn khi HTTP Caching trên CDN',
      shortTitle: 'Khó Cache',
      phase: 'problem',
      body: 'REST dùng `GET /products/42` nên CDN (Cloudflare, Akamai) cache tự động dựa theo URL. GraphQL mặc định gửi mọi query qua `POST /graphql` cùng 1 URL, nên CDN **bỏ qua không cache được**! Giải pháp: dùng **APQ (Automatic Persisted Queries)** chuyển sang `GET /graphql?extensions={sha256Hash}`.',
      visibleNodes: ['client', 'cdn', 'gql'],
      highlight: ['cdn'],
      packets: [
        { from: 'client', to: 'cdn', type: 'request', label: 'GET /graphql?hash=9f8a... (APQ)' },
        { from: 'cdn', to: 'client', type: 'response', label: '200 OK (CDN Cache HIT!)' },
      ],
      metrics: { 'POST mặc định': 'CDN không cache', 'Với APQ + GET': 'Cache được ở Edge' },
    },
    {
      title: 'Tổng kết: Chọn GraphQL đúng bài toán — không phải "viên đạn bạc"',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'GraphQL tỏa sáng khi có **nhiều loại client khác nhau** (iOS, Android, Web, TV) cùng đọc một đồ thị dữ liệu phức tạp (Facebook, GitHub, Shopify). Với API CRUD đơn giản hoặc cần upload file/cache CDN mạnh, REST vẫn gọn nhẹ và thực dụng hơn.',
      visibleNodes: ['client', 'cdn', 'gql', 'dl', 'db'],
      packets: [
        { from: 'client', to: 'gql', type: 'request', label: 'Query / Mutation / Subscription' },
        { from: 'gql', to: 'dl', type: 'event', label: 'DataLoader Batch' },
        { from: 'gql', to: 'client', type: 'response', label: 'Đúng dữ liệu, đúng kiểu' },
      ],
      metrics: { 'Thế mạnh': 'BFF & Đồ thị phức tạp', 'Cần lưu ý': 'N+1, Depth Limit, Cache' },
    },
  ],
  theory: {
    intro:
      'Được Facebook phát triển năm 2012 để cứu ứng dụng di động iOS/Android khỏi mạng 3G chậm chạp, GraphQL là một **ngôn ngữ truy vấn cho API** và runtime thực thi các truy vấn đó dựa trên một Schema định kiểu mạnh.',
    beginnerAnalogy: {
      headline: 'REST giống "Gọi từng combo cố định", còn GraphQL giống "Tích món trên phiếu buffet"!',
      story:
        '- **Kiểu REST**: Bạn muốn ăn phở bò tái + 1 ly trà đá. Bạn phải đến quầy A mua nguyên Combo Sáng (gồm phở, quẩy, trứng, cà phê — **Over-fetching** dù bạn không ăn trứng), rồi lại xếp hàng qua quầy B mua riêng ly trà đá (**Under-fetching** phải đi 2 chuyến).\n- **Kiểu GraphQL**: Quầy đưa cho bạn **tờ thực đơn có sẵn danh sách món (Schema)**. Bạn chỉ việc cầm bút tích đúng 2 ô: `[x] Phở tái`, `[x] Trà đá` rồi đưa cho một đầu bếp duy nhất (`/graphql`). Phục vụ mang ra **đúng 2 món bạn tích** trong một chuyến duy nhất!\n- Nhưng nếu 50 bàn cùng tích "Trà đá" mà phục vụ chạy vào bếp lấy **từng ly một 50 chuyến** thì bếp sập (**lỗi N+1**). Người quản lý khôn ngoan (**DataLoader**) sẽ gom tờ phiếu của cả 50 bàn rồi bưng **1 khay lớn gồm 50 ly** ra cùng lúc!',
      mapping: [
        { realLife: 'Tờ thực đơn niêm yết đầy đủ món & nguyên liệu', techConcept: 'GraphQL Schema (SDL)', meaning: 'Bản hợp đồng định kiểu chặt chẽ các loại dữ liệu và phép toán cho phép.' },
        { realLife: 'Tích đúng món mình muốn ăn trong 1 tờ phiếu', techConcept: 'Query / Selection Set', meaning: 'Client tự quyết định hình dáng JSON trả về, không thừa không thiếu.' },
        { realLife: 'Quản lý gom 50 yêu cầu lấy trà đá thành 1 khay', techConcept: 'DataLoader (Batching)', meaning: 'Gom N truy vấn lẻ tẻ thành 1 câu `WHERE id IN (...)` chống sập DB.' },
        { realLife: 'Chuông báo tự rung mỗi khi món mới ra lò', techConcept: 'Subscription (WebSocket)', meaning: 'Server chủ động đẩy dữ liệu thời gian thực về client khi có sự kiện.' },
      ],
    },
    sections: [
      {
        heading: '1. Ba phép toán nền tảng: Query, Mutation và Subscription',
        paragraphs: [
          'Mọi tương tác trong GraphQL đều đi qua một Schema trung tâm định nghĩa rõ kiểu dữ liệu (`type`) và 3 gốc thực thi:',
        ],
        code: {
          language: 'graphql',
          caption: 'Schema SDL mô tả 3 phép toán cốt lõi trong một ứng dụng đặt đồ ăn',
          content: `type Order {
  id: ID!
  status: String!
  totalVnd: Int!
  shop: Shop!        # Quan hệ đồ thị — cẩn thận N+1!
}

type Query {
  order(id: ID!): Order
  myOrders(first: Int = 20, after: String): [Order!]!
}

type Mutation {
  cancelOrder(id: ID!, reason: String!): Order!
}

type Subscription {
  orderStatusChanged(orderId: ID!): Order!   # Chạy trên WebSocket
}`,
        },
        bullets: [
          '**Query**: Đọc dữ liệu (tương đương `GET` trong REST), các trường ngang hàng có thể được thực thi song song.',
          '**Mutation**: Thay đổi dữ liệu (tương đương `POST/PUT/PATCH/DELETE`), các mutation trong cùng 1 request chạy **tuần tự** để tránh race condition.',
          '**Subscription**: Lắng nghe luồng sự kiện thời gian thực (thường chạy qua WebSocket hoặc SSE), ví dụ theo dõi trạng thái tài xế đang giao hàng.',
        ],
      },
      {
        heading: '2. So sánh thực dụng: REST vs GraphQL',
        paragraphs: [
          'Kỹ sư giỏi không chọn công nghệ theo trào lưu mà dựa vào đánh đổi (trade-off) kiến trúc:',
        ],
        table: {
          headers: ['Khía cạnh', 'REST', 'GraphQL'],
          rows: [
            ['Số endpoint', 'Nhiều endpoint theo tài nguyên (`/orders`, `/shops`)', 'Thường 1 endpoint duy nhất (`/graphql`)'],
            ['Over / Under-fetching', 'Dễ xảy ra nếu nhiều màn hình cần dữ liệu khác nhau', 'Triệt tiêu nhờ Client chọn chính xác trường cần thiết'],
            ['HTTP Caching (CDN)', 'Cực kỳ dễ (`GET` + `Cache-Control` + `ETag`)', 'Khó vì mặc định dùng `POST`; cần APQ + `GET` hoặc Client Cache (Apollo/Relay)'],
            ['Xử lý lỗi HTTP', 'Dùng đúng Status Code (`400`, `404`, `403`, `500`)', 'Thường trả `200 OK` kèm mảng `errors: [...]` trong body (dễ làm lệch hệ thống giám sát HTTP!)'],
            ['Bảo mật chống DoS', 'Dễ giới hạn từng endpoint', 'Phải chặn Query lồng quá sâu (Query Depth/Complexity Limiting)'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Tấn công DoS bằng truy vấn đệ quy sâu (Nested Circular Query)',
        scenario: 'Schema có quan hệ vòng `User → friends → friends → friends...`. Kẻ tấn công gửi 1 query lồng sâu 15 tầng.',
        impact: 'Chỉ 1 request vài trăm byte cũng khiến server bung ra hàng triệu node, cạn sạch CPU/RAM và chết toàn bộ hệ thống!',
        mitigation: 'Bắt buộc cài đặt **Query Depth Limit** (ví dụ tối đa sâu 5 cấp), **Query Cost/Complexity Analysis**, tắt **Introspection** ở môi trường Production (nếu là private API) và giới hạn timeout.',
      },
      {
        title: 'Hệ thống giám sát báo "100% thành công 200 OK" dù ứng dụng đang lỗi hàng loạt',
        scenario: 'GraphQL theo mặc định trả HTTP `200 OK` ngay cả khi có lỗi xác thực hay lỗi Database nằm trong mảng `errors` của JSON body.',
        impact: 'Load Balancer, Datadog hay Prometheus nhìn thấy toàn `200 OK` nên không hề hú còi cảnh báo cho đội SRE!',
        mitigation: 'Gắn plugin logging/metrics đọc trực tiếp mảng `errors` (theo `extensions.code`) ở tầng GraphQL Server thay vì chỉ dựa vào HTTP Status Code.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Khởi tạo DataLoader trong server Node.js/Java',
        junior: 'Tạo **1 biến toàn cục** `const userLoader = new DataLoader(...)` dùng chung cho toàn bộ server — dẫn đến **rò rỉ cache dữ liệu giữa User A và User B** và giữ dữ liệu cũ mãi mãi!',
        senior: 'Luôn tạo một instance `DataLoader` **mới cho mỗi HTTP Request** (gắn vào `context`) để vừa gom batch trong đúng 1 request, vừa đảm bảo cô lập dữ liệu tuyệt đối giữa các người dùng.',
      },
      {
        topic: 'Chọn GraphQL cho toàn bộ hệ thống Microservices',
        junior: 'Dùng GraphQL cho cả giao tiếp server-to-server nội bộ lẫn upload file nhị phân 500 MB.',
        senior: 'Dùng GraphQL ở lớp **BFF / API Gateway (Federation)** hướng ra Web/Mobile để tổng hợp dữ liệu; giao tiếp nội bộ microservice ưu tiên **gRPC**, còn upload file dùng **Presigned URL**.',
      },
    ],
    myths: [
      {
        myth: 'GraphQL là một loại Cơ sở dữ liệu đồ thị (Graph Database) thay thế cho PostgreSQL hay MongoDB.',
        truth:
          'Hoàn toàn sai! GraphQL chỉ là **lớp giao tiếp API** nằm trước nguồn dữ liệu. Bên dưới GraphQL Resolver có thể gọi PostgreSQL, Redis, REST API cũ hay gRPC đều được.',
      },
    ],
    references: [
      { label: 'GraphQL Official Specification', url: 'https://spec.graphql.org/' },
      { label: 'DataLoader — Generic utility for batching and caching', url: 'https://github.com/graphql/dataloader' },
      { label: 'OWASP GraphQL Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html' },
    ],
  },
  realWorld: [
    {
      app: 'GitHub GraphQL API v4 & Shopify Storefront API',
      tag: 'Tiết kiệm hàng chục request',
      title: 'Lấy toàn bộ trang dự án chỉ trong 1 truy vấn thay vì 15 lần gọi REST',
      story:
        'Trên GitHub REST v3, để hiển thị tên repo, 10 PR mới nhất, tác giả từng PR và nhãn dán (labels) của chúng, client phải gọi hàng loạt endpoint nối tiếp. Sang GraphQL v4, toàn bộ cây dữ liệu đó được gói gọn trong **1 truy vấn duy nhất**, đồng thời GitHub áp dụng hạn mức **Cost Points** (tính điểm theo độ phức tạp truy vấn) thay vì đếm số request đơn thuần.',
      takeaway: 'GraphQL giải phóng client khỏi việc ghép nối thủ công nhiều REST API, nhưng server phải có cơ chế tính điểm Cost chống lạm dụng.',
    },
  ],
  lab: {
    summary: 'Tự tay gửi truy vấn GraphQL thực tế tới một API công khai để cảm nhận chọn trường chính xác và xem cách hoạt động của Introspection Schema.',
    tools: ['Terminal', 'curl', 'Trình duyệt'],
    steps: [
      {
        title: 'Gửi một GraphQL Query chọn đúng 3 trường cần thiết',
        instruction: 'Dùng `curl` gọi Countries GraphQL API để chỉ lấy tên, thủ đô và tiền tệ của Việt Nam (`VN`).',
        command: 'curl.exe -s -X POST https://countries.trevorblades.com/graphql -H "Content-Type: application/json" -d "{\\"query\\":\\"{ country(code: \\\\\\"VN\\\\\\") { name capital currency } }\\"}"',
        expectedOutput: '{"data":{"country":{"name":"Vietnam","capital":"Hanoi","currency":"VND"}}}',
      },
      {
        title: 'Thử thêm hoặc bớt trường mà KHÔNG cần sửa Backend',
        instruction: 'Sửa câu query ở bước 1 thêm trường `languages { name }` vào trong `country(...)` và chạy lại.',
        command: 'curl.exe -s -X POST https://countries.trevorblades.com/graphql -H "Content-Type: application/json" -d "{\\"query\\":\\"{ country(code: \\\\\\"VN\\\\\\") { name languages { name } } }\\"}"',
        expectedOutput: '{"data":{"country":{"name":"Vietnam","languages":[{"name":"Vietnamese"}]}}}',
        tip: 'Chú ý Backend không hề thay đổi 1 dòng code nào, nhưng hình dáng JSON trả về đã đổi theo đúng ý Client!',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng `DataLoader`, chúng ta bắt buộc phải khởi tạo nó mới trên từng request thay vì dùng singleton toàn cục?',
      'Nếu sếp hỏi: "Website tin tức công khai nhiều lượt đọc như VNExpress có nên chuyển toàn bộ sang GraphQL POST không?", bạn sẽ phân tích ưu/nhược điểm thế nào?',
    ],
  },
  quiz: [
    {
      id: 'm4-03-q1',
      kind: 'single',
      prompt: 'Hiện tượng **Over-fetching** mà GraphQL giúp giải quyết là gì?',
      options: [
        'Server gửi về quá nhiều trường dữ liệu thừa mà màn hình Client không hề dùng tới',
        'Client gửi quá nhiều mật khẩu sai',
        'Database bị thiếu ổ cứng',
        'Trình duyệt tải lại trang nhiều lần',
      ],
      correctIndex: 0,
      explanation: 'Over-fetching là khi API trả về một object khổng lồ (ví dụ 40 trường) trong khi màn hình điện thoại chỉ cần hiển thị 3 trường tên, ảnh và giá.',
    },
    {
      id: 'm4-03-q2',
      kind: 'single',
      prompt: 'Trong GraphQL, phép toán nào được dùng để nhận dữ liệu cập nhật thời gian thực (thường qua WebSocket)?',
      options: ['Query', 'Mutation', 'Subscription', 'Introspection'],
      correctIndex: 2,
      explanation: 'GraphQL có 3 phép toán: `Query` (đọc), `Mutation` (ghi/thay đổi), và `Subscription` (lắng nghe luồng sự kiện thời gian thực).',
    },
    {
      id: 'm4-03-q3',
      kind: 'incident',
      context: 'Một API GraphQL trả về 100 bài viết kèm tên tác giả (`posts { title author { name } }`). Trang chủ vừa mở ra thì CPU của PostgreSQL lập tức vọt lên 100%, log cho thấy có đúng 101 câu lệnh SQL chạy cho mỗi lượt tải trang.',
      prompt: 'Đây là lỗi gì và công cụ tiêu chuẩn nào trong hệ sinh thái GraphQL dùng để khắc phục?',
      options: [
        'Lỗi CORS — sửa bằng cách mở `Access-Control-Allow-Origin: *`',
        'Lỗi N+1 Query — khắc phục bằng **DataLoader** để gom 100 lời gọi lấy tác giả thành 1 câu truy vấn `WHERE id IN (...)`',
        'Lỗi DNS — sửa bằng cách đổi sang DNS 8.8.8.8',
        'Lỗi thiếu HTTPS — sửa bằng cách cài TLS 1.3',
      ],
      correctIndex: 1,
      explanation: '1 câu lấy 100 bài + 100 câu lấy từng tác giả = 101 câu (N+1). DataLoader thu gom các ID trong cùng 1 event-loop tick để truy vấn theo lô (batching).',
    },
    {
      id: 'm4-03-q4',
      kind: 'single',
      prompt: 'Tại sao HTTP Caching ở tầng CDN (như Cloudflare) khó áp dụng mặc định cho GraphQL hơn so với REST?',
      options: [
        'Vì GraphQL không chạy trên giao thức HTTP',
        'Vì GraphQL mặc định gửi mọi truy vấn qua `POST` tới cùng một URL `/graphql`, còn CDN chuẩn chủ yếu cache theo URL của `GET`',
        'Vì JSON của GraphQL bị mã hóa nhị phân',
        'Vì trình duyệt cấm cache GraphQL',
      ],
      correctIndex: 1,
      explanation: 'CDN dựa vào URL + HTTP `GET` để làm khóa cache. Để cache GraphQL trên CDN, cần dùng kỹ thuật như Automatic Persisted Queries (APQ) gửi mã băm qua `GET`.',
    },
    {
      id: 'm4-03-q5',
      kind: 'single',
      prompt: 'Biện pháp bảo mật nào cực kỳ quan trọng để chống tấn công DoS trên một GraphQL server công khai?',
      options: [
        'Giới hạn độ sâu truy vấn (Depth Limit) và độ phức tạp (Query Complexity/Cost)',
        'Bắt buộc mọi Query phải dùng `GET`',
        'Xóa toàn bộ Schema định kiểu',
        'Cho phép mọi trường lồng nhau vô hạn',
      ],
      correctIndex: 0,
      explanation: 'Không giới hạn độ sâu và độ phức tạp khiến kẻ tấn công dễ dàng tạo truy vấn đệ quy sâu làm cạn kiệt CPU/RAM của server chỉ bằng một request nhỏ.',
    },
  ],
  interview: [
    {
      question: 'DataLoader thực sự hoạt động theo 2 cơ chế nào, và tại sao phải khởi tạo mới theo từng Request?',
      answer:
        'DataLoader có 2 cơ chế: **(1) Batching** (gom nhiều lời gọi `.load(id)` trong cùng 1 tick của event loop thành 1 batch function duy nhất) và **(2) Per-request Caching** (nếu trong cùng 1 request có 10 bài viết của cùng 1 tác giả `id=7`, chỉ load đúng 1 lần). Phải tạo mới mỗi request để tránh rò rỉ dữ liệu quyền riêng tư giữa các user khác nhau và tránh lưu dữ liệu cũ (stale data).',
    },
  ],
  deliverable: {
    title: 'Phân tích bài toán thực tế: Khi nào chọn GraphQL, khi nào giữ REST?',
    brief: `Công ty bạn chuẩn bị làm 2 hệ thống mới:
- **Hệ thống A**: Ứng dụng siêu ứng dụng (Super App) gồm Web, iOS, Android, SmartTV cùng hiển thị dữ liệu lồng ghép từ 8 microservice (User, Đơn hàng, Điểm thưởng, Khuyến mãi, Cửa hàng).
- **Hệ thống B**: Public Webhook & API thanh toán cho đối tác ngân hàng, yêu cầu đơn giản, cache mạnh và giám sát chặt theo mã lỗi HTTP.

Hãy viết bản đề xuất kiến trúc (Architecture Decision Record ngắn): chọn REST hay GraphQL cho từng hệ thống, nêu rõ lý do và 2 rủi ro cần phòng tránh cho lựa chọn GraphQL.`,
    rubric: [
      '40% Chọn hợp lý: GraphQL (lớp BFF/Federation) cho Hệ thống A và REST cho Hệ thống B',
      '30% Giải thích sắc nét dựa trên Over/Under-fetching, đa nền tảng vs độ đơn giản, HTTP Caching & tiêu chuẩn tích hợp ngân hàng',
      '30% Chỉ ra đúng >= 2 rủi ro của GraphQL (N+1, Depth/Complexity DoS, HTTP Caching hoặc Monitoring 200 OK) kèm hướng xử lý',
    ],
    sampleSolution: `- **Hệ thống A → Chọn GraphQL ở tầng BFF (Backend-for-Frontend):**
  - *Lý do:* 4 nền tảng màn hình khác nhau cần những tập dữ liệu rất khác nhau từ 8 microservice. GraphQL giúp gom về 1 chuyến mạng, tránh Over-fetching trên 4G và để đội Frontend/Mobile tự chủ lấy trường cần thiết.
  - *Rủi ro & Cách phòng tránh:*
    1) **Lỗi N+1 Query** → Bắt buộc dùng \`DataLoader\` khởi tạo theo từng request.
    2) **DoS bằng Query lồng sâu** → Bật Depth Limit (≤ 5), Query Cost Limit và dùng Persisted Queries trên Production.
- **Hệ thống B → Chọn REST (Level 2 + RFC 9457 + OpenAPI):**
  - *Lý do:* Đối tác ngân hàng cần hợp đồng ổn định, tận dụng đầy đủ HTTP Status Code, dễ tích hợp bằng mọi ngôn ngữ và dễ kiểm toán bảo mật ở tầng WAF/API Gateway.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Tại sao chúng ta nên tắt tính năng **Introspection** trên GraphQL ở môi trường Production nếu đây là API nội bộ chỉ phục vụ App của công ty?',
      expectedPoints: 'Introspection cho phép bất kỳ ai truy vấn toàn bộ sơ đồ Schema (tất cả tên type, field, mutation ẩn như `promoteToAdmin`). Tắt Introspection trên Production giảm bề mặt lộ thông tin (reconnaissance), đồng thời kết hợp **Persisted Queries / Safelist** để server chỉ chạy đúng những truy vấn đã được duyệt trước.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Dashboard của team SRE chỉ đo tỷ lệ lỗi HTTP `5xx`, nhưng khách hàng gọi điện báo app trắng màn hình 30 phút rồi! Nguyên nhân liên quan gì đến GraphQL?',
      expectedPoints: 'Theo đặc tả GraphQL, rất nhiều lỗi thực thi ở Resolver vẫn trả về HTTP `200 OK` kèm trường `errors` trong JSON body. Do đó hệ thống giám sát chỉ nhìn HTTP status code sẽ bị "mù". Cần cấu hình exporter/telemetry (như OpenTelemetry/Apollo Metrics) đếm riêng tỷ lệ GraphQL `errors` theo từng tên Operation và mã lỗi.',
    },
  ],
};

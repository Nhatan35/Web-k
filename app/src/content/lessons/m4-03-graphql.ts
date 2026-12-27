import type { Lesson } from '../../types';

export const m4_03_graphql: Lesson = {
  slug: 'm4-03-graphql',
  module: 4,
  order: 3,
  code: '4.3',
  title: 'GraphQL',
  subtitle: 'Hiểu sâu Schema, Query, Mutation, Subscription — cách GraphQL triệt tiêu Over-fetching & Under-fetching, giải bài toán N+1 bằng DataLoader, bảo mật Depth/Cost Limit và đánh đổi về HTTP Caching.',
  minutes: 24,
  level: 'intermediate',
  practicalGoal: {
    goal: 'Sau bài học này, bạn sẽ hiểu chính xác khi nào nên dùng GraphQL (và khi nào nên giữ REST), tự tin thiết kế Schema định kiểu chặt, tránh sập Database vì lỗi N+1 bằng DataLoader và bảo vệ server khỏi tấn công DoS truy vấn sâu.',
    applications: [
      {
        situation: 'Xây dựng lớp BFF (Backend-for-Frontend) tổng hợp dữ liệu từ 6–10 microservice cho cùng lúc Web, iOS, Android và SmartTV',
        howYouUseIt: 'Dựng một GraphQL Schema trung tâm để mỗi màn hình tự chọn đúng các trường cần hiển thị trong 1 chuyến mạng duy nhất, cắt giảm 80% dung lượng tải trên mạng 4G.',
      },
      {
        situation: 'Debug sự cố Database tăng vọt CPU 100% sau khi ra mắt tính năng danh sách đơn hàng bằng GraphQL',
        howYouUseIt: 'Nhận diện ngay lỗi kinh điển N+1 Query trong Resolver (1 câu lấy 50 đơn + 50 câu lấy từng shop) và gắn `DataLoader` khởi tạo mới theo từng request để gom thành đúng 2 câu SQL.',
      },
      {
        situation: 'Review bảo mật và giám sát (Monitoring) trước khi đưa GraphQL API lên Production',
        howYouUseIt: 'Bật Query Depth Limit, Query Cost Analysis, tắt Introspection ở Production, cấu hình APQ (`GET` + SHA-256) nếu cần CDN cache và gắn telemetry đọc riêng mảng `errors` thay vì chỉ nhìn mã HTTP `200 OK`.',
      },
    ],
    usedBy: ['Fullstack Developer', 'Frontend / Mobile Developer', 'Backend Architect', 'Security / SRE Engineer'],
  },
  outcomes: [
    'Phân biệt rõ 3 phép toán cốt lõi trong GraphQL: Query (đọc song song), Mutation (ghi tuần tự) và Subscription (đẩy sự kiện thời gian thực)',
    'Chứng minh cách GraphQL giải quyết triệt để Over-fetching và Under-fetching cho các ứng dụng đa nền tảng',
    'Chẩn đoán lỗi hiệu năng kinh điển N+1 Query trong Resolver và triển khai đúng DataLoader (Batching + Per-request Caching)',
    'Đánh giá đúng các đánh đổi lớn của GraphQL: HTTP Caching trên CDN (và APQ), giám sát lỗi `200 OK` và phòng thủ DoS bằng Depth/Complexity Limit',
  ],
  nodes: [
    { id: 'client', kind: 'phone', label: 'Mobile / Web', sublabel: '1 endpoint /graphql', x: 130, y: 240 },
    { id: 'cdn', kind: 'cdn', label: 'CDN / Cache', sublabel: 'Cần GET + APQ', x: 330, y: 110 },
    { id: 'gql', kind: 'server', label: 'GraphQL Server', sublabel: 'Schema + Resolvers', x: 480, y: 240 },
    { id: 'obs', kind: 'terminal', label: 'Guard & Metrics', sublabel: 'Depth Limit & Errors', x: 480, y: 375 },
    { id: 'dl', kind: 'cache', label: 'DataLoader', sublabel: 'Batch 1 tick / req', x: 690, y: 240 },
    { id: 'db', kind: 'db', label: 'Database / Services', sublabel: 'Orders, Shops, Users', x: 870, y: 240 },
  ],
  edges: [
    { from: 'client', to: 'cdn', label: 'GET (APQ hash)', dashed: true },
    { from: 'cdn', to: 'gql', label: 'Cache Miss', dashed: true },
    { from: 'client', to: 'gql', label: 'POST /graphql' },
    { from: 'gql', to: 'obs', label: 'Check Cost & Log', dashed: true },
    { from: 'gql', to: 'dl', label: 'load(id)' },
    { from: 'dl', to: 'db', label: 'WHERE id IN (...)' },
  ],
  steps: [
    {
      title: 'Vấn đề trên Mobile: Under-fetching (gọi nhiều chuyến) & Over-fetching (dữ liệu thừa)',
      shortTitle: 'Over & Under',
      phase: 'problem',
      body: 'Để vẽ màn hình Chi tiết Đơn hàng trên điện thoại, App phải gọi **3 REST API nối tiếp** (`/orders/1`, `/shops/5`, `/users/9` — gọi là **Under-fetching**). Nhưng mỗi API lại trả về 40 trường thừa thãi trong khi màn hình chỉ cần đúng 4 trường (**Over-fetching** làm tốn 4G và hao pin!).',
      callouts: [
        { kind: 'key', title: 'Lý do GraphQL ra đời', text: 'Facebook tạo ra GraphQL năm 2012 chính để cứu ứng dụng di động News Feed khỏi mạng 3G chậm chạp và hàng trăm phiên bản màn hình khác nhau.' },
      ],
      visibleNodes: ['client', 'gql', 'db'],
      highlight: ['client'],
      packets: [
        { from: 'client', to: 'gql', type: 'request', label: '3 chuyến REST nối tiếp (waterfall)' },
        { from: 'gql', to: 'client', type: 'error', label: 'Trả 85 KB (chỉ hiển thị 4 KB!)' },
      ],
      metrics: { 'Số chuyến mạng': '3 round-trips', 'Dữ liệu thừa': '≈ 95%' },
    },
    {
      title: 'Bước 1 — Schema định kiểu chặt (SDL): "Bản đồ đồ thị" toàn hệ thống',
      shortTitle: 'Schema SDL',
      phase: 'setup',
      body: 'GraphQL đặt một **Schema định kiểu mạnh** ở trung tâm (`type Order`, `type Shop`, `type User`) mô tả mọi thực thể và mối liên kết giữa chúng như một **đồ thị (Graph)**. Dấu `!` nghĩa là không bao giờ `null`. Nhờ Schema này, cả Backend lẫn Frontend biết chính xác kiểu dữ liệu ngay từ lúc viết code.',
      visibleNodes: ['client', 'gql'],
      highlight: ['gql'],
      packets: [
        { from: 'gql', to: 'client', type: 'event', label: 'Hợp đồng Schema: Order → Shop → Owner' },
      ],
      metrics: { 'Kiểu dữ liệu': 'Strongly Typed', 'Endpoint': 'Duy nhất /graphql' },
    },
    {
      title: 'Bước 2 — Query: Client gửi đúng "thực đơn" cần lấy trong 1 chuyến duy nhất',
      shortTitle: '1 Query gọn',
      phase: 'solution',
      body: 'Client gửi duy nhất 1 `POST /graphql` ghi rõ hình dáng JSON mong muốn: `{ order(id: "1") { id totalVnd shop { name } } }`. Server chạy các hàm **Resolver** tương ứng và trả về JSON khớp chính xác từng trường — không thừa 1 byte, không thiếu 1 chuyến mạng!',
      callouts: [
        { kind: 'good', title: 'Frontend tự chủ tốc độ cao', text: 'Khi Mobile muốn thêm trường `shop { avatarUrl }`, chỉ cần thêm 1 dòng vào câu Query mà KHÔNG cần chờ Backend viết endpoint mới!' },
      ],
      visibleNodes: ['client', 'gql', 'db'],
      highlight: ['client', 'gql'],
      packets: [
        { from: 'client', to: 'gql', type: 'request', label: 'POST /graphql { order { id shop { name } } }' },
        { from: 'gql', to: 'db', type: 'request', label: 'Chạy Resolver lấy đúng trường' },
        { from: 'gql', to: 'client', type: 'response', label: '200 OK (Chỉ 3.8 KB chính xác!)' },
      ],
      metrics: { 'Số chuyến mạng': '1 round-trip', 'Dữ liệu thừa': '0%' },
    },
    {
      title: 'Bước 3 — Mutation (ghi tuần tự) và Subscription (thời gian thực)',
      shortTitle: 'Mutate & Sub',
      phase: 'solution',
      body: 'Ngoài **Query** (đọc — các trường ngang hàng chạy song song), GraphQL có **Mutation** để thay đổi dữ liệu (tạo/hủy đơn — các mutation trong cùng request chạy **tuần tự** tránh xung đột race condition) và **Subscription** chạy qua WebSocket/SSE để server đẩy cập nhật trạng thái đơn hàng tức thì.',
      visibleNodes: ['client', 'gql', 'db'],
      highlight: ['gql'],
      packets: [
        { from: 'client', to: 'gql', type: 'request', label: 'mutation { cancelOrder(id: "1") { status } }' },
        { from: 'gql', to: 'db', type: 'event', label: 'Cập nhật trạng thái tuần tự' },
        { from: 'gql', to: 'client', type: 'event', label: 'Subscription: đẩy trạng thái mới' },
      ],
      metrics: { 'Query': 'Đọc (song song)', 'Mutation': 'Ghi (tuần tự)', 'Subscription': 'Realtime Push' },
    },
    {
      title: 'Cái bẫy #1: Lỗi hiệu năng N+1 Query làm sập Database trong nháy mắt!',
      shortTitle: 'Bẫy N+1 SQL',
      phase: 'problem',
      body: 'Client hỏi danh sách 50 đơn hàng kèm tên chủ shop: `{ myOrders(first: 50) { id shop { name } } }`. Resolver lấy 50 đơn tốn **1 câu SQL**, rồi với mỗi đơn hàng, Resolver của trường `shop` lại gọi riêng `SELECT * FROM shops WHERE id = ?` thêm **50 lần** → tổng cộng **1 + 50 = 51 câu SQL** cho duy nhất 1 người dùng!',
      callouts: [
        { kind: 'key', title: 'Sát thủ hiệu năng GraphQL', text: 'Vì mỗi trường trên đồ thị có một hàm Resolver độc lập, N+1 Query xảy ra cực kỳ dễ dàng nếu không có chiến lược gom nhóm.' },
      ],
      visibleNodes: ['client', 'gql', 'db'],
      highlight: ['gql', 'db'],
      packets: [
        { from: 'gql', to: 'db', type: 'request', label: '1 SQL lấy 50 orders' },
        { from: 'gql', to: 'db', type: 'error', label: '+ 50 SQL lấy từng shop riêng lẻ!' },
      ],
      metrics: { 'Tổng câu SQL': '51 queries (1 + N)', 'CPU Database': 'Quá tải nặng' },
    },
    {
      title: 'Cứu cánh cho N+1: DataLoader gom 50 lời gọi thành 1 câu `WHERE id IN (...)`',
      shortTitle: 'DataLoader',
      phase: 'solution',
      body: '`DataLoader` (khởi tạo **mới cho từng HTTP request**) gom toàn bộ 50 lời gọi `shopLoader.load(id)` trong đúng 1 vòng lặp sự kiện (event-loop tick), lọc bỏ ID trùng nhau, rồi bắn **duy nhất 1 câu SQL** `SELECT * FROM shops WHERE id IN (1, 5, 9...)` và chia kết quả về đúng từng đơn hàng!',
      callouts: [
        { kind: 'changed', title: 'Từ 51 câu SQL xuống còn 2 câu!', text: 'DataLoader làm 2 việc cùng lúc: **Batching** (gom lô trong 1 tick) và **Per-request Caching** (gặp lại cùng ID trong 1 request thì không hỏi DB nữa).' },
      ],
      visibleNodes: ['client', 'gql', 'dl', 'db'],
      highlight: ['dl'],
      packets: [
        { from: 'gql', to: 'dl', type: 'event', label: '50× shopLoader.load(id)' },
        { from: 'dl', to: 'db', type: 'request', label: '1 SQL: WHERE id IN (1, 5, 9...)' },
        { from: 'db', to: 'dl', type: 'response', label: 'Trả 1 lô shop' },
        { from: 'gql', to: 'client', type: 'response', label: '200 OK (Nhanh gấp 15×)' },
      ],
      metrics: { 'Tổng câu SQL': 'Chỉ còn 2 queries!', 'Phạm vi cache': 'Tạo mới mỗi Request' },
    },
    {
      title: 'Cái bẫy #2: Khó tận dụng HTTP Caching trên CDN (và cách cứu bằng APQ)',
      shortTitle: 'Khó Cache CDN',
      phase: 'problem',
      body: 'REST dùng `GET /v1/products/42` nên Cloudflare/CDN tự cache theo URL. GraphQL mặc định gửi mọi truy vấn qua `POST /graphql` cùng 1 URL, nên CDN **không cache được**! Hướng khắc phục: dùng **APQ (Automatic Persisted Queries)** chuyển câu truy vấn đọc sang `GET /graphql?extensions={sha256Hash}` để CDN lưu đệm được ở Edge.',
      visibleNodes: ['client', 'cdn', 'gql'],
      highlight: ['cdn'],
      packets: [
        { from: 'client', to: 'cdn', type: 'request', label: 'GET /graphql?hash=9f8a... (APQ)' },
        { from: 'cdn', to: 'client', type: 'response', label: '200 OK (CDN Cache HIT!)' },
      ],
      metrics: { 'POST mặc định': 'CDN bỏ qua', 'APQ + GET': 'Cache được ở Edge' },
    },
    {
      title: 'Cái bẫy #3: Bảo mật Query sâu (DoS) & giám sát lỗi ẩn trong `200 OK`',
      shortTitle: 'Chống DoS GQL',
      phase: 'setup',
      body: 'Kẻ tấn công có thể gửi truy vấn đệ quy sâu 15 tầng (`user { friends { friends { ... } } }`) làm cạn sạch CPU chỉ bằng 1 gói tin 300 byte! Ngoài ra, GraphQL thường trả HTTP `200 OK` kèm mảng `errors: [...]` trong JSON khiến hệ thống giám sát HTTP bị "mù". Bắt buộc bật **Depth/Cost Limit**, tắt **Introspection** ở Production và đo metrics riêng cho `errors`.',
      visibleNodes: ['client', 'gql', 'obs'],
      highlight: ['obs'],
      packets: [
        { from: 'client', to: 'gql', type: 'error', label: 'Query lồng sâu 15 tầng (DoS!)' },
        { from: 'gql', to: 'obs', type: 'event', label: 'Chặn ngay vì vượt Depth Limit (≤ 5)' },
        { from: 'gql', to: 'client', type: 'error', label: 'Từ chối trước khi chạm DB' },
      ],
      metrics: { 'Depth Limit': 'Tối đa 5–7 cấp', 'Introspection': 'Tắt ở Production' },
    },
    {
      title: 'Tổng kết: GraphQL tỏa sáng ở tầng BFF — không phải "viên đạn bạc"',
      shortTitle: 'Tổng kết GQL',
      phase: 'recap',
      body: 'GraphQL cực mạnh khi nhiều loại giao diện (Web, iOS, Android, TV) cùng đọc một đồ thị dữ liệu phức tạp từ nhiều microservice (Facebook, GitHub, Shopify). Còn với API CRUD đơn giản, Public API cần cache CDN mạnh hoặc upload file nhị phân, REST vẫn gọn nhẹ và thực dụng hơn nhiều!',
      visibleNodes: ['client', 'cdn', 'gql', 'obs', 'dl', 'db'],
      packets: [
        { from: 'client', to: 'gql', type: 'request', label: 'Query / Mutation / Subscription' },
        { from: 'gql', to: 'dl', type: 'event', label: 'DataLoader Batch' },
        { from: 'gql', to: 'client', type: 'response', label: 'Đúng dữ liệu, đúng kiểu' },
      ],
      metrics: { 'Vị trí tối ưu': 'Lớp BFF / Federation', 'Lưu ý sống còn': 'DataLoader + Cost Limit' },
    },
  ],
  theory: {
    intro:
      'Được Facebook tạo ra năm 2012 và mã nguồn mở năm 2015, **GraphQL** là một ngôn ngữ truy vấn cho API kèm bộ máy thực thi phía server dựa trên Schema định kiểu chặt. Thay vì server quyết định cứng hình dáng dữ liệu như REST, GraphQL trao quyền chọn chính xác tập trường cần lấy cho Client — đi kèm những đánh đổi kỹ thuật rất rõ ràng về hiệu năng và hạ tầng.',
    beginnerAnalogy: {
      headline: 'REST giống "Mua từng combo cố định ở nhiều quầy", còn GraphQL giống "Tích món trên phiếu buffet"!',
      story:
        '- **Kiểu REST**: Bạn chỉ muốn ăn 1 bát phở bò tái + 1 ly trà đá. Bạn phải đứng xếp hàng ở Quầy A mua nguyên Combo Sáng (phở, quẩy, trứng chần, cà phê — **Over-fetching** thừa toàn món bạn không ăn), rồi lại đi xếp hàng ở Quầy B mua riêng ly trà đá (**Under-fetching** tốn 2 chuyến).\n- **Kiểu GraphQL**: Quầy đưa bạn **tờ thực đơn có sẵn mọi món và thành phần (Schema)**. Bạn cầm bút tích đúng 2 ô: `[x] Phở tái`, `[x] Trà đá` rồi đưa cho một đầu bếp trung tâm (`/graphql`). Phục vụ bưng ra **đúng 2 món bạn chọn** trong 1 chuyến duy nhất!\n- Nhưng cẩn thận: nếu 50 bàn cùng tích "Trà đá" mà phục vụ chạy vào bếp lấy **từng ly một 50 chuyến** thì bếp tắc nghẽn (**lỗi N+1**). Quản lý thông minh (**DataLoader**) sẽ gom tờ phiếu cả 50 bàn trong tích tắc rồi bưng **1 khay lớn 50 ly** ra một lần!\n- Tuy nhiên, nếu khách cố tình ghi yêu cầu quái dị "cho tôi tô phở có 100 tầng thịt lồng nhau" (**DoS truy vấn sâu**), thu ngân phải có **bảng giới hạn độ sâu & điểm số (Depth/Cost Limit)** từ chối ngay từ cửa.',
      mapping: [
        { realLife: 'Tờ thực đơn niêm yết đầy đủ món & thành phần', techConcept: 'GraphQL Schema (SDL)', meaning: 'Bản hợp đồng định kiểu chặt chẽ các loại dữ liệu và phép toán hợp lệ.' },
        { realLife: 'Tích đúng món muốn ăn vào 1 tờ phiếu', techConcept: 'Query / Selection Set', meaning: 'Client tự quyết định hình dáng JSON trả về, xóa bỏ Over/Under-fetching.' },
        { realLife: 'Quản lý gom 50 yêu cầu trà đá thành 1 khay', techConcept: 'DataLoader (Batching + Cache)', meaning: 'Gom N truy vấn lẻ tẻ thành 1 câu `WHERE id IN (...)` chống sập Database.' },
        { realLife: 'Thu ngân chặn đơn đặt quá 100 món phức tạp', techConcept: 'Depth & Query Cost Limit', meaning: 'Ngăn 1 request độc hại tiêu cạn CPU/RAM của server.' },
        { realLife: 'Chuông bàn tự rung mỗi khi món mới ra lò', techConcept: 'Subscription (WebSocket/SSE)', meaning: 'Server chủ động đẩy dữ liệu thời gian thực về client khi sự kiện xảy ra.' },
      ],
    },
    sections: [
      {
        heading: '1. Ba phép toán nền tảng: Query, Mutation và Subscription',
        paragraphs: [
          'Mọi API GraphQL bắt đầu từ file Schema viết bằng **SDL (Schema Definition Language)**. Schema định nghĩa các kiểu đối tượng (`type`), kiểu đầu vào (`input`) và 3 kiểu gốc thực thi:',
        ],
        code: {
          language: 'graphql',
          caption: 'Schema SDL mô tả đầy đủ Query, Mutation, Subscription cho ứng dụng giao đồ ăn',
          content: `type Shop {
  id: ID!
  name: String!
  rating: Float!
}

type Order {
  id: ID!
  status: OrderStatus!
  totalVnd: Int!
  shop: Shop!        # Quan hệ đồ thị — bắt buộc dùng DataLoader tránh N+1!
}

enum OrderStatus { PENDING PREPARING DELIVERING COMPLETED CANCELLED }

type Query {
  order(id: ID!): Order
  myOrders(first: Int = 20, after: String): [Order!]!
}

type Mutation {
  cancelOrder(id: ID!, reason: String!): Order!
}

type Subscription {
  orderStatusChanged(orderId: ID!): Order!   # Chạy trên WebSocket / SSE
}`,
        },
        bullets: [
          '**Query**: Đọc dữ liệu (không gây tác dụng phụ). Các trường ngang hàng ở cấp gốc được thực thi **song song** để tối ưu tốc độ.',
          '**Mutation**: Ghi/thay đổi dữ liệu. Các trường mutation gốc trong cùng 1 request bắt buộc chạy **tuần tự từ trên xuống** để tránh lỗi tranh chấp (race condition).',
          '**Subscription**: Duy trì kết nối dài hạn (WebSocket hoặc SSE) để server chủ động đẩy sự kiện mới về client (ví dụ trạng thái đơn hàng hoặc vị trí tài xế).',
        ],
      },
      {
        heading: '2. Cơ chế giải bài toán N+1 Query với DataLoader',
        paragraphs: [
          'Trong GraphQL, mỗi trường trên Schema có một hàm **Resolver** nhỏ chịu trách nhiệm lấy dữ liệu cho riêng nó. Khi bạn trả về một mảng 50 `Order`, Resolver của trường `Order.shop` sẽ bị gọi 50 lần độc lập. Nếu bên trong viết `db.shops.findById(order.shopId)`, Database lập tức ăn trọn **51 câu SQL** (1 câu lấy đơn + 50 câu lấy shop)!',
          '**DataLoader** giải quyết triệt để lỗi này bằng 2 cơ chế phối hợp trong đúng 1 HTTP Request: **(1) Batching** — trì hoãn việc truy vấn sang cuối 1 vòng lặp sự kiện (`process.nextTick`), gom tất cả ID vào 1 mảng duy nhất rồi gọi 1 câu `WHERE id IN (...)`; và **(2) Per-request Caching** — ghi nhớ kết quả trong phạm vi request đó để nếu 10 đơn hàng cùng thuộc Shop #7 thì chỉ đọc DB đúng 1 lần.',
        ],
        code: {
          language: 'typescript',
          caption: 'Cách khởi tạo DataLoader ĐÚNG: tạo instance mới trong context của MỖI HTTP request',
          content: `import DataLoader from 'dataloader';

// Hàm batch nhận mảng [shopId1, shopId2, ...] và PHẢI trả về đúng thứ tự độ dài tương ứng!
async function batchShopsByIds(shopIds: readonly string[]) {
  const rows = await db.query('SELECT * FROM shops WHERE id = ANY($1)', [shopIds]);
  const mapById = new Map(rows.map((r) => [r.id, r]));
  return shopIds.map((id) => mapById.get(id) ?? null);
}

// ✅ ĐÚNG: Tạo mới cho từng request để không rò rỉ cache giữa User A và User B
export function createRequestContext(req: Request) {
  return {
    currentUser: req.user,
    loaders: {
      shopById: new DataLoader<string, Shop | null>(batchShopsByIds),
    },
  };
}`,
        },
      },
      {
        heading: '3. So sánh kiến trúc thực dụng: REST vs GraphQL',
        paragraphs: [
          'Kỹ sư Senior không bao giờ chọn GraphQL chỉ vì "nghe có vẻ hiện đại". Hãy đặt hai mô hình lên bàn cân ở 6 khía cạnh vận hành cốt lõi:',
        ],
        table: {
          headers: ['Khía cạnh', 'REST (Level 2)', 'GraphQL'],
          rows: [
            ['Số lượng Endpoint', 'Nhiều endpoint theo tài nguyên (`/v1/orders`, `/v1/shops`)', 'Thường duy nhất 1 endpoint (`/graphql`)'],
            ['Over / Under-fetching', 'Dễ phát sinh khi nhiều loại màn hình dùng chung 1 API', 'Triệt tiêu nhờ Client chọn chính xác tập trường cần dùng'],
            ['HTTP Caching (CDN)', 'Cực kỳ tự nhiên (`GET` + `Cache-Control` + `ETag`)', 'Khó mặc định vì dùng `POST`; cần APQ (`GET` + hash) hoặc Client Cache (Apollo/Relay)'],
            ['Báo lỗi & Monitoring', 'Dùng đúng HTTP Status (`400`, `403`, `404`, `500`) + RFC 9457', 'Thường trả HTTP `200 OK` kèm mảng `errors: [...]` trong JSON (cần telemetry riêng!)'],
            ['Bảo mật chống DoS', 'Dễ Rate Limit từng endpoint ở API Gateway', 'Bắt buộc có Query Depth Limit, Cost/Complexity Limit và tắt Introspection'],
            ['Upload File nhị phân', 'Hỗ trợ chuẩn (`multipart/form-data` hoặc Presigned URL)', 'Không phù hợp — thực tế vẫn tách sang REST Presigned URL'],
          ],
        },
      },
      {
        heading: '4. Phòng thủ Production: APQ, Persisted Queries & Giám sát Telemetry',
        paragraphs: [
          'Khi vận hành GraphQL ở quy mô lớn (như Facebook, GitHub hay Shopify), ba kỹ thuật sau gần như là tiêu chuẩn bắt buộc để đảm bảo hiệu năng và bảo mật ngang ngửa REST:',
        ],
        bullets: [
          '**Automatic Persisted Queries (APQ) & Safelist**: Thay vì gửi cả chuỗi truy vấn dài 2 KB qua `POST`, Client chỉ gửi mã băm SHA-256 qua `GET /graphql?extensions={"persistedQuery":{"sha256Hash":"..."}}`. Nhờ chuyển sang `GET`, Cloudflare/CDN có thể cache trực tiếp! Mức bảo mật cao hơn nữa là **Persisted Query Safelist**: trên Production, Server chỉ chấp nhận chạy đúng các mã băm truy vấn đã được duyệt lúc build App — triệt tiêu hoàn toàn nguy cơ kẻ tấn công tự chế truy vấn độc hại!',
          '**Query Complexity / Cost Analysis**: Thay vì đếm số request/phút như REST (1 query GraphQL có thể nặng bằng 100 REST request!), hãy gán điểm chi phí cho từng trường (ví dụ danh sách `first: 50` nhân 50 điểm) và áp hạn mức Cost Points/phút cho mỗi user (giống GitHub API v4).',
          '**Structured Error Telemetry**: Luôn gắn mã lỗi chuẩn hóa vào `extensions.code` (`UNAUTHENTICATED`, `FORBIDDEN`, `INTERNAL_SERVER_ERROR`) và gửi metric theo từng tên `operationName` về Prometheus/Datadog để SRE nhận cảnh báo ngay khi Resolver lỗi.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Tấn công DoS bằng truy vấn đệ quy sâu (Nested Circular Query) hoặc Alias Flooding',
        scenario: 'Schema có quan hệ vòng `User → friends → friends...` hoặc kẻ tấn công dùng GraphQL Alias gọi lặp 500 lần `a1: login(...), a2: login(...), ..., a500: login(...)` trong duy nhất 1 HTTP request!',
        impact: 'Chỉ 1 request vài KB vượt qua bộ đếm Rate Limit theo số request/giây của WAF, vừa bung hàng triệu node làm sập CPU vừa giúp kẻ tấn công brute-force mật khẩu hàng loạt.',
        mitigation: 'Bắt buộc cài đặt đồng thời **Query Depth Limit** (≤ 5–7 tầng), **Alias Limit**, **Query Cost Analysis**, tắt **Introspection** ở Production và lý tưởng nhất là bật **Persisted Query Safelist**.',
      },
      {
        title: 'Khởi tạo DataLoader làm biến toàn cục (Singleton) gây rò rỉ dữ liệu giữa các User!',
        scenario: 'Lập trình viên tạo `const orderLoader = new DataLoader(...)` ở ngoài phạm vi HTTP handler để "tiết kiệm bộ nhớ".',
        impact: 'Cache nội bộ của DataLoader sống mãi mãi trên RAM server: User B nhận dữ liệu riêng tư từ cache của User A, đồng thời dữ liệu đã sửa trong DB không bao giờ được cập nhật lại!',
        mitigation: 'Luôn tạo instance `DataLoader` mới trong hàm khởi tạo `context` cho từng HTTP Request riêng biệt để vừa gom batch, vừa cô lập hoàn toàn bộ nhớ giữa các phiên người dùng.',
      },
      {
        title: 'Dashboard giám sát SRE xanh mướt "100% 200 OK" trong khi khách hàng báo sập App 30 phút!',
        scenario: 'Database bị lỗi kết nối khiến toàn bộ Resolver ném ngoại lệ, nhưng GraphQL Server vẫn trả HTTP `200 OK` kèm `{ "data": null, "errors": [...] }` theo đúng đặc tả.',
        impact: 'Load Balancer, AWS CloudWatch hay Alerting dựa trên tỷ lệ HTTP `5xx` không hề phát hiện ra sự cố đang diễn ra!',
        mitigation: 'Cài plugin observability ở tầng GraphQL Server (như Apollo Metrics / OpenTelemetry GraphQL) để tách riêng tỷ lệ lỗi theo `operationName` và `extensions.code`, đồng thời thiết lập cảnh báo SRE trực tiếp trên chỉ số đó.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách khởi tạo và quản lý DataLoader',
        junior: 'Không dùng DataLoader (gây N+1 sập DB), hoặc khai báo DataLoader làm biến toàn cục dùng chung gây rò rỉ dữ liệu giữa các người dùng.',
        senior: 'Khởi tạo một bộ DataLoader mới trong `context` của mỗi HTTP request, đảm bảo hàm batch luôn trả kết quả đúng thứ tự mảng khóa đầu vào và có unit test kiểm tra số lượng SQL thực thi.',
      },
      {
        topic: 'Phạm vi áp dụng GraphQL trong kiến trúc hệ thống',
        junior: 'Cố ép dùng GraphQL cho mọi thứ: từ giao tiếp nội bộ giữa các microservice tới cả chức năng upload video 500 MB.',
        senior: 'Đặt GraphQL ở đúng vị trí mạnh nhất là lớp **BFF / GraphQL Federation Gateway** hướng ra Web/Mobile để gom dữ liệu đa nguồn; giao tiếp nội bộ dùng **gRPC**, còn upload file dùng **Presigned URL** (S3/R2).',
      },
      {
        topic: 'Đặt tên và thiết kế Mutation',
        junior: 'Viết 1 mutation chung chung `updateOrder(id, data)` nhận 25 tham số tùy chọn khiến nghiệp vụ rối mù và khó phân quyền.',
        senior: 'Thiết kế các Mutation cụ thể theo từng hành động nghiệp vụ rõ ràng (`cancelOrder`, `applyVoucher`, `confirmDelivery`), mỗi mutation trả về một Payload type rõ ràng có cả dữ liệu mới và danh sách lỗi nghiệp vụ có kiểu chặt.',
      },
    ],
    myths: [
      {
        myth: 'GraphQL là một loại Cơ sở dữ liệu đồ thị (Graph Database) thay thế cho PostgreSQL hay MongoDB.',
        truth:
          'Hoàn toàn sai! GraphQL chỉ là **lớp giao tiếp API** nằm ở tầng ứng dụng. Bên dưới mỗi hàm Resolver, bạn có thể đọc dữ liệu từ PostgreSQL, Redis, Elasticsearch, REST API cũ hoặc gRPC microservice tùy ý.',
      },
      {
        myth: 'Dùng GraphQL là tự động nhanh hơn REST mọi lúc mọi nơi.',
        truth:
          'GraphQL giảm số chuyến mạng (round-trip) và kích thước JSON cho Client, nhưng lại dịch chuyển độ phức tạp về phía Server. Nếu không có DataLoader chống N+1 và không có chiến lược caching hợp lý, một server GraphQL viết ẩu có thể chậm hơn REST gấp 10 lần!',
      },
      {
        myth: 'GraphQL hoàn toàn không thể dùng được với CDN Cache.',
        truth:
          'GraphQL không cache tự động được khi dùng `POST` mặc định, nhưng hoàn toàn có thể cache ở CDN bằng kỹ thuật **Automatic Persisted Queries (APQ)** gửi mã băm truy vấn qua HTTP `GET` kết hợp header `Cache-Control`.',
      },
    ],
    references: [
      { label: 'GraphQL Official Specification', url: 'https://spec.graphql.org/' },
      { label: 'DataLoader — Generic utility for batching and per-request caching', url: 'https://github.com/graphql/dataloader' },
      { label: 'OWASP GraphQL Cheat Sheet (Depth, Complexity, Alias & Introspection)', url: 'https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html' },
      { label: 'Apollo Docs — Automatic Persisted Queries (APQ) & CDN Caching', url: 'https://www.apollographql.com/docs/apollo-server/performance/apq/' },
    ],
  },
  realWorld: [
    {
      app: 'GitHub GraphQL API v4 & Shopify Storefront API',
      tag: 'Gom 15 chuyến REST thành 1 Query',
      title: 'Cách GitHub thay thế đếm Request bằng hệ thống tính điểm Cost Points',
      story:
        'Trên GitHub REST v3, để hiển thị tên kho mã nguồn, 10 Pull Request mới nhất, thông tin tác giả và toàn bộ nhãn dán (labels) đi kèm, ứng dụng phải gọi hàng loạt endpoint nối tiếp tốn nhiều giây. Sang GraphQL v4, toàn bộ cây dữ liệu gói gọn trong **1 truy vấn duy nhất**. Để chống lạm dụng truy vấn nặng, GitHub không giới hạn số request đơn thuần mà tính **Cost Points** dựa trên số lượng nút dữ liệu được yêu cầu (ví dụ hạn mức 5.000 điểm/giờ).',
      takeaway: 'GraphQL giải phóng Client khỏi việc ghép nối thủ công, nhưng Server bắt buộc phải chuyển từ Rate Limit theo request sang Rate Limit theo độ phức tạp (Cost).',
    },
    {
      app: 'Netflix & Airbnb (GraphQL Federation)',
      tag: 'BFF cho đa nền tảng thiết bị',
      title: 'Phục vụ cùng lúc SmartTV, iOS, Android và Web từ hàng trăm Microservices',
      story:
        'Màn hình trang chủ Netflix trên SmartTV 4K cần ảnh bìa độ phân giải cao và đoạn trailer xem trước, trong khi ứng dụng trên điện thoại Android tầm trung chỉ cần ảnh nhỏ nhẹ và tên phim. Thay vì duy trì hàng chục phiên bản REST API riêng cho từng dòng thiết bị, Netflix và Airbnb dựng lớp **GraphQL Federation Gateway** đứng trước hàng trăm microservice gRPC/REST bên dưới để mỗi nền tảng tự lấy đúng mảnh dữ liệu mình cần.',
      takeaway: 'Mô hình kiến trúc vàng ở quy mô lớn: **GraphQL ở biên (BFF)** hướng ra đa thiết bị, **gRPC** siêu tốc giữa các dịch vụ bên trong.',
    },
    {
      app: 'VNExpress / Báo điện tử đọc nhiều vs Super App nội địa',
      tag: 'Chọn đúng công nghệ theo bài toán',
      title: 'Vì sao trang tin tức công khai vẫn ưu tiên REST + CDN còn Super App ưa chuộng GraphQL?',
      story:
        'Với trang báo tin tức có 99% lưu lượng là đọc công khai cùng nội dung bài viết cho hàng triệu độc giả, REST `GET` kết hợp Cloudflare CDN cache tại biên đạt tỷ lệ Cache HIT > 98% với chi phí cực rẻ. Ngược lại, một Super App (như đặt xe + giao đồ ăn + ví + điểm thưởng) có dữ liệu cá nhân hóa theo từng người dùng và thay đổi giao diện liên tục trên nhiều màn hình lại hưởng lợi rất lớn từ GraphQL BFF.',
      takeaway: 'Đừng chọn công nghệ theo phong trào — hãy nhìn vào tỷ lệ Cache công khai và độ đa dạng của các màn hình Client.',
    },
  ],
  lab: {
    summary: 'Thực hành gửi truy vấn GraphQL thực tế bằng `curl.exe` trên Windows PowerShell tới Countries GraphQL API công khai để tự tay trải nghiệm chọn trường chính xác, quan sát hành vi lỗi `200 OK` và thử truy vấn Introspection Schema.',
    tools: ['Windows PowerShell', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Gửi một GraphQL Query chọn chính xác 3 trường cần thiết',
        instruction: 'Dùng `curl.exe` gọi Countries GraphQL API để chỉ lấy tên, thủ đô và đơn vị tiền tệ của Việt Nam (`VN`). Không có bất kỳ trường thừa nào trong JSON trả về.',
        command: 'curl.exe -s -X POST https://countries.trevorblades.com/graphql -H "Content-Type: application/json" -d "{\\"query\\":\\"{ country(code: \\\\\\"VN\\\\\\") { name capital currency } }\\"}"',
        expectedOutput: '{"data":{"country":{"name":"Vietnam","capital":"Hanoi","currency":"VND"}}}',
        tip: 'Chú ý mọi truy vấn GraphQL đều đi qua duy nhất 1 URL `/graphql` và trả về JSON được bọc trong khóa `"data"`.',
      },
      {
        title: 'Bước 2: Mở rộng lấy thêm dữ liệu quan hệ mà KHÔNG cần sửa Backend',
        instruction: 'Sửa câu query thêm nhánh quan hệ đồ thị `continent { name }` và `languages { name native }` vào trong `country(code: "VN")` rồi chạy lại.',
        command: 'curl.exe -s -X POST https://countries.trevorblades.com/graphql -H "Content-Type: application/json" -d "{\\"query\\":\\"{ country(code: \\\\\\"VN\\\\\\") { name continent { name } languages { name native } } }\\"}"',
        expectedOutput: '{"data":{"country":{"name":"Vietnam","continent":{"name":"Asia"},"languages":[{"name":"Vietnamese","native":"Tiếng Việt"}]}}}',
        tip: 'Chỉ trong 1 chuyến mạng duy nhất, bạn đã nối được 3 đối tượng Country → Continent → Languages mà không tốn thêm bất kỳ endpoint REST nào!',
      },
      {
        title: 'Bước 3: Kiểm chứng cái bẫy giám sát lỗi GraphQL (mảng `errors` trong JSON)',
        instruction: 'Cố tình hỏi một trường không tồn tại trong Schema (`invalidField`) kèm cờ `-i` để quan sát cả HTTP Status Code lẫn phần thân JSON báo lỗi chi tiết vị trí dòng/cột.',
        command: 'curl.exe -i -X POST https://countries.trevorblades.com/graphql -H "Content-Type: application/json" -d "{\\"query\\":\\"{ country(code: \\\\\\"VN\\\\\\") { name invalidField } }\\"}"',
        expectedOutput: 'HTTP/2 400\ncontent-type: application/json; charset=utf-8\n\n{"errors":[{"message":"Cannot query field \\"invalidField\\" on type \\"Country\\".","locations":[{"line":1,"column":32}]}]}',
        tip: 'Lỗi cú pháp/Schema validation trả `400`, nhưng lỗi xảy ra khi đang chạy Resolver (như lỗi DB hay phân quyền) vẫn thường trả HTTP `200 OK` kèm mảng `"errors"` — đó là lý do SRE không thể chỉ giám sát mỗi HTTP Status Code!',
      },
      {
        title: 'Bước 4: Thử Introspection để thấy vì sao Production private API cần tắt nó',
        instruction: 'Gửi truy vấn hệ thống `__schema` để đọc tên các kiểu gốc của API mà không cần đọc tài liệu bên ngoài.',
        command: 'curl.exe -s -X POST https://countries.trevorblades.com/graphql -H "Content-Type: application/json" -d "{\\"query\\":\\"{ __schema { queryType { name } } }\\"}"',
        expectedOutput: '{"data":{"__schema":{"queryType":{"name":"Query"}}}}',
        tip: 'API công khai cho phép Introspection để sinh tài liệu, nhưng API nội bộ trên Production nên tắt Introspection để không lộ bản đồ toàn bộ các mutation nhạy cảm cho kẻ tấn công.',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng `DataLoader`, chúng ta BẮT BUỘC phải khởi tạo instance mới cho từng HTTP Request thay vì khai báo 1 biến toàn cục dùng chung?',
      'Nếu bạn là Tech Lead cho một báo điện tử đọc công khai hàng triệu lượt/ngày như VNExpress, bạn có chuyển toàn bộ sang GraphQL `POST` không? Vì sao?',
      'Tại sao Rate Limit theo "100 request/phút" của WAF truyền thống lại không đủ để bảo vệ một GraphQL server khỏi tấn công DoS?',
    ],
  },
  quiz: [
    {
      id: 'm4-03-q1',
      kind: 'single',
      prompt: 'Hiện tượng **Over-fetching** mà GraphQL giúp triệt tiêu là gì?',
      options: [
        'Server trả về JSON chứa nhiều trường thừa mà màn hình Client không sử dụng tới',
        'Client phải gửi liên tiếp nhiều HTTP request tới nhiều endpoint khác nhau để gom đủ dữ liệu',
        'Database sao lưu toàn bộ bảng vào RAM khiến máy chủ nhanh đầy bộ nhớ',
        'Trình duyệt bỏ qua chính sách HTTP Cache và tải lại toàn bộ trang web sau mỗi lần bấm nút',
      ],
      correctIndex: 0,
      explanation: 'Over-fetching xảy ra khi một endpoint REST trả về toàn bộ object (ví dụ 40 trường) trong khi màn hình Mobile chỉ cần đúng 3 trường tên, ảnh và giá — gây lãng phí băng thông 4G và bộ nhớ.',
    },
    {
      id: 'm4-03-q2',
      kind: 'single',
      prompt: 'Trong GraphQL, phép toán nào được thiết kế để nhận luồng dữ liệu cập nhật thời gian thực từ Server (thường qua WebSocket/SSE)?',
      options: ['Query', 'Mutation', 'Subscription', 'Introspection'],
      correctIndex: 2,
      explanation: 'GraphQL gồm 3 phép toán: `Query` (đọc song song), `Mutation` (ghi/thay đổi tuần tự), và `Subscription` (lắng nghe luồng sự kiện thời gian thực từ Server).',
    },
    {
      id: 'm4-03-q3',
      kind: 'incident',
      context: 'Một API GraphQL vừa ra mắt cho trang danh sách 100 bài viết kèm tên tác giả (`posts(first: 100) { title author { name } }`). Ngay khi mở lưu lượng thật, CPU của PostgreSQL lập tức vọt lên 100%, log DB ghi nhận đúng 101 câu lệnh SQL chạy cho mỗi lượt tải trang.',
      prompt: 'Đây là sự cố gì và giải pháp chuẩn trong hệ sinh thái GraphQL là gì?',
      options: [
        'Lỗi thiếu Cache ở tầng CDN → sửa bằng cách chuyển toàn bộ truy vấn GraphQL sang HTTP `GET` công khai',
        'Lỗi N+1 Query → dùng `DataLoader` mỗi request để gom 100 lời gọi thành 1 câu `IN (...)`',
        'Lỗi thiếu phân trang Offset → giảm số bài viết trả về từ 100 xuống 50',
        'Lỗi vòng lặp Resolver vô hạn → sửa bằng cách bật giới hạn độ sâu truy vấn `Depth Limit = 5` ở Gateway',
      ],
      correctIndex: 1,
      explanation: '1 câu SQL lấy 100 bài viết + 100 câu lấy từng tác giả riêng lẻ = 101 câu (N+1). DataLoader gom toàn bộ lời gọi `.load(authorId)` trong 1 event-loop tick để truy vấn theo lô duy nhất.',
    },
    {
      id: 'm4-03-q4',
      kind: 'incident',
      context: 'Một lập trình viên gắn `DataLoader` vào GraphQL Server để sửa lỗi N+1 bằng cách khai báo `const profileLoader = new DataLoader(...)` ở cấp module toàn cục (singleton) ngoài hàm xử lý request. Sau khi triển khai, khách hàng phản ánh họ thỉnh thoảng nhìn thấy thông tin địa chỉ của người khác và sửa hồ sơ xong vẫn thấy dữ liệu cũ!',
      prompt: 'Nguyên nhân gốc rễ của sự cố bảo mật nghiêm trọng này là gì?',
      options: [
        'Do GraphQL không hỗ trợ kiểm tra phân quyền từng trường trong Resolver',
        'Do `DataLoader` cache theo vòng đời instance; dùng singleton gây rò rỉ cache chéo giữa mọi user',
        'Do connection pool của PostgreSQL tái sử dụng nhầm phiên giao dịch cũ giữa hai kết nối HTTP đồng thời',
        'Do CDN ở phía trước tự động lưu cache các truy vấn `POST /graphql` khi thiếu header `Vary: Cookie`',
      ],
      correctIndex: 1,
      explanation: 'DataLoader được thiết kế cho vòng đời đúng 1 HTTP request (per-request cache). Khai báo singleton toàn cục làm cache sống vĩnh viễn trên RAM, gây cả rò rỉ dữ liệu riêng tư lẫn stale data.',
    },
    {
      id: 'm4-03-q5',
      kind: 'single',
      prompt: 'Tại sao HTTP Caching ở tầng CDN (Cloudflare, Akamai) khó áp dụng mặc định cho GraphQL hơn so với REST?',
      options: [
        'Vì GraphQL chạy trực tiếp trên kết nối nhị phân TCP thuần nên không đi qua tầng proxy HTTP của CDN',
        'Vì GraphQL mặc định dùng `POST` tới chung 1 URL `/graphql`, còn CDN chuẩn cache theo `GET`',
        'Vì phản hồi GraphQL mã hóa nhị phân giống Protobuf nên CDN không đọc được',
        'Vì đặc tả trình duyệt cấm lưu cache cục bộ và cache trung gian cho bất kỳ đường dẫn nào chứa `/graphql`',
      ],
      correctIndex: 1,
      explanation: 'CDN dựa vào HTTP `GET` + URL làm khóa cache. Để cache GraphQL trên CDN, kỹ sư dùng kỹ thuật Automatic Persisted Queries (APQ) gửi mã băm SHA-256 của câu truy vấn qua `GET`.',
    },
    {
      id: 'm4-03-q6',
      kind: 'single',
      prompt: 'Tổ hợp biện pháp bảo mật nào quan trọng nhất để chống tấn công DoS bằng truy vấn lồng sâu hoặc Alias Flooding trên một GraphQL server Production?',
      options: [
        'Áp dụng Depth Limit, Query Cost Limit, giới hạn Alias và Persisted Query Safelist',
        'Đổi đường dẫn `/graphql` sang một URL bí mật và chỉ áp dụng Rate Limit cơ bản 100 request/phút ở WAF',
        'Bật đầy đủ tính năng Introspection trên Production để API Gateway tự động đọc Schema và lọc truy vấn',
        'Chuyển toàn bộ truy vấn GraphQL sang kết nối HTTPS/TLS 1.3 và gắn thêm header `Cache-Control: no-store`',
      ],
      correctIndex: 0,
      explanation: 'Chỉ 1 gói tin GraphQL lồng sâu hoặc lặp hàng trăm alias có thể đánh sập CPU server. Depth Limit, Cost Analysis, Alias Limit và Persisted Query Safelist là lớp giáp bắt buộc trên Production.',
    },
  ],
  interview: [
    {
      question: 'DataLoader hoạt động dựa trên 2 cơ chế nào, và hàm `batchFn(keys)` của nó phải tuân thủ quy tắc vàng gì để không trả nhầm dữ liệu giữa các phần tử?',
      answer:
        'DataLoader hoạt động nhờ **(1) Batching** (gom tất cả `.load(id)` trong 1 event-loop tick thành 1 truy vấn lô) và **(2) Per-request Caching** (loại bỏ truy vấn trùng lặp trong cùng 1 HTTP request). Quy tắc vàng của `batchFn(keys)`: mảng kết quả trả về BẮT BUỘC phải có **độ dài bằng đúng `keys.length`** và **đúng chính xác thứ tự từng phần tử tương ứng với `keys`** (ID nào không tìm thấy trong DB phải trả về `null` hoặc `Error` đúng vị trí đó, không được bỏ qua).',
    },
    {
      question: 'Khi nào một hệ thống nên chọn GraphQL và khi nào nên kiên quyết giữ REST?',
      answer:
        'Nên chọn **GraphQL** (ở tầng BFF/Federation) khi có nhiều loại Client màn hình rất khác nhau (Web, iOS, Android, TV) cùng đọc một đồ thị dữ liệu liên kết phức tạp từ nhiều microservice và cần tốc độ phát triển giao diện độc lập. Nên giữ **REST** khi API chủ yếu là CRUD đơn giản, là Public API cho đối tác bên ngoài (như ngân hàng/webhook), cần tận dụng tối đa HTTP CDN Caching, hoặc tập trung vào truyền tải/upload tệp nhị phân lớn.',
    },
    {
      question: 'Tại sao chuyển sang GraphQL lại có thể làm "mù" hệ thống giám sát (Monitoring/Alerting) hiện có của đội SRE?',
      answer:
        'Các công cụ giám sát hạ tầng (ALB, Cloudflare, Prometheus HTTP metrics) theo dõi sức khỏe API dựa vào HTTP Status Code (`2xx` = thành công, `5xx` = lỗi) và đường dẫn URL (như `/v1/orders` vs `/v1/payments`). Với GraphQL, mọi thứ dồn về 1 URL `/graphql` và rất nhiều lỗi thực thi trong Resolver vẫn trả HTTP `200 OK` kèm mảng `errors` trong JSON. Vì vậy bắt buộc phải cài telemetry ở tầng GraphQL để phân tách latency & error rate theo `operationName` và `extensions.code`.',
    },
  ],
  deliverable: {
    title: 'Bản đề xuất kiến trúc (ADR): Chọn GraphQL hay REST & kế hoạch phòng thủ Production',
    brief: `Công ty bạn chuẩn bị xây dựng đồng thời 2 hệ thống mới:
- **Hệ thống A**: Ứng dụng Super App (Web, iOS, Android, SmartTV) hiển thị trang chủ và chi tiết đơn hàng tổng hợp từ 8 microservice (User, Order, Shop, Loyalty, Voucher, Delivery, Review, Wallet).
- **Hệ thống B**: Public API & Webhook cổng thanh toán cho 20.000 doanh nghiệp đối tác và ngân hàng, yêu cầu hợp đồng cực ổn định, dễ kiểm toán bảo mật ở WAF và tận dụng HTTP Status Code + CDN cho trang tài liệu/danh mục ngân hàng.

Hãy viết một bản **Architecture Decision Record (ADR)** ngắn gồm 4 phần:
1) Quyết định chọn REST hay GraphQL cho Hệ thống A và Hệ thống B, giải thích sắc nét dựa trên đặc thù kỹ thuật.
2) Chỉ ra cách giải quyết bài toán **N+1 Query** trong Hệ thống A (nêu rõ vòng đời của \`DataLoader\`).
3) Liệt kê ít nhất **3 biện pháp bảo mật & giám sát Production** cho lựa chọn GraphQL.
4) Mô tả cách xử lý việc **upload ảnh đánh giá sản phẩm** trong Hệ thống A mà không đẩy file nhị phân qua GraphQL.`,
    rubric: [
      '30% Quyết định chuẩn xác: GraphQL (tầng BFF/Federation) cho Hệ thống A và REST Level 2 + RFC 9457 + OpenAPI cho Hệ thống B, phân tích đúng trade-off',
      '25% Trình bày chính xác cơ chế DataLoader (batching `WHERE id IN (...)` + khởi tạo mới cho từng HTTP Request tránh rò rỉ cache)',
      '25% Đề xuất đầy đủ >= 3 lớp phòng thủ Production (Depth/Cost Limit, tắt Introspection/dùng Safelist, Telemetry đọc mảng `errors` theo `operationName`)',
      '20% Xử lý upload ảnh sạch sẽ bằng Presigned URL (S3/R2) rồi chỉ gửi URL chuỗi qua GraphQL Mutation',
    ],
    sampleSolution: `**1) Quyết định kiến trúc:**
- **Hệ thống A → Chọn GraphQL ở tầng BFF / Federation Gateway:**
  - *Lý do:* 4 nền tảng (Web, iOS, Android, SmartTV) cần tập dữ liệu rất khác nhau ghép từ 8 microservice. GraphQL gom nhiều chuyến mạng thành 1 truy vấn duy nhất, triệt tiêu Over-fetching trên mạng 4G và cho phép các đội giao diện tự chủ tiến hóa mà không cần viết hàng chục endpoint REST riêng biệt.
- **Hệ thống B → Chọn REST Level 2 (OpenAPI 3.1 + RFC 9457):**
  - *Lý do:* Đối tác ngân hàng/doanh nghiệp cần chuẩn tích hợp phổ thông nhất (dùng được ngay với \`curl.exe\` hay bất kỳ ngôn ngữ nào), tận dụng nguyên bản HTTP Status Code, WAF/Rate Limit từng endpoint và CDN Cache cho các danh mục đọc công khai.

**2) Xử lý N+1 Query cho Hệ thống A:**
- Triển khai \`DataLoader\` cho mọi mối quan hệ đồ thị (ví dụ \`Order.shop\`, \`Order.reviews\`) để gom N lời gọi \`.load(id)\` trong 1 event-loop tick thành 1 truy vấn theo lô (\`WHERE id IN (...)\` hoặc batch gRPC call).
- **Nguyên tắc sống còn:** Khởi tạo instance \`DataLoader\` mới trong \`context\` của **từng HTTP Request** để không bao giờ rò rỉ cache giữa các người dùng khác nhau.

**3) Phòng thủ Bảo mật & Giám sát trên Production:**
- **Chống DoS:** Bật Query Depth Limit (tối đa 5 cấp), Alias Limit và Query Cost/Complexity Limit.
- **Khóa bề mặt tấn công:** Tắt **Introspection** trên Production và áp dụng **Persisted Query Safelist** (chỉ chạy các câu query đã đăng ký hash lúc build App; hỗ trợ APQ qua \`GET\` cho phần đọc công khai cần CDN cache).
- **Giám sát chuẩn SRE:** Gắn plugin OpenTelemetry/Apollo Metrics đo tỷ lệ lỗi theo \`operationName\` và \`extensions.code\` thay vì chỉ nhìn mã HTTP \`200 OK\`.

**4) Xử lý Upload ảnh đánh giá:**
- Không đẩy file nhị phân nặng qua GraphQL Server. Client gọi mutation \`requestUploadUrl\` để lấy **Presigned URL** (S3/Cloudflare R2), upload thẳng file ảnh từ điện thoại lên Object Storage, rồi gọi mutation \`createReview(orderId, imageUrl)\` chỉ truyền chuỗi URL nhẹ nhàng.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Trong hệ thống Microservices của chúng ta, bạn có đồng ý thay luôn giao tiếp nội bộ giữa Order Service và Payment Service từ gRPC sang GraphQL để "cả công ty dùng chung 1 công nghệ" không?',
      expectedPoints: 'KHÔNG nên! GraphQL tối ưu cho giao tiếp Bắc–Nam (Client ↔ BFF) nơi cần linh hoạt chọn trường theo từng màn hình. Còn giao tiếp nội bộ Đông–Tây giữa Order ↔ Payment cần độ trễ siêu thấp, đóng gói nhị phân nhỏ gọn, kiểm tra kiểu lúc biên dịch và hỗ trợ streaming/deadline propagation — đó là sân chơi vượt trội của **gRPC + Protobuf**. Kết hợp GraphQL ở ngoài + gRPC ở trong mới là kiến trúc chuẩn mực.',
    },
    {
      role: 'Security Lead',
      question: 'Tại sao chúng ta bắt buộc phải tắt tính năng **Introspection** và nên dùng **Persisted Query Safelist** trên GraphQL ở môi trường Production nếu đây là API chỉ phục vụ App của công ty?',
      expectedPoints: 'Introspection cho phép bất kỳ ai truy vấn `__schema` để lấy toàn bộ bản đồ API (mọi type, field và các mutation nhạy cảm như `approveRefund`, `grantRole`). Tắt Introspection giảm lộ thông tin trinh sát (reconnaissance). Mạnh hơn nữa, **Persisted Query Safelist** chỉ cho server thực thi đúng các mã băm truy vấn đã được duyệt trước lúc build ứng dụng — chặn đứng 100% nguy cơ kẻ tấn công tự tạo câu truy vấn lồng sâu hay Alias Flooding để DoS.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Dashboard của team SRE chỉ đo tỷ lệ lỗi HTTP `5xx` và độ trễ trung bình theo URL, nhưng khách hàng gọi điện báo app trắng màn hình 30 phút rồi! Nguyên nhân liên quan gì đến GraphQL và bạn sửa hệ thống giám sát ra sao?',
      expectedPoints: 'Hai điểm mù kinh điển của GraphQL: (1) Rất nhiều lỗi thực thi trong Resolver vẫn trả về HTTP `200 OK` kèm mảng `errors` trong JSON body nên biểu đồ `5xx` vẫn bằng 0%; (2) Mọi thao tác đều đi qua chung 1 URL `/graphql` nên độ trễ trung bình bị trộn lẫn giữa query nhẹ 10 ms với query nặng 5 giây. Cần gắn OpenTelemetry/GraphQL plugin tách metric theo `operationName`, đếm riêng tỷ lệ lỗi từ mảng `errors` (`extensions.code`) và cài alert trực tiếp trên các chỉ số đó.',
    },
  ],
};

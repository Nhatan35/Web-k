import type { Lesson } from '../../types';

export const m11_01_chat: Lesson = {
  slug: 'm11-01-chat',
  module: 11,
  order: 1,
  code: '11.1',
  title: 'Case Study: Thiết kế app Chat (kiểu Zalo)',
  subtitle: 'Kiến trúc hoàn chỉnh của hệ thống nhắn tin triệu người dùng: WebSocket Gateway phân tán, Redis Pub/Sub định tuyến liên server, lưu lịch sử tin nhắn, trạng thái Online/Typing/Đã xem và Push Notification khi offline.',
  minutes: 22,
  level: 'advanced',
  simulator: 'realtime-compare',
  outcomes: [
    'Thiết kế tầng **WebSocket Gateway** có trạng thái (Stateful) kết nối hàng triệu điện thoại đồng thời',
    'Giải quyết bài toán định tuyến tin nhắn giữa người gửi ở Gateway A và người nhận ở Gateway B bằng **Redis Pub/Sub** (hoặc Kafka/Registry)',
    'Hiểu cách lưu trữ hàng tỷ tin nhắn tốc độ cao (Cassandra/ScyllaDB hoặc PostgreSQL phân vùng) với định danh có thứ tự thời gian (Snowflake ID / ULID)',
    'Thiết kế đầy đủ 3 tính năng UX cốt lõi: **Đã gửi / Đã nhận / Đã xem**, **Online / Đang nhập (Heartbeat + TTL)** và **Push Notification (FCM/APNs)** khi offline',
  ],
  nodes: [
    { id: 'an', kind: 'phone', label: 'Điện thoại An', sublabel: 'WebSocket → GW #1', x: 120, y: 120 },
    { id: 'gw1', kind: 'server', label: 'WS Gateway #1', sublabel: 'Giữ kết nối của An', x: 370, y: 120 },
    { id: 'redis', kind: 'cache', label: 'Redis Pub/Sub & Presence', sublabel: 'Bình đang ở GW #2 (TTL 30s)', x: 610, y: 230 },
    { id: 'gw2', kind: 'server', label: 'WS Gateway #2', sublabel: 'Giữ kết nối của Bình', x: 370, y: 340 },
    { id: 'binh', kind: 'phone', label: 'Điện thoại Bình', sublabel: 'WebSocket → GW #2', x: 120, y: 340 },
    { id: 'db', kind: 'db', label: 'Message Store', sublabel: 'Cassandra / Postgres', x: 850, y: 120 },
    { id: 'push', kind: 'queue', label: 'Push Service', sublabel: 'FCM (Android) / APNs (iOS)', x: 850, y: 340 },
  ],
  edges: [
    { from: 'an', to: 'gw1', label: 'WSS Persistent' },
    { from: 'gw1', to: 'db', label: 'Lưu tin nhắn (Durable)' },
    { from: 'gw1', to: 'redis', label: 'PUBLISH gw:2' },
    { from: 'redis', to: 'gw2', label: 'Đẩy tin sang GW #2' },
    { from: 'gw2', to: 'binh', label: 'WSS Push (< 30ms)' },
    { from: 'redis', to: 'push', label: 'Nếu Bình Offline', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: An và Bình kết nối WebSocket — nhưng nằm ở 2 Gateway khác nhau!',
      shortTitle: '2 WS Gateway',
      phase: 'setup',
      body: 'Một máy chủ chỉ giữ được khoảng 100k–500k kết nối WebSocket. Với 10 triệu người dùng online, ta cần cụm nhiều **WS Gateway**. An kết nối vào `GW #1`, Bình vào `GW #2`. Cả hai ghi vị trí vào Redis: `user:Binh → gw:2` và gửi **Heartbeat (Ping)** mỗi 15 giây để duy trì TTL 30 giây.',
      visibleNodes: ['an', 'gw1', 'redis', 'gw2', 'binh'],
      highlight: ['gw1', 'gw2', 'redis'],
      packets: [
        { from: 'an', to: 'gw1', type: 'syn', label: 'WSS Connect + Heartbeat' },
        { from: 'binh', to: 'gw2', type: 'syn', label: 'WSS Connect + Heartbeat' },
        { from: 'gw2', to: 'redis', type: 'event', label: 'SETEX presence:Binh 30 "gw:2"' },
      ],
      metrics: { 'Kết nối/Gateway': '≈ 200k WSS', 'Presence TTL': '30 giây (Heartbeat 15s)' },
    },
    {
      title: 'Bước 2: An gửi "Đi ăn phở không?" → Lưu bền vững & trả tích "Đã gửi ✓"',
      shortTitle: 'Lưu & Đã gửi',
      phase: 'solution',
      body: 'An gửi tin nhắn kèm `client_msg_id` (chống gửi đúp khi rớt mạng). `GW #1` sinh mã sắp xếp theo thời gian (**Snowflake ID / ULID**), lưu vào **Message Store** (partition theo `conversation_id`), rồi lập tức báo ngược cho An **1 dấu tích: Đã gửi ✓**!',
      visibleNodes: ['an', 'gw1', 'db'],
      highlight: ['gw1', 'db'],
      packets: [
        { from: 'an', to: 'gw1', type: 'request', label: 'SEND(conv=c1, clientId=m_99)' },
        { from: 'gw1', to: 'db', type: 'event', label: 'INSERT msg_id=729104' },
        { from: 'gw1', to: 'an', type: 'response', label: 'ACK: Đã gửi ✓ (msg_id=729104)' },
      ],
      metrics: { 'Chống gửi đúp': 'client_msg_id', 'Thứ tự tin': 'Snowflake ID / Seq' },
    },
    {
      title: 'Bước 3: Định tuyến liên Gateway qua Redis Pub/Sub → Bình nhận trong < 50ms!',
      shortTitle: 'Redis Pub/Sub',
      phase: 'solution',
      body: '`GW #1` tra Redis thấy Bình đang online ở `gw:2` → bắn lệnh `PUBLISH channel:gw:2` chứa gói tin. `GW #2` đang subscribe kênh `gw:2` nhận ngay trong < 2ms và đẩy thẳng xuống điện thoại Bình qua kết nối WebSocket đang mở sẵn!',
      visibleNodes: ['an', 'gw1', 'redis', 'gw2', 'binh'],
      highlight: ['redis', 'gw2', 'binh'],
      packets: [
        { from: 'gw1', to: 'redis', type: 'event', label: 'PUBLISH gw:2 (msg=729104)' },
        { from: 'redis', to: 'gw2', type: 'event', label: 'Nhận sự kiện (< 2ms)' },
        { from: 'gw2', to: 'binh', type: 'response', label: 'WSS: "Đi ăn phở không?"' },
      ],
      metrics: { 'Độ trễ đầu-cuối': '< 50ms', 'Tách biệt': 'GW #1 không cần nối thẳng GW #2' },
    },
    {
      title: 'Bước 4: Cơ chế "Đã nhận ✓✓" và "Đã xem (Avatar nhỏ)"',
      shortTitle: 'Đã nhận/Xem',
      phase: 'solution',
      body: 'Vừa nhận được tin, app Bình tự bắn `DELIVERED(msg_id=729104)` về server → An thấy **Đã nhận ✓✓**. Khi Bình mở khung chat đọc tới tin đó, app Bình chỉ cần gửi **1 con trỏ duy nhất** `READ_CURSOR(conv=c1, last_read_id=729104)` — cập nhật 1 dòng duy nhất cho cả trăm tin chưa đọc!',
      visibleNodes: ['an', 'gw1', 'redis', 'gw2', 'binh'],
      highlight: ['binh', 'an'],
      packets: [
        { from: 'binh', to: 'gw2', type: 'request', label: 'READ_CURSOR: 729104' },
        { from: 'gw2', to: 'redis', type: 'event', label: 'PUBLISH gw:1 (Bình đã xem!)' },
        { from: 'gw1', to: 'an', type: 'response', label: 'Cập nhật UI: Đã xem' },
      ],
      metrics: { 'Tối ưu DB': 'Chỉ lưu 1 Read Cursor/user/phòng' },
    },
    {
      title: 'Bước 5: Nếu Bình đang tắt máy / khóa màn hình → Chuyển hướng Push Notification!',
      shortTitle: 'Offline Push',
      phase: 'solution',
      body: 'Nếu `GW #1` tra Redis thấy `presence:Binh` đã hết hạn (Offline), tin nhắn vẫn đã nằm an toàn trong **Message Store** và `GW #1` đẩy 1 job vào **Push Queue** → gửi thông báo nổi qua **APNs (Apple)** / **FCM (Google)**. Khi Bình mở app lại, app gọi API đồng bộ: `GET /messages?after_id=729100` để kéo đủ mọi tin bị lỡ!',
      visibleNodes: ['gw1', 'redis', 'db', 'push', 'binh'],
      highlight: ['push', 'db'],
      packets: [
        { from: 'gw1', to: 'redis', type: 'request', label: 'GET presence:Binh → NULL (Offline!)' },
        { from: 'redis', to: 'push', type: 'event', label: 'Enqueue Push Notification' },
        { from: 'push', to: 'binh', type: 'response', label: 'FCM/APNs: "An: Đi ăn phở không?"' },
      ],
      metrics: { 'Mất tin khi offline?': '0% (Sync bằng after_id)', 'Tiết kiệm pin': 'Dùng kênh OS (FCM/APNs)' },
    },
    {
      title: 'Tóm tắt: Kiến trúc Chat kết hợp Stateful Edge + Stateless Core',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Hệ thống Chat chuẩn Zalo/WhatsApp tách bạch: **WS Gateway** chuyên giữ kết nối TCP nhẹ, **Redis** lo Presence & Pub/Sub định tuyến nhanh, **Message Store** (partition theo `conversation_id`) lo bền vững, và **Push Service** xử lý lúc offline.',
      visibleNodes: ['an', 'gw1', 'redis', 'gw2', 'binh', 'db', 'push'],
      highlight: ['gw1', 'redis', 'db'],
      packets: [
        { from: 'an', to: 'gw1', type: 'request', label: 'Chat thời gian thực' },
        { from: 'gw2', to: 'binh', type: 'response', label: 'Bền vững • Thứ tự • Không mất tin' },
      ],
      metrics: { 'Thử ngay': 'Realtime Compare Sim ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'Xây một khung chat cho 50 người bằng Socket.IO chỉ mất 1 buổi tối. Nhưng xây một hệ thống chat cho 50 triệu người dùng như Zalo/WhatsApp — nơi tin nhắn không bao giờ mất, không sai thứ tự, đồng bộ đa thiết bị (điện thoại + PC) và không sập khi 1 server khởi động lại — đòi hỏi kiến trúc phân tán rất chặt chẽ.',
    beginnerAnalogy: {
      headline: 'Hệ thống Chat phân tán giống hệt mạng lưới "Bưu điện liên tỉnh có sổ danh bạ điện tử"!',
      story:
        '- Mỗi **WS Gateway** là một **Bưu cục quận**: bạn An đang ngồi ở Bưu cục Cầu Giấy (`GW #1`), còn bạn Bình đang ngồi ở Bưu cục Quận 1 (`GW #2`).\n- **Redis Presence** là **tấm bảng điện tử trung tâm**: ai đang ngồi ở bưu cục nào đều báo danh 15 giây/lần để bảng biết chính xác chỗ ngồi.\n- Khi An gửi thư, Bưu cục Cầu Giấy chụp lưu ngay 1 bản vào **Kho lưu trữ hồ sơ (`Message Store`)** rồi tra bảng thấy Bình ở Quận 1 → chuyển siêu tốc qua **ống hơi (`Redis Pub/Sub`)** sang Bưu cục Quận 1 trao tận tay Bình!\n- Nếu Bình về nhà ngủ rồi (không có tên trên bảng), thư vẫn nằm nguyên trong kho, đồng thời bưu điện nhắn 1 tin báo có thư (`FCM/APNs`) để sáng mai Bình ra lấy đủ không sót tờ nào!',
      mapping: [
        { realLife: 'Bưu cục nơi khách đang ngồi chờ trực tiếp', techConcept: 'WebSocket Gateway (Stateful)', meaning: 'Giữ kết nối TCP dài hạn với hàng trăm nghìn client.' },
        { realLife: 'Bảng điện tử cập nhật ai đang ở bưu cục nào', techConcept: 'Redis Presence (Heartbeat + TTL)', meaning: 'Lưu ánh xạ `user_id → gateway_id` kèm thời hạn tự xóa nếu rớt mạng.' },
        { realLife: 'Ống chuyển thư siêu tốc nối các bưu cục', techConcept: 'Redis Pub/Sub / NATS / gRPC', meaning: 'Định tuyến tin nhắn tức thời từ Gateway gửi sang đúng Gateway nhận.' },
        { realLife: 'Kho lưu trữ toàn bộ lịch sử thư theo từng cặp người', techConcept: 'Cassandra / ScyllaDB / Sharded Postgres', meaning: 'Lưu bền vững hàng tỷ tin nhắn, phân vùng theo `(conversation_id, msg_id)`.' },
      ],
    },
    sections: [
      {
        heading: 'Thiết kế dữ liệu cho hàng tỷ tin nhắn (Schema & Partitioning)',
        paragraphs: [
          'Đừng bao giờ dùng `AUTO_INCREMENT` toàn cục (tạo nút thắt cổ chai) và cũng đừng chỉ dựa vào đồng hồ trên điện thoại người dùng (vì khách có thể chỉnh sai giờ máy!). Hãy dùng **Snowflake ID / ULID** sinh ở server kết hợp `conversation_id` làm Partition Key:',
        ],
        code: {
          language: 'sql',
          caption: 'Mô hình bảng tin nhắn tối ưu cho truy vấn "lấy 50 tin mới nhất của 1 cuộc hội thoại"',
          content: `-- Trong Cassandra / ScyllaDB (hoặc PostgreSQL Partitioned Table):
CREATE TABLE messages (
  conversation_id BIGINT,       -- Partition Key: mọi tin cùng 1 phòng nằm kề nhau trên đĩa!
  message_id      BIGINT,       -- Clustering Key (Snowflake ID tăng dần theo thời gian)
  sender_id       BIGINT,
  client_msg_id   UUID,         -- Khóa Idempotency chống gửi đúp khi retry!
  content         TEXT,
  created_at      TIMESTAMP,
  PRIMARY KEY ((conversation_id), message_id)
) WITH CLUSTERING ORDER BY (message_id DESC);

-- Bảng Read Receipt (chỉ 1 dòng/user/phòng — KHÔNG lưu 1 dòng cho từng tin nhắn!):
CREATE TABLE conversation_read_cursors (
  conversation_id BIGINT,
  user_id         BIGINT,
  last_read_msg_id BIGINT,
  PRIMARY KEY (conversation_id, user_id)
);`,
        },
      },
      {
        heading: 'Chat 1-1 vs Chat Nhóm 1.000 người (Fan-out & Presence Storm)',
        paragraphs: [
          'Nhóm chat lớn là nơi dễ đánh sập hệ thống nhất nếu thiết kế ngây thơ:',
        ],
        table: {
          headers: ['Bài toán', 'Cách làm ngây thơ (Sẽ sập!)', 'Cách làm chuẩn Production (Zalo / Discord / Slack)'],
          rows: [
            ['**Nhắn tin vào nhóm 1.000 người**', 'Lưu 1.000 bản sao tin nhắn vào hộp thư từng người (Fan-out on Write).', 'Chỉ lưu **1 bản duy nhất** theo `conversation_id`, và đẩy thông báo qua nhóm/Gateway (hoặc tách **Group Chat nhỏ ≤ 500** vs **Channel lớn** kéo theo yêu cầu).'],
            ['**Trạng thái "Đang nhập..." (Typing)**', 'Lưu vào Database và phát mỗi lần gõ 1 phím!', 'Chỉ phát sự kiện tạm (**ephemeral**) qua Redis, **throttle 3 giây/lần** từ client, KHÔNG ghi vào DB!'],
            ['**Chấm xanh Online khi có 5.000 bạn bè**', 'Mỗi lần 1 người bật app, bắn thông báo ngay cho toàn bộ 5.000 bạn bè (Presence Storm!).', '**Lazy Pull**: chỉ hỏi trạng thái Online của ~20 người đang hiện trên màn hình danh sách chat (hoặc đang mở khung chat chung)!'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Thundering Herd khi 1 WebSocket Gateway khởi động lại (Deploy / Crash)',
        scenario: 'GW #1 đang giữ 200.000 kết nối WebSocket đột ngột khởi động lại để cập nhật bản vá.',
        impact: '200.000 điện thoại đồng loạt mất kết nối và lao vào kết nối lại + kéo tin nhắn đồng bộ trong đúng 1 giây → đánh sập toàn bộ các Gateway còn lại và Auth Service!',
        mitigation: 'Dùng **Graceful Drain** (chuyển dần từng đợt nhỏ khi deploy) VÀ bắt buộc cài **Reconnect với Exponential Backoff + Full Jitter** trên toàn bộ app Mobile/Web.',
      },
      {
        title: 'Redis Pub/Sub là "Fire-and-Forget" — Rớt tin nếu đúng khoảnh khắc chuyển mạng!',
        scenario: 'GW #1 bắn `PUBLISH gw:2` đúng lúc Bình đi vào thang máy (GW #2 chưa kịp phát hiện mất kết nối TCP vì chưa hết 30s timeout). Gói tin đẩy qua WebSocket rơi vào hư vô!',
        impact: 'An thấy "Đã gửi ✓", nhưng Bình ra khỏi thang máy không thấy tin nhắn đó hiện lên!',
        mitigation: 'KHÔNG BAO GIỜ coi Redis Pub/Sub là nguồn sự thật! Mọi tin nhắn đều đã được **lưu vào Message Store trước**, và mỗi lần app kết nối lại (reconnect), app luôn gửi `last_received_msg_id` để server đồng bộ bù (delta sync) 100% tin nhắn bị lỡ!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Đồng bộ đa thiết bị (Zalo điện thoại + Zalo PC mở cùng lúc)',
        junior: 'Lưu `user:An → gw:1` dạng chuỗi đơn → khi An đăng nhập thêm Zalo PC vào `gw:4`, ghi đè mất điện thoại khiến điện thoại ngừng nhận tin!',
        senior: 'Lưu danh sách thiết bị theo từng kết nối (`HSET user:An device_phone gw:1 device_pc gw:4`) để đẩy tin nhắn song song xuống **TẤT CẢ thiết bị đang online** của An, kể cả khi chính An gửi từ PC thì điện thoại cũng tự hiện tin đó!',
      },
    ],
    myths: [
      {
        myth: 'Chỉ cần dùng WebSocket là tin nhắn sẽ tự động có thứ tự tuyệt đối và không bao giờ bị mất.',
        truth: 'WebSocket chạy trên TCP chỉ đảm bảo thứ tự **trong 1 phiên kết nối đơn lẻ**. Khi người dùng đổi từ Wi-Fi sang 4G, rớt mạng giữa chừng hoặc kết nối lại sang Gateway khác, kết nối TCP cũ đã chết! Chống mất tin & chống gửi đúp bắt buộc phải tự xây ở tầng ứng dụng bằng **`client_msg_id` (Idempotency) + Application ACK + Delta Sync (`after_id`)**.',
      },
    ],
    references: [
      { label: 'Discord Engineering — How Discord Stores Trillions of Messages', url: 'https://discord.com/blog/how-discord-stores-trillions-of-messages' },
      { label: 'WhatsApp Engineering — Scaling to Millions of Simultaneous Connections', url: 'https://www.erlang.org/doc/' },
    ],
  },
  realWorld: [
    {
      app: 'Zalo / Discord / WhatsApp',
      tag: 'Delta Sync & Sharding',
      title: 'Tại sao mở Zalo sau 3 ngày đi máy bay không mạng, hàng trăm tin nhắn hiện ra gọn gàng trong 1 giây?',
      story:
        'Thay vì cố nhồi hàng nghìn gói WebSocket rời rạc lúc máy vừa có sóng, ứng dụng Chat lưu cục bộ mã `last_seq_id` trên SQLite của điện thoại. Ngay khi nối lại mạng, app gọi 1 lệnh **Delta Sync** (`GET /sync?since=last_seq_id`) lấy về 1 gói nén Brotli duy nhất chứa toàn bộ tin nhắn bị lỡ theo đúng thứ tự, rồi mới mở luồng WebSocket cho các tin mới phát sinh tiếp theo.',
      takeaway: 'WebSocket dùng để đẩy tin **tức thời (real-time)**, còn HTTP/Delta Sync từ DB là lưới an toàn đảm bảo **không bao giờ mất tin**.',
    },
  ],
  lab: {
    summary: 'Mở **Realtime Compare Simulator** (Tab ④) để so sánh độ trễ và băng thông của WebSocket so với Polling/SSE, sau đó tự tính Napkin Math băng thông & số lượng Gateway cho 1 app Chat 5 triệu người dùng.',
    tools: ['Realtime Compare Simulator', 'Node.js'],
    steps: [
      {
        title: 'So sánh Polling vs WebSocket trên Realtime Compare Simulator',
        instruction: 'Chuyển sang Tab ④, chọn kịch bản tin nhắn 2 chiều liên tục và so sánh số HTTP header dư thừa giữa Short Polling, Long Polling và WebSocket.',
      },
      {
        title: 'Ước lượng nhanh số WS Gateway và lưu trữ 1 năm cho app Chat',
        instruction: 'Chạy phép tính kiểm chứng cho 5 triệu DAU, 1 triệu người online cùng lúc, trung bình 40 tin/người/ngày (mỗi tin 200 bytes).',
        command: 'node -e "const concurrent=1e6, perGw=2e5, msgsPerDay=5e6*40, bytesPerMsg=200; console.log(\'So WS Gateway toi thieu (co du phong 2x):\', Math.ceil(concurrent/perGw)*2); console.log(\'Avg QPS ghi tin:\', Math.round(msgsPerDay/86400)); console.log(\'Luu tru 1 nam (GB, chua nhan replica):\', Math.round(msgsPerDay*bytesPerMsg*365/1e9));"',
        expectedOutput: '≈ 10 WS Gateway | ≈ 2.315 msg/s | ≈ 14.600 GB (~14.6 TB/năm, chỉ riêng tin nhắn chữ!).',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi 1 người gửi ảnh 5 MB trong khung chat, ảnh KHÔNG nên được nhồi thành Base64 gửi qua đường WebSocket mà nên upload riêng qua HTTPS/S3 rồi chỉ gửi đường link ảnh qua WebSocket?',
      'Làm thế nào để ngăn 1 người dùng gửi cùng 1 tin nhắn bị lặp 2 lần trong DB khi bấm gửi lúc sóng 4G chập chờn?',
    ],
  },
  quiz: [
    {
      id: 'm11-01-q1',
      kind: 'single',
      prompt: 'Trong kiến trúc Chat phân tán có nhiều WebSocket Gateway, vai trò của **Redis Pub/Sub** (hoặc tầng định tuyến) là gì?',
      options: [
        'Lưu vĩnh viễn lịch sử tin nhắn trong 10 năm',
        'Chuyển tiếp tin nhắn tức thời từ Gateway đang giữ kết nối của người gửi sang đúng Gateway đang giữ kết nối của người nhận',
        'Thay thế hoàn toàn giao thức HTTPS',
        'Nén file ảnh và video 4K',
      ],
      correctIndex: 1,
      explanation: 'Vì 2 người dùng thường kết nối vào 2 WebSocket Gateway khác nhau, tầng định tuyến (Redis Pub/Sub + bảng ánh xạ Presence) giúp giao tin tức thời xuyên server.',
    },
    {
      id: 'm11-01-q2',
      kind: 'single',
      prompt: 'Cách thiết kế tối ưu nhất để lưu trạng thái **"Đã xem" (Read Receipts)** cho các cuộc hội thoại có hàng chục nghìn tin nhắn là gì?',
      options: [
        'Cập nhật cột `is_read = true` cho từng dòng trong bảng `messages` mỗi khi user mở phòng chat',
        'Lưu 1 con trỏ duy nhất `last_read_msg_id` cho mỗi cặp `(conversation_id, user_id)`',
        'Lưu toàn bộ vào Cookie của trình duyệt',
        'Không lưu gì, chỉ đoán theo giờ hệ thống',
      ],
      correctIndex: 1,
      explanation: 'Dùng Read Cursor giúp đánh dấu "đã đọc 500 tin nhắn" chỉ bằng đúng 1 thao tác ghi duy nhất (`UPDATE last_read_msg_id`), nhẹ hơn hàng trăm lần!',
    },
    {
      id: 'm11-01-q3',
      kind: 'incident',
      context: 'App Chat mới ra mắt chỉ dùng Redis Pub/Sub để chuyển tin nhắn mà chưa cài bước đồng bộ bù (Delta Sync) khi kết nối lại. Người dùng phàn nàn: cứ đi vào thang máy 20 giây rồi đi ra là bị mất trắng 2–3 tin nhắn bạn bè gửi trong lúc đó!',
      prompt: 'Vì sao bị mất tin và cách khắc phục chuẩn nhất là gì?',
      options: [
        'Vì WebSocket không hoạt động trên điện thoại di động',
        'Vì Redis Pub/Sub không lưu trữ tin nhắn cho người mất kết nối tạm thời → cần lưu tin bền vững vào Message Store trước, và khi app reconnect phải gọi Delta Sync (`after_id`) để kéo bù toàn bộ tin bị lỡ',
        'Vì thiếu nén Gzip cho WebSocket',
        'Do điện thoại không có địa chỉ IPv6',
      ],
      correctIndex: 1,
      explanation: 'Redis Pub/Sub là fire-and-forget. Kết hợp lưu DB trước + Delta Sync theo `last_received_msg_id` khi reconnect mới đảm bảo độ tin cậy 100%.',
    },
    {
      id: 'm11-01-q4',
      kind: 'single',
      prompt: 'Tại sao trạng thái **"Online / Offline" (Presence)** phải dùng cơ chế **Heartbeat (Ping định kỳ) kết hợp TTL trên Redis** thay vì chỉ chờ sự kiện `onClose` của WebSocket?',
      options: [
        'Vì khi điện thoại hết pin đột ngột, sập nguồn hoặc mất sóng 4G, kết nối TCP bị đứt nửa vời (half-open) mà không kịp gửi gói `FIN` đóng kết nối về Server',
        'Vì WebSocket không có sự kiện `onClose`',
        'Vì Redis không hỗ trợ xóa key bằng lệnh `DEL`',
        'Để làm hao pin điện thoại nhanh hơn',
      ],
      correctIndex: 0,
      explanation: 'Khi mất mạng đột ngột, server không nhận được gói đóng kết nối TCP. Nếu không có Heartbeat + TTL tự hết hạn (ví dụ 30s), người dùng sẽ hiện "Đang Online" mãi mãi!',
    },
    {
      id: 'm11-01-q5',
      kind: 'single',
      prompt: 'Để tránh sự cố gửi ảnh/video nặng làm nghẽn kết nối WebSocket (Head-of-Line Blocking trên khung chat), app Chat chuẩn thực hiện gửi ảnh như thế nào?',
      options: [
        'Băm ảnh thành chuỗi Base64 10 MB rồi bắn thẳng qua kết nối WebSocket',
        'Upload file ảnh qua HTTPS riêng (Presigned URL lên Object Storage/CDN), lấy về URL/media_id rồi chỉ gửi gói JSON nhẹ chứa URL đó qua WebSocket',
        'Gửi ảnh qua DNS TXT record',
        'Lưu nguyên cục nhị phân ảnh vào Redis Pub/Sub',
      ],
      correctIndex: 1,
      explanation: 'Tách kênh dữ liệu (Data Plane: HTTPS upload/CDN cho media nặng) khỏi kênh tín hiệu (Control/Text Plane: WebSocket cho JSON nhẹ) giúp tin nhắn chữ luôn bay vèo vèo không bị kẹt sau file video!',
    },
  ],
  interview: [
    {
      question: 'Trong nhóm chat 1.000 người, nếu có 50 người cùng nhắn tin liên tục, làm sao đảm bảo TẤT CẢ 1.000 thành viên đều thấy tin nhắn theo CÙNG một thứ tự nhất quán?',
      answer:
        'Không bao giờ sắp xếp theo đồng hồ của điện thoại người gửi (vì đồng hồ client lệch nhau). Thay vào đó, gán **số thứ tự tăng dần duy nhất trên từng phòng chat** (`conversation_seq` hoặc Snowflake ID được điều phối bởi 1 partition/actor duy nhất cho mỗi `conversation_id`). Mọi client đều sắp xếp và đồng bộ theo `message_id / seq` do Server cấp nên thứ tự luôn khớp 100% trên mọi màn hình.',
    },
  ],
  deliverable: {
    title: 'Bản thiết kế kiến trúc luồng gửi tin nhắn & đồng bộ đa thiết bị cho App Chat',
    brief: `Vẽ luồng (dạng text/ASCII hoặc các bước đánh số) cho kịch bản:
- An gửi 1 tin nhắn có kèm 1 tấm ảnh 3 MB từ **Điện thoại** vào nhóm 50 người.
- Bình đang mở **cả Điện thoại lẫn Web PC** (ở 2 Gateway khác nhau).
- Cường đang **tắt máy bay (Offline)**.
Trình bày rõ: (1) Cách upload ảnh không nghẽn WS, (2) Chống gửi đúp bằng \`client_msg_id\`, (3) Định tuyến tới cả 2 thiết bị của Bình, (4) Xử lý Push & Delta Sync khi Cường bật mạng lại.`,
    rubric: [
      '25% Upload ảnh tách biệt qua HTTPS + Presigned URL/CDN trước khi gửi payload nhẹ qua WebSocket',
      '25% Có bước lưu Message Store với `(conversation_id, client_msg_id)` UNIQUE chống gửi đúp và trả ACK "Đã gửi ✓"',
      '25% Lưu Presence dạng tập hợp thiết bị (`device_1 → gw2`, `device_2 → gw5`) để đẩy đồng thời tới cả Điện thoại + PC của Bình',
      '25% Đẩy Push Notification (FCM/APNs) cho Cường khi offline và dùng Delta Sync (`after_msg_id`) khi Cường online lại',
    ],
    sampleSolution: `- **1) Media riêng biệt:** App An xin Presigned URL → upload ảnh 3 MB thẳng lên S3/CDN → nhận \`media_url\`.\n- **2) Gửi & Lưu bền vững:** An gửi qua WS: \`{conv_id, client_msg_id: "u_91", text, media_url}\`. Gateway sinh \`msg_id\` (Snowflake), lưu DB (ràng buộc chống lặp theo \`client_msg_id\`) → trả \`ACK Đã gửi ✓\` cho An.\n- **3) Đa thiết bị cho Bình:** Tra Redis \`HGETALL presence:Binh\` thấy \`{phone: "gw2", pc: "gw5"}\` → \`PUBLISH\` tới cả \`gw2\` và \`gw5\` để cả 2 màn hình cùng hiện tin trong < 50ms.\n- **4) Cường Offline:** Không có entry trong \`presence:Cuong\` → đẩy job vào Push Queue gửi FCM/APNs. Khi Cường tắt chế độ máy bay, app gửi \`GET /sync?after=last_msg_id\` lấy đủ mọi tin nhắn bị lỡ rồi mới nối lại WS.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu một hệ thống chat có mã hóa đầu cuối (End-to-End Encryption — E2EE như Signal/WhatsApp), thì Server có còn tìm kiếm toàn văn (Full-text Search) nội dung tin nhắn trên server được không?',
      expectedPoints: 'KHÔNG! Với E2EE thực thụ, Server chỉ nhìn thấy bản mã (ciphertext) và không hề có khóa giải mã. Vì vậy toàn bộ việc **tìm kiếm nội dung tin nhắn** phải được thực hiện cục bộ ngay trên thiết bị người dùng (ví dụ SQLite FTS5 trên điện thoại/PC).',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Điều gì xảy ra với RAM của WebSocket Gateway nếu bạn quên giới hạn bộ đệm gửi (Write Buffer) cho những điện thoại mạng 2G cực chậm (Slow Consumer)?',
      expectedPoints: 'Tin nhắn mới liên tục dồn vào hàng đợi gửi (send buffer) của kết nối chậm đó trong RAM của Gateway → chỉ cần vài nghìn Slow Consumer là làm tràn RAM (OOM) sập cả Gateway! Phải đặt **giới hạn buffer tối đa** cho mỗi kết nối: vượt ngưỡng thì chủ động ngắt kết nối (disconnect) để client kết nối lại và đồng bộ qua HTTP Delta Sync.',
    },
  ],
};

import type { Lesson } from '../../types';

export const m11_01_chat: Lesson = {
  slug: 'm11-01-chat',
  module: 11,
  order: 1,
  code: '11.1',
  title: 'Case Study: Thiết kế app Chat (kiểu Zalo)',
  subtitle: 'Kiến trúc hoàn chỉnh của hệ thống nhắn tin triệu người dùng: WebSocket Gateway phân tán, Redis Pub/Sub định tuyến liên server, Snowflake ID & Message Store, đồng bộ đa thiết bị, Đã gửi/Đã nhận/Đã xem và Push Notification khi offline.',
  minutes: 25,
  level: 'advanced',
  simulator: 'realtime-compare',
  practicalGoal: {
    goal: 'Tự tin thiết kế trọn vẹn một hệ thống nhắn tin thời gian thực quy mô hàng triệu người dùng (kiểu Zalo, WhatsApp, Discord) — đảm bảo không mất tin, không trùng tin, đúng thứ tự, đồng bộ đa thiết bị và chịu tải tốt khi khởi động lại server.',
    applications: [
      {
        situation: 'Xây dựng khung chat CSKH, chat tài xế – khách hàng (kiểu Grab/ShopeeFood) hoặc chat nhóm nội bộ cho doanh nghiệp',
        howYouUseIt: 'Áp dụng mô hình WebSocket Gateway kết hợp Redis Pub/Sub + Message Store partition theo `conversation_id` và `client_msg_id` chống gửi đúp khi tài xế chạy vào khu vực sóng 4G yếu.',
      },
      {
        situation: 'App chat bị phản ánh: cứ đi vào thang máy 20 giây là mất trắng tin nhắn, hoặc mở đồng thời điện thoại + PC thì tin bị rớt ở 1 thiết bị',
        howYouUseIt: 'Lưu bền vững tin nhắn vào DB trước khi publish, chuyển cấu trúc Presence sang Hash nhiều thiết bị và bổ sung cơ chế **Delta Sync (`after_msg_id`)** mỗi khi kết nối lại.',
      },
      {
        situation: 'Tham gia vòng phỏng vấn System Design vị trí Mid/Senior Backend hoặc Fullstack Engineer',
        howYouUseIt: 'Trình bày mạch lạc từng lớp: Stateful WS Gateway, Heartbeat + TTL Presence, Snowflake ID, Read Cursor, tách Media Upload (Presigned URL), Lazy Pull Presence và Graceful Drain chống Thundering Herd.',
      },
    ],
    usedBy: ['Backend Engineer', 'System Architect', 'Mobile / Frontend Engineer', 'SRE / Infrastructure Engineer'],
  },
  outcomes: [
    'Thiết kế tầng **WebSocket Gateway** có trạng thái (Stateful Edge) kết nối hàng triệu điện thoại đồng thời và tách bạch khỏi tầng xử lý nghiệp vụ',
    'Giải quyết bài toán định tuyến liên Gateway bằng **Redis Pub/Sub** và đồng bộ đa thiết bị (Zalo Phone + Zalo PC) bằng bảng ánh xạ Presence có **Heartbeat + TTL**',
    'Thiết kế Schema lưu hàng tỷ tin nhắn (Cassandra/ScyllaDB hoặc Sharded PostgreSQL) với **Snowflake ID**, khóa **Idempotency (`client_msg_id`)** và **Read Cursor** tối ưu',
    'Xử lý trọn vẹn các tình huống Production khắc nghiệt: Offline Push (FCM/APNs) + **Delta Sync**, tách Media nặng qua **Presigned URL**, **Thundering Herd** và **Slow Consumer OOM**',
  ],
  nodes: [
    { id: 'an', kind: 'phone', label: 'Điện thoại An', sublabel: 'WebSocket → GW #1', x: 120, y: 110 },
    { id: 'gw1', kind: 'server', label: 'WS Gateway #1', sublabel: 'Giữ kết nối của An', x: 370, y: 110 },
    { id: 'redis', kind: 'cache', label: 'Redis Pub/Sub & Presence', sublabel: 'Bình: phone→gw2, pc→gw5', x: 610, y: 230 },
    { id: 'gw2', kind: 'server', label: 'WS Gateway #2', sublabel: 'Giữ kết nối của Bình', x: 370, y: 350 },
    { id: 'binh', kind: 'phone', label: 'Điện thoại Bình', sublabel: 'WebSocket → GW #2', x: 120, y: 350 },
    { id: 'db', kind: 'db', label: 'Message Store', sublabel: 'ScyllaDB / Postgres', x: 850, y: 110 },
    { id: 'push', kind: 'queue', label: 'Push Service & CDN', sublabel: 'FCM / APNs • Media S3', x: 850, y: 350 },
  ],
  edges: [
    { from: 'an', to: 'gw1', label: 'WSS Persistent' },
    { from: 'gw1', to: 'db', label: 'Lưu tin bền vững (Snowflake ID)' },
    { from: 'gw1', to: 'redis', label: 'PUBLISH gw:2' },
    { from: 'redis', to: 'gw2', label: 'Đẩy tin sang GW #2 (< 2ms)' },
    { from: 'gw2', to: 'binh', label: 'WSS Push (< 50ms)' },
    { from: 'redis', to: 'push', label: 'Nếu Bình Offline', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề mở đầu: Tại sao 1 máy chủ WebSocket không thể gánh nổi 10 triệu người chat?',
      shortTitle: 'Giới hạn 1 GW',
      phase: 'problem',
      body: 'Khác với HTTP thông thường (hỏi xong đóng kết nối), mỗi người dùng mở app chat cần giữ một kết nối **WebSocket (TCP)** dài hạn. Một máy chủ Linux tối ưu tốt chỉ giữ ổn định khoảng **100.000 – 500.000 kết nối** (giới hạn RAM, file descriptor và băng thông). Để phục vụ 10 triệu người online cùng lúc, ta BẮT BUỘC phải chia ra hàng chục **WS Gateway** nằm song song!',
      visibleNodes: ['an', 'gw1', 'gw2', 'binh'],
      highlight: ['gw1', 'gw2'],
      packets: [
        { from: 'an', to: 'gw1', type: 'syn', label: 'An nối vào GW #1' },
        { from: 'binh', to: 'gw2', type: 'syn', label: 'Bình nối vào GW #2 (Khác máy chủ!)' },
      ],
      metrics: { 'Kết nối/Gateway': '≈ 200k WSS ổn định', 'Bài toán phát sinh': 'GW #1 không giữ socket của Bình!' },
    },
    {
      title: 'Bước 2: Bảng định vị Presence trong Redis — Heartbeat 15s & TTL 30s',
      shortTitle: 'Redis Presence',
      phase: 'setup',
      body: 'Vì An ở `GW #1` còn Bình ở `GW #2`, hệ thống cần một "tấm bảng danh bạ tốc độ cao" trên **Redis**: khi Bình kết nối vào `GW #2`, `GW #2` ghi `SETEX presence:Binh 30 "gw:2"`. Điện thoại Bình gửi gói **Heartbeat (Ping)** mỗi 15 giây để gia hạn TTL 30 giây — nếu điện thoại bất ngờ hết pin hay mất sóng 4G mà không kịp đóng TCP, sau đúng 30 giây Redis tự xóa khóa và Bình tự động chuyển sang Offline!',
      callouts: [
        {
          kind: 'key',
          title: 'Tại sao không dựa vào sự kiện onClose của WebSocket?',
          text: 'Khi điện thoại sập nguồn hoặc đi vào hầm gửi xe, nó KHÔNG kịp gửi gói TCP `FIN` đóng kết nối (tạo ra kết nối chết nửa vời — half-open). Nếu không có Heartbeat + TTL, người dùng sẽ hiện chấm xanh "Đang Online" mãi mãi!',
        },
      ],
      visibleNodes: ['an', 'gw1', 'redis', 'gw2', 'binh'],
      highlight: ['gw2', 'redis'],
      packets: [
        { from: 'binh', to: 'gw2', type: 'syn', label: 'Ping Heartbeat mỗi 15 giây' },
        { from: 'gw2', to: 'redis', type: 'event', label: 'SETEX presence:Binh 30 "gw:2"' },
      ],
      metrics: { 'Chu kỳ Heartbeat': '15 giây', 'TTL tự hết hạn': '30 giây' },
    },
    {
      title: 'Bước 3: An gửi tin kèm `client_msg_id` → Sinh Snowflake ID, lưu DB & trả "Đã gửi ✓"',
      shortTitle: 'Lưu & Đã gửi',
      phase: 'solution',
      body: 'An bấm gửi *"Đi ăn phở không?"* kèm một mã UUID do điện thoại tự tạo (`client_msg_id: "m_99"`). Nếu sóng 4G chập chờn khiến điện thoại gửi lại 3 lần, DB thấy trùng `(conversation_id, client_msg_id)` sẽ **bỏ qua không tạo tin trùng (Idempotency)**. `GW #1` sinh mã **Snowflake ID** tăng dần theo thời gian server, ghi bền vững vào **Message Store** rồi mới trả về cho An **1 dấu tích: Đã gửi ✓**!',
      visibleNodes: ['an', 'gw1', 'db'],
      highlight: ['gw1', 'db'],
      packets: [
        { from: 'an', to: 'gw1', type: 'request', label: 'SEND(conv=c1, clientId=m_99)' },
        { from: 'gw1', to: 'db', type: 'event', label: 'INSERT msg_id=729104 (Durable!)' },
        { from: 'gw1', to: 'an', type: 'response', label: 'ACK: Đã gửi ✓ (msg_id=729104)' },
      ],
      metrics: { 'Chống gửi đúp': 'client_msg_id (UNIQUE)', 'Thứ tự chuẩn': 'Snowflake ID của Server' },
    },
    {
      title: 'Bước 4: Định tuyến xuyên Gateway qua Redis Pub/Sub → Bình nhận trong < 50ms!',
      shortTitle: 'Redis Pub/Sub',
      phase: 'solution',
      body: 'Ngay sau khi lưu DB thành công, `GW #1` tra Redis thấy Bình đang online tại `gw:2` → lập tức bắn lệnh `PUBLISH channel:gw:2` mang theo gói tin `msg_id=729104`. `GW #2` đang lắng nghe kênh `gw:2` nhận được sau chưa đầy 2ms và đẩy thẳng xuống màn hình điện thoại Bình qua kết nối WebSocket đang mở sẵn!',
      visibleNodes: ['an', 'gw1', 'redis', 'gw2', 'binh'],
      highlight: ['redis', 'gw2', 'binh'],
      packets: [
        { from: 'gw1', to: 'redis', type: 'event', label: 'PUBLISH gw:2 (msg=729104)' },
        { from: 'redis', to: 'gw2', type: 'event', label: 'Chuyển tiếp nội bộ (< 2ms)' },
        { from: 'gw2', to: 'binh', type: 'response', label: 'WSS Push: "Đi ăn phở không?"' },
      ],
      metrics: { 'Độ trễ đầu-cuối': '< 50ms', 'Ưu điểm': 'Các Gateway không cần nối lưới chéo nhau' },
    },
    {
      title: 'Bước 5: Cơ chế "Đã nhận ✓✓" và "Đã xem" tối ưu chỉ bằng 1 con trỏ (Read Cursor)!',
      shortTitle: 'Read Cursor',
      phase: 'solution',
      body: 'Vừa nhận được gói tin, app Bình tự động gửi `DELIVERED(729104)` về server để An thấy **Đã nhận ✓✓**. Khi Bình mở khung chat đọc một lèo 500 tin nhắn mới, ta TUYỆT ĐỐI không cập nhật 500 dòng `is_read = true` trong bảng tin nhắn! Thay vào đó, app Bình chỉ gửi **1 con trỏ duy nhất** `READ_CURSOR(conv=c1, last_read_id=729104)` → DB chỉ tốn đúng **1 thao tác ghi**!',
      callouts: [
        {
          kind: 'good',
          title: 'Mẹo tối ưu hóa DB kinh điển của hệ thống Chat',
          text: 'Dùng `last_read_msg_id` (Read Cursor) giúp giảm lượng lệnh ghi xuống Database đi hàng trăm lần so với việc cập nhật cột `is_read` trên từng tin nhắn!',
        },
      ],
      visibleNodes: ['an', 'gw1', 'redis', 'gw2', 'binh'],
      highlight: ['binh', 'an'],
      packets: [
        { from: 'binh', to: 'gw2', type: 'request', label: 'READ_CURSOR(c1, last_read=729104)' },
        { from: 'gw2', to: 'redis', type: 'event', label: 'PUBLISH gw:1 (Bình đã xem!)' },
        { from: 'gw1', to: 'an', type: 'response', label: 'Hiển thị Avatar nhỏ "Đã xem"' },
      ],
      metrics: { 'Số dòng DB cần sửa': 'Chỉ 1 dòng/user/phòng', 'Hiệu quả': 'Đánh dấu đọc 1.000 tin trong 1 query' },
    },
    {
      title: 'Bước 6: Đồng bộ đa thiết bị (Zalo điện thoại + Zalo PC mở song song)',
      shortTitle: 'Đa thiết bị',
      phase: 'solution',
      body: 'Nếu lưu `presence:Binh = "gw:2"` dạng chuỗi đơn, khi Bình mở thêm Zalo PC nối vào `gw:5` thì sẽ ghi đè làm điện thoại ngừng nhận tin! Chuẩn Production lưu dạng **Hash nhiều thiết bị**: `HSET presence:Binh phone "gw:2" pc "gw:5"`. Khi có tin nhắn mới, hệ thống bắn `PUBLISH` song song tới **tất cả các Gateway của mọi thiết bị đang online** — kể cả thiết bị còn lại của chính người gửi An!',
      visibleNodes: ['gw1', 'redis', 'gw2', 'binh'],
      highlight: ['redis', 'gw2'],
      packets: [
        { from: 'gw1', to: 'redis', type: 'request', label: 'HGETALL presence:Binh → {phone: gw2, pc: gw5}' },
        { from: 'redis', to: 'gw2', type: 'event', label: 'Đẩy đồng bộ tới cả Phone & PC!' },
      ],
      metrics: { 'Cấu trúc Redis': 'Hash theo device_id', 'Đồng bộ cả người gửi': 'Gửi trên PC → Phone tự hiện' },
    },
    {
      title: 'Bước 7: Bình tắt máy / đi thang máy → Push Notification (FCM/APNs) + Delta Sync!',
      shortTitle: 'Push & Sync',
      phase: 'solution',
      body: 'Nếu `GW #1` tra Redis thấy Bình Offline, tin nhắn vẫn đã an toàn tuyệt đối trong **Message Store** và `GW #1` đẩy job sang **Push Service** để gửi thông báo nổi qua **FCM (Android)** / **APNs (iOS)**. Quan trọng hơn: Redis Pub/Sub là "gửi rồi quên", nên mỗi khi app Bình có sóng lại (hoặc vừa ra khỏi thang máy), app lập tức gọi **Delta Sync (`GET /sync?after_id=729100`)** kéo đủ 100% tin bị lỡ!',
      callouts: [
        {
          kind: 'myth',
          title: 'WebSocket chạy trên TCP nên tin nhắn không bao giờ bị mất?',
          text: 'TCP chỉ bảo đảm thứ tự trong 1 phiên kết nối sống. Khi chuyển từ Wi-Fi sang 4G hoặc rớt mạng giữa chừng, kết nối TCP cũ chết ngay! Chỉ có **Lưu DB trước + Delta Sync (`after_id`)** mới đảm bảo 0% mất tin!',
        },
      ],
      visibleNodes: ['gw1', 'redis', 'db', 'push', 'binh'],
      highlight: ['push', 'db'],
      packets: [
        { from: 'gw1', to: 'redis', type: 'request', label: 'Presence Bình = NULL (Offline!)' },
        { from: 'redis', to: 'push', type: 'event', label: 'Gửi Push qua FCM / APNs' },
        { from: 'push', to: 'binh', type: 'response', label: 'Mở app lại → GET /sync?after_id=729100' },
      ],
      metrics: { 'Tỷ lệ mất tin': '0% (Lưới an toàn Delta Sync)', 'Tiết kiệm pin OS': 'FCM / APNs' },
    },
    {
      title: 'Bước 8: Tách đường gửi Ảnh/Video (Data Plane) khỏi WebSocket (Control/Text Plane)',
      shortTitle: 'Tách Media',
      phase: 'solution',
      body: 'Khi An gửi một video 20 MB trong khung chat, tuyệt đối **KHÔNG nén Base64 nhồi qua kết nối WebSocket** (sẽ làm nghẽn toàn bộ tin nhắn chữ phía sau — Head-of-Line Blocking — và ăn sạch RAM Gateway!). App An xin **Presigned URL**, upload thẳng file lên Object Storage / CDN qua kết nối HTTPS riêng, rồi chỉ gửi một gói JSON vài trăm byte chứa `media_url` qua WebSocket!',
      callouts: [
        {
          kind: 'changed',
          title: 'Kiến trúc tách kênh tốc độ cao',
          text: 'WebSocket chỉ chở các gói JSON siêu nhẹ (< 4 KB) để tin nhắn chữ luôn bay vèo vèo dưới 50ms. Toàn bộ ảnh, video, file PDF đi riêng qua HTTPS + CDN!',
        },
      ],
      visibleNodes: ['an', 'gw1', 'push', 'gw2', 'binh'],
      highlight: ['an', 'push'],
      packets: [
        { from: 'an', to: 'push', type: 'request', label: 'HTTPS PUT ảnh 5 MB lên S3 / CDN' },
        { from: 'an', to: 'gw1', type: 'request', label: 'WSS JSON nhẹ: {type: "img", url: "cdn.../a.jpg"}' },
      ],
      metrics: { 'Payload WebSocket': 'Chỉ vài trăm bytes JSON', 'Tải Media': 'HTTPS Presigned URL + CDN' },
    },
    {
      title: 'Tóm tắt: Kiến trúc Chat chuẩn Zalo — Stateful Edge + Stateless Core + Delta Sync',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Một hệ thống Chat triệu người dùng vững chắc luôn tách bạch 5 khối: (1) **WS Gateway** giữ TCP nhẹ, (2) **Redis** lo Presence đa thiết bị & Pub/Sub định tuyến nhanh, (3) **Message Store** (Snowflake ID + `client_msg_id`) làm nguồn sự thật duy nhất, (4) **Push Service + HTTP Delta Sync** đảm bảo 0% mất tin khi offline, và (5) **CDN** gánh toàn bộ Media nặng!',
      visibleNodes: ['an', 'gw1', 'redis', 'gw2', 'binh', 'db', 'push'],
      highlight: ['gw1', 'redis', 'db'],
      packets: [
        { from: 'an', to: 'gw1', type: 'request', label: 'Nhắn tin thời gian thực' },
        { from: 'gw2', to: 'binh', type: 'response', label: 'Bền vững • Đúng thứ tự • Đa thiết bị' },
      ],
      metrics: { 'Thử nghiệm ngay': 'Realtime Compare Simulator ở Tab ④', 'Mục tiêu độ trễ': '< 50ms online' },
    },
  ],
  theory: {
    intro:
      'Viết một khung chat demo cho 50 người bằng Socket.IO chỉ mất một buổi tối. Nhưng thiết kế một hệ thống chat cho 50 triệu người dùng như Zalo, WhatsApp hay Discord — nơi tin nhắn không bao giờ mất, không trùng lặp, đúng thứ tự tuyệt đối trên mọi màn hình, đồng bộ tức thời giữa Điện thoại và PC, và không sập dây chuyền khi 1 máy chủ khởi động lại — là một trong những bài toán kinh điển nhất của kỹ thuật hệ thống phân tán.',
    beginnerAnalogy: {
      headline: 'Hệ thống Chat phân tán giống hệt mạng lưới "Bưu điện liên tỉnh có sổ danh bạ điện tử và kho lưu hồ sơ trung tâm"!',
      story:
        '- Mỗi **WS Gateway** là một **Bưu cục quận**: An đang ngồi chờ ở Bưu cục Cầu Giấy (`GW #1`), còn Bình đang ngồi ở Bưu cục Quận 1 (`GW #2`).\n- **Redis Presence** là **tấm bảng điện tử trung tâm**: ai đang ngồi ở bưu cục nào (kể cả vừa ngồi ở nhà vừa có trợ lý ngồi ở công ty — đa thiết bị!) đều báo danh 15 giây một lần để bảng biết chính xác chỗ ngồi.\n- Khi An đưa lá thư (kèm số hiệu biên lai `client_msg_id` chống gửi nhầm 2 lần), Bưu cục Cầu Giấy đóng dấu số thứ tự chuẩn giờ bưu điện (**Snowflake ID**), cất bản gốc vào **Kho lưu trữ hồ sơ (`Message Store`)**, rồi tra bảng thấy Bình ở Quận 1 → bắn siêu tốc qua **ống hơi (`Redis Pub/Sub`)** sang Bưu cục Quận 1 trao tận tay Bình!\n- Nếu Bình đang gửi một **thùng hàng nặng (ảnh/video 10 MB)**, thùng hàng đi bằng xe tải riêng (`CDN`), còn ống hơi chỉ gửi mỗi tờ giấy hẹn lấy hàng để ống hơi không bao giờ bị tắc!\n- Nếu Bình đã về nhà ngủ (Offline), thư vẫn nằm nguyên trong kho, đồng thời bưu điện nhắn 1 tin báo có thư (`FCM/APNs`) để sáng mai Bình ra lấy đủ 100% không sót tờ nào (`Delta Sync`)!',
      mapping: [
        { realLife: 'Bưu cục nơi khách đang ngồi chờ trực tiếp', techConcept: 'WebSocket Gateway (Stateful Edge)', meaning: 'Giữ kết nối TCP dài hạn với hàng trăm nghìn thiết bị cùng lúc.' },
        { realLife: 'Bảng điện tử ghi rõ ai đang ở bưu cục nào (kể cả nhiều thiết bị)', techConcept: 'Redis Presence Hash (Heartbeat + TTL)', meaning: 'Lưu ánh xạ `user_id → {device: gateway_id}` kèm thời hạn tự xóa khi mất mạng.' },
        { realLife: 'Ống hơi chuyển thư siêu tốc nối giữa các bưu cục', techConcept: 'Redis Pub/Sub / NATS / gRPC', meaning: 'Định tuyến tin nhắn tức thời từ Gateway gửi sang đúng Gateway nhận dưới 5ms.' },
        { realLife: 'Kho hồ sơ đánh số thứ tự chuẩn & chống trùng biên lai', techConcept: 'Message Store + Snowflake ID + `client_msg_id`', meaning: 'Lưu bền vững hàng tỷ tin nhắn, phân vùng theo `(conversation_id, msg_id)`.' },
        { realLife: 'Xe tải riêng chở thùng hàng nặng & tin báo có thư khi vắng nhà', techConcept: 'Presigned URL/CDN + Push (FCM/APNs) + Delta Sync', meaning: 'Tách Media khỏi WebSocket và đảm bảo 0% mất tin khi điện thoại offline.' },
      ],
    },
    sections: [
      {
        heading: '1. Kiến trúc tổng thể: Tách Stateful Edge khỏi Stateless Core',
        paragraphs: [
          'Sai lầm phổ biến nhất của người mới là nhồi toàn bộ logic nghiệp vụ (xác thực, lưu DB, gọi Push, xử lý nhóm chat) chung vào cùng một tiến trình với máy chủ giữ kết nối WebSocket. Khi cần deploy sửa một lỗi nhỏ ở tính năng tạo nhóm, bạn buộc phải khởi động lại tiến trình đó — kéo theo **hàng trăm nghìn kết nối WebSocket bị ngắt đồng loạt**!',
          'Kiến trúc chuẩn của Zalo, Discord và Slack luôn tách làm 2 tầng rõ rệt: (1) **Stateful Edge (WS Gateway)** — viết cực mỏng bằng Go, Rust, Erlang hoặc C++, hầu như hiếm khi phải deploy lại, chỉ làm đúng 3 việc: giữ kết nối TLS/WebSocket, quản lý Heartbeat/Write Buffer và chuyển tiếp gói tin; (2) **Stateless Core Services (Chat Service, Group Service, Push Worker)** — chạy sau Load Balancer, có thể deploy cập nhật 20 lần/ngày mà không làm rớt 1 kết nối WebSocket nào của người dùng!',
        ],
      },
      {
        heading: '2. Thứ tự tin nhắn (Snowflake ID), Chống gửi đúp & Schema cho hàng tỷ tin nhắn',
        paragraphs: [
          'Tại sao không thể dùng `AUTO_INCREMENT` toàn cục của 1 database đơn lẻ (tạo nút thắt cổ chai ghi ở 1 máy duy nhất), cũng không thể dùng đồng hồ trên điện thoại người gửi (vì người dùng chỉnh sai múi giờ hoặc đồng hồ bị lệch vài giây)?',
          'Giải pháp tiêu chuẩn là **Snowflake ID 64-bit** (hoặc **ULID** / `conversation_seq`) sinh ở phía Server: 41 bit đầu là mốc thời gian (millisecond), 10 bit tiếp theo là mã máy sinh ID (`worker_id`), và 12 bit cuối là số đếm tăng dần trong cùng 1 millisecond (sinh tối đa 4.096 ID/ms/máy mà không cần hỏi DB trung tâm!).',
          'Kết hợp với **Partition Key = `conversation_id`** và **Clustering Key = `message_id DESC`**, toàn bộ tin nhắn của cùng một cuộc hội thoại nằm liền kề nhau trên ổ đĩa theo thứ tự mới nhất trước — giúp câu lệnh *"lấy 50 tin nhắn mới nhất của phòng chat"* đọc xong chỉ trong **1 lần chạm đĩa (< 5ms)** dù hệ thống đang lưu hàng nghìn tỷ tin nhắn:',
        ],
        code: {
          language: 'sql',
          caption: 'Cấu trúc Snowflake ID 64-bit, Schema Message Store (ScyllaDB/Postgres) & Payload WebSocket chuẩn',
          content: `-- ===== 1. CẤU TRÚC SNOWFLAKE ID 64-BIT (Sắp xếp được theo thời gian) =====
-- [ 1 bit: 0 ] [ 41 bits: Timestamp ms (~69 năm) ] [ 10 bits: Worker ID (1024 máy) ] [ 12 bits: Sequence (4096/ms) ]

-- ===== 2. BẢNG LƯU TIN NHẮN (Cassandra / ScyllaDB hoặc Sharded PostgreSQL) =====
CREATE TABLE messages (
  conversation_id BIGINT,       -- Partition Key: gom tin cùng phòng nằm kề nhau!
  bucket          INT,          -- Chia thêm theo tháng (VD: 202505) tránh Hot Partition quá phình!
  message_id      BIGINT,       -- Clustering Key (Snowflake ID tăng dần)
  sender_id       BIGINT,
  client_msg_id   UUID,         -- Khóa Idempotency chống gửi đúp khi 4G chập chờn
  msg_type        SMALLINT,     -- 1=text, 2=image_url, 3=file_url, 4=system
  payload_json    TEXT,
  PRIMARY KEY ((conversation_id, bucket), message_id)
) WITH CLUSTERING ORDER BY (message_id DESC);

-- ===== 3. BẢNG READ CURSOR (Chỉ 1 dòng/user/phòng — tối ưu gấp trăm lần!) =====
CREATE TABLE conversation_read_cursors (
  conversation_id  BIGINT,
  user_id          BIGINT,
  last_read_msg_id BIGINT,
  updated_at       TIMESTAMP,
  PRIMARY KEY (conversation_id, user_id)
);

-- ===== 4. GÓI TIN WEBSOCKET GỬI LÊN TỪ CLIENT (Nhẹ, có Idempotency) =====
-- { "op": "SEND_MSG", "conv_id": 88210, "client_msg_id": "9b1deb4d-3b7d", "type": "text", "text": "Di an pho khong?" }
-- Server trả ACK ngay sau khi ghi DB thành công:
-- { "op": "MSG_ACK", "client_msg_id": "9b1deb4d-3b7d", "message_id": 729104819201, "status": "SENT" }`,
        },
      },
      {
        heading: '3. Chat 1-1 vs Chat Nhóm nhỏ vs Kênh cộng đồng 100.000 người (Fan-out & Presence Storm)',
        paragraphs: [
          'Nhiều hệ thống chạy mượt ở chat 1-1 nhưng sập ngay lập tức khi có một nhóm chat 1.000 người hoạt động sôi nổi hoặc một người nổi tiếng có 50.000 bạn bè bật ứng dụng. Bảng dưới đây tóm tắt cách xử lý chuẩn Production của Zalo, Discord và Slack:',
        ],
        table: {
          headers: ['Bài toán thực tế', 'Cách làm ngây thơ (Chắc chắn sập!)', 'Cách làm chuẩn Production (Zalo / Discord / Slack)'],
          rows: [
            ['**Nhắn tin vào nhóm ≤ 500 người**', 'Nhân bản lưu 500 bản sao tin nhắn vào bảng riêng từng người (Fan-out on Write).', 'Chỉ lưu **1 bản tin duy nhất** theo `conversation_id`, rồi tra danh sách thành viên đang online để fan-out sự kiện đẩy qua các Gateway.'],
            ['**Kênh cộng đồng 100.000 người**', 'Đẩy sự kiện trực tiếp tới tất cả 100.000 người mỗi lần có 1 tin mới.', 'Chia **Channel Room Subscription**: chỉ đẩy tới những người đang thực sự **mở xem phòng đó**, còn lại dùng **Pull theo yêu cầu** + gộp batch sự kiện.'],
            ['**Trạng thái "Đang nhập..." (Typing)**', 'Lưu vào Database và phát mỗi lần người dùng gõ 1 ký tự!', 'Sự kiện tạm (**ephemeral**) chỉ qua Redis, **throttle 3 giây/lần** từ client, tuyệt đối KHÔNG ghi xuống DB!'],
            ['**Chấm xanh Online (Presence Storm)**', 'Mỗi khi 1 người mở app, broadcast cho toàn bộ 5.000 bạn bè trong danh bạ!', '**Lazy Pull**: chỉ truy vấn và subscribe trạng thái Online cho đúng ~20 người đang hiển thị trên màn hình danh sách chat (Viewport)!'],
          ],
        },
      },
      {
        heading: '4. Đảm bảo độ tin cậy gửi tin: At-Least-Once + Idempotency + Delta Sync',
        paragraphs: [
          'Trong mạng di động thực tế (3G/4G trong thang máy, chuyển vùng Wi-Fi ↔ 4G), không tồn tại phép màu "Exactly-Once" thuần túy ở tầng mạng. Do đó, mọi ứng dụng Chat bền bỉ đều xây dựng **At-Least-Once Delivery** kết hợp **Deduplication (Khử trùng lặp)**:',
          '(1) Ở chiều gửi: Client lưu tin vào SQLite cục bộ trạng thái `PENDING` với `client_msg_id` (UUID v4) và gửi lại tự động (Exponential Backoff) cho đến khi nhận được `MSG_ACK` từ Server. Server dùng cache ngắn hạn (Redis `SET NX` 5 phút) hoặc ràng buộc DB theo `(conversation_id, client_msg_id)` để bảo đảm dù Client gửi lại 5 lần cũng chỉ lưu **đúng 1 bản tin duy nhất**.',
          '(2) Ở chiều nhận: Client lưu `last_received_msg_id` mới nhất vào SQLite. Bất cứ khi nào WebSocket bị đứt rồi kết nối lại, Client lập tức gọi **HTTP Delta Sync (`GET /sync?after=last_received_msg_id`)** nhận toàn bộ tin nhắn phát sinh trong lúc mất mạng dưới dạng một gói nén Brotli duy nhất!',
        ],
      },
      {
        heading: '5. Bảo vệ Gateway khỏi 2 thảm họa vận hành: Thundering Herd & Slow Consumer',
        paragraphs: [
          'Hai sự cố đánh sập hệ thống Chat phổ biến nhất ở môi trường Production là **Thundering Herd** và **Slow Consumer OOM**:',
          '- **Thundering Herd (Bầy đàn kết nối lại):** Khi 1 WS Gateway đang gánh 250.000 người dùng bị crash hoặc deploy lại, toàn bộ 250.000 điện thoại đồng loạt kết nối lại + gọi API xác thực JWT + gọi Delta Sync trong cùng 1 giây → đánh sập dây chuyền cả cụm Gateway còn lại và Database!',
          'Cách phòng thủ bắt buộc là **Graceful Drain** (chuyển dần từng đợt 5% kết nối trước khi tắt node khi deploy) kết hợp **Exponential Backoff + Full Jitter** trên ứng dụng client (mỗi điện thoại chờ ngẫu nhiên 1s → 2s → 4s + random ms trước khi nối lại).',
          '- **Slow Consumer OOM:** Nếu một điện thoại dùng mạng 2G cực chậm nằm trong nhóm chat đang nhắn 50 tin/giây, các gói tin gửi ra bị ứ đọng đầy trong **Write Buffer (RAM)** của WS Gateway. Chỉ vài nghìn Slow Consumer có thể làm tràn RAM (OOM Kill) sập cả máy chủ! Phải đặt **ngưỡng Write Buffer tối đa cho mỗi socket** (ví dụ 64 KB): vượt ngưỡng thì Gateway chủ động đóng kết nối (drop) để thiết bị đó nối lại và đồng bộ gọn qua HTTP Delta Sync.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Thundering Herd khi 1 WebSocket Gateway khởi động lại hoặc gặp sự cố mạng',
        scenario: 'GW #1 đang giữ 250.000 kết nối WebSocket đột ngột khởi động lại để cập nhật hệ điều hành.',
        impact: '250.000 điện thoại đồng loạt rớt mạng và lao vào TLS Handshake + Auth + Delta Sync trong đúng 1 giây → CPU 100%, sập dây chuyền toàn cụm Gateway!',
        mitigation: 'Dùng **Graceful Drain** (ngắt dần từng cụm nhỏ khi bảo trì) VÀ bắt buộc cài **Reconnect với Exponential Backoff + Full Jitter** trên 100% app Mobile/Web.',
      },
      {
        title: 'Redis Pub/Sub là "Fire-and-Forget" — Rớt tin ngay khoảnh khắc bước vào thang máy!',
        scenario: 'GW #1 bắn `PUBLISH gw:2` đúng giây Bình bước vào thang máy (GW #2 chưa hết 30s timeout nên vẫn tưởng socket Bình đang sống). Gói tin đẩy qua TCP chết rơi vào hư vô!',
        impact: 'An thấy "Đã gửi ✓", nhưng Bình ra khỏi thang máy kết nối lại không thấy tin nhắn đó xuất hiện!',
        mitigation: 'Không bao giờ coi Redis Pub/Sub là nguồn sự thật! Mọi tin đều **lưu vào Message Store trước**, và mỗi lần app kết nối lại bắt buộc gọi **Delta Sync (`after_id`)** kéo bù 100% tin bị lỡ.',
      },
      {
        title: 'Slow Consumer trên mạng 2G làm tràn RAM (OOM) sập nguyên máy chủ WS Gateway',
        scenario: '3.000 người dùng mạng yếu ở trong nhóm chat 500 người gửi tin liên tục, khiến TCP send buffer trong RAM của Gateway phình to hàng chục MB cho mỗi kết nối.',
        impact: 'RAM máy chủ WS Gateway chạm trần 100% → Linux OOM Killer giết tiến trình Gateway, kéo theo 200.000 người dùng khỏe mạnh khác bị văng ra ngoài!',
        mitigation: 'Cấu hình **giới hạn Write Buffer tối đa** (ví dụ 64 KB/socket hoặc 100 tin chờ): vượt ngưỡng lập tức ngắt socket chậm đó để bảo vệ toàn cụm; thiết bị sẽ nối lại và lấy tin gọn qua HTTP Delta Sync.',
      },
      {
        title: 'Hot Partition trên Cassandra/ScyllaDB khi 1 nhóm chat hoạt động sôi nổi suốt 5 năm',
        scenario: 'Bảng `messages` chỉ dùng `conversation_id` làm Partition Key duy nhất. Một nhóm công ty 500 người nhắn 15 triệu tin suốt 5 năm đều đổ dồn vào ĐÚNG 1 partition trên 1 ổ đĩa!',
        impact: 'Partition phình to hàng chục GB, gây chậm đọc/ghi, tăng độ trễ GC và làm sập node lưu partition đó.',
        mitigation: 'Dùng **Composite Partition Key `(conversation_id, bucket)`** (ví dụ `bucket` chia theo tháng `YYYYMM` hoặc theo khung 10 ngày giống cách Discord làm) để mọi partition luôn nhỏ gọn đều đặn!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Đồng bộ đa thiết bị (Zalo điện thoại + Zalo PC mở cùng lúc)',
        junior: 'Lưu `SET presence:An "gw:1"` dạng chuỗi đơn → khi An đăng nhập thêm Zalo PC vào `gw:4`, khóa bị ghi đè khiến điện thoại ngừng nhận tin nhắn!',
        senior: 'Lưu danh sách thiết bị theo từng kết nối (`HSET presence:An phone gw:1 pc gw:4`) để đẩy tin song song xuống **TẤT CẢ thiết bị đang online** của cả người nhận lẫn người gửi!',
      },
      {
        topic: 'Lưu trạng thái "Đã xem" (Read Receipts)',
        junior: 'Thêm cột `is_read BOOLEAN` vào bảng `messages` rồi chạy `UPDATE messages SET is_read = true` cho hàng trăm dòng mỗi khi user mở phòng chat.',
        senior: 'Tách bảng `conversation_read_cursors` lưu đúng **1 con trỏ `last_read_msg_id`** cho mỗi cặp `(conversation_id, user_id)` — đánh dấu đọc 10.000 tin chỉ bằng 1 câu ghi duy nhất.',
      },
      {
        topic: 'Xử lý gửi ảnh / video 10 MB trong khung chat',
        junior: 'Chuyển ảnh sang chuỗi Base64 13 MB rồi nhét thẳng vào gói JSON gửi qua WebSocket → làm tắc nghẽn toàn bộ khung chat và tràn RAM Gateway.',
        senior: 'Tách **Data Plane** (xin Presigned URL upload thẳng qua HTTPS lên Object Storage/CDN, tạo thumbnail nền) khỏi **Control/Text Plane** (WebSocket chỉ gửi JSON nhẹ chứa `media_url`).',
      },
      {
        topic: 'Hiển thị chấm xanh "Đang Online" trong danh bạ 2.000 bạn bè',
        junior: 'Mỗi khi 1 user mở/tắt app, bắn thông báo cập nhật trạng thái tới toàn bộ 2.000 bạn bè → tạo cơn bão **Presence Storm** đánh sập cụm Redis!',
        senior: 'Áp dụng **Lazy Pull + Viewport Subscription**: chỉ hỏi và cập nhật chấm xanh cho đúng ~20 người đang nằm trong khung màn hình hiện tại (hoặc đang mở khung chat chung).',
      },
    ],
    myths: [
      {
        myth: 'Chỉ cần dùng WebSocket (chạy trên TCP) là tin nhắn sẽ tự động có thứ tự tuyệt đối và không bao giờ bị mất.',
        truth: 'WebSocket trên TCP chỉ đảm bảo thứ tự **trong 1 phiên kết nối sống duy nhất**. Khi điện thoại đổi từ Wi-Fi sang 4G, vào thang máy hoặc kết nối lại sang Gateway khác, phiên TCP cũ đã chết! Chống mất tin & chống gửi đúp bắt buộc phải tự thiết kế ở tầng ứng dụng bằng **`client_msg_id` + Server Snowflake ID + Application ACK + Delta Sync (`after_id`)**.',
      },
      {
        myth: 'Cứ lưu thời gian tạo tin nhắn theo đồng hồ điện thoại (`Date.now()`) của người gửi là sắp xếp được đúng thứ tự cuộc trò chuyện.',
        truth: 'Đồng hồ trên điện thoại người dùng có thể bị lệch vài giây đến vài ngày (hoặc bị chỉnh tay)! Nếu sắp xếp theo giờ client, tin nhắn trả lời có thể nhảy lên nằm TRÊN cả câu hỏi! Thứ tự chuẩn bắt buộc phải do **Server cấp (`Snowflake ID` / `conversation_seq`)**.',
      },
      {
        myth: 'Muốn làm ứng dụng Chat có mã hóa đầu cuối (E2EE) thì chỉ cần bật `wss://` (HTTPS/TLS) là đủ.',
        truth: '`wss://` (TLS) chỉ mã hóa đoạn đường từ điện thoại tới Server — trên máy chủ, Server vẫn đọc được 100% nội dung tin nhắn dạng chữ rõ! **Mã hóa đầu cuối thực thụ (E2EE như Signal/WhatsApp)** mã hóa ngay trên thiết bị gửi bằng khóa riêng (Signal Protocol) sao cho **kể cả máy chủ của công ty cũng không có khóa để đọc nội dung**.',
      },
      {
        myth: 'Càng thêm nhiều máy chủ WebSocket thì dùng một kênh Redis Pub/Sub đơn lẻ càng mở rộng vô hạn không bao giờ nghẽn.',
        truth: 'Redis Pub/Sub truyền thống phát tin qua 1 nút/cluster và có thể thành nút thắt cổ chai khi lưu lượng chạm hàng triệu sự kiện/giây. Ở quy mô cực lớn (Zalo/Discord/WhatsApp), tầng định tuyến được phân mảnh (Sharded Redis Pub/Sub từ Redis 7+, NATS JetStream, hoặc định tuyến gRPC/Erlang trực tiếp giữa các node Gateway).',
      },
    ],
    references: [
      { label: 'Discord Engineering — How Discord Stores Trillions of Messages', url: 'https://discord.com/blog/how-discord-stores-trillions-of-messages' },
      { label: 'Discord Engineering — How Discord Stores Billions of Messages (Bucket Partitioning)', url: 'https://discord.com/blog/how-discord-stores-billions-of-messages' },
      { label: 'Slack Engineering — Real-Time Messaging Architecture & Edge Gateway', url: 'https://slack.engineering/flannel-an-application-level-edge-cache-to-make-slack-scale/' },
      { label: 'RFC 6455 — The WebSocket Protocol', url: 'https://datatracker.ietf.org/doc/html/rfc6455' },
    ],
  },
  realWorld: [
    {
      app: 'Zalo (Hơn 75 triệu người dùng tại Việt Nam)',
      tag: 'Delta Sync & Mạng di động 3G/4G VN',
      title: 'Tại sao mở Zalo sau 3 ngày đi máy bay không mạng, hàng trăm tin nhắn hiện ra gọn gàng trong 1 giây?',
      story:
        'Điều kiện mạng di động tại Việt Nam (đi thang máy chung cư, chạy xe máy qua vùng lõm sóng, chuyển Wi-Fi công ty sang 4G) làm kết nối WebSocket đứt liên tục. Thay vì cố đẩy hàng nghìn khung WebSocket rời rạc lúc máy vừa có sóng, ứng dụng Chat lưu cục bộ mã `last_seq_id` trên cơ sở dữ liệu SQLite của điện thoại. Ngay khi nối lại mạng, app gọi 1 lệnh **Delta Sync** (`GET /sync?since=last_seq_id`) tải về 1 gói nén duy nhất chứa đủ toàn bộ tin nhắn và cập nhật trạng thái bị lỡ theo đúng thứ tự, rồi mới mở lại luồng kết nối thời gian thực cho tin mới. Đồng thời cơ chế lưu Presence theo từng thiết bị giúp nhắn trên Zalo PC lập tức đồng bộ sang điện thoại.',
      takeaway: 'WebSocket dùng để đẩy tin **tức thời (real-time)** lúc đang online, còn HTTP Delta Sync từ Message Store mới là lưới an toàn đảm bảo **0% mất tin**.',
    },
    {
      app: 'Discord (Hàng nghìn tỷ tin nhắn)',
      tag: 'ScyllaDB & Composite Partition Bucket',
      title: 'Hành trình từ MongoDB → Cassandra → ScyllaDB để giải quyết bài toán Hot Partition',
      story:
        'Ban đầu Discord lưu tin nhắn bằng MongoDB, nhưng khi chạm 100 triệu tin nhắn, chỉ mục không còn vừa RAM nên hiệu năng tụt dốc. Họ chuyển sang Cassandra với Partition Key `(channel_id, bucket)` (mỗi bucket 10 ngày) và gánh được hàng trăm tỷ tin nhắn. Tuy nhiên ở quy mô hàng nghìn tỷ tin nhắn với 177 node Cassandra, các đợt dừng thu gom rác Java (JVM Garbage Collection pauses) kết hợp với **Hot Partition** ở những máy chủ game cực đông khiến độ trễ tăng vọt. Năm 2023, Discord chuyển sang **ScyllaDB** (viết bằng C++, không có GC pause) kết hợp dịch vụ trung gian viết bằng Rust để gộp các truy vấn trùng nhau (Request Coalescing) — giảm từ 177 node xuống chỉ còn **72 node** mà độ trễ p99 đọc tin giảm từ 40–125ms xuống chỉ còn **15ms**!',
      takeaway: 'Chia nhỏ Partition Key theo `(conversation_id, bucket)` và chống Hot Partition là chìa khóa sống còn khi dữ liệu tin nhắn vượt ngưỡng hàng tỷ dòng.',
    },
    {
      app: 'WhatsApp',
      tag: 'Erlang BEAM & E2EE',
      title: 'Gánh 2 triệu kết nối đồng thời trên MỘT máy chủ đơn lẻ và triết lý lưu trữ E2EE',
      story:
        'WhatsApp nổi tiếng toàn cầu khi đội ngũ chỉ khoảng 50 kỹ sư vận hành hệ thống phục vụ gần 1 tỷ người dùng nhờ chọn **Erlang (BEAM VM)** — mỗi kết nối người dùng là một lightweight process chỉ tốn vài KB RAM, cho phép **1 máy chủ đơn lẻ giữ hơn 2 triệu kết nối đồng thời**. Ngoài ra, vì WhatsApp áp dụng **Mã hóa đầu cuối (End-to-End Encryption)** bằng Signal Protocol, tin nhắn sau khi giao thành công tới thiết bị nhận không lưu vĩnh viễn dạng đọc được trên server; toàn bộ lịch sử và tính năng tìm kiếm nội dung tin nhắn được lưu và lập chỉ mục cục bộ ngay trên SQLite điện thoại người dùng.',
      takeaway: 'Chọn công nghệ giữ kết nối tốn ít RAM cho tầng Gateway và hiểu rõ đánh đổi của E2EE (tìm kiếm toàn văn phải chuyển về thiết bị người dùng).',
    },
  ],
  lab: {
    summary: 'Mở **Realtime Compare Simulator** (Tab ④) để trực quan hóa lợi thế độ trễ & băng thông của WebSocket so với Polling/SSE, sau đó thực hành 3 kịch bản Node.js trên Windows PowerShell: tính Napkin Math hạ tầng Chat 5 triệu người dùng, sinh Snowflake ID có thứ tự thời gian, và mô phỏng Idempotency + Delta Sync chống mất tin.',
    tools: ['Realtime Compare Simulator', 'Windows PowerShell', 'Node.js'],
    steps: [
      {
        title: 'Bước 1: Trải nghiệm Realtime Compare Simulator (Tab ④)',
        instruction: 'Chuyển sang Tab ④, chọn kịch bản tin nhắn 2 chiều liên tục và so sánh trực tiếp độ trễ, số kết nối và lượng HTTP Header dư thừa giữa Short Polling, Long Polling, SSE và WebSocket.',
      },
      {
        title: 'Bước 2: Tính Napkin Math — Cần bao nhiêu WS Gateway, QPS và TB ổ cứng cho 5 triệu DAU?',
        instruction: 'Chạy lệnh Node.js trên PowerShell để ước lượng hạ tầng cho app Chat có 5 triệu người dùng/ngày, 1 triệu người online cùng lúc (200k WSS/Gateway), trung bình 40 tin/người/ngày (200 bytes/tin).',
        command: 'node -e "const concurrent=1e6, perGw=2e5, msgsPerDay=5e6*40, bytesPerMsg=200; console.log(\'WS Gateway toi thieu (du phong 2x):\', Math.ceil(concurrent/perGw)*2); console.log(\'Avg QPS ghi tin:\', Math.round(msgsPerDay/86400), \'| Peak QPS (5x):\', Math.round(msgsPerDay/86400*5)); console.log(\'Luu tru 1 nam (TB, 3x replica):\', (msgsPerDay*bytesPerMsg*365*3/1e12).toFixed(1), \'TB\');"',
        expectedOutput: 'WS Gateway toi thieu (du phong 2x): 10\nAvg QPS ghi tin: 2315 | Peak QPS (5x): 11574\nLuu tru 1 nam (TB, 3x replica): 43.8 TB',
        tip: 'Chỉ riêng tin nhắn chữ đã cần ~43.8 TB/năm (có 3 bản sao lưu)! Đó là lý do mọi ảnh/video BẮT BUỘC phải tách ra Object Storage (S3/R2) chứ không bao giờ nhét vào Message Store!',
      },
      {
        title: 'Bước 3: Tự sinh Snowflake ID 64-bit bằng JavaScript BigInt',
        instruction: 'Chạy đoạn mã sau để thấy cách 1 máy chủ Chat tạo ra các mã tin nhắn 64-bit duy nhất, tăng dần theo đúng thời gian thực mà không cần gọi `AUTO_INCREMENT` từ DB trung tâm.',
        command: 'node -e "const EPOCH=1704067200000n, workerId=5n; let seq=0n; const nextId=()=>((BigInt(Date.now())-EPOCH)<<22n)|(workerId<<12n)|(seq++ & 4095n); for(let i=0;i<3;i++){ const id=nextId(); console.log(\'Snowflake ID:\', id.toString(), \'| Worker:\', Number((id>>12n)&1023n)); }"',
        expectedOutput: 'Snowflake ID: 389140219481927680 | Worker: 5\nSnowflake ID: 389140219481927681 | Worker: 5\nSnowflake ID: 389140219481927682 | Worker: 5',
        tip: 'Chú ý 3 ID tăng dần liên tiếp nhau (`...680`, `...681`, `...682`) và có thể giải ngược ra ngay `Worker: 5` cùng mốc thời gian tạo tin chỉ bằng phép dịch bit!',
      },
      {
        title: 'Bước 4: Mô phỏng Idempotency (`client_msg_id`) + Delta Sync (`after_id`)',
        instruction: 'Chạy kịch bản giả lập An gửi trùng tin `m_99` 2 lần lúc sóng 4G yếu, và Bình mất mạng vừa mở lại app kéo bù tin bị lỡ sau `id=100`.',
        command: 'node -e "const db=[{id:100,cid:\'m_98\',txt:\'Chao Binh\'}], seen=new Set([\'m_98\']); const send=(cid,txt)=>{ if(seen.has(cid)) return \'BO QUA (Trung client_msg_id)\'; seen.add(cid); const m={id:100+db.length,cid,txt}; db.push(m); return \'DA LUU id=\'+m.id; }; console.log(\'Lan 1:\', send(\'m_99\',\'Di an pho?\')); console.log(\'Retry 4G:\', send(\'m_99\',\'Di an pho?\')); console.log(\'Tin moi:\', send(\'m_100\',\'Quan cu nha!\')); console.log(\'Delta Sync (after_id=100):\', db.filter(m=>m.id>100));"',
        expectedOutput: 'Lan 1: DA LUU id=101\nRetry 4G: BO QUA (Trung client_msg_id)\nTin moi: DA LUU id=102\nDelta Sync (after_id=100): [ { id: 101, cid: \'m_99\', txt: \'Di an pho?\' }, { id: 102, cid: \'m_100\', txt: \'Quan cu nha!\' } ]',
        tip: 'Dù điện thoại An gửi lại `m_99` lúc 4G chập chờn, DB chỉ lưu đúng 1 tin `id=101`, và Bình khi có mạng lại nhận đủ đúng 2 tin `101, 102` theo thứ tự!',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi An gửi một ảnh 5 MB trong khung chat, ảnh KHÔNG nên được mã hóa Base64 gửi thẳng qua WebSocket mà nên upload riêng qua HTTPS Presigned URL lên S3/CDN rồi mới gửi URL qua WebSocket?',
      'Làm thế nào để một nhóm chat 1.000 người có 30 người nhắn đồng thời vẫn hiển thị CÙNG một thứ tự tin nhắn nhất quán trên toàn bộ 1.000 chiếc điện thoại?',
      'Nếu hệ thống triển khai tính năng thu hồi tin nhắn ("Gỡ tin nhắn cho mọi người"), bạn xử lý thế nào ở DB, trên thiết bị đang Online và trên thiết bị đang Offline mở lại sau 2 ngày?',
      'Tại sao trong bảng `messages` trên ScyllaDB/Cassandra lại cần thêm cột `bucket` vào Partition Key `(conversation_id, bucket)` thay vì chỉ dùng mỗi `conversation_id`?',
    ],
  },
  quiz: [
    {
      id: 'm11-01-q1',
      kind: 'single',
      prompt: 'Trong kiến trúc Chat phân tán có nhiều WebSocket Gateway, vai trò chính của **Redis Pub/Sub** (hoặc tầng định tuyến) là gì?',
      options: [
        'Lưu trữ vĩnh viễn lịch sử tin nhắn nhiều năm trên RAM để thay thế hoàn toàn lớp cơ sở dữ liệu ScyllaDB/PostgreSQL',
        'Chuyển tiếp tin nhắn tức thời từ Gateway của người gửi sang đúng Gateway giữ kết nối người nhận',
        'Chấm dứt lớp mã hóa TLS/HTTPS cho hàng triệu kết nối WebSocket thay cho tầng Load Balancer biên mạng',
        'Nén dữ liệu nhị phân và lưu đệm toàn bộ tệp ảnh, video 4K trước khi đồng bộ xuống từng thiết bị di động',
      ],
      correctIndex: 1,
      explanation: 'Vì hai người dùng thường kết nối vào hai máy chủ WebSocket Gateway khác nhau, tầng định tuyến (Redis Pub/Sub + Presence) giúp giao tin tức thời xuyên server mà các Gateway không cần nối trực tiếp thành lưới chéo phức tạp.',
    },
    {
      id: 'm11-01-q2',
      kind: 'single',
      prompt: 'Cách thiết kế tối ưu nhất để lưu trạng thái **"Đã xem" (Read Receipts)** cho các cuộc hội thoại dài hàng chục nghìn tin nhắn là gì?',
      options: [
        'Cập nhật cột `is_read = true` cho từng dòng tin nhắn trong bảng `messages` mỗi khi user mở phòng chat',
        'Lưu 1 con trỏ `last_read_msg_id` (Read Cursor) cho mỗi cặp `(conversation_id, user_id)`',
        'Lưu danh sách toàn bộ ID tin nhắn đã xem vào bảng lịch sử riêng rồi chạy truy vấn `JOIN` mỗi lần tải khung chat',
        'Không lưu xuống Database mà chỉ ước lượng trạng thái đã xem dựa trên mốc thời gian online gần nhất trong Redis',
      ],
      correctIndex: 1,
      explanation: 'Dùng Read Cursor giúp đánh dấu "đã đọc 500 tin nhắn mới" chỉ bằng đúng 1 thao tác cập nhật (`UPDATE last_read_msg_id`), giảm tải ghi Database gấp hàng trăm lần.',
    },
    {
      id: 'm11-01-q3',
      kind: 'incident',
      context: 'Một app Chat vừa ra mắt chỉ dùng Redis Pub/Sub để bắn tin nhắn qua lại giữa các Gateway mà chưa cài bước đồng bộ bù (Delta Sync) khi kết nối lại. Khách hàng phàn nàn: cứ bước vào thang máy 20 giây rồi đi ra là bị mất trắng 2–3 tin nhắn bạn bè gửi trong lúc đó!',
      prompt: 'Nguyên nhân gốc rễ và cách khắc phục chuẩn Production là gì?',
      options: [
        'WebSocket bị nhà mạng di động chặn sau 15 giây không hoạt động nên cần chuyển toàn bộ tính năng chat sang Short Polling mỗi 1 giây',
        'Redis Pub/Sub là fire-and-forget → cần lưu Message Store trước và gọi Delta Sync (`after_id`) khi reconnect',
        'Do quên bật nén Gzip trên Nginx và thiếu tham số `Keep-Alive` nên máy chủ Gateway tự hủy toàn bộ hàng đợi tin nhắn chờ trên RAM',
        'Redis Pub/Sub chỉ hỗ trợ giao thức IPv6 trên mạng 4G nên cần bật hàng đợi dự phòng trên trình duyệt bằng `localStorage` để giữ tin',
      ],
      correctIndex: 1,
      explanation: 'Redis Pub/Sub chỉ tối ưu cho chuyển tiếp tức thời, không phải kho lưu trữ bền vững. Kết hợp lưu Message Store trước + Delta Sync theo `last_received_msg_id` khi reconnect mới đạt độ tin cậy 100%.',
    },
    {
      id: 'm11-01-q4',
      kind: 'incident',
      context: 'Đội ngũ vận hành tiến hành khởi động lại máy chủ `WS Gateway #3` (đang giữ 250.000 kết nối WebSocket) để vá lỗi bảo mật. 3 giây sau, toàn bộ 9 máy chủ Gateway còn lại và máy chủ Database đồng loạt CPU 100% rồi sập sạch cả hệ thống Chat!',
      prompt: 'Đây là hiện tượng gì và cách phòng chống chuẩn nhất là gì?',
      options: [
        'Hiện tượng Memory Leak trên các Gateway còn lại — cần tăng gấp đôi dung lượng RAM và tắt xác thực JWT khi kết nối lại',
        'Thundering Herd (250k client cùng reconnect) — cần Graceful Drain khi deploy và Backoff + Full Jitter ở client',
        'Lỗi nghẽn cổ chai bảng định tuyến Redis Pub/Sub — cần gộp toàn bộ 10 WebSocket Gateway về chung một máy chủ vật lý lớn hơn',
        'Lỗi hết hạn bản ghi DNS khiến ứng dụng di động gửi dồn toàn bộ tin nhắn lịch sử lên lại server trong cùng một giây',
      ],
      correctIndex: 1,
      explanation: 'Khi hàng trăm nghìn thiết bị mất kết nối cùng lúc và lập tức gọi reconnect không chờ đợi, chúng tạo ra cơn bão yêu cầu đánh sập dây chuyền toàn cụm. Graceful Drain + Exponential Backoff kèm Full Jitter trải đều lưu lượng kết nối lại một cách an toàn.',
    },
    {
      id: 'm11-01-q5',
      kind: 'single',
      prompt: 'Tại sao trạng thái **"Online / Offline" (Presence)** bắt buộc phải dùng **Heartbeat (Ping định kỳ) kết hợp TTL trên Redis** thay vì chỉ tin vào sự kiện `onClose` của WebSocket?',
      options: [
        'Khi điện thoại hết pin hoặc mất sóng đột ngột, TCP đứt nửa vời (half-open) mà không kịp gửi gói `FIN`',
        'Giao thức WebSocket phiên bản mới chỉ kích hoạt sự kiện `onClose` trên trình duyệt máy tính chứ không hỗ trợ trên iOS và Android',
        'Redis không cho phép xóa thủ công khóa Presence từ tiến trình Node.js nên bắt buộc phải dựa vào cơ chế hết hạn tự động',
        'Tường lửa mạng di động luôn chặn mọi gói tin đóng kết nối `FIN` từ ứng dụng chạy nền để tiết kiệm năng lượng cho thiết bị',
      ],
      correctIndex: 0,
      explanation: 'Khi thiết bị rớt mạng đột ngột, máy chủ không hề nhận được gói đóng kết nối TCP. Nhờ Heartbeat (ví dụ 15s) gia hạn TTL (30s), khóa Presence sẽ tự động hết hạn để chuyển người dùng sang Offline chính xác.',
    },
    {
      id: 'm11-01-q6',
      kind: 'single',
      prompt: 'Để tránh việc gửi ảnh/video 10 MB làm nghẽn tin nhắn chữ trên kết nối WebSocket và làm tràn RAM Gateway, kiến trúc Chat chuẩn xử lý Media như thế nào?',
      options: [
        'Mã hóa ảnh thành chuỗi Base64 rồi chia nhỏ thành từng khung dữ liệu để gửi nối tiếp trực tiếp qua kết nối WebSocket đang mở',
        'Upload Media qua HTTPS (Presigned URL lên S3/CDN), lấy `media_url` rồi chỉ gửi JSON nhẹ qua WebSocket',
        'Đẩy nguyên dữ liệu nhị phân của ảnh vào kênh Redis Pub/Sub để toàn bộ các máy chủ Gateway tự phân phát tới máy người nhận',
        'Nén ảnh trực tiếp trên CPU của WebSocket Gateway thành định dạng WebP rồi lưu thẳng dưới dạng cột `BLOB` trong Message Store',
      ],
      correctIndex: 1,
      explanation: 'Tách kênh dữ liệu nặng (Data Plane: HTTPS + Presigned URL + CDN) khỏi kênh tin nhắn tức thời (WebSocket JSON nhẹ) giúp tránh Head-of-Line Blocking và bảo vệ RAM của WS Gateway.',
    },
  ],
  interview: [
    {
      question: 'Trong nhóm chat 1.000 người có 50 người nhắn liên tục cùng lúc, làm sao đảm bảo TẤT CẢ 1.000 thành viên đều thấy tin nhắn theo CÙNG một thứ tự nhất quán dù đồng hồ điện thoại của họ lệch nhau?',
      answer:
        'Tuyệt đối không sắp xếp theo đồng hồ điện thoại người gửi (`client_timestamp`). Thay vào đó, mỗi tin nhắn khi đi vào hệ thống được Server gán một định danh có thứ tự toàn phần theo phòng — tốt nhất là **số thứ tự tăng dần riêng cho từng phòng (`conversation_seq`)** do một actor/partition phụ trách `conversation_id` cấp (hoặc **Snowflake ID** với đồng bộ NTP chặt). Mọi thiết bị nhận và đồng bộ Delta Sync đều sắp xếp theo `seq / message_id` do Server cấp, đảm bảo 100% màn hình hiển thị cùng một thứ tự duy nhất.',
    },
    {
      question: 'Làm thế nào thiết kế tính năng **"Chấm xanh Online" (Presence)** cho một ứng dụng có 50 triệu người dùng mà không bị **Presence Storm** khi giờ cao điểm sáng 8 giờ hàng triệu người mở app cùng lúc?',
      answer:
        'Áp dụng 3 kỹ thuật kết hợp: (1) Dùng **Heartbeat 15–30s + TTL trên Redis** (không ghi vào DB chính); (2) **Lazy Pull & Viewport Subscription**: KHÔNG bao giờ broadcast trạng thái online tới toàn bộ 5.000 bạn bè trong danh bạ — ứng dụng chỉ gửi danh sách 20–30 `user_id` đang hiển thị trên màn hình hiện tại (hoặc đối phương đang mở khung chat chung) để hỏi trạng thái và cập nhật; (3) **Debounce / Hysteresis** (chờ 10–15 giây trước khi báo chuyển Offline) để tránh người dùng mạng chập chờn nhấp nháy Online/Offline liên tục gây bão sự kiện.',
    },
    {
      question: 'Làm sao thiết kế kiến trúc để người dùng đăng nhập **đồng thời Zalo trên Điện thoại và Zalo trên Máy tính (PC)** — khi họ gửi tin nhắn từ PC thì màn hình Điện thoại cũng lập tức hiện tin vừa gửi và cập nhật trạng thái Đã xem đồng bộ?',
      answer:
        'Chuyển bảng Presence trong Redis từ dạng key-value đơn sang **Hash theo từng thiết bị**: `HSET presence:{user_id} {device_id} {gateway_id}` (kèm TTL riêng cho từng thiết bị). Khi người dùng A gửi tin từ `device_pc`, Chat Service sau khi lưu Message Store sẽ tra Presence của cả người nhận B **lẫn các thiết bị khác đang online của chính người gửi A** (`device_phone`), rồi bắn `PUBLISH` tới mọi Gateway tương ứng. Tương tự, sự kiện `READ_CURSOR` khi A đọc tin trên PC cũng được đẩy sang `device_phone` để tắt ngay chấm đỏ thông báo chưa đọc trên điện thoại!',
    },
  ],
  deliverable: {
    title: 'Bản thiết kế kiến trúc luồng gửi tin kèm Ảnh & Đồng bộ đa thiết bị cho App Chat',
    brief: 'Hãy viết bản thiết kế chi tiết (dạng các bước đánh số hoặc sơ đồ luồng ASCII) cho kịch bản thực tế sau:\n- An gửi 1 tin nhắn có kèm 1 tấm ảnh 4 MB từ Điện thoại vào nhóm 50 người lúc sóng 4G hơi chập chờn.\n- Bình đang mở ĐỒNG THỜI cả Điện thoại (nối vào GW #2) lẫn Web PC (nối vào GW #5).\n- Cường đang bật chế độ máy bay (Offline hoàn toàn) và sẽ mở mạng lại sau 2 tiếng.\nYêu cầu làm rõ đủ 4 phần:\n1) Cách upload ảnh 4 MB không làm nghẽn WebSocket.\n2) Cách chống gửi đúp (Idempotency) và sắp xếp thứ tự tin nhắn trong nhóm.\n3) Cách đẩy tin đồng thời tới cả 2 thiết bị của Bình + thiết bị khác của An.\n4) Cách gửi Push Notification và Delta Sync cho Cường khi mở mạng lại.',
    rubric: [
      '25% Tách luồng Media chuẩn: App An xin Presigned URL → HTTPS PUT ảnh 4 MB thẳng lên S3/CDN → nhận `media_url` rồi mới gửi JSON nhẹ qua WebSocket',
      '25% Đảm bảo bền vững & chống gửi đúp: lưu DB với `(conversation_id, client_msg_id)` UNIQUE, cấp Snowflake ID / `conversation_seq` ở server, trả `MSG_ACK` (Đã gửi ✓)',
      '25% Thiết kế Presence đa thiết bị chuẩn (`HGETALL presence:Binh → {phone: gw2, pc: gw5}`) và định tuyến song song qua Redis Pub/Sub tới cả 2 thiết bị của Bình (kèm thiết bị phụ của An)',
      '25% Xử lý hoàn chỉnh cho Cường Offline: đẩy job Push Queue gửi FCM/APNs khi không có entry Presence, và khi Cường có mạng lại app gọi `GET /sync?after_msg_id=...` trước khi nhận tin realtime tiếp',
    ],
    sampleSolution: '1) Luồng upload ảnh 4 MB tách khỏi WebSocket (Data Plane):\n- App An gọi HTTPS POST /media/presign → nhận Presigned URL có hạn 5 phút.\n- App An tải ảnh 4 MB thẳng lên Object Storage (S3/R2) qua HTTPS (không đi qua WS Gateway), nhận về media_url trên CDN.\n\n2) Luồng gửi tin bền vững & chống gửi đúp (Control/Text Plane):\n- App An lưu tin cục bộ SQLite (trạng thái PENDING) với client_msg_id = "u_91", gửi gói JSON nhẹ qua WS tới GW #1: {conv_id: 501, client_msg_id: "u_91", text: "...", media_url}.\n- Chat Service kiểm tra trùng (conv_id, client_msg_id) để khử retry do 4G chập chờn, sinh Snowflake ID (msg_id = 729104), ghi vào bảng messages (partition theo conv_id + bucket tháng), rồi trả ACK "Đã gửi ✓" cho An.\n\n3) Fan-out nhóm 50 người & đồng bộ đa thiết bị cho Bình:\n- Chat Service đọc danh sách thành viên nhóm 501 và tra Redis Presence dạng Hash.\n- Với Bình: HGETALL presence:Binh trả về {phone: "gw2", pc: "gw5"} → bắn PUBLISH đồng thời tới channel:gw:2 và channel:gw:5 để cả điện thoại lẫn PC của Bình hiện tin trong < 50ms (tương tự với các thiết bị khác đang online của An và thành viên nhóm).\n\n4) Xử lý Cường đang Offline & Delta Sync khi mở mạng lại:\n- HGETALL presence:Cuong rỗng (Offline) → đẩy job vào Push Queue để Push Worker gửi thông báo nổi qua FCM/APNs.\n- 2 tiếng sau Cường tắt chế độ máy bay: app Cường đọc last_received_msg_id cục bộ trong SQLite, gọi GET /sync?after_id=last_received_msg_id (nén Brotli) tải trọn bộ tin nhắn bị lỡ theo đúng thứ tự Snowflake ID, sau đó mở kết nối WebSocket (có Exponential Backoff + Jitter) để nhận tin mới.',
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu ứng dụng Chat của bạn bật **Mã hóa đầu cuối (End-to-End Encryption — E2EE)** như Signal/WhatsApp, liệu Backend có còn làm được tính năng **Tìm kiếm toàn văn (Full-text Search)** nội dung tin nhắn trên server (ví dụ bằng Elasticsearch) không?',
      expectedPoints: 'KHÔNG! Với E2EE đúng nghĩa, Server chỉ lưu trữ và chuyển tiếp các khối bản mã (ciphertext) và hoàn toàn KHÔNG sở hữu khóa giải mã. Vì vậy toàn bộ việc lập chỉ mục và **tìm kiếm nội dung tin nhắn** bắt buộc phải thực hiện cục bộ ngay trên thiết bị người dùng (ví dụ SQLite FTS5 trên điện thoại/PC).',
    },
    {
      role: 'Security Lead',
      question: 'Một người dùng bị mất điện thoại và đổi mật khẩu tài khoản Chat trên web — làm thế nào để **ngắt lập tức** kết nối WebSocket đang sống trên chiếc điện thoại bị mất kia thay vì phải chờ hết hạn JWT 1 tiếng?',
      expectedPoints: 'Vì WebSocket là kết nối dài hạn (JWT thường chỉ kiểm tra lúc bắt tay nâng cấp kết nối ban đầu!), phải có cơ chế **Force Revoke Realtime**: khi đổi mật khẩu hoặc thu hồi thiết bị, Auth Service xóa `device_id` đó khỏi Redis Presence, đánh dấu token/session bị thu hồi trong Redis, và bắn sự kiện `PUBLISH channel:gw:{id} {op: "FORCE_DISCONNECT", device_id}` để Gateway đang giữ socket đó lập tức đóng kết nối TCP trong dưới 100ms!',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Điều gì xảy ra với RAM của máy chủ WebSocket Gateway nếu bạn quên giới hạn bộ đệm gửi (Write Buffer) cho những điện thoại mạng 2G cực chậm (Slow Consumer) nằm trong nhóm chat sôi nổi?',
      expectedPoints: 'Tin nhắn mới liên tục dồn ứ vào hàng đợi gửi (send buffer) của kết nối mạng chậm đó ngay trong RAM của Gateway → chỉ cần vài nghìn Slow Consumer là làm tràn RAM (OOM Killer giết cả tiến trình Gateway), kéo sập luôn 200.000 người dùng bình thường khác! Phải đặt **ngưỡng Write Buffer tối đa** cho mỗi kết nối (ví dụ 64 KB): vượt ngưỡng thì Gateway chủ động ngắt socket chậm đó để thiết bị tự nối lại và đồng bộ gọn qua HTTP Delta Sync.',
    },
  ],
};

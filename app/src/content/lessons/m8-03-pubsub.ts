import type { Lesson } from '../../types';

export const m8_03_pubsub: Lesson = {
  slug: 'm8-03-pubsub',
  module: 8,
  order: 3,
  code: '8.3',
  title: 'Pub/Sub & Event-Driven Architecture',
  subtitle: 'Một sự kiện phát ra, nhiều dịch vụ tự do lắng nghe: làm chủ Topic, Partition, Consumer Group; so sánh RabbitMQ vs Apache Kafka / Redis Streams; giải quyết Dual-Write bằng Transactional Outbox Pattern và khám phá Event Sourcing.',
  minutes: 20,
  level: 'advanced',
  outcomes: [
    'Phân biệt Command (Ra lệnh 1–1) và Event (Phát sự kiện 1–N trong Event-Driven Architecture)',
    'Hiểu cơ chế **Topic, Partition, Offset và Consumer Group** giúp Apache Kafka đạt thông lượng hàng triệu sự kiện/giây mà vẫn giữ thứ tự theo khóa',
    'So sánh đúng khi nào nên chọn RabbitMQ, Apache Kafka hay Redis Streams',
    'Giải quyết triệt để bài toán **Dual-Write** (ghi DB + bắn Event) bằng **Transactional Outbox Pattern** và hiểu tư duy cốt lõi của **Event Sourcing**',
  ],
  nodes: [
    { id: 'order', kind: 'server', label: 'Order Service', sublabel: 'DB + Bảng Outbox', x: 115, y: 225 },
    { id: 'relay', kind: 'docker', label: 'Outbox Relay / CDC', sublabel: 'Debezium đọc WAL', x: 325, y: 225 },
    { id: 'kafka', kind: 'queue', label: 'Event Broker (Kafka)', sublabel: 'Topic: order.paid (P0, P1, P2)', x: 565, y: 225 },
    { id: 'cg_mail', kind: 'server', label: 'Group: Notification', sublabel: 'Gửi Email + Push', x: 855, y: 100 },
    { id: 'cg_ship', kind: 'server', label: 'Group: Warehouse', sublabel: 'Đóng gói giao hàng', x: 855, y: 225 },
    { id: 'cg_bi', kind: 'db', label: 'Group: Analytics BI', sublabel: 'Đọc lại (Replay) từ đầu!', x: 855, y: 355 },
  ],
  edges: [
    { from: 'order', to: 'relay', label: '1 ACID Tx → Outbox' },
    { from: 'relay', to: 'kafka', label: 'Publish Event (Key=orderId)' },
    { from: 'kafka', to: 'cg_mail', label: 'Fan-out #1 (Offset riêng)' },
    { from: 'kafka', to: 'cg_ship', label: 'Fan-out #2 (Offset riêng)' },
    { from: 'kafka', to: 'cg_bi', label: 'Fan-out #3 (Lưu log 7 ngày)' },
  ],
  steps: [
    {
      title: 'Vấn đề: Mỗi lần thêm 1 tính năng ăn theo đơn hàng lại phải sửa code Order Service!',
      shortTitle: 'Chặt chẽ quá',
      phase: 'problem',
      body: 'Khi đơn hàng được thanh toán, ban đầu `Order Service` chỉ gọi `Email`. Tháng sau sếp thêm `Kho vận`, tháng sau nữa thêm `Tích điểm`, `Chống gian lận`, `Thống kê BI`! Nếu `Order Service` phải tự gọi hết 5 nơi thì code phình to, ghép nối chặt chẽ (Tight Coupling) và cực dễ gãy!',
      visibleNodes: ['order', 'cg_mail', 'cg_ship', 'cg_bi'],
      highlight: ['order'],
      packets: [
        { from: 'order', to: 'cg_mail', type: 'request', label: 'Gọi Notification' },
        { from: 'order', to: 'cg_ship', type: 'request', label: 'Gọi Warehouse' },
        { from: 'order', to: 'cg_bi', type: 'error', label: 'Lại phải sửa Order để gọi BI!' },
      ],
      metrics: { 'Ghép nối': 'Tight Coupling (Order biết tất cả)', 'Thêm dịch vụ mới': 'Phải sửa & deploy lại Order' },
    },
    {
      title: 'Pub/Sub (Event-Driven): Order chỉ phát sự kiện `order.paid` — ai cần thì tự đăng ký nghe!',
      shortTitle: 'Pub/Sub 1→N',
      phase: 'solution',
      body: 'Trong **Publish / Subscribe**, `Order Service` không hề biết có bao nhiêu dịch vụ đang nghe mình! Nó chỉ phát đúng 1 sự kiện **`order.paid`** lên **Topic**. Mọi dịch vụ quan tâm (`Notification`, `Warehouse`, `Analytics BI`) tự đăng ký làm **Subscriber** — sau này muốn thêm dịch vụ `AI gợi ý` cũng KHÔNG cần sửa 1 dòng code nào ở `Order`!',
      visibleNodes: ['order', 'kafka', 'cg_mail', 'cg_ship', 'cg_bi'],
      highlight: ['kafka'],
      packets: [
        { from: 'order', to: 'kafka', type: 'event', label: 'Publish: order.paid' },
        { from: 'kafka', to: 'cg_mail', type: 'event', label: 'Nhận bản sao #1' },
        { from: 'kafka', to: 'cg_ship', type: 'event', label: 'Nhận bản sao #2' },
        { from: 'kafka', to: 'cg_bi', type: 'event', label: 'Nhận bản sao #3' },
      ],
      metrics: { 'Phát sóng': 'Fan-out 1 sự kiện → N dịch vụ', 'Tách rời': 'Loose Coupling 100%' },
    },
    {
      title: 'Bí mật sức mạnh của Kafka: Topic chia Partition, Consumer Group & Offset!',
      shortTitle: 'Partition',
      phase: 'solution',
      body: 'Khác với hàng đợi truyền thống xóa tin sau khi đọc, **Apache Kafka** lưu sự kiện như một **cuốn sổ nhật ký chỉ ghi nối đuôi (Append-only Log)** có thể giữ 7 ngày hoặc vĩnh viễn! Mỗi **Topic** chia thành nhiều **Partition (`P0, P1, P2`)** để nhiều máy trong cùng 1 **Consumer Group** đọc song song, còn các Consumer Group khác nhau giữ con trỏ **`Offset`** hoàn toàn độc lập — thậm chí dịch vụ BI mới tạo hôm nay có thể tua lại đọc từ `Offset = 0` (**Event Replay**)!',
      visibleNodes: ['kafka', 'cg_mail', 'cg_ship', 'cg_bi'],
      highlight: ['kafka', 'cg_bi'],
      packets: [
        { from: 'kafka', to: 'cg_mail', type: 'request', label: 'Offset = 1042' },
        { from: 'kafka', to: 'cg_bi', type: 'syn', label: 'Replay từ Offset = 0!' },
      ],
      metrics: { 'Thứ tự nghiêm ngặt': 'Trong từng Partition (theo Key)', 'Event Replay': 'Tua lại đọc sự kiện cũ dễ dàng' },
    },
    {
      title: 'Bẫy chết người Dual-Write: Lưu DB xong nhưng rớt mạng trước khi kịp bắn lên Kafka!',
      shortTitle: 'Lỗi Dual-Write',
      phase: 'problem',
      body: 'Nếu bạn viết 2 lệnh rời nhau: `1. INSERT INTO orders (DB)` rồi `2. kafka.publish("order.paid")`. Chuyện gì xảy ra nếu bước 1 đã commit thành công, nhưng tích tắc sau app crash hoặc Kafka lag ở bước 2? **Khách đã bị trừ tiền và có đơn trong DB, nhưng Kho vận mãi mãi không nhận được sự kiện giao hàng!**',
      visibleNodes: ['order', 'kafka'],
      highlight: ['order', 'kafka'],
      packets: [
        { from: 'order', to: 'kafka', type: 'lost', label: 'DB đã Commit, nhưng Event mất tích!' },
      ],
      metrics: { 'Rủi ro': 'Dữ liệu lệch vĩnh viễn giữa các service', 'Nguyên nhân': 'Không có ACID xuyên DB + Kafka' },
    },
    {
      title: 'Hóa giải Dual-Write bằng Transactional Outbox Pattern (kèm CDC Debezium)',
      shortTitle: 'Outbox Pattern',
      phase: 'solution',
      body: 'Trong **cùng 1 ACID Transaction của Database**, `Order Service` vừa `INSERT` vào bảng `orders`, vừa `INSERT` sự kiện vào bảng **`outbox`** (chắc chắn 100% hoặc cả 2 cùng lưu, hoặc cả 2 cùng hủy!). Sau đó một tiến trình **Outbox Relay** (hoặc **CDC Debezium** đọc nhật ký WAL của PostgreSQL) sẽ bền bỉ đẩy sự kiện từ `outbox` sang Kafka cho tới khi thành công!',
      visibleNodes: ['order', 'relay', 'kafka'],
      highlight: ['order', 'relay'],
      packets: [
        { from: 'order', to: 'relay', type: 'event', label: 'BEGIN; INSERT order + outbox; COMMIT;' },
        { from: 'relay', to: 'kafka', type: 'response', label: 'CDC đọc WAL → Publish Kafka an toàn!' },
      ],
      metrics: { 'Mất Event?': 'Không bao giờ (At-least-once)', 'Hiệu năng': 'CDC Debezium đọc WAL cực nhẹ' },
    },
    {
      title: 'Nâng cao: Event Sourcing — Khi dòng Sự kiện chính là "Nguồn chân lý" thay vì chỉ lưu trạng thái cuối!',
      shortTitle: 'Event Sourcing',
      phase: 'recap',
      body: 'Thay vì chỉ lưu 1 con số `balance = 500.000đ` (mất sạch lịch sử vì sao có số đó), **Event Sourcing** lưu toàn bộ chuỗi sự kiện bất biến: `[+1.000.000, -300.000, -200.000]` → số dư hiện tại chỉ là phép cộng dồn chuỗi sự kiện đó! Cực mạnh cho sổ cái ngân hàng, kiểm toán tài chính — nhưng đừng lạm dụng cho bảng CRUD đơn giản vì chi phí thiết kế khá cao.',
      visibleNodes: ['order', 'relay', 'kafka', 'cg_mail', 'cg_ship', 'cg_bi'],
      highlight: ['kafka'],
      packets: [
        { from: 'order', to: 'relay', type: 'event', label: 'Outbox Pattern' },
        { from: 'relay', to: 'kafka', type: 'event', label: 'Immutable Event Stream' },
        { from: 'kafka', to: 'cg_bi', type: 'response', label: 'Dựng lại mọi trạng thái bất kỳ lúc nào!' },
      ],
      metrics: { 'Lịch sử kiểm toán': 'Đầy đủ 100% (Audit Log)', 'Độ phức tạp': 'Cao (chỉ dùng nơi thực sự cần)' },
    },
  ],
  theory: {
    intro:
      '**Event-Driven Architecture (Kiến trúc hướng sự kiện)** là xương sống của các hệ thống quy mô lớn như Grab, Shopee, Uber hay Netflix. Thay vì để các dịch vụ "gọi điện ra lệnh" trực tiếp cho nhau, chúng phát ra những **Sự kiện (Events)** mô tả những gì đã xảy ra — giúp hệ thống vừa linh hoạt mở rộng, vừa chịu tải hàng triệu thông điệp mỗi giây.',
    beginnerAnalogy: {
      headline: 'Pub/Sub giống "Đài phát thanh có nhiều kênh (Topic)", còn Kafka giống "Băng ghi âm dài 7 ngày ai muốn tua lại nghe cũng được"!',
      story:
        '- **Message Queue truyền thống (RabbitMQ)** giống một hộp thư công việc: có 1 bức thư, anh nhân viên A nhặt lên đọc xong là vứt vào sọt rác — anh B không đọc lại được bức thư đó nữa.\n- **Pub/Sub Event Log (Apache Kafka)** giống như một **cuốn sổ biên bản công khai có đánh số trang (`Offset: 0, 1, 2, 3...`)**:\n  - Khi có đơn hàng mới, phòng Bán hàng chỉ việc ghi 1 dòng vào cuối sổ (**Topic `order.paid`**) rồi đi làm việc khác.\n  - Phòng Kế toán đang đọc đến dòng `1050`, phòng Giao vận đang đọc đến dòng `1048`, còn đội Phân tích dữ liệu mới thành lập hôm nay có thể mở ngay từ **dòng số `0`** để đọc lại toàn bộ lịch sử 7 ngày qua (**Replay**) mà không ảnh hưởng gì tới 2 phòng kia!\n- **Transactional Outbox** giống việc nhân viên bán hàng kẹp luôn tờ hóa đơn và phiếu báo giao hàng vào chung 1 lần bấm ghim (1 Transaction) — không bao giờ xảy ra chuyện thu tiền rồi mà quên không ghi vào sổ báo kho!',
      mapping: [
        { realLife: 'Cuốn sổ biên bản chia thành 3 quyển nhỏ ghi song song', techConcept: 'Topic & Partitions (P0, P1, P2)', meaning: 'Chia luồng sự kiện ra nhiều phân vùng để mở rộng tốc độ đọc/ghi theo chiều ngang.' },
        { realLife: 'Đánh dấu trang sách riêng của từng phòng ban', techConcept: 'Consumer Group & Offset', meaning: 'Mỗi nhóm dịch vụ tự lưu vị trí đã đọc độc lập, không giẫm chân nhau.' },
        { realLife: 'Bấm ghim chung hóa đơn + phiếu báo vào 1 bộ duy nhất', techConcept: 'Transactional Outbox Pattern', meaning: 'Ghi dữ liệu nghiệp vụ và sự kiện trong cùng 1 ACID DB Transaction để không bao giờ mất Event.' },
        { realLife: 'Sổ cái kế toán chỉ ghi thêm dòng thu/chi, cấm tẩy xóa số dư', techConcept: 'Event Sourcing', meaning: 'Lưu chuỗi sự kiện bất biến làm nguồn sự thật thay vì ghi đè trạng thái hiện tại.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh 3 nền tảng Messaging hàng đầu: RabbitMQ vs Apache Kafka vs Redis Streams',
        paragraphs: ['Chọn sai công cụ sẽ khiến bạn mất hàng tháng vật lộn vận hành — bảng sau giúp bạn chọn chính xác ngay từ đầu:'],
        table: {
          headers: ['Tiêu chí', 'RabbitMQ', 'Apache Kafka', 'Redis Streams'],
          rows: [
            ['Mô hình cốt lõi', 'Smart Broker / Dumb Consumer (định tuyến linh hoạt qua Exchange)', 'Dumb Broker / Smart Consumer (Append-only Distributed Log)', 'Nhật ký dòng nhẹ chạy ngay trong RAM trên cụm Redis có sẵn'],
            ['Xóa tin sau khi đọc?', 'Có — xóa ngay khi nhận `ACK`', '**Không** — giữ theo thời gian/dung lượng (VD: 7 ngày) để **Replay** thoải mái', 'Giữ theo giới hạn `MAXLEN` (tránh tràn RAM)'],
            ['Thông lượng (Throughput)', 'Cao (chục nghìn msg/s)', '**Siêu khủng** (hàng trăm nghìn → hàng triệu msg/s)', 'Rất cao (trăm nghìn msg/s, độ trễ < 1 ms)'],
            ['Định tuyến phức tạp', '**Rất mạnh** (Direct, Topic wildcard, Fanout, Delayed, Priority Queue)', 'Đơn giản (chỉ theo Topic & Partition Key)', 'Cơ bản (Stream + Consumer Group)'],
            ['Khi nào nên chọn?', 'Work Queue (gửi mail, tạo PDF), tác vụ cần routing phức tạp, retry/DLQ từng job', 'Event Streaming quy mô lớn, CDC, Log/Analytics, cần Replay & giữ thứ tự theo Key', 'Đã có sẵn Redis, muốn Pub/Sub bền vững nhẹ nhàng mà không muốn nuôi cụm Kafka nặng'],
          ],
        },
      },
      {
        heading: 'Cách Partition Key đảm bảo thứ tự nghiêm ngặt trong Apache Kafka',
        paragraphs: [
          'Kafka **KHÔNG** đảm bảo thứ tự toàn cục giữa các Partition khác nhau, nhưng đảm bảo **thứ tự tuyệt đối 100% bên trong CÙNG 1 Partition**. Do đó, nếu ta chọn `Key = orderId`, mọi sự kiện của đơn `#901` (`Created → Paid → Shipped`) luôn rơi vào cùng 1 Partition:',
        ],
        code: {
          language: 'text',
          caption: 'Hash(orderId) % numPartitions giữ trọn vẹn thứ tự vòng đời của từng đơn hàng',
          content: `Topic: "orders.events" (3 Partitions)
─────────────────────────────────────────────────────────────
Partition 0: [order#901:Created] → [order#901:Paid] → [order#901:Shipped]
Partition 1: [order#902:Created] → [order#905:Created] → [order#902:Paid]
Partition 2: [order#903:Created] → [order#903:Cancelled]
─────────────────────────────────────────────────────────────
Consumer Group "warehouse" (3 instances):
  - Worker A chỉ đọc Partition 0  → Luôn thấy Created trước Paid, Paid trước Shipped!
  - Worker B chỉ đọc Partition 1
  - Worker C chỉ đọc Partition 2
  (Lưu ý: Nếu thêm Worker D thứ 4 vào cùng Group khi chỉ có 3 Partition → Worker D sẽ ngồi chơi!)`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Số Consumer nhiều hơn số Partition trong cùng 1 Consumer Group',
        scenario: 'Topic `order.paid` chỉ được tạo với `3 Partitions`, nhưng khi Flash Sale đến, kỹ sư Auto-Scale cụm `Warehouse Consumer` lên thành `10 pods` để mong xử lý nhanh gấp 3!',
        impact: 'Vì quy tắc của Kafka là **1 Partition chỉ được giao cho tối đa 1 Consumer trong cùng 1 Group**, kết quả là chỉ có 3 pod làm việc còn **7 pod còn lại ngồi chơi 0% CPU**!',
        mitigation: 'Tính toán trước số Partition dư dả ngay khi thiết kế Topic (VD: 12 hoặc 24 Partitions) vì tăng Partition sau này sẽ làm đổi hàm băm `hash(key) % N` gây xáo trộn thứ tự các sự kiện đang bay.',
      },
      {
        title: 'Thay đổi cấu trúc Event (Schema Breaking Change) làm chết hàng loạt Subscriber',
        scenario: 'Team `Order` âm thầm đổi tên trường `total_price` (number) thành `amount` (string) trong JSON sự kiện `order.paid` rồi deploy.',
        impact: 'Cả 4 team `Notification`, `Warehouse`, `Accounting`, `BI` cùng sập Consumer đồng loạt vào lúc nửa đêm!',
        mitigation: 'Bắt buộc dùng **Schema Registry** (với Avro / Protobuf / JSON Schema) kiểm tra tính **tương thích ngược (Backward Compatibility)** ngay trong CI/CD: chỉ được phép thêm trường mới tùy chọn, tuyệt đối không xóa hoặc đổi kiểu trường cũ đột ngột!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thiết kế sự kiện (Event Payload): Sự kiện béo (Fat Event) vs Sự kiện gầy (Thin Event)',
        junior: 'Nhét luôn cả 50 trường dữ liệu mật (kể cả số điện thoại, thông tin thẻ) vào sự kiện hoặc chỉ gửi mỗi `orderId` khiến 5 Consumer cùng lúc gọi ngược về DDoS lại `Order Service`!',
        senior: 'Cân bằng theo ngữ cảnh: dùng **Event-Carried State Transfer** (mang đủ các trường nghiệp vụ không nhạy cảm mà Consumer hay cần để tránh gọi ngược) cho dữ liệu bất biến, hoặc **Thin Event** (chỉ ID) cho dữ liệu cực nhạy cảm/thay đổi liên tục kèm bảo vệ Cache/Rate Limit ở nguồn.',
      },
      {
        topic: 'Đẩy sự kiện sau khi cập nhật Database',
        junior: 'Viết `await db.save(order); await kafka.send(event);` — chạy ngon trên máy dev nhưng lên production cứ vài nghìn đơn lại mất 1 sự kiện không rõ lý do.',
        senior: 'Triển khai **Transactional Outbox Pattern** (ghi bảng `outbox` trong cùng DB transaction + Debezium CDC hoặc Polling Publisher) kết hợp **Consumer Idempotency** ở phía nhận để đảm bảo giao tin bền bỉ 100%.',
      },
    ],
    myths: [
      {
        myth: 'Apache Kafka luôn tốt hơn RabbitMQ trong mọi trường hợp.',
        truth:
          'Kafka rất mạnh về luồng sự kiện khối lượng cực lớn, lưu trữ log và Replay, nhưng lại **kém linh hoạt hơn RabbitMQ** trong các bài toán hàng đợi tác vụ có độ ưu tiên (Priority), hẹn giờ trễ từng job riêng lẻ (Delayed Message), hay xóa/retry chọn lọc từng tin nhắn hỏng mà không chặn cả Partition.',
      },
      {
        myth: 'Dùng Event-Driven Architecture nghĩa là không bao giờ cần gọi HTTP/gRPC đồng bộ nữa.',
        truth:
          'Những thao tác người dùng cần biết kết quả ngay lập tức (như đăng nhập, kiểm tra số dư, giữ chỗ vé máy bay) vẫn nên dùng **gọi đồng bộ (Sync)**. Event-Driven tỏa sáng nhất ở việc lan truyền thay đổi sang các hệ thống vệ tinh phía sau (Eventually Consistent).',
      },
    ],
    references: [
      { label: 'Apache Kafka — Introduction & Core Concepts (Topics, Partitions, Groups)', url: 'https://kafka.apache.org/documentation/#intro_concepts_and_terms' },
      { label: 'Microservices.io — Pattern: Transactional Outbox', url: 'https://microservices.io/patterns/data/transactional-outbox.html' },
      { label: 'Martin Fowler — Event Sourcing', url: 'https://martinfowler.com/eaaDev/EventSourcing.html' },
    ],
  },
  realWorld: [
    {
      app: 'Grab / Gojek / Vietcombank (Streaming & Fraud Detection)',
      tag: 'Apache Kafka & CDC Outbox',
      title: 'Phát hiện giao dịch gian lận trong dưới 200 ms nhờ luồng sự kiện Kafka',
      story:
        'Mỗi giây hàng chục nghìn sự kiện chuyến đi, vị trí tài xế và giao dịch thanh toán được bắn vào các Topic trên **Apache Kafka**. Nhờ mô hình Consumer Group độc lập, cùng một luồng sự kiện đó vừa được dịch vụ **Chống gian lận (Fraud Detection)** quét theo thời gian thực để khóa giao dịch bất thường trong vài trăm mili-giây, vừa được dịch vụ **Kho dữ liệu (Data Lake)** hút về phân tích doanh thu, vừa cập nhật bản đồ nhiệt (Heatmap) điều phối tài xế — hoàn toàn không làm chậm ứng dụng chính.',
      takeaway: 'Một dòng sự kiện chuẩn mực mở khóa cùng lúc cả vận hành thời gian thực, bảo mật lẫn trí tuệ nhân tạo.',
    },
  ],
  lab: {
    summary: 'Thực hành mô phỏng **Partition Routing theo Key**, **Consumer Group Offset độc lập** và **Transactional Outbox SQL** bằng Node.js/SQL.',
    tools: ['Node.js', 'Terminal'],
    steps: [
      {
        title: 'Kiểm chứng Partition Key giữ đúng thứ tự sự kiện theo từng đơn hàng',
        instruction: 'Chạy lệnh Node.js sau để thấy các sự kiện của cùng `orderId` luôn rơi vào cùng 1 Partition dù bắn xen kẽ nhau.',
        command: 'node -e "const ev=[[\'901\',\'Created\'],[\'902\',\'Created\'],[\'901\',\'Paid\'],[\'903\',\'Created\'],[\'901\',\'Shipped\']];const p=[[],[],[]];ev.forEach(([k,t])=>p[Number(k)%3].push(k+\':\'+t));console.log(p);"',
        expectedOutput: "[ [ '903:Created' ], [ '901:Created', '901:Paid', '901:Shipped' ], [ '902:Created' ] ]",
        tip: 'Quan sát Partition 1: vòng đời `901:Created → Paid → Shipped` luôn nằm đúng thứ tự liên tiếp!',
      },
      {
        title: 'Mô phỏng 2 Consumer Group có con trỏ Offset độc lập (Replay từ 0)',
        instruction: 'Chạy đoạn script ngắn mô phỏng log Kafka giữ nguyên tin nhắn cho phép Group mới (`Analytics`) đọc lại từ đầu trong khi `Email` đã đọc tới cuối.',
        command: 'node -e "const log=[\'e0\',\'e1\',\'e2\'];const offsets={email:2,analytics:0};console.log(\'Email tiep:\',log.slice(offsets.email));console.log(\'Analytics replay:\',log.slice(offsets.analytics));"',
        expectedOutput: "Email tiep: [ 'e2' ]\nAnalytics replay: [ 'e0', 'e1', 'e2' ]",
      },
    ],
    reflectionQuestions: [
      'Trong Transactional Outbox Pattern, nếu tiến trình Outbox Relay đẩy sự kiện lên Kafka thành công nhưng bị crash trước khi kịp đánh dấu `published = true` trong bảng `outbox`, chuyện gì xảy ra và ta xử lý thế nào?',
      'Vì sao trong Event Sourcing, khi một tài khoản ngân hàng đã có 10 triệu sự kiện giao dịch qua 5 năm, người ta không đọc lại từ sự kiện số 1 mỗi lần kiểm tra số dư mà phải dùng kỹ thuật **Snapshot**?',
    ],
  },
  quiz: [
    {
      id: 'm8-03-q1',
      kind: 'single',
      prompt: 'Điểm khác biệt cốt lõi nhất giữa **Apache Kafka** và hàng đợi truyền thống như **RabbitMQ** trong cách lưu trữ tin nhắn là gì?',
      options: [
        'Kafka chỉ chạy trên Windows',
        'Kafka lưu tin nhắn thành cuốn nhật ký chỉ ghi nối đuôi (Append-only Log) theo thời gian lưu trữ, không xóa ngay sau khi 1 Consumer đọc, cho phép nhiều Group đọc độc lập và Replay lại từ quá khứ',
        'RabbitMQ không hỗ trợ TCP',
        'Kafka không cần ổ đĩa cứng',
      ],
      correctIndex: 1,
      explanation: 'Mô hình Distributed Commit Log + Offset độc lập theo Consumer Group là điểm làm nên sức mạnh Event Streaming và khả năng Replay của Kafka.',
    },
    {
      id: 'm8-03-q2',
      kind: 'single',
      prompt: 'Để đảm bảo các sự kiện `Created → Paid → Cancelled` của **cùng một đơn hàng** luôn được xử lý đúng thứ tự trong Kafka, bạn phải cấu hình gì khi Publish?',
      options: [
        'Không truyền Key để Kafka chia ngẫu nhiên (Round-Robin)',
        'Đặt `Partition Key = orderId` để mọi sự kiện của cùng đơn hàng đó luôn rơi vào CÙNG 1 Partition',
        'Tắt toàn bộ Consumer Group',
        'Giảm kích thước JSON xuống dưới 10 byte',
      ],
      correctIndex: 1,
      explanation: 'Kafka chỉ đảm bảo thứ tự nghiêm ngặt trong phạm vi 1 Partition; dùng `orderId` làm Partition Key đảm bảo toàn bộ vòng đời đơn hàng đi qua đúng 1 đường ray.',
    },
    {
      id: 'm8-03-q3',
      kind: 'incident',
      context: 'Một hệ thống chạy `await db.orders.create(order)` xong rồi mới gọi `await kafka.publish("order.paid", order)`. Thỉnh thoảng vào giờ cao điểm khi Kafka chập chờn 2 giây, khách hàng đã thanh toán thành công (có đơn trong DB) nhưng bộ phận Kho vận KHÔNG BAO GIỜ nhận được sự kiện để giao hàng!',
      prompt: 'Đây là lỗi kinh điển gì và mẫu thiết kế nào giải quyết triệt để nhất?',
      options: [
        'Cache Stampede → Thêm Random Jitter',
        'Dual-Write Problem → Dùng **Transactional Outbox Pattern** (ghi đơn hàng & bản ghi sự kiện vào bảng `outbox` trong cùng 1 ACID Transaction DB, rồi Relay/CDC đẩy sang Kafka)',
        'Poison Pill → Tăng số Partition lên 100',
        'IP Spoofing → Thêm header X-Forwarded-For',
      ],
      correctIndex: 1,
      explanation: 'Không có giao dịch nguyên tử chung giữa PostgreSQL và Kafka. Transactional Outbox tận dụng ACID cục bộ của chính DB để đảm bảo không bao giờ mất sự kiện.',
    },
    {
      id: 'm8-03-q4',
      kind: 'single',
      prompt: 'Một Topic trên Kafka có **4 Partitions**. Nếu bạn triển khai **6 Consumer** nằm trong **CÙNG 1 Consumer Group** để đọc Topic này, điều gì sẽ xảy ra?',
      options: [
        'Cả 6 Consumer đều chia nhau đọc song song nhanh gấp rưỡi',
        'Chỉ có tối đa 4 Consumer được gán mỗi máy 1 Partition, còn 2 Consumer thừa sẽ ở trạng thái nhàn rỗi (idle, chờ dự phòng nếu 1 máy kia chết)',
        'Kafka lập tức báo lỗi crash cụm',
        'Mỗi tin nhắn bị xử lý lặp 6 lần',
      ],
      correctIndex: 1,
      explanation: 'Trong cùng 1 Consumer Group, mỗi Partition chỉ thuộc về tối đa 1 Consumer tại một thời điểm để giữ thứ tự; số Partition chính là giới hạn song song tối đa của 1 Group.',
    },
    {
      id: 'm8-03-q5',
      kind: 'single',
      prompt: 'Ý tưởng cốt lõi của **Event Sourcing** là gì?',
      options: [
        'Chỉ lưu lại trạng thái cuối cùng của bản ghi và xóa sạch lịch sử cũ',
        'Lưu toàn bộ chuỗi các sự kiện bất biến (Immutable Events) làm nguồn chân lý duy nhất; trạng thái hiện tại được tính ra bằng cách cộng dồn (fold/replay) chuỗi sự kiện đó',
        'Dùng CDN thay cho Database',
        'Chỉ gửi sự kiện qua email SMTP',
      ],
      correctIndex: 1,
      explanation: 'Event Sourcing lưu lịch sử biến đổi hoàn chỉnh (như sổ cái kế toán), cực hữu ích cho kiểm toán, du hành thời gian trạng thái và xây dựng nhiều mô hình đọc (CQRS).',
    },
  ],
  interview: [
    {
      question: 'Trong Transactional Outbox Pattern, so sánh 2 cách đẩy tin từ bảng `outbox` sang Kafka: **Polling Publisher** (cron/worker query `SELECT ...`) vs **Transaction Log Tailing / CDC (Debezium)**.',
      answer:
        '**Polling Publisher** dễ cài đặt nhất (không cần thêm hạ tầng mới), nhưng tạo thêm tải đọc định kỳ lên DB chính và độ trễ bằng chu kỳ poll (VD: 500 ms–2s). **CDC (Debezium)** đọc trực tiếp nhật ký giao dịch nội bộ của DB (WAL ở PostgreSQL / Binlog ở MySQL): độ trễ cực thấp (chỉ vài chục ms), gần như **0% tải query SQL phụ lên DB**, nhưng tăng độ phức tạp vận hành cụm Kafka Connect/Debezium.',
    },
    {
      question: 'Nếu 1 tin nhắn bị lỗi định dạng trong Kafka Partition, tại sao không nên đơn thuần dừng Consumer thử lại mãi mãi tại vị trí Offset đó?',
      answer:
        'Vì trong Kafka, các tin nhắn trong cùng 1 Partition nằm nối tiếp nhau theo Offset: dừng kẹt ở Offset `#105` sẽ gây **Head-of-Line Blocking** làm kẹt toàn bộ hàng triệu sự kiện hợp lệ phía sau (`#106, #107...`) của Partition đó! Cách xử lý chuẩn là chuyển tin nhắn hỏng sang **Retry Topic** (có độ trễ) hoặc **Dead-Letter Topic (DLT)** rồi commit tăng Offset để luồng chính tiếp tục chạy.',
    },
  ],
  deliverable: {
    title: 'Thiết kế sơ đồ bảng `outbox_events` và cấu hình Topic Kafka cho hệ thống Thương mại điện tử',
    brief: `Khi khách hàng thanh toán thành công trên \`Order Service\` (PostgreSQL), cần phát sự kiện \`order.paid\` tới 3 hệ thống độc lập: \`Warehouse\`, \`Notification\` và \`Analytics\`.
Hãy thiết kế:
1) Câu lệnh SQL tạo bảng \`outbox_events\` và đoạn pseudo-code ACID Transaction ghi đơn + sự kiện
2) Cấu hình Topic Kafka (tên Topic, Partition Key, số lượng Partition gợi ý và 3 tên Consumer Group)
3) Giải thích cách đảm bảo không xử lý trùng ở phía \`Warehouse\`.`,
    rubric: [
      '35% Bảng `outbox_events` có đủ `id` (UUID), `aggregate_id`, `event_type`, `payload` (JSONB), `created_at` và nằm chung 1 `BEGIN ... COMMIT` với bảng `orders`',
      '35% Đặt đúng `Partition Key = order_id`, số Partition phù hợp (VD: 12) và tách đúng 3 Consumer Group độc lập (`cg-warehouse`, `cg-notification`, `cg-analytics`)',
      '30% Nêu rõ cơ chế Idempotent Consumer ở `Warehouse` bằng bảng `processed_events(event_id UNIQUE)` vì Outbox Relay là At-least-once',
    ],
    sampleSolution: `\`\`\`sql
CREATE TABLE outbox_events (
  id           UUID PRIMARY KEY,
  aggregate_id VARCHAR(64) NOT NULL,  -- dùng làm Kafka Partition Key (order_id)
  event_type   VARCHAR(64) NOT NULL,  -- 'order.paid'
  payload      JSONB NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

BEGIN;
  UPDATE orders SET status = 'PAID' WHERE id = 'ord_901';
  INSERT INTO outbox_events (id, aggregate_id, event_type, payload)
  VALUES ('ev_7f2a...', 'ord_901', 'order.paid', '{"orderId":"ord_901","total":500000}');
COMMIT;
\`\`\`
- **Cấu hình Kafka:** Topic \`orders.events\` (12 Partitions, Retention 7 ngày), Partition Key = \`aggregate_id\` (\`ord_901\`). Ba Consumer Group riêng biệt: \`cg-warehouse\`, \`cg-notification\`, \`cg-analytics\` để mỗi dịch vụ nhận đủ 1 bản sao với Offset độc lập.\n- **Chống xử lý trùng:** Outbox Relay/Debezium đảm bảo At-least-once nên \`Warehouse\` kiểm tra \`event_id\` (\`ev_7f2a...\`) trong bảng \`processed_events(event_id UNIQUE)\` trong cùng transaction tạo phiếu xuất kho — nếu trùng thì bỏ qua an toàn!`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao bảng `outbox_events` cần có chiến lược dọn dẹp (Cleanup/Retention) nếu bạn dùng Debezium CDC hoặc Polling Publisher?',
      expectedPoints: 'Nếu cứ ghi hàng triệu sự kiện mỗi ngày vào bảng `outbox_events` mà không xóa, bảng sẽ phình to hàng chục GB, làm chậm index và gây phình bảng (table bloat) trên PostgreSQL. Với Polling Publisher, xóa/đánh dấu và dọn theo partition ngày; với Debezium CDC, thậm chí có thể `INSERT` rồi `DELETE` ngay trong cùng transaction (vì WAL vẫn ghi nhận thao tác INSERT để Debezium bắt lấy mà bảng luôn trống rỗng 0 dòng!).',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Chỉ số quan trọng nhất bạn cần đặt cảnh báo (Alert) để theo dõi sức khỏe của một Consumer Group trên Apache Kafka là gì?',
      expectedPoints: '**Consumer Lag** (độ trễ = `Latest Offset của Partition` − `Current Committed Offset của Consumer Group`). Nếu Consumer Lag tăng dần liên tục không giảm nghĩa là Consumer xử lý không kịp tốc độ sản xuất — cần kiểm tra lỗi xử lý chậm hoặc tăng thêm Consumer (trong giới hạn số Partition).',
    },
  ],
};

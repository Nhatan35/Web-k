import type { Lesson } from '../../types';

export const m8_03_pubsub: Lesson = {
  slug: 'm8-03-pubsub',
  module: 8,
  order: 3,
  code: '8.3',
  title: 'Pub/Sub & Event-Driven Architecture',
  subtitle: 'Một sự kiện phát ra, hàng chục dịch vụ tự do lắng nghe: làm chủ Topic, Partition Key, Offset và Consumer Group của Apache Kafka; so sánh RabbitMQ vs Kafka vs Redis Streams; hóa giải Dual-Write bằng Transactional Outbox + CDC Debezium và hiểu tư duy Event Sourcing.',
  minutes: 25,
  level: 'advanced',
  simulator: 'queue-dlq',
  practicalGoal: {
    goal: 'Thiết kế được kiến trúc hướng sự kiện (Event-Driven Architecture) sử dụng Pub/Sub (Apache Kafka / Redis Streams / RabbitMQ Fanout) đảm bảo tách rời 100% giữa các dịch vụ, giữ đúng thứ tự sự kiện theo khóa, không bao giờ mất Event nhờ Transactional Outbox và dễ dàng Replay dữ liệu khi mở thêm dịch vụ mới.',
    applications: [
      {
        situation: 'Mỗi lần công ty thêm tính năng mới sau khi khách thanh toán (tích điểm, xuất kho, chống gian lận, thống kê BI), team lại phải mở code `Order Service` ra sửa và deploy lại đầy rủi ro',
        howYouUseIt: 'Chuyển sang mô hình **Pub/Sub**: `Order Service` chỉ phát đúng 1 sự kiện `order.paid` lên Topic — mọi dịch vụ mới cứ tự đăng ký làm Consumer Group riêng mà không chạm 1 dòng code nào vào `Order Service`.',
      },
      {
        situation: 'Đội Data/BI mới thành lập cần dựng lại toàn bộ dữ liệu đơn hàng 7 ngày qua để huấn luyện mô hình AI gợi ý sản phẩm',
        howYouUseIt: 'Tận dụng **Append-only Event Log & Offset độc lập** của Apache Kafka để tạo một Consumer Group mới đọc lại (Event Replay) từ `Offset = 0` mà không ảnh hưởng gì tới Kho vận hay Email.',
      },
      {
        situation: 'Hệ thống thỉnh thoảng bị lệch dữ liệu: khách đã trừ tiền có đơn trong PostgreSQL nhưng Kho vận vĩnh viễn không nhận được sự kiện giao hàng do Kafka chập chờn',
        howYouUseIt: 'Áp dụng **Transactional Outbox Pattern** (ghi đơn hàng + bản ghi bảng `outbox_events` trong cùng 1 ACID Transaction) kết hợp **Debezium CDC** đọc WAL đẩy bền bỉ sang Kafka.',
      },
    ],
    usedBy: ['Backend Developer', 'Data Engineer', 'System Architect', 'DevOps / SRE'],
  },
  outcomes: [
    'Phân biệt sắc nét giữa **Command** (ra lệnh 1–1), **Point-to-Point Queue** và **Pub/Sub Event** (phát sóng sự kiện 1–N trong Event-Driven Architecture)',
    'Làm chủ 4 khái niệm trụ cột của Apache Kafka: **Topic, Partition Key, Offset và Consumer Group** giúp xử lý hàng triệu sự kiện/giây, giữ thứ tự tuyệt đối theo từng đơn hàng và tua lại (Replay) bất cứ lúc nào',
    'So sánh đúng kỹ thuật khi nào nên chọn **RabbitMQ**, **Apache Kafka** hay **Redis Streams**, tránh dùng sai công cụ gây tốn kém vận hành',
    'Triển khai chuẩn **Transactional Outbox Pattern (Polling vs CDC Debezium)** để xóa sổ lỗi **Dual-Write**, xử lý Poison Pill bằng Dead-Letter Topic và hiểu đúng lúc nên dùng **Event Sourcing**',
  ],
  nodes: [
    { id: 'order', kind: 'server', label: 'Order Service', sublabel: 'DB + Bảng Outbox', x: 120, y: 225 },
    { id: 'relay', kind: 'docker', label: 'Outbox Relay / CDC', sublabel: 'Debezium đọc WAL', x: 340, y: 225 },
    { id: 'kafka', kind: 'queue', label: 'Event Broker (Kafka)', sublabel: 'Topic: order.paid (P0, P1, P2)', x: 580, y: 225 },
    { id: 'cg_mail', kind: 'server', label: 'Group: Notification', sublabel: 'Gửi Email + Push', x: 855, y: 100 },
    { id: 'cg_ship', kind: 'server', label: 'Group: Warehouse', sublabel: 'Đóng gói & Xuất kho', x: 855, y: 230 },
    { id: 'cg_bi', kind: 'db', label: 'Group: Analytics BI', sublabel: 'Đọc lại (Replay) từ đầu!', x: 855, y: 360 },
    { id: 'dlt', kind: 'db', label: 'Dead-Letter Topic', sublabel: 'Cách ly Event hỏng', x: 580, y: 370 },
  ],
  edges: [
    { from: 'order', to: 'relay', label: '1 ACID Tx → Outbox' },
    { from: 'relay', to: 'kafka', label: 'Publish (Key=orderId)' },
    { from: 'kafka', to: 'cg_mail', label: 'Fan-out #1 (Offset riêng)' },
    { from: 'kafka', to: 'cg_ship', label: 'Fan-out #2 (Offset riêng)' },
    { from: 'kafka', to: 'cg_bi', label: 'Fan-out #3 (Retention 7d)' },
    { from: 'kafka', to: 'dlt', label: 'Event lỗi → DLT', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Mỗi lần thêm 1 tính năng ăn theo đơn hàng lại phải sửa code Order Service!',
      shortTitle: 'Chặt chẽ quá',
      phase: 'problem',
      body: 'Khi khách thanh toán xong, ban đầu `Order Service` chỉ gọi HTTP sang `Notification`. Tháng sau sếp thêm `Kho vận`, tháng sau nữa thêm `Tích điểm`, `Chống gian lận`, `Thống kê BI`! `Order Service` phải tự biết địa chỉ và tự gọi cả 5 nơi: code phình to, ghép nối chặt chẽ (**Tight Coupling**) và chỉ cần 1 bên đổi API là kéo hỏng cả luồng bán hàng!',
      callouts: [
        {
          kind: 'myth',
          title: 'Dấu hiệu nhận biết Tight Coupling',
          text: 'Nếu muốn thêm 1 tính năng phụ (như gửi thông báo tích điểm hay thống kê doanh thu) mà bạn phải mở sửa code và deploy lại dịch vụ lõi `Order Service`, kiến trúc đang bị ghép nối quá chặt!',
        },
      ],
      visibleNodes: ['order', 'cg_mail', 'cg_ship', 'cg_bi'],
      highlight: ['order'],
      packets: [
        { from: 'order', to: 'cg_mail', type: 'request', label: 'Gọi Notification' },
        { from: 'order', to: 'cg_ship', type: 'request', label: 'Gọi Warehouse' },
        { from: 'order', to: 'cg_bi', type: 'error', label: 'Lại phải sửa Order để gọi BI!' },
      ],
      metrics: { 'Ghép nối': 'Tight Coupling (Order biết mọi nơi)', 'Chi phí mở rộng': 'Mỗi tính năng mới = Sửa Order' },
    },
    {
      title: 'Giải pháp Pub/Sub (1 → N): Order chỉ phát sự kiện — ai cần thì tự đăng ký nghe!',
      shortTitle: 'Pub/Sub 1→N',
      phase: 'setup',
      body: 'Trong mô hình **Publish / Subscribe (Pub/Sub)**, `Order Service` không cần biết (và không quan tâm!) ai đang lắng nghe mình. Khi đơn xong, nó chỉ phát đúng 1 **Event** mang tên quá khứ **`order.paid`** lên **Topic**. Mọi dịch vụ quan tâm (`Notification`, `Warehouse`, `Analytics BI`) tự đăng ký nhận bản sao độc lập (**Fan-out**) — thêm 10 dịch vụ mới cũng **0 dòng code sửa ở Order**!',
      callouts: [
        {
          kind: 'key',
          title: 'Khác biệt Command vs Event',
          text: '**Command** mang tính ra lệnh 1–1 (thì hiện tại: `SendEmail`, `ReserveStock` — người gửi biết đích). **Event** chỉ thông báo sự thật đã xảy ra 1–N (thì quá khứ: `order.paid` — người gửi không biết người nghe).',
        },
      ],
      visibleNodes: ['order', 'kafka', 'cg_mail', 'cg_ship', 'cg_bi'],
      highlight: ['kafka'],
      packets: [
        { from: 'order', to: 'kafka', type: 'event', label: 'Publish: order.paid' },
        { from: 'kafka', to: 'cg_mail', type: 'event', label: 'Bản sao #1 → Notification' },
        { from: 'kafka', to: 'cg_ship', type: 'event', label: 'Bản sao #2 → Warehouse' },
        { from: 'kafka', to: 'cg_bi', type: 'event', label: 'Bản sao #3 → Analytics BI' },
      ],
      metrics: { 'Mô hình phát sóng': 'Fan-out 1 Event → N Subscribers', 'Độ tách rời': 'Loose Coupling 100%' },
    },
    {
      title: 'Khác biệt cốt lõi của Apache Kafka: Cuốn sổ Nhật ký chỉ ghi nối đuôi (Append-only Log)',
      shortTitle: 'Append-only',
      phase: 'solution',
      body: 'Hàng đợi truyền thống như RabbitMQ **xóa ngay tin nhắn** khi Worker gửi `ACK`. Ngược lại, **Apache Kafka** lưu mọi sự kiện tuần tự xuống đĩa như một cuốn sổ nhật ký chỉ ghi nối đuôi (**Append-only Commit Log**), giữ nguyên dữ liệu trong thời gian cấu hình (VD: 7 ngày, 30 ngày hoặc vĩnh viễn) nên đọc xong **KHÔNG mất tin**!',
      visibleNodes: ['kafka', 'cg_mail', 'cg_ship'],
      highlight: ['kafka'],
      packets: [
        { from: 'kafka', to: 'cg_mail', type: 'event', label: 'Đọc [0, 1, 2...] (Log vẫn còn nguyên!)' },
        { from: 'kafka', to: 'cg_ship', type: 'event', label: 'Đọc [0, 1, 2...] độc lập hoàn toàn' },
      ],
      metrics: { 'Cấu trúc lưu trữ': 'Sequential Append-only Log trên đĩa', 'Thông lượng': 'Hàng triệu sự kiện / giây' },
    },
    {
      title: 'Chia làn bằng Partition & giữ trọn thứ tự từng đơn hàng bằng Partition Key!',
      shortTitle: 'Partition Key',
      phase: 'solution',
      body: 'Để tăng tốc xử lý song song, một **Topic** được chia thành nhiều **Partition (`P0, P1, P2`)** chạy trên nhiều máy chủ. Kafka chỉ đảm bảo thứ tự nghiêm ngặt bên trong **CÙNG 1 Partition**. Vì thế khi bắn sự kiện, ta truyền **`Partition Key = orderId`**: hàm băm `hash(orderId) % 3` đảm bảo mọi sự kiện của đơn `#901` (`Created → Paid → Shipped`) luôn xếp thẳng hàng trong đúng 1 Partition!',
      callouts: [
        {
          kind: 'good',
          title: 'Quy tắc vàng về số Consumer trong 1 Group',
          text: 'Trong cùng 1 Consumer Group, mỗi Partition chỉ được giao cho **tối đa 1 Consumer** để bảo toàn thứ tự. Nếu Topic chỉ có `3 Partitions` mà bạn scale lên `6 pods`, 3 pod dư sẽ ngồi chơi 0% CPU!',
        },
      ],
      visibleNodes: ['order', 'kafka', 'cg_ship'],
      highlight: ['kafka', 'cg_ship'],
      packets: [
        { from: 'order', to: 'kafka', type: 'event', label: 'Key=ord_901 → luôn vào Partition 1' },
        { from: 'kafka', to: 'cg_ship', type: 'request', label: 'P1: Created → Paid → Shipped đúng thứ tự!' },
      ],
      metrics: { 'Thứ tự đảm bảo': '100% trong cùng 1 Partition', 'Giới hạn song song': 'Tối đa = Số lượng Partition' },
    },
    {
      title: 'Consumer Group & Con trỏ Offset độc lập: Phép màu Event Replay!',
      shortTitle: 'Offset Replay',
      phase: 'solution',
      body: 'Mỗi nhóm dịch vụ (**Consumer Group**) tự giữ riêng một con trỏ đánh số dòng gọi là **`Offset`**. Nhờ vậy, `Notification` đang đọc tới `Offset = 1042`, `Warehouse` chậm hơn chút ở `1039` không ảnh hưởng nhau. Đặc biệt: nếu đội `Analytics BI` mới viết xong hôm nay (hoặc vừa sửa xong 1 bug tính doanh thu), họ chỉ việc đặt con trỏ về **`Offset = 0`** để đọc lại (**Replay**) toàn bộ lịch sử 7 ngày qua!',
      visibleNodes: ['kafka', 'cg_mail', 'cg_ship', 'cg_bi'],
      highlight: ['cg_bi', 'kafka'],
      packets: [
        { from: 'kafka', to: 'cg_mail', type: 'request', label: 'Group Notification: Offset = 1042' },
        { from: 'kafka', to: 'cg_ship', type: 'request', label: 'Group Warehouse: Offset = 1039' },
        { from: 'kafka', to: 'cg_bi', type: 'syn', label: 'Group BI: Tua lại Replay từ Offset = 0!' },
      ],
      metrics: { 'Độc lập tốc độ': 'Group chậm không kéo chậm Group nhanh', 'Tính năng đỉnh': 'Event Replay & Time Travel' },
    },
    {
      title: 'Bẫy chết người Dual-Write: Lưu DB xong nhưng rớt mạng trước khi kịp bắn lên Kafka!',
      shortTitle: 'Dual-Write',
      phase: 'problem',
      body: 'Một lỗi kiến trúc mà 80% lập trình viên mắc phải: viết 2 lệnh rời nhau `1. await db.save(order)` rồi `2. await kafka.publish("order.paid")`. Chuyện gì xảy ra nếu bước 1 đã commit DB thành công, nhưng 2 ms sau server sập nguồn hoặc Kafka mất kết nối ở bước 2? **Khách đã trả tiền và có đơn trong DB, nhưng Kho vận mãi mãi không nhận được Event để giao hàng!**',
      visibleNodes: ['order', 'kafka'],
      highlight: ['order', 'kafka'],
      packets: [
        { from: 'order', to: 'kafka', type: 'lost', label: 'DB đã COMMIT nhưng Event mất tích!' },
      ],
      metrics: { 'Hậu quả': 'Lệch dữ liệu vĩnh viễn giữa 2 hệ thống', 'Nguyên nhân': 'Không có ACID xuyên PostgreSQL + Kafka' },
    },
    {
      title: 'Hóa giải Dual-Write bằng Transactional Outbox Pattern + CDC Debezium!',
      shortTitle: 'Outbox + CDC',
      phase: 'solution',
      body: 'Bí quyết chuẩn Senior: trong **CÙNG 1 ACID Transaction của PostgreSQL**, `Order Service` vừa `INSERT` bảng `orders`, vừa `INSERT` sự kiện vào bảng **`outbox_events`** (chắc chắn 100% hoặc cả 2 cùng lưu, hoặc cả 2 cùng rollback!). Sau đó một tiến trình **Outbox Relay** (hoặc **Debezium CDC** đọc trực tiếp nhật ký WAL của PostgreSQL) sẽ bền bỉ đẩy sự kiện từ `outbox` sang Kafka không bao giờ thất lạc!',
      callouts: [
        {
          kind: 'changed',
          title: 'Lưu ý sống còn khi dùng Outbox',
          text: 'Outbox Relay / Debezium đảm bảo **At-least-once** (có thể bắn trùng 1 Event nếu crash trước lúc commit vị trí đọc WAL) → mọi Consumer phía sau vẫn BẮT BUỘC phải **Idempotent** theo `event_id`!',
        },
      ],
      visibleNodes: ['order', 'relay', 'kafka'],
      highlight: ['order', 'relay'],
      packets: [
        { from: 'order', to: 'relay', type: 'event', label: 'BEGIN; INSERT order + outbox; COMMIT;' },
        { from: 'relay', to: 'kafka', type: 'response', label: 'Debezium đọc WAL → Publish Kafka 100% bền bỉ!' },
      ],
      metrics: { 'Mất Event?': 'Không bao giờ (Guaranteed Delivery)', 'Tải DB phụ': 'Gần 0% khi dùng Debezium CDC' },
    },
    {
      title: 'Xử lý Event hỏng trên Kafka: Dead-Letter Topic (DLT) & Schema Registry',
      shortTitle: 'DLT & Schema',
      phase: 'solution',
      body: 'Khác RabbitMQ có thể đẩy riêng 1 job lỗi sang một bên, các sự kiện trong cùng 1 Kafka Partition xếp nối đuôi theo `Offset`. Nếu `Offset #105` bị lỗi JSON mà Consumer cứ đứng thử lại mãi mãi, toàn bộ 1 triệu sự kiện hợp lệ phía sau (`#106, #107...`) sẽ bị tắc cứng (**Head-of-Line Blocking**)! Ta khắc phục bằng **Schema Registry** chặn sửa schema sai ngay từ CI/CD, và đẩy event lỗi sang **Dead-Letter Topic (DLT)** rồi tăng Offset để luồng chính chạy tiếp!',
      visibleNodes: ['kafka', 'cg_ship', 'dlt'],
      highlight: ['dlt', 'kafka'],
      packets: [
        { from: 'kafka', to: 'cg_ship', type: 'error', label: 'Offset #105 lỗi parse → Không được đứng kẹt!' },
        { from: 'kafka', to: 'dlt', type: 'event', label: 'Đẩy #105 sang DLT → Commit Offset chạy tiếp #106!' },
      ],
      metrics: { 'Chống tắc Partition': 'Retry Topic + Dead-Letter Topic', 'Chống vỡ định dạng': 'Schema Registry (Avro/Protobuf)' },
    },
    {
      title: 'Nâng cao: Event Sourcing — Khi dòng Sự kiện trở thành "Nguồn chân lý duy nhất"!',
      shortTitle: 'Event Sourcing',
      phase: 'recap',
      body: 'Thay vì chỉ lưu đè con số cuối `balance = 500.000đ` (mất sạch lịch sử biến đổi), **Event Sourcing** lưu toàn bộ chuỗi sự kiện bất biến: `[+1.000.000, -300.000, -200.000]` → số dư hiện tại được tính bằng phép cộng dồn chuỗi sự kiện đó (kèm **Snapshot** định kỳ cho nhanh)! Tuyệt vời cho sổ cái ngân hàng và kiểm toán, nhưng chỉ dùng nơi thực sự cần vì độ phức tạp cao.',
      visibleNodes: ['order', 'relay', 'kafka', 'cg_mail', 'cg_ship', 'cg_bi', 'dlt'],
      highlight: ['kafka', 'relay'],
      packets: [
        { from: 'order', to: 'relay', type: 'event', label: 'Transactional Outbox' },
        { from: 'relay', to: 'kafka', type: 'event', label: 'Immutable Event Stream' },
        { from: 'kafka', to: 'cg_bi', type: 'response', label: 'Dựng lại mọi trạng thái & Audit 100%!' },
      ],
      metrics: { 'Audit Trail': 'Đầy đủ 100% không thể tẩy xóa', 'Khuyến nghị': 'Dùng cho Sổ cái / Tài chính lõi' },
    },
  ],
  theory: {
    intro:
      '**Event-Driven Architecture (Kiến trúc hướng sự kiện)** là nền tảng giúp những hệ thống quy mô lớn như Grab, Shopee, Uber, LinkedIn hay Netflix xử lý hàng triệu sự kiện mỗi giây mà hàng chục team phát triển vẫn hoạt động độc lập không giẫm chân lên nhau. Để làm chủ kiến trúc này, bạn cần hiểu sâu cả 3 lớp: mô hình **Pub/Sub & Kafka Log**, cách chọn công cụ đúng bài toán, và mẫu thiết kế **Transactional Outbox** chống mất sự kiện.',
    beginnerAnalogy: {
      headline: 'Pub/Sub giống "Đài phát thanh nhiều kênh", còn Apache Kafka giống "Cuốn sổ biên bản công khai lưu 7 ngày có đánh số dòng ai muốn tua lại đọc cũng được"!',
      story:
        '- **Message Queue truyền thống (RabbitMQ)** giống chiếc hộp giao việc: có 1 tờ lệnh, nhân viên A nhặt lên làm xong là xé bỏ — nhân viên B không bao giờ đọc được tờ lệnh đó nữa.\n- **Event Streaming Log (Apache Kafka)** giống một **cuốn sổ biên bản công khai đánh số dòng liên tiếp (`Offset: 0, 1, 2, 3...`)**:\n  - Khi khách thanh toán xong, phòng Bán hàng (`Order`) chỉ ghi 1 dòng vào cuối sổ (**Topic `order.paid`**) rồi quay đi làm việc khác — chẳng cần quan tâm ai sẽ đọc!\n  - Phòng Gửi mail đang kẹp thẻ đánh dấu sách (`Offset`) ở dòng `1050`, phòng Kho vận đang đọc tới dòng `1048`. Hôm nay công ty mới mở thêm phòng Thống kê BI: họ chỉ cần lật lại **dòng số `0`** đọc hết lịch sử 7 ngày qua (**Event Replay**) mà không hề quấy rầy 2 phòng kia!\n- Để ghi cho nhanh khi đông khách, cuốn sổ được tách thành 3 quyển mỏng ghi song song (**Partitions `P0, P1, P2`**), với quy ước mọi dòng của cùng 1 mã đơn hàng `#901` (`Partition Key`) phải ghi chung vào 1 quyển để luôn đúng thứ tự thời gian.\n- Còn **Transactional Outbox** giống việc nhân viên bán hàng dùng kẹp bấm ghim kẹp chặt hóa đơn thu tiền và tờ phiếu báo kho trong cùng 1 lần bấm (`1 ACID Transaction`) — không bao giờ có chuyện đã thu tiền mà quên ghi báo kho!',
      mapping: [
        { realLife: 'Cuốn sổ biên bản chia thành 3 quyển nhỏ ghi song song', techConcept: 'Topic & Partitions (P0, P1, P2)', meaning: 'Tách luồng sự kiện ra nhiều phân vùng để tăng song song tốc độ đọc/ghi theo chiều ngang.' },
        { realLife: 'Quy ước mọi sự kiện của đơn #901 phải ghi vào cùng 1 quyển', techConcept: 'Partition Key (`hash(orderId) % N`)', meaning: 'Đảm bảo thứ tự tuyệt đối 100% cho toàn bộ vòng đời của từng đối tượng.' },
        { realLife: 'Thẻ đánh dấu trang sách riêng của từng phòng ban', techConcept: 'Consumer Group & Offset', meaning: 'Mỗi dịch vụ tự giữ vị trí đọc độc lập, dễ mở rộng và dễ Replay lại từ quá khứ.' },
        { realLife: 'Bấm ghim hóa đơn + phiếu báo kho trong 1 thao tác duy nhất', techConcept: 'Transactional Outbox Pattern + CDC', meaning: 'Ghi dữ liệu nghiệp vụ và sự kiện trong cùng 1 ACID DB Transaction để xóa sổ lỗi Dual-Write.' },
        { realLife: 'Sổ cái kế toán chỉ ghi thêm dòng thu/chi, tuyệt đối cấm tẩy xóa', techConcept: 'Event Sourcing', meaning: 'Lưu chuỗi sự kiện bất biến làm nguồn sự thật duy nhất thay vì chỉ ghi đè trạng thái cuối.' },
      ],
    },
    sections: [
      {
        heading: '1. Kiến trúc bên trong Apache Kafka: Topic, Partition, Offset & Consumer Group',
        paragraphs: [
          'Tại sao Apache Kafka có thể gánh hàng triệu thông điệp mỗi giây trên phần cứng phổ thông trong khi nhiều hàng đợi khác sớm nghẽn?',
          'Bí mật nằm ở thiết kế **"Dumb Broker, Smart Consumer"**: Broker không phải theo dõi từng tin nhắn đã được AI xử lý hay chưa; nó chỉ đơn thuần ghi nối đuôi tuần tự (**Sequential Disk I/O**) vào các file đoạn (**Segment**) trên đĩa cứng — mà ghi tuần tự trên ổ đĩa hiện đại thậm chí nhanh tương đương truy cập ngẫu nhiên trên RAM nhờ OS Page Cache và cơ chế **Zero-Copy (`sendfile`)**!',
          'Mỗi **Topic** được cắt thành `N` **Partition**. Bên trong mỗi Partition, sự kiện được gắn số thứ tự tăng dần bất biến gọi là **`Offset`**.',
          'Hai quy tắc bất di bất dịch cần khắc cốt ghi tâm: (1) Kafka chỉ đảm bảo thứ tự nghiêm ngặt **trong phạm vi 1 Partition**, muốn giữ thứ tự theo đơn hàng hay người dùng thì PHẢI truyền `Partition Key`; (2) Trong cùng 1 **Consumer Group**, mỗi Partition chỉ thuộc về **tối đa 1 Consumer** tại một thời điểm (nên số lượng Consumer hoạt động tối đa trong 1 Group bằng đúng số Partition!).',
        ],
        code: {
          language: 'text',
          caption: 'Hash(orderId) % 3 giữ trọn thứ tự từng đơn hàng và minh họa giới hạn song song của Consumer Group',
          content: `Topic: "orders.events" (3 Partitions, Retention = 7 days)
--------------------------------------------------------------------------
Partition 0: [ord_903:Created] -> [ord_903:Cancelled]           (Offset 0..1)
Partition 1: [ord_901:Created] -> [ord_901:Paid] -> [ord_901:Shipped] (0..2)
Partition 2: [ord_902:Created] -> [ord_905:Created] -> [ord_902:Paid] (0..2)
--------------------------------------------------------------------------
Consumer Group "cg-warehouse" (4 pods):
  Pod A -> doc Partition 0  (luon thay ord_903 dung thu tu!)
  Pod B -> doc Partition 1  (luon thay Created -> Paid -> Shipped!)
  Pod C -> doc Partition 2
  Pod D -> IDLE (ngoi choi 0% CPU vi chi co 3 Partitions!)

Consumer Group "cg-analytics-bi" (1 pod):
  Pod X -> doc ca P0, P1, P2 tu Offset = 0 (Replay doc lap khong anh huong Warehouse!)`,
        },
      },
      {
        heading: '2. So sánh 3 nền tảng Messaging hàng đầu: RabbitMQ vs Apache Kafka vs Redis Streams',
        paragraphs: [
          'Một trong những quyết định kiến trúc đắt giá nhất của Tech Lead là chọn đúng công cụ Messaging cho đúng giai đoạn công ty. Dùng Kafka cho một dự án nhỏ chỉ cần gửi email sẽ khiến bạn tốn hàng tuần vật lộn vận hành, nhưng dùng RabbitMQ cho bài toán Data Pipeline cần lưu log và Replay sẽ sớm đụng trần:',
        ],
        table: {
          headers: ['Tiêu chí đánh giá', 'RabbitMQ', 'Apache Kafka', 'Redis Streams'],
          rows: [
            ['Triết lý thiết kế', '**Smart Broker / Dumb Consumer** (định tuyến linh hoạt qua Exchange)', '**Dumb Broker / Smart Consumer** (Distributed Append-only Log)', 'Cấu trúc Stream siêu nhẹ chạy trong RAM trên cụm Redis sẵn có'],
            ['Xóa tin sau khi đọc?', 'Có — xóa ngay khi Consumer trả `ACK`', '**Không** — lưu bền bỉ theo Retention (7 ngày / vĩnh viễn) để **Replay**', 'Giữ lại theo giới hạn `MAXLEN` để bảo vệ bộ nhớ RAM'],
            ['Thông lượng & Độ trễ', 'Cao (~10k–50k msg/s, độ trễ vài ms)', '**Siêu khủng** (hàng trăm nghìn → triệu msg/s, tối ưu batching)', 'Rất cao (~100k+ msg/s, độ trễ cực thấp `< 1 ms`)'],
            ['Định tuyến & Tính năng Queue', '**Xuất sắc**: Direct, Topic wildcard, Fanout, Priority Queue, Delayed/TTL từng job', 'Đơn giản: chỉ theo Topic & Partition Key; khó retry lẻ 1 tin mà không kẹt Partition', 'Cơ bản: Stream + Consumer Group (`XREADGROUP`, `XACK`)'],
            ['Khi nào nên chọn?', 'Work Queue (Email, PDF, Webhook), cần định tuyến phức tạp, ưu tiên, Retry/DLQ riêng từng job', 'Event Streaming quy mô lớn, CDC Outbox, Fraud Detection, Log/BI Analytics, cần Replay & giữ thứ tự theo Key', 'Team nhỏ đã có sẵn Redis, muốn Pub/Sub bền vững có Consumer Group mà không muốn nuôi cụm Kafka nặng'],
          ],
        },
      },
      {
        heading: '3. Hóa giải bài toán Dual-Write bằng Transactional Outbox Pattern & Debezium CDC',
        paragraphs: [
          'Trong Microservices, thao tác phổ biến nhất là "lưu thay đổi vào Database rồi bắn Event báo cho các dịch vụ khác". Nhưng vì PostgreSQL và Kafka là 2 hệ thống phân tán tách biệt không có giao dịch nguyên tử chung, mọi đoạn code ghi nối tiếp nhau (`save DB` rồi `publish Kafka`) đều dính **Dual-Write Problem**: chỉ cần ứng dụng crash hoặc mạng chập chờn đúng 1 ms giữa 2 lệnh là dữ liệu giữa các dịch vụ bị lệch vĩnh viễn!',
          '**Transactional Outbox Pattern** giải quyết triệt để vấn đề này bằng cách tận dụng chính giao dịch ACID cục bộ của Database: trong **cùng 1 `BEGIN ... COMMIT`**, ta vừa cập nhật bảng `orders`, vừa chèn bản ghi sự kiện vào bảng `outbox_events`.',
          'Sau đó có 2 cách đẩy từ `outbox_events` sang Kafka: (1) **Polling Publisher** (1 worker chạy định kỳ 500 ms query bảng `outbox` — đơn giản dễ làm, phù hợp lưu lượng vừa) hoặc (2) **Transaction Log Tailing / CDC (Debezium)** đọc trực tiếp file nhật ký ghi trước **WAL (PostgreSQL)** / **Binlog (MySQL)** — độ trễ chỉ ~20 ms và tạo **gần như 0% tải query phụ** lên Database!',
        ],
        code: {
          language: 'sql',
          caption: 'outbox.sql — Ghi đơn hàng và sự kiện trong CÙNG 1 ACID Transaction (100% nguyên tử)',
          content: `CREATE TABLE outbox_events (
  id           UUID PRIMARY KEY,           -- Dung lam event_id chong trung o Consumer
  aggregate_id VARCHAR(64) NOT NULL,       -- Dung lam Kafka Partition Key (order_id)
  event_type   VARCHAR(64) NOT NULL,       -- VD: 'order.paid'
  payload      JSONB NOT NULL,             -- Noi dung su kien theo Schema chuan
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Trong Order Service khi thanh toan thanh cong:
BEGIN;
  UPDATE orders SET status = 'PAID', paid_at = NOW() WHERE id = 'ord_901';
  INSERT INTO outbox_events (id, aggregate_id, event_type, payload)
  VALUES (
    '9a7e2c10-4b11-4d9f-a111-223344556677',
    'ord_901',
    'order.paid',
    '{"orderId":"ord_901","userId":"u_42","totalVnd":520000,"version":1}'
  );
COMMIT; -- Hoac ca 2 cung luu, hoac ca 2 cung huy! Khong bao gio mat Event!`,
        },
      },
      {
        heading: '4. Quản trị hợp đồng dữ liệu (Schema Evolution) & Fat Event vs Thin Event',
        paragraphs: [
          'Khi 10 đội ngũ khác nhau cùng nghe chung Topic `orders.events`, định dạng JSON/Avro của sự kiện trở thành một **Hợp đồng công khai (Public Contract)**. Nếu team `Order` tự ý đổi tên trường `total_price` thành `amount` hoặc đổi kiểu số thành chuỗi, cả 10 dịch vụ phía sau sẽ đồng loạt văng lỗi sập Consumer!',
          'Do đó các hệ thống Kafka chuyên nghiệp bắt buộc dùng **Schema Registry** (kèm Avro hoặc Protobuf) kiểm tra tính **tương thích ngược (Backward Compatibility)** ngay trong pipeline CI/CD: chỉ cho phép thêm trường mới có giá trị mặc định, cấm tuyệt đối việc xóa hoặc đổi kiểu dữ liệu trường cũ đang dùng.',
          'Ngoài ra, cần chọn đúng độ "béo/gầy" của Event: **Event-Carried State Transfer (Fat Event)** đính kèm đủ thông tin cần thiết (tên sản phẩm, số tiền, địa chỉ giao) để Consumer tự xử lý ngay không cần gọi HTTP ngược về `Order Service` (tránh tự DDoS nguồn); còn **Thin Event** (chỉ gửi `{ orderId }`) lại tốt hơn khi dữ liệu cực kỳ nhạy cảm (thông tin ngân hàng, CCCD) hoặc thay đổi liên tục cần đọc bản mới nhất tại nguồn.',
        ],
      },
      {
        heading: '5. Event Sourcing & CQRS — Sức mạnh kiểm toán và cảnh báo tránh lạm dụng',
        paragraphs: [
          'Nếu hệ thống thông thường chỉ lưu trạng thái cuối cùng (**State-based**, VD: `balance = 500.000đ`), thì **Event Sourcing** lưu toàn bộ dòng lịch sử các sự kiện bất biến đã xảy ra (`AccountOpened`, `MoneyDeposited +1.000.000`, `MoneyWithdrawn -500.000`) làm nguồn chân lý duy nhất. Trạng thái hiện tại chỉ là kết quả cộng dồn chuỗi sự kiện đó (kết hợp lưu **Snapshot** mỗi 1.000 sự kiện để không phải cộng lại từ đầu).',
          'Khi kết hợp với **CQRS (Command Query Responsibility Segregation)** — tách riêng luồng Ghi sự kiện và luồng Đọc (xây dựng các bảng Read View tối ưu riêng cho tìm kiếm Elasticsearch, báo cáo PostgreSQL, bảng điều khiển Redis) — hệ thống đạt khả năng kiểm toán 100% và mở rộng đọc/ghi độc lập.',
          'Tuy nhiên, Event Sourcing đòi hỏi chi phí thiết kế, xử lý phiên bản sự kiện (Upcasting) và vận hành rất cao — Senior chỉ áp dụng cho các domain thực sự cần sổ cái lịch sử (Ngân hàng, Ví điện tử, Kế toán, Quản lý tồn kho), **KHÔNG dùng cho CRUD đơn giản**!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Auto-Scale số Consumer vượt quá số Partition trong cùng 1 Consumer Group',
        scenario: 'Topic `order.paid` ban đầu chỉ tạo `3 Partitions`. Đến mùa Flash Sale, SRE thấy Consumer Lag tăng cao nên vội Auto-Scale cụm `Warehouse` lên `12 pods` để tăng tốc gấp 4 lần!',
        impact: 'Vì quy tắc của Kafka chỉ gán 1 Partition cho tối đa 1 Consumer trong cùng Group, kết quả chỉ có 3 pod chạy còn **9 pod mới bật ngồi chơi 0% CPU**, Consumer Lag vẫn tăng dựng đứng!',
        mitigation: 'Tính toán trước số Partition dư dả ngay lúc tạo Topic (VD: 12, 24 hoặc 32 Partitions — ước lượng theo tốc độ đỉnh tương lai), vì tăng số Partition về sau sẽ làm thay đổi hàm băm `hash(key) % N` gây phá vỡ tạm thời thứ tự các sự kiện cùng Key đang bay.',
      },
      {
        title: 'Head-of-Line Blocking trên Kafka Partition do 1 Poison Pill Event',
        scenario: 'Một sự kiện ở `Offset #105` của `Partition 1` chứa trường dữ liệu bất hợp lệ làm `Warehouse Consumer` ném ngoại lệ; lập trình viên không bắt lỗi mà để Consumer tự retry vô hạn tại đúng `#105`.',
        impact: 'Toàn bộ 500.000 đơn hàng hợp lệ nằm sau đó (`Offset #106, #107...`) trong `Partition 1` bị đóng băng nhiều giờ liền, gây chậm giao hàng trên diện rộng!',
        mitigation: 'Phân biệt lỗi tạm thời (mạng/DB → chuyển sang **Non-blocking Retry Topic** có độ trễ như pattern của Uber) và lỗi vĩnh viễn (lỗi parse/schema → đẩy ngay sang **Dead-Letter Topic (DLT)** + bắn Alert), sau đó commit tăng Offset để luồng chính tiếp tục chạy.',
      },
      {
        title: 'Bão Rebalancing ("Stop-the-World") khi Consumer xử lý quá chậm vượt quá `max.poll.interval.ms`',
        scenario: 'Một batch 500 sự kiện mất tới 7 phút để gọi API đối tác xử lý xong, vượt quá giới hạn mặc định `max.poll.interval.ms = 5 phút` của Kafka.',
        impact: 'Kafka Broker tưởng Consumer đó đã bị treo chết nên đá nó khỏi Group và kích hoạt **Rebalance** giao Partition cho pod khác; pod khác nhận lại đúng batch nặng đó cũng chạy quá 5 phút → tạo vòng lặp Rebalance liên miên làm toàn bộ Consumer Group đứng hình!',
        mitigation: 'Giảm `max.poll.records` (VD từ 500 xuống 20–50 để mỗi lô chạy nhanh trong vài giây), dùng **Cooperative Sticky Assignor** giảm gián đoạn khi rebalance, và đẩy tác vụ quá nặng sang worker bất đồng bộ hợp lý.',
      },
      {
        title: 'Thay đổi Schema Event phá vỡ tương thích ngược (Breaking Schema Change)',
        scenario: 'Team `Order` đổi tên trường `price` thành `totalAmount` trong JSON sự kiện `order.paid` và deploy lên Production mà không báo các team đang lắng nghe.',
        impact: 'Cùng lúc 4 dịch vụ `Warehouse`, `Notification`, `Loyalty`, `Analytics` bị crash Consumer đồng loạt lúc nửa đêm vì đọc trường `price = undefined`!',
        mitigation: 'Triển khai **Schema Registry** (Avro/Protobuf/JSON Schema) bật chế độ kiểm tra **BACKWARD compatibility** bắt buộc trong CI/CD — mọi PR xóa trường hoặc đổi kiểu dữ liệu sẽ bị chặn ngay trước khi merge.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách bắn Event sau khi cập nhật Database',
        junior: 'Viết nối tiếp `await db.save(order); await kafka.send(event);` — chạy thử trên localhost thấy mượt nhưng lên production cứ vài nghìn đơn lại mất 1 sự kiện gây lệch kho/tiền.',
        senior: 'Áp dụng **Transactional Outbox Pattern** (ghi bảng `outbox_events` trong cùng DB transaction + Debezium CDC hoặc Polling Relay) kết hợp **Consumer Idempotency** theo `event_id` để đạt giao tin bền bỉ 100%.',
      },
      {
        topic: 'Thiết kế nội dung Event (Fat Event vs Thin Event)',
        junior: 'Nhét bừa cả 60 cột Database kể cả thông tin mật (CCCD, token) vào Event, hoặc chỉ gửi mỗi `orderId` khiến 6 Consumer cùng đồng loạt gọi HTTP ngược về DDoS lại `Order Service`!',
        senior: 'Chọn chủ đích theo ngữ cảnh: dùng **Event-Carried State Transfer** (đủ trường nghiệp vụ không nhạy cảm) để Consumer tự chủ không gọi ngược, và chỉ dùng **Thin Event** (kèm Cache/Rate Limit ở nguồn) cho dữ liệu nhạy cảm hoặc biến động nhanh.',
      },
      {
        topic: 'Theo dõi sức khỏe hệ thống Kafka trên Production',
        junior: 'Chỉ nhìn CPU/RAM của các pod Consumer thấy thấp nên kết luận hệ thống đang chạy khỏe.',
        senior: 'Đặt Alert trực tiếp trên **Consumer Lag** (độ trễ = `Latest Offset − Committed Offset`) theo từng Consumer Group và từng Partition, kết hợp giám sát tỷ lệ lỗi đẩy sang Dead-Letter Topic (DLT).',
      },
      {
        topic: 'Quyết định dùng Event Sourcing hay CRUD truyền thống',
        junior: 'Nghe Event Sourcing "xịn sò" nên áp dụng luôn cho cả bảng quản lý danh mục sản phẩm và hồ sơ người dùng, khiến 1 tính năng sửa đơn giản tốn gấp 5 lần thời gian!',
        senior: 'Áp dụng thực dụng (Pragmatic): dùng CRUD + Transactional Outbox cho 90% hệ thống, và chỉ áp dụng Event Sourcing cho các miền nghiệp vụ đòi hỏi sổ cái lịch sử bất biến như Ví điện tử, Ngân hàng, Kế toán.',
      },
    ],
    myths: [
      {
        myth: 'Apache Kafka luôn vượt trội và nên thay thế hoàn toàn RabbitMQ trong mọi dự án.',
        truth:
          'Kafka vô địch ở bài toán Event Streaming khối lượng cực lớn, lưu trữ log dài ngày và Replay, nhưng lại **kém linh hoạt hơn RabbitMQ** rất nhiều khi làm Work Queue cần độ ưu tiên (Priority), hẹn giờ trễ từng job riêng lẻ (Delayed Queue), hay định tuyến wildcard phức tạp và retry chọn lọc từng job mà không kẹt Partition.',
      },
      {
        myth: 'Kiến trúc Event-Driven nghĩa là mọi giao tiếp giữa các Microservices đều phải chạy bất đồng bộ qua Kafka, cấm gọi HTTP/gRPC đồng bộ!',
        truth:
          'Hoàn toàn sai! Những thao tác người dùng cần câu trả lời tức thì (đăng nhập, kiểm tra số dư khả dụng, giữ ghế vé máy bay) vẫn nên dùng **gọi đồng bộ (Sync HTTP/gRPC)**. Event-Driven tỏa sáng ở việc lan truyền kết quả đã xảy ra sang các hệ thống vệ tinh (Eventually Consistent).',
      },
      {
        myth: 'Chỉ cần dùng Kafka là hệ thống tự động đảm bảo thứ tự toàn cục cho mọi tin nhắn trong Topic.',
        truth:
          'Kafka **KHÔNG** đảm bảo thứ tự giữa các Partition khác nhau — nó chỉ giữ thứ tự 100% bên trong **cùng 1 Partition**. Nếu Producer không truyền `Partition Key` (để Kafka chia Round-Robin), sự kiện `order.paid` hoàn toàn có thể bị xử lý trước `order.created`!',
      },
      {
        myth: 'Dùng Redis Pub/Sub truyền thống (`PUBLISH/SUBSCRIBE`) cũng bền vững giống hệt Apache Kafka hay Redis Streams.',
        truth:
          'Redis Pub/Sub cổ điển là chế độ **Fire-and-Forget**: nếu Consumer đang restart 3 giây đúng lúc Publisher bắn tin, tin nhắn đó **mất sạch vĩnh viễn**! Muốn có lưu trữ log, ACK và Consumer Group trên Redis, bạn PHẢI dùng **Redis Streams** (`XADD` / `XREADGROUP`), không phải Redis Pub/Sub cũ!',
      },
    ],
    references: [
      { label: 'Apache Kafka Official Docs — Introduction, Topics, Partitions & Consumer Groups', url: 'https://kafka.apache.org/documentation/#intro_concepts_and_terms' },
      { label: 'Microservices.io — Pattern: Transactional Outbox', url: 'https://microservices.io/patterns/data/transactional-outbox.html' },
      { label: 'Debezium Docs — Outbox Event Router (CDC Log Tailing)', url: 'https://debezium.io/documentation/reference/stable/transformations/outbox-event-router.html' },
      { label: 'Martin Fowler — What do you mean by "Event-Driven"? & Event Sourcing', url: 'https://martinfowler.com/articles/201701-event-driven.html' },
    ],
  },
  realWorld: [
    {
      app: 'Grab / Gojek / Uber (Realtime Matching & Fraud Detection)',
      tag: 'Apache Kafka & Non-blocking Retry Topics',
      title: 'Xử lý hàng chục nghìn sự kiện chuyến đi/giây để phát hiện gian lận trong dưới 200 ms',
      story:
        'Mỗi giây hàng chục nghìn sự kiện vị trí tài xế, đặt xe và thanh toán ví điện tử được đẩy vào các Topic của **Apache Kafka** với `Partition Key = tripId` hoặc `userId`. Nhờ mô hình Consumer Group độc lập, cùng một luồng sự kiện duy nhất đó vừa được hệ thống **Chống gian lận (Fraud Detection)** quét thời gian thực để chặn giao dịch bất thường trong < 200 ms, vừa cập nhật bản đồ nhiệt (Heatmap) tính giá cước động, vừa chảy về **Data Lake** huấn luyện mô hình dự báo thời gian đến (ETA) — tuyệt đối không làm chậm thao tác đặt xe của khách.',
      takeaway: 'Một xương sống Event Streaming chuẩn mực mở khóa cùng lúc cả vận hành thời gian thực, bảo mật lẫn trí tuệ nhân tạo trên cùng một nguồn dữ liệu.',
    },
    {
      app: 'Shopee / TikTok Shop (Đồng bộ đơn hàng & Kho vận đa khu vực)',
      tag: 'Transactional Outbox + Debezium CDC',
      title: 'Bảo đảm 0% thất lạc sự kiện thanh toán giữa PostgreSQL/MySQL và cụm Kafka',
      story:
        'Ở quy mô hàng triệu đơn hàng mỗi ngày, chỉ cần tỷ lệ lỗi mạng Dual-Write là `0.01%` cũng đủ làm hàng trăm đơn hàng mỗi ngày bị treo (đã trừ tiền nhưng kho không giao hàng), gây khủng hoảng CSKH. Bằng cách áp dụng **Transactional Outbox + Debezium CDC** đọc trực tiếp Binlog/WAL của Database đơn hàng, mọi giao dịch commit thành công đều chắc chắn 100% xuất hiện trên Kafka chỉ sau 20–50 ms mà không làm tăng tải truy vấn SQL trên DB bán hàng.',
      takeaway: 'Ở quy mô lớn, không thể dựa vào "hy vọng mạng không đứt" — Transactional Outbox + CDC là bảo hiểm bắt buộc để không bao giờ mất Event.',
    },
    {
      app: 'LinkedIn / Netflix / Vietcombank (Event Log & Ledger Audit)',
      tag: 'Event Replay & Event Sourcing',
      title: 'Dựng lại bảng phân tích và sổ cái kiểm toán chính xác từng đồng nhờ bất biến dòng sự kiện',
      story:
        'LinkedIn (cha đẻ của Apache Kafka) xử lý hàng nghìn tỷ tin nhắn mỗi ngày qua Kafka làm "hệ thần kinh trung ương" kết nối mọi dịch vụ từ Newsfeed đến tìm kiếm việc làm. Trong khi đó, các nền tảng ngân hàng số và ví điện tử hiện đại áp dụng tư duy **Event Sourcing** cho sổ cái giao dịch (Ledger): mọi thay đổi số dư đều là sự kiện cộng/trừ bất biến giúp đội kiểm toán truy vết nguyên nhân sai lệch tới từng mili-giây và xây dựng các Read View báo cáo tách biệt mà không khóa bảng giao dịch lõi.',
      takeaway: 'Lưu trữ dòng sự kiện bất biến giúp hệ thống vừa có khả năng kiểm toán hoàn hảo, vừa dễ dàng "du hành thời gian" Replay dữ liệu cho các dịch vụ tương lai.',
    },
  ],
  lab: {
    summary: 'Thực hành trọn vẹn 4 cơ chế cốt lõi của Pub/Sub & Apache Kafka ngay trên Windows PowerShell bằng Node.js: **Fan-out 1→N**, **Partition Key giữ thứ tự**, **Consumer Group Offset Replay** và **mô phỏng Transactional Outbox chống Dual-Write**.',
    tools: ['Windows PowerShell', 'Node.js 18+'],
    steps: [
      {
        title: 'Mô phỏng Pub/Sub Fan-out: 1 Event `order.paid` phát tới 3 Subscriber độc lập',
        instruction: 'Chạy đoạn script Node.js sau trên PowerShell để thấy `Order Service` chỉ phát đúng 1 sự kiện nhưng cả 3 dịch vụ `Notification`, `Warehouse`, `Analytics` đều tự nhận bản sao độc lập.',
        command: 'node -e "const subs={notification:(e)=>console.log(\'[Mail] Gui hoa don\',e.id),warehouse:(e)=>console.log(\'[Kho] Dong goi\',e.id),analytics:(e)=>console.log(\'[BI] Cong doanh thu\',e.total)};const ev={type:\'order.paid\',id:\'ord_901\',total:520000};Object.values(subs).forEach(fn=>fn(ev));"',
        expectedOutput: '[Mail] Gui hoa don ord_901\n[Kho] Dong goi ord_901\n[BI] Cong doanh thu 520000',
        tip: 'Muốn thêm dịch vụ `Loyalty` (tích điểm), ta chỉ cần đăng ký thêm 1 Subscriber mới mà không sửa gì ở phần phát sự kiện!',
      },
      {
        title: 'Kiểm chứng Partition Key giữ trọn thứ tự vòng đời từng đơn hàng',
        instruction: 'Chạy lệnh sau để thấy dù sự kiện của các đơn `#901`, `#902`, `#903` bắn xen kẽ nhau, nhờ `Partition Key = orderId`, toàn bộ chuỗi `Created → Paid → Shipped` của `#901` luôn rơi thẳng hàng vào cùng 1 Partition.',
        command: 'node -e "const ev=[[\'901\',\'Created\'],[\'902\',\'Created\'],[\'901\',\'Paid\'],[\'903\',\'Created\'],[\'901\',\'Shipped\']];const p=[[],[],[]];ev.forEach(([k,t])=>p[Number(k)%3].push(k+\':\'+t));p.forEach((arr,i)=>console.log(\'Partition \'+i+\':\',arr.join(\' -> \')));"',
        expectedOutput: 'Partition 0: 903:Created\nPartition 1: 901:Created -> 901:Paid -> 901:Shipped\nPartition 2: 902:Created',
        tip: 'Nhìn Partition 1: `901:Created -> 901:Paid -> 901:Shipped` luôn giữ đúng 100% thứ tự liên tiếp!',
      },
      {
        title: 'Mô phỏng 2 Consumer Group có Offset độc lập & tính năng Event Replay từ Offset 0',
        instruction: 'Giả lập Append-only Log của Kafka giữ nguyên sự kiện: Group `Notification` đã đọc tới `Offset 2`, còn Group mới `Analytics BI` có thể tua lại đọc từ `Offset 0` mà không ảnh hưởng ai.',
        command: 'node -e "const log=[\'e0:ord901\',\'e1:ord902\',\'e2:ord903\'];const offsets={notification:2,analytics_bi:0};console.log(\'Notification doc tiep:\',log.slice(offsets.notification).join(\', \'));console.log(\'Analytics BI replay:\',log.slice(offsets.analytics_bi).join(\', \'));"',
        expectedOutput: 'Notification doc tiep: e2:ord903\nAnalytics BI replay: e0:ord901, e1:ord902, e2:ord903',
      },
      {
        title: 'Mô phỏng Transactional Outbox Relay tự động đẩy bù sau khi Kafka mất mạng rồi sống lại',
        instruction: 'Quan sát bảng `outbox` giữ an toàn sự kiện trong DB khi Kafka tạm sập lần 1, và Relay đẩy bù thành công ngay khi Kafka hồi phục ở lần 2 (kèm chống trùng ở Consumer).',
        command: 'node -e "const outbox=[{id:\'ev_1\',order:\'ord_901\',sent:false}];let kafkaUp=false;for(const lan of [1,2]){console.log(\'--- Lan Relay\',lan,\'kafkaUp=\'+kafkaUp);for(const r of outbox){if(!r.sent){if(kafkaUp){r.sent=true;console.log(\'Published:\',r.id,r.order);}else{console.log(\'Kafka down -> Giu lai trong outbox:\',r.id);}}}kafkaUp=true;}"',
        expectedOutput: '--- Lan Relay 1 kafkaUp=false\nKafka down -> Giu lai trong outbox: ev_1\n--- Lan Relay 2 kafkaUp=true\nPublished: ev_1 ord_901',
      },
    ],
    reflectionQuestions: [
      'Trong Transactional Outbox Pattern, nếu tiến trình Outbox Relay đẩy sự kiện lên Kafka thành công nhưng bị crash đúng 1 ms trước khi kịp đánh dấu `sent = true` trong bảng `outbox`, chuyện gì xảy ra ở lần chạy sau và ta giải quyết thế nào?',
      'Vì sao việc tăng số lượng Partition cho một Topic đang chạy Production lại là thao tác cực kỳ cẩn trọng đối với các sự kiện phụ thuộc vào `Partition Key`?',
      'Tại sao trong Event Sourcing, khi một tài khoản ngân hàng đã tích lũy 5 triệu sự kiện giao dịch qua 6 năm, người ta không đọc lại từ sự kiện số 1 mỗi lần kiểm tra số dư mà phải dùng kỹ thuật **Snapshot**?',
      'Trong dự án khởi nghiệp của bạn có 2 tác vụ: (a) Gửi email đặt lại mật khẩu và (b) Ghi luồng click người dùng để phân tích AI sau này — bạn chọn RabbitMQ hay Kafka cho từng tác vụ và vì sao?',
    ],
  },
  quiz: [
    {
      id: 'm8-03-q1',
      kind: 'single',
      prompt: 'Điểm khác biệt cốt lõi nhất giữa **Apache Kafka** và hàng đợi truyền thống như **RabbitMQ** trong cách lưu trữ thông điệp là gì?',
      options: [
        'Kafka lưu sự kiện thành Append-only Log theo Retention, cho nhiều Consumer Group đọc độc lập và Replay',
        'Kafka chỉ giữ tin nhắn trên bộ nhớ RAM để tối đa hóa thông lượng, còn RabbitMQ mặc định lưu toàn bộ lịch sử 7 ngày',
        'Kafka tự động xóa tin nhắn ngay khi Consumer đầu tiên gửi `ACK`, còn RabbitMQ lưu giữ vĩnh viễn để hỗ trợ Replay',
        'Kafka chỉ hỗ trợ mô hình Point-to-Point 1 Consumer duy nhất, không cho phép chia tải song song theo nhóm',
      ],
      correctIndex: 0,
      explanation: 'Mô hình Distributed Append-only Commit Log kết hợp con trỏ Offset độc lập theo từng Consumer Group là nền tảng tạo nên thông lượng khổng lồ và khả năng Event Replay của Apache Kafka.',
    },
    {
      id: 'm8-03-q2',
      kind: 'single',
      prompt: 'Để đảm bảo chuỗi sự kiện `Created → Paid → Shipped` của **cùng một đơn hàng** luôn được xử lý đúng thứ tự tuyệt đối trong Apache Kafka, bạn phải làm gì khi Publish?',
      options: [
        'Để trống `Partition Key` để Kafka tự động cân bằng Round-Robin và đánh số thứ tự toàn cục trên mọi Partition',
        'Cấu hình `Replication Factor = 3` để Broker đồng bộ thứ tự thời gian giữa tất cả các Consumer Group',
        'Truyền `Partition Key = orderId` để mọi sự kiện của cùng đơn hàng rơi vào cùng 1 Partition',
        'Đặt `acks=all` ở phía Producer nhằm khóa toàn bộ Topic cho tới khi đơn hàng hoàn tất vòng đời',
      ],
      correctIndex: 2,
      explanation: 'Kafka chỉ đảm bảo thứ tự nghiêm ngặt bên trong từng Partition; truyền `orderId` làm Partition Key giúp hàm băm đưa trọn vòng đời đơn hàng vào cùng một đường ray.',
    },
    {
      id: 'm8-03-q3',
      kind: 'incident',
      context: 'Một hệ thống bán hàng viết 2 lệnh nối tiếp: `await db.orders.create(order)` xong rồi mới gọi `await kafka.publish("order.paid", order)`. Thỉnh thoảng vào giờ cao điểm khi Kafka chập chờn 2 giây, khách hàng đã bị trừ tiền và có đơn trong PostgreSQL nhưng bộ phận Kho vận KHÔNG BAO GIỜ nhận được sự kiện để xuất hàng!',
      prompt: 'Đây là lỗi kinh điển nào và mẫu thiết kế nào giải quyết triệt để nhất?',
      options: [
        'Cache Stampede giữa DB và Broker → thêm Redis làm bộ đệm trung gian kèm Random Jitter trước khi đẩy sự kiện lên Kafka',
        'Dual-Write Problem → dùng Transactional Outbox ghi DB và bảng `outbox_events` trong cùng 1 ACID Transaction',
        'Head-of-Line Blocking trên Partition → tăng số lượng Partition của Topic `order.paid` từ 4 lên 24 để tránh rớt tin',
        'Split Brain trên cụm Broker → chuyển từ Apache Kafka sang Redis Pub/Sub cổ điển để giảm độ trễ xác nhận mạng',
      ],
      correctIndex: 1,
      explanation: 'Không có giao dịch nguyên tử chung giữa PostgreSQL và Kafka. Transactional Outbox tận dụng tính ACID cục bộ của chính Database để chắc chắn 100% không bao giờ mất sự kiện khi DB đã commit.',
    },
    {
      id: 'm8-03-q4',
      kind: 'incident',
      context: 'Vào đêm Flash Sale 12.12, `Consumer Lag` của nhóm `cg-warehouse` trên Topic `order.paid` (có đúng **4 Partitions**) tăng vọt lên 500.000 sự kiện. Kỹ sư vận hành vội scale cụm `Warehouse` từ 4 pod lên **12 pod** trong cùng Group `cg-warehouse`, nhưng tốc độ xử lý KHÔNG HỀ tăng thêm 1% nào!',
      prompt: 'Nguyên nhân kỹ thuật nào khiến 8 pod mới bật lên không giúp tăng tốc độ?',
      options: [
        'Kafka Broker giới hạn mặc định tối đa 4 kết nối TCP đồng thời trên mỗi Topic cho tới khi bật chế độ Multi-Consumer',
        '8 pod mới bật chưa reset `Committed Offset` về `0` nên tự động bỏ qua toàn bộ 500.000 sự kiện đang tồn đọng cũ',
        'Thuật toán băm `Partition Key` dồn 100% đơn hàng Flash Sale vào duy nhất 1 pod dù 12 pod đều đang đọc song song',
        'Mỗi Partition chỉ gán tối đa 1 Consumer trong cùng Group → 4 Partition chỉ chạy tối đa 4 pod, 8 pod thừa idle',
      ],
      correctIndex: 3,
      explanation: 'Số lượng Partition quyết định trần xử lý song song tối đa của một Consumer Group. Vì vậy cần quy hoạch dư số Partition ngay từ đầu (VD: 12–24 Partitions) hoặc tách nhỏ tác vụ nặng ra khỏi vòng lặp Consumer.',
    },
    {
      id: 'm8-03-q5',
      kind: 'single',
      prompt: 'Khi một sự kiện bị hỏng định dạng (Poison Pill) xuất hiện ở `Offset #105` của một Kafka Partition, tại sao Consumer KHÔNG NÊN cứ đứng thử lại vô hạn tại chỗ?',
      options: [
        'Kafka Broker sẽ tự động xóa toàn bộ phân vùng dữ liệu sau 3 lần Consumer không commit được cùng một giá trị Offset',
        'Sẽ gây Head-of-Line Blocking tắc toàn bộ Partition → đẩy sang Retry/Dead-Letter Topic rồi tăng Offset',
        'Consumer Group sẽ mất kết nối vĩnh viễn và tự động nhân bản sự kiện `#105` sang tất cả các Partition còn lại',
        'Giá trị `Retention` của Topic bị đặt lại về `0` khiến toàn bộ các nhóm Consumer Group khác mất dữ liệu cũ',
      ],
      correctIndex: 1,
      explanation: 'Vì Offset trong Partition đọc tuần tự nối đuôi nhau, kẹt ở một Offset hỏng sẽ làm nghẽn toàn bộ Partition. Đẩy event lỗi sang Retry Topic / Dead-Letter Topic giải phóng ngay luồng chính.',
    },
    {
      id: 'm8-03-q6',
      kind: 'single',
      prompt: 'Ý tưởng cốt lõi của **Event Sourcing** là gì và khi nào nên áp dụng?',
      options: [
        'Lưu chuỗi sự kiện bất biến làm nguồn chân lý rồi tính ra trạng thái; phù hợp sổ cái tài chính hơn CRUD thường',
        'Chỉ lưu ảnh chụp trạng thái mới nhất vào Database và xóa ngay sự kiện cũ trên Kafka để tối ưu dung lượng cho mọi bảng',
        'Thay thế hoàn toàn SQL Database bằng Apache Kafka làm kho truy vấn báo cáo trực tiếp cho toàn bộ màn hình quản trị',
        'Ghi song song mỗi thay đổi vào 2 Database độc lập để đảm bảo tính nhất quán mạnh thay cho Two-Phase Commit',
      ],
      correctIndex: 0,
      explanation: 'Event Sourcing mang lại lịch sử kiểm toán 100% và khả năng dựng lại trạng thái tại mọi thời điểm, nhưng đi kèm độ phức tạp cao nên Senior chỉ dùng cho các domain tài chính/sổ cái cốt lõi.',
    },
  ],
  interview: [
    {
      question: 'Trong Transactional Outbox Pattern, so sánh 2 cách đẩy tin từ bảng `outbox_events` sang Kafka: **Polling Publisher** vs **Transaction Log Tailing / CDC (Debezium)**.',
      answer:
        '**Polling Publisher** (worker định kỳ chạy `SELECT ... FOR UPDATE SKIP LOCKED`) rất đơn giản, không cần thêm hạ tầng mới, phù hợp hệ thống vừa và nhỏ; nhược điểm là tạo thêm tải query định kỳ lên DB chính và độ trễ phụ thuộc chu kỳ poll (500 ms–2s). **CDC (Debezium)** đọc trực tiếp nhật ký giao dịch cấp thấp của DB (WAL trên PostgreSQL / Binlog trên MySQL): độ trễ siêu thấp (20–50 ms), gần như **0% tải query SQL phụ lên DB**, bắt được thay đổi theo đúng thứ tự commit; nhược điểm là tăng độ phức tạp vận hành cụm Kafka Connect + Debezium.',
    },
    {
      question: 'Làm thế nào để ngăn chặn sự cố một team sửa cấu trúc JSON Event làm sập đồng loạt các dịch vụ Subscriber đang lắng nghe trên Kafka?',
      answer:
        'Áp dụng **Schema Governance** với **Schema Registry** (Confluent Schema Registry / Apicurio) kết hợp định dạng nhị phân có kiểu chặt như **Apache Avro** hoặc **Protobuf**. Bật luật kiểm tra **Backward Compatibility** (hoặc Full Compatibility) ngay trên CI/CD: chỉ cho phép thêm trường mới có giá trị mặc định (`default`), tuyệt đối cấm xóa trường, đổi tên trường hay đổi kiểu dữ liệu đột ngột. Nếu buộc phải thay đổi lớn không tương thích, phải tạo version mới (VD: `orders.events.v2`) và chạy song song chuyển đổi dần (Expand & Contract).',
    },
    {
      question: 'Sự khác nhau giữa **Redis Pub/Sub** truyền thống và **Redis Streams** là gì? Khi nào dùng Redis Streams thay cho Kafka?',
      answer:
        '**Redis Pub/Sub** cổ điển là *Fire-and-Forget*: không lưu trữ tin nhắn, không có ACK, Consumer bị ngắt kết nối 2 giây là mất sạch sự kiện trong 2 giây đó. **Redis Streams** (`XADD`, `XREADGROUP`, `XACK`) là nhật ký Append-only bền vững (khi bật AOF), hỗ trợ **Consumer Group**, theo dõi tin chưa ACK (Pending Entries List) và Replay được! Bạn nên chọn **Redis Streams** thay cho Kafka khi team nhỏ đã có sẵn Redis, lưu lượng vừa (< vài trăm nghìn msg/s), không cần lưu lịch sử dài nhiều tuần và muốn tránh gánh nặng vận hành cụm Kafka + ZooKeeper/KRaft.',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc Event-Driven với Transactional Outbox & Apache Kafka cho hệ thống Thương mại điện tử',
    brief: `Khi khách hàng thanh toán thành công trên \`Order Service\` (PostgreSQL), cần phát sự kiện \`order.paid\` tới 3 hệ thống độc lập: \`Warehouse\`, \`Notification\` và \`Analytics BI\` (có nhu cầu Replay 7 ngày).
Hãy thiết kế hoàn chỉnh 4 phần:
1) Bảng \`outbox_events\` (SQL) và đoạn ACID Transaction cập nhật đơn hàng + ghi sự kiện (giải thích chiến lược dọn bảng outbox)
2) Cấu hình Topic Kafka (tên Topic, số lượng Partition gợi ý, Retention, Partition Key và tên 3 Consumer Group)
3) Cách xử lý lỗi Event hỏng (Retry Topic / Dead-Letter Topic) tránh Head-of-Line Blocking
4) Cơ chế chống xử lý trùng (**Idempotent Consumer**) ở phía \`Warehouse\`.`,
    rubric: [
      '30% Bảng `outbox_events` chuẩn SQL (UUID `id`, `aggregate_id`, `event_type`, `payload` JSONB, `created_at`) nằm trong cùng 1 `BEGIN ... COMMIT` với `orders` kèm chiến lược dọn dẹp (Cleanup/Debezium delete)',
      '25% Cấu hình Kafka chính xác: `Partition Key = order_id`, số Partition dư dả (VD: 12–24), Retention 7 ngày và tách 3 Consumer Group độc lập (`cg-warehouse`, `cg-notification`, `cg-analytics`)',
      '25% Có phương án xử lý Poison Pill (Non-blocking Retry Topic + Dead-Letter Topic + Schema Registry) để không làm tắc Partition',
      '20% Cơ chế Idempotent Consumer rõ ràng tại `Warehouse` dùng bảng `processed_events(event_id UNIQUE)` trong cùng transaction tạo phiếu xuất kho',
    ],
    sampleSolution: `### 1. Bảng \`outbox_events\` & ACID Transaction (PostgreSQL)
\`\`\`sql
CREATE TABLE outbox_events (
  id           UUID PRIMARY KEY,           -- event_id duy nhat cho Idempotency
  aggregate_id VARCHAR(64) NOT NULL,       -- Partition Key (order_id)
  event_type   VARCHAR(64) NOT NULL,       -- 'order.paid'
  schema_ver   INT NOT NULL DEFAULT 1,
  payload      JSONB NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

BEGIN;
  UPDATE orders SET status = 'PAID' WHERE id = 'ord_901';
  INSERT INTO outbox_events (id, aggregate_id, event_type, payload)
  VALUES ('ev_7f2a...', 'ord_901', 'order.paid', '{"orderId":"ord_901","totalVnd":520000}');
  -- Neu dung Debezium CDC: co the DELETE ngay dong vua INSERT trong cung Tx!
  -- PostgreSQL WAL van ghi nhan ban ghi INSERT cho Debezium bat lay ma bang luon 0 dong (khong bloat)!
COMMIT;
\`\`\`

### 2. Cấu hình Apache Kafka
- **Topic:** \`orders.events\` — **12 Partitions** (cho phép scale tối đa 12 pod/Group mà không lo thiếu), **Replication Factor = 3**, **Retention = 7 ngày** (đáp ứng Replay của BI).
- **Partition Key:** \`aggregate_id\` (\`ord_901\`) → đảm bảo trọn vòng đời \`Created → Paid → Shipped\` của 1 đơn luôn đi đúng thứ tự trong cùng 1 Partition.
- **3 Consumer Group độc lập:** \`cg-warehouse\`, \`cg-notification\`, \`cg-analytics\` → mỗi dịch vụ nhận đủ 1 bản sao và giữ \`Offset\` độc lập (BI có thể reset về \`Offset = 0\` bất cứ lúc nào).

### 3. Xử lý lỗi & Bảo vệ hợp đồng Schema
- Đăng ký Avro Schema trên **Schema Registry** với luật \`BACKWARD\` compatibility bắt buộc trong CI/CD.
- Nếu \`Warehouse\` gặp lỗi tạm thời (DB kho bận) → đẩy sang \`orders.events.retry-1m\` (Non-blocking Retry Topic). Nếu lỗi dữ liệu vĩnh viễn hoặc quá 3 lần retry → đẩy sang \`orders.events.dlt\` (Dead-Letter Topic), bắn Alert Slack và **commit tăng Offset** để không kẹt các đơn phía sau!

### 4. Idempotent Consumer ở \`Warehouse\`
- Vì Debezium/Outbox Relay đảm bảo \`At-least-once\`, \`Warehouse\` mở 1 transaction DB nội bộ: \`INSERT INTO processed_events(event_id) VALUES ($1) ON CONFLICT DO NOTHING\` + \`INSERT INTO shipments(...)\`. Nếu \`event_id\` đã tồn tại thì bỏ qua việc tạo phiếu xuất kho lần 2 và commit Kafka Offset an toàn!`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu bảng `outbox_events` nhận 2 triệu đơn hàng mỗi ngày mà bạn quên không có chiến lược dọn dẹp (Cleanup), điều gì sẽ xảy ra với PostgreSQL — và có "tuyệt chiêu" nào khi dùng Debezium CDC để bảng luôn gọn nhẹ 0 dòng?',
      expectedPoints: 'Nếu không dọn, bảng `outbox_events` phình hàng chục GB, index lớn không vừa RAM, gây nặng `VACUUM` và Table Bloat làm chậm toàn bộ DB bán hàng. Với Polling Publisher cần chia partition theo ngày (`DROP TABLE` partition cũ) hoặc xóa theo lô sau khi publish. Với **Debezium CDC**, tuyệt chiêu là `INSERT` rồi `DELETE` ngay bản ghi đó trong **cùng 1 Transaction** (hoặc dùng `pg_logical_emit_message`): PostgreSQL WAL vẫn ghi đầy đủ bản ghi INSERT cho Debezium đọc đẩy sang Kafka trong khi bảng `outbox_events` trên đĩa luôn gần như trống rỗng!',
    },
    {
      role: 'Security Lead',
      question: 'Trên cụm Kafka dùng chung cho cả công ty, làm sao ngăn chặn một dịch vụ mới (ví dụ dịch vụ Marketing) tự ý đọc trộm Topic `payments.events` chứa dữ liệu giao dịch nhạy cảm, hoặc giả mạo bắn Event `order.paid` để nhận hàng miễn phí?',
      expectedPoints: 'Phải áp dụng bảo mật 3 lớp trên Kafka: (1) **Authentication (mTLS hoặc SASL/SCRAM-SHA-512)** xác thực danh tính từng dịch vụ — tuyệt đối cấm truy cập ẩn danh; (2) **Authorization (Kafka ACLs)** theo nguyên tắc Least Privilege: chỉ cấp quyền `WRITE` vào `order.paid` cho duy nhất `Order Service` (hoặc Debezium relay) và chỉ cấp `READ` cho các Consumer Group được phê duyệt; (3) **Encryption in-transit (TLS)** + **Data Minimization / Field-level Encryption** cho dữ liệu PII (không đưa số thẻ hay CCCD dạng rõ vào Topic chung).',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Chỉ số quan trọng nhất bạn đặt cảnh báo (Alert) cho một Consumer Group trên Kafka là gì, và khi thấy chỉ số đó tăng vọt lúc 12h trưa bạn kiểm tra những điểm nào đầu tiên?',
      expectedPoints: 'Chỉ số sống còn số 1 là **Consumer Lag** (`Latest Partition Offset − Current Committed Offset` — đo theo từng Partition để tránh bị che giấu nếu chỉ 1 Partition bị kẹt!). Khi Lag tăng dựng đứng, kiểm tra 4 điểm: (1) Có 1 Partition đơn lẻ bị kẹt do **Poison Pill** hay **Hot Key** (VD: 1 shop lớn chiếm 80% đơn dồn hết vào 1 Partition) không?; (2) Consumer có đang dính vòng lặp **Rebalancing** do xử lý quá `max.poll.interval.ms` không?; (3) DB/API downstream phía sau Consumer có đang bị chậm không?; (4) Số lượng pod Consumer đã chạm trần bằng số Partition chưa?',
    },
  ],
};

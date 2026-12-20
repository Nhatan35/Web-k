import type { Lesson } from '../../types';

export const m8_05_saga: Lesson = {
  slug: 'm8-05-saga',
  module: 8,
  order: 5,
  code: '8.5',
  simulator: 'saga-compensation',
  title: 'Service Discovery & Saga Pattern',
  subtitle: 'Tìm địa chỉ IP động của hàng trăm container bằng Service Registry & Internal DNS (Docker/K8s); lý giải vì sao ACID bất lực xuyên nhiều DB; làm chủ Saga Choreography vs Orchestration và Giao dịch bù trừ (Compensating Transaction) khi đặt tour vé máy bay + khách sạn.',
  minutes: 21,
  level: 'advanced',
  outcomes: [
    'Hiểu cơ chế **Service Discovery** (Client-side Registry vs Server-side Internal DNS trên Docker/Kubernetes) khi IP của Container thay đổi liên tục',
    'Giải thích vì sao không thể dùng ACID Transaction truyền thống (và hạn chế của 2PC) trong kiến trúc Database-per-Service',
    'Phân biệt hai mô hình triển khai **Saga Pattern**: **Choreography** (hướng sự kiện) vs **Orchestration** (có nhạc trưởng điều phối)',
    'Thiết kế chuỗi **Compensating Transactions** (Giao dịch bù trừ) an toàn và lũy đẳng cho bài toán đặt tour (Vé máy bay + Khách sạn + Thanh toán)',
  ],
  nodes: [
    { id: 'dns', kind: 'dns', label: 'Service Registry / K8s DNS', sublabel: 'flight-svc → 10.244.1.8', x: 495, y: 88 },
    { id: 'orch', kind: 'server', label: 'Saga Orchestrator', sublabel: 'Điều phối Tour #77', x: 145, y: 245 },
    { id: 'flight', kind: 'server', label: 'Flight Service + DB', sublabel: '1. Giữ vé máy bay', x: 420, y: 245 },
    { id: 'hotel', kind: 'server', label: 'Hotel Service + DB', sublabel: '2. Đặt phòng khách sạn', x: 655, y: 245 },
    { id: 'pay', kind: 'db', label: 'Payment Service + DB', sublabel: '3. Trừ tiền (Hết hạn mức!)', x: 865, y: 245 },
    { id: 'bus', kind: 'queue', label: 'Event / Command Bus', sublabel: 'Bền bỉ + Retry bù trừ', x: 495, y: 380 },
  ],
  edges: [
    { from: 'orch', to: 'dns', label: 'Tra IP động container', dashed: true },
    { from: 'orch', to: 'flight', label: 'Đặt vé / Hủy vé (Bù trừ)' },
    { from: 'flight', to: 'hotel', label: 'Tiếp nối bước 2', dashed: true },
    { from: 'hotel', to: 'pay', label: 'Tiếp nối bước 3', dashed: true },
    { from: 'orch', to: 'bus', label: 'Gửi Command & nhận Event' },
    { from: 'bus', to: 'flight', label: 'Flight Cmd/Evt' },
    { from: 'bus', to: 'hotel', label: 'Hotel Cmd/Evt' },
    { from: 'bus', to: 'pay', label: 'Payment Cmd/Evt' },
  ],
  steps: [
    {
      title: 'Bài toán #1 — Service Discovery: Khi Container sinh ra, chết đi và đổi IP mỗi phút!',
      shortTitle: 'Service Disc.',
      phase: 'setup',
      body: 'Trong Docker hay Kubernetes, khi Auto-Scaling bật thêm 5 pod `flight-svc` hoặc thay pod cũ bị lỗi, **địa chỉ IP nội bộ thay đổi liên tục** — tuyệt đối không thể hardcode `10.244.1.8` vào code! Nhờ **Service Registry / Internal DNS** (CoreDNS trên K8s, Consul, Eureka), các dịch vụ chỉ cần gọi tên logic **`http://flight-svc:8080`** và hệ thống tự phân giải ra các IP đang khỏe mạnh!',
      visibleNodes: ['orch', 'dns', 'flight'],
      highlight: ['dns'],
      packets: [
        { from: 'orch', to: 'dns', type: 'dns', label: 'IP khỏe của flight-svc?' },
        { from: 'dns', to: 'orch', type: 'response', label: 'ClusterIP → 10.244.1.8, 10.244.2.5' },
        { from: 'orch', to: 'flight', type: 'request', label: 'Gọi tới IP sống!' },
      ],
      metrics: { 'Hardcode IP?': 'Cấm tuyệt đối!', 'K8s / Docker': 'Server-side DNS + kube-proxy' },
    },
    {
      title: 'Bài toán #2: Đặt Tour = Vé máy bay + Khách sạn + Trừ tiền trên 3 Database tách biệt!',
      shortTitle: 'Lỗi đa DB',
      phase: 'problem',
      body: 'Mỗi Microservice sở hữu 1 Database riêng (`Flight DB`, `Hotel DB`, `Payment DB`). Bạn **KHÔNG THỂ** viết `BEGIN TRANSACTION ... ROLLBACK` của SQL xuyên qua 3 máy chủ khác nhau! (Còn giao thức khóa 2 pha **2PC** thì giữ khóa bảng xuyên mạng khiến cả 3 DB treo nghẽn cực chậm và sập khi Coordinator chết!)',
      visibleNodes: ['orch', 'flight', 'hotel', 'pay'],
      highlight: ['flight', 'hotel', 'pay'],
      packets: [
        { from: 'orch', to: 'flight', type: 'request', label: 'T1: Đặt vé (Commit DB #1)' },
        { from: 'flight', to: 'hotel', type: 'request', label: 'T2: Đặt phòng (Commit DB #2)' },
        { from: 'hotel', to: 'pay', type: 'error', label: 'T3: Thẻ hết tiền → LỖI! Làm sao hoàn tác T1 & T2?' },
      ],
      metrics: { 'SQL ROLLBACK': 'Bất khả thi xuyên 3 DB', '2PC (XA)': 'Khóa chặn nặng, không scale được' },
    },
    {
      title: 'Giải pháp — Saga Pattern: Chuỗi giao dịch cục bộ nối tiếp + Giao dịch Bù trừ!',
      shortTitle: 'Luồng thuận',
      phase: 'solution',
      body: '**Saga Pattern** phá 1 giao dịch phân tán lớn thành chuỗi các **Local ACID Transaction (`T1 → T2 → T3`)**, mỗi bước hoàn tất sẽ kích hoạt bước kế tiếp. Song song, MỌI bước `Ti` đều phải thiết kế sẵn một **Giao dịch Bù trừ (`Ci` — Compensating Transaction)** để hoàn tác về mặt nghiệp vụ nếu bước phía sau thất bại!',
      visibleNodes: ['orch', 'bus', 'flight', 'hotel', 'pay'],
      highlight: ['orch', 'flight', 'hotel'],
      packets: [
        { from: 'orch', to: 'bus', type: 'request', label: '1. ReserveFlight (T1) → OK' },
        { from: 'bus', to: 'flight', type: 'response', label: 'FlightReserved (Đã Commit DB1)' },
        { from: 'bus', to: 'hotel', type: 'request', label: '2. ReserveHotel (T2) → OK' },
        { from: 'bus', to: 'pay', type: 'request', label: '3. ChargeCard (T3)...' },
      ],
      metrics: { 'T1 (Đặt vé)': 'Bù trừ C1 = Hủy vé', 'T2 (Đặt phòng)': 'Bù trừ C2 = Hủy phòng' },
    },
    {
      title: 'Khi bước 3 (Thanh toán) thất bại → Kích hoạt chuỗi Bù trừ ngược (`C2 → C1`)!',
      shortTitle: 'Bù trừ (Undo)',
      phase: 'solution',
      body: 'Khi `Payment` báo thẻ không đủ số dư (**T3 Failed**), ta không thể "xóa lịch sử" trong DB1 và DB2 bằng SQL Rollback. Thay vào đó, **Saga Orchestrator** phát lệnh bù trừ ngược: gọi **`C2: CancelHotel`** (nhả phòng khách sạn) rồi **`C1: CancelFlight`** (nhả ghế máy bay) → cả 3 dịch vụ trở về trạng thái nhất quán cuối cùng (**Eventual Consistency**)!',
      visibleNodes: ['orch', 'bus', 'flight', 'hotel', 'pay'],
      highlight: ['orch', 'bus', 'hotel', 'flight'],
      packets: [
        { from: 'pay', to: 'bus', type: 'error', label: 'PaymentFailed (Thẻ hết tiền!)' },
        { from: 'bus', to: 'orch', type: 'error', label: 'Bắt đầu luồng Bù trừ!' },
        { from: 'orch', to: 'hotel', type: 'event', label: 'C2: CancelHotel (Nhả phòng!)' },
        { from: 'orch', to: 'flight', type: 'event', label: 'C1: CancelFlight (Nhả vé!)' },
      ],
      metrics: { 'Nhất quán': 'Eventual Consistency (BASE)', 'Yêu cầu C1, C2': 'Phải Idempotent & Retry tới khi xong!' },
    },
    {
      title: 'Hai cách điều phối Saga: Choreography (Tự nhảy theo nhạc) vs Orchestration (Có Nhạc trưởng)',
      shortTitle: '2 kiểu Saga',
      phase: 'solution',
      body: '**Choreography**: Không có trung tâm — `Flight` xong tự phát event `FlightReserved`, `Hotel` nghe thấy tự đặt phòng rồi phát `HotelReserved` (gọn nhẹ khi chỉ 2–3 bước, nhưng lên 6–8 bước sẽ rối như mạng nhện!). **Orchestration**: Có 1 **Saga Orchestrator** (như Temporal / AWS Step Functions / State Machine) làm nhạc trưởng ra lệnh từng bước và theo dõi trạng thái toàn cục cực kỳ minh bạch!',
      visibleNodes: ['orch', 'bus', 'flight', 'hotel', 'pay'],
      highlight: ['orch'],
      packets: [
        { from: 'orch', to: 'bus', type: 'event', label: 'Orchestrator: Nhìn 1 chỗ rõ toàn bộ 10 bước!' },
        { from: 'bus', to: 'flight', type: 'request', label: 'Step 1' },
        { from: 'bus', to: 'hotel', type: 'request', label: 'Step 2' },
        { from: 'bus', to: 'pay', type: 'request', label: 'Step 3' },
      ],
      metrics: { '2–3 bước đơn giản': 'Choreography', 'Luồng phức tạp ≥ 4 bước': 'Orchestration (Khuyên dùng!)' },
    },
    {
      title: 'Tổng kết Module 8: Tư duy hệ phân tán hiện đại đã hoàn chỉnh!',
      shortTitle: 'Hoàn tất M8',
      phase: 'recap',
      body: 'Bạn vừa chạm tới những trụ cột kiến trúc khó nhất của hệ thống Backend phân tán: **Service Discovery** tìm nhau tự động → **Circuit Breaker** chặn lỗi dây chuyền → **Queue & Kafka Outbox** truyền thông điệp bền bỉ → **Saga Pattern** giữ nhất quán dữ liệu xuyên nhiều Microservices mà không cần khóa DB!',
      visibleNodes: ['dns', 'orch', 'bus', 'flight', 'hotel', 'pay'],
      highlight: ['dns', 'orch', 'bus'],
      packets: [
        { from: 'orch', to: 'dns', type: 'dns', label: 'Discovery OK' },
        { from: 'orch', to: 'bus', type: 'response', label: 'Saga Completed!' },
      ],
      metrics: { 'Tính chất Saga': 'A-C-D (thiếu Isolation → cần xử lý!)', 'Công cụ thực chiến': 'Temporal · Step Functions' },
    },
  ],
  theory: {
    intro:
      'Trong một cụm Microservices thực thụ, có hai câu hỏi hóc búa nhất mà mọi kỹ sư Senior phải trả lời được: (1) *Khi hàng trăm container bật/tắt đổi IP liên tục, làm sao chúng tìm thấy nhau?* (**Service Discovery**) và (2) *Khi một nghiệp vụ chạm vào 3–4 Database độc lập mà bước cuối lỗi, làm sao không để lại "dữ liệu mồ côi"?* (**Saga Pattern**).',
    beginnerAnalogy: {
      headline: 'Service Discovery giống "Tổng đài danh bạ nội bộ tự cập nhật", còn Saga Pattern giống "Công ty du lịch đặt combo Vé + Khách sạn và biết cách gọi hủy từng chỗ nếu bạn không thanh toán được"!',
      story:
        '- **Service Discovery**: Các nhân viên trong tập đoàn thay đổi bàn làm việc liên tục mỗi ngày. Thay vì ghi nhớ số bàn cứng (`10.0.1.5`), bạn chỉ cần gọi tổng đài nội bộ hỏi *"Nối máy tới phòng Đặt vé máy bay (`flight-svc`)"* — tổng đài luôn biết đúng ai đang ngồi bàn nào và còn tỉnh táo làm việc!\n- **Saga Pattern (Đặt combo du lịch Phú Quốc)**:\n  - Bạn nhờ cô nhân viên điều phối (**Saga Orchestrator**) đặt trọn gói: (1) Giữ vé Vietnam Airlines → (2) Giữ phòng Vinpearl → (3) Quẹt thẻ tín dụng.\n  - Vietnam Airlines và Vinpearl là 2 công ty hoàn toàn riêng biệt (2 Database khác nhau) — không thể "đóng băng" cả hai công ty chờ bạn quẹt thẻ xong mới bán cho người khác!\n  - Bước 1 giữ vé xong (đã xuất mã đặt chỗ tạm), Bước 2 giữ phòng xong. Tới Bước 3 quẹt thẻ thì **thẻ hết hạn mức**!\n  - Lúc này không thể dùng cỗ máy thời gian quay ngược quá khứ — cô điều phối phải chủ động gọi điện thực hiện **Giao dịch bù trừ**: gọi Vinpearl **hủy mã phòng (`C2`)**, gọi Vietnam Airlines **hủy mã vé (`C1`)**, rồi báo bạn đặt tour thất bại mà không hề bị treo vé hay trừ oan tiền!',
      mapping: [
        { realLife: 'Tổng đài nội bộ tự cập nhật số bàn mới của từng phòng ban', techConcept: 'Service Discovery (K8s DNS / Consul)', meaning: 'Ánh xạ tên dịch vụ logic (`flight-svc`) sang danh sách IP động đang khỏe mạnh.' },
        { realLife: 'Cô điều phối cầm danh sách kiểm tra từng bước đặt combo', techConcept: 'Saga Orchestrator (Temporal / Step Functions)', meaning: 'Quản lý tập trung trạng thái quy trình, phát lệnh thuận và lệnh bù trừ khi lỗi.' },
        { realLife: 'Gọi điện hủy mã phòng & hủy mã vé đã lỡ đặt ở bước trước', techConcept: 'Compensating Transaction (Giao dịch bù trừ)', meaning: 'Nghiệp vụ đối ứng để hoàn tác kết quả của một Local Transaction đã commit.' },
        { realLife: 'Ghi trạng thái "Đang giữ chỗ chờ thanh toán" thay vì "Đã xác nhận"', techConcept: 'Semantic Lock (Khóa ngữ nghĩa)', meaning: 'Tránh rắc rối thiếu cô lập (Isolation) khi giao dịch Saga đang chạy dở dang.' },
      ],
    },
    sections: [
      {
        heading: 'Hai mô hình Service Discovery: Client-Side vs Server-Side (Kubernetes/Docker)',
        paragraphs: [
          'Cả hai đều có một **Service Registry** (nơi lưu danh sách `tên dịch vụ → [IP:Port đang sống]` được cập nhật qua Health Check), chỉ khác ở chỗ AI là người tra cứu và chọn IP đích:',
        ],
        table: {
          headers: ['Tiêu chí', 'Client-Side Discovery', 'Server-Side Discovery (Phổ biến nhất hiện nay)'],
          rows: [
            ['Cách hoạt động', 'Client tự hỏi Registry (VD: Eureka/Consul) lấy danh sách IP rồi **tự chạy thuật toán Load Balancing** chọn 1 IP để gọi', 'Client chỉ gọi tên DNS nội bộ (`http://flight-svc`) tới **Load Balancer/Router của nền tảng**, nền tảng tự tra Registry và chuyển tiếp'],
            ['Ưu điểm', 'Ít hơn 1 bước hop mạng trung gian; client tự tùy chỉnh chiến lược chọn server', 'Code ứng dụng **hoàn toàn sạch & độc lập ngôn ngữ** (Go, Node, Python đều chỉ gọi 1 URL DNS bình thường!)'],
            ['Nhược điểm', 'Phải nhúng thư viện Discovery + Load Balancer vào MỌI ngôn ngữ lập trình của team', 'Phụ thuộc hạ tầng nền tảng (K8s / Cloud LB)'],
            ['Đại diện tiêu biểu', 'Netflix Eureka + Spring Cloud LoadBalancer, gRPC client-side LB', '**Kubernetes Service + CoreDNS + kube-proxy**, Docker Compose DNS, AWS ALB'],
          ],
        },
      },
      {
        heading: 'So sánh Saga Choreography vs Saga Orchestration & Giải pháp thiếu Isolation',
        paragraphs: [
          'Một điểm nâng cao cực kỳ quan trọng: Saga chỉ đạt **ACD** (thiếu chữ **I — Isolation** của ACID!) vì kết quả trung gian của bước `T1` đã được commit vào DB1 trước khi bước `T3` xong, nên người khác có thể nhìn thấy dữ liệu đang chạy dở! Do đó ta kết hợp **Semantic Lock** (trạng thái `PENDING_CONFIRMATION`) và chọn đúng kiểu điều phối:',
        ],
        table: {
          headers: ['Tiêu chí', 'Saga Choreography (Không nhạc trưởng)', 'Saga Orchestration (Có Orchestrator)'],
          rows: [
            ['Cách phối hợp', 'Mỗi service tự nghe Event và phát Event tiếp theo trên Kafka/RabbitMQ', 'Một Orchestrator trung tâm gửi Command tới từng service và nhận phản hồi'],
            ['Độ ghép nối', 'Các service không biết nhau, nhưng **luồng nghiệp vụ bị xé lẻ khắp nơi**', 'Orchestrator biết danh sách bước, còn các service con hoàn toàn độc lập không biết nhau'],
            ['Dễ theo dõi & debug?', 'Rất khó hình dung bức tranh tổng thể khi vượt quá 4 dịch vụ (dễ tạo vòng lặp sự kiện)', '**Cực kỳ dễ quan sát** (nhìn 1 State Machine thấy ngay đơn #77 đang kẹt ở bước nào!)'],
            ['Điểm cần lưu ý', 'Tuyệt vời cho luồng đơn giản 2–3 bước', 'Phải giữ Orchestrator mỏng (chỉ điều phối trạng thái, không ôm logic nghiệp vụ) và chạy HA bền vững'],
            ['Công cụ thực chiến', 'Apache Kafka, RabbitMQ, AWS EventBridge', '**Temporal.io**, AWS Step Functions, Camunda, Axon'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Thảm họa "Giao dịch Bù trừ bị lỗi hoặc mất mạng!" (Compensating Transaction Failure)',
        scenario: '`Payment` thất bại nên Orchestrator gửi lệnh bù trừ `C1: CancelFlight` sang `Flight Service`, nhưng đúng lúc đó `Flight Service` lại đang restart mất 10 giây!',
        impact: 'Nếu Orchestrator bỏ qua lỗi mà không retry `C1`, chiếc vé máy bay bị kẹt giữ chỗ mãi mãi (Phantom Reservation) gây thất thoát doanh thu!',
        mitigation: 'Các bước bù trừ (`Compensating Transactions`) được quy ước là **Pivot-Back / Retriable Transactions**: chúng PHẢI được thiết kế **Idempotent** và được Orchestrator/Queue **Retry bền bỉ (với Exponential Backoff)** cho đến khi thành công 100% — nếu vẫn lỗi sau nhiều giờ thì bắn Alert khẩn cấp để đội vận hành can thiệp thủ công.',
      },
      {
        title: 'Lỗ hổng thiếu Cô lập (Dirty Read / Lost Update) trong lúc Saga chạy dở dang',
        scenario: 'Tour #77 vừa chạy xong `T1` (trừ 1 ghế trên chuyến bay VN210, chưa thanh toán). Đúng lúc đó một tiến trình báo cáo doanh thu hoặc khách hủy chuyến đọc nhầm đơn chưa hoàn tất, hoặc Tour #77 bị lỗi hủy ở bước 3 sau khi khách đã nhìn thấy email "Đã giữ vé".',
        impact: 'Trải nghiệm khách hàng lẫn lộn hoặc lệch số liệu báo cáo tạm thời.',
        mitigation: 'Áp dụng **Semantic Lock (Khóa ngữ nghĩa)**: bước `T1` và `T2` chỉ lưu bản ghi ở trạng thái trung gian **`PENDING`** (chưa chính thức xác nhận). Chỉ sau khi vượt qua **Pivot Transaction** (`T3: Payment` thành công — điểm không quay đầu), Orchestrator mới phát lệnh cập nhật sang **`CONFIRMED`**!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách xử lý giao dịch xuyên 3 Microservices',
        junior: 'Cố tìm thư viện bật Distributed Transaction **Two-Phase Commit (2PC / XA)** xuyên 3 PostgreSQL server để "giống y hệt `BEGIN/COMMIT` thời Monolith"!',
        senior: 'Hiểu rõ 2PC không phù hợp Microservices (giữ khóa dài làm giảm mạnh thông lượng, không hỗ trợ dịch vụ NoSQL hay cổng thanh toán ngoài như VNPay/Stripe) → chủ động thiết kế **Saga Orchestration + Pivot Transaction + Idempotent Compensating Transactions**.',
      },
      {
        topic: 'Tư duy "Giao dịch nào có thể bù trừ, giao dịch nào KHÔNG?"',
        junior: 'Đặt bước **Gửi email xác nhận vé** hoặc **Gọi API xuất vé không hoàn hủy** nằm ở Bước 1 trước khi thu tiền!',
        senior: 'Sắp xếp thứ tự Saga cực kỳ chặt chẽ theo 3 nhóm của Chris Richardson: **(1) Compensatable** (có thể hủy dễ dàng: giữ chỗ tạm `PENDING`) → **(2) Pivot Transaction** (điểm quyết định không quay đầu: trừ tiền thẻ) → **(3) Retriable** (chắc chắn sẽ thử tới khi xong: xuất vé chính thức `CONFIRMED` & gửi email)!',
      },
    ],
    myths: [
      {
        myth: 'Compensating Transaction (Giao dịch bù trừ) nghĩa là xóa bản ghi trong Database để quay về nguyên trạng cũ như `SQL ROLLBACK`.',
        truth:
          'KHÔNG! Bạn **không xóa lịch sử** trong hệ phân tán (cũng không thể "thu hồi" email đã gửi hay lệnh ngân hàng đã ghi sổ). Bù trừ là tạo thêm một **nghiệp vụ mới có tác dụng đối ứng** (ví dụ tạo giao dịch `REFUND +500k` để bù cho `DEBIT -500k`, hoặc chuyển trạng thái vé từ `PENDING` sang `CANCELLED`) để giữ nguyên dấu vết kiểm toán (Audit Trail)!',
      },
      {
        myth: 'Dùng Kubernetes là không cần quan tâm đến việc Service này tìm Service kia nữa.',
        truth:
          'Kubernetes giúp tự động hóa Server-side Service Discovery qua **Service + CoreDNS**, nhưng kỹ sư vẫn phải cấu hình đúng **`Readiness Probe`** (nếu không K8s vẫn đẩy traffic vào pod chưa khởi động xong!) và lưu ý hành vi **HTTP Keep-Alive / gRPC kết nối dài** (L4 kube-proxy không tự chia lại từng request trên 1 kết nối TCP dài của gRPC — cần L7 LB hoặc Envoy/Service Mesh!).',
      },
    ],
    references: [
      { label: 'Microservices.io — Pattern: Saga (Choreography & Orchestration)', url: 'https://microservices.io/patterns/data/saga.html' },
      { label: 'Kubernetes Docs — Service, Load Balancing, and Networking (DNS)', url: 'https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/' },
      { label: 'Temporal Docs — Saga Pattern Implementation Guide', url: 'https://temporal.io/blog/compensating-actions-part-of-a-complete-breakfast-with-sagas' },
    ],
  },
  realWorld: [
    {
      app: 'Traveloka / Agoda / GrabPay / MoMo',
      tag: 'Saga Orchestration thực chiến',
      title: 'Đặt combo Vé máy bay + Khách sạn + Thanh toán ví điện tử xuyên nhiều đối tác bên ngoài',
      story:
        'Khi bạn đặt combo du lịch trên Traveloka, hệ thống phải làm việc đồng thời với hệ thống đặt chỗ hàng không (Amadeus/Vietnam Airlines), hệ thống phòng khách sạn và cổng thanh toán ngân hàng — hoàn toàn không thể dùng chung 1 ACID Transaction! Một **Saga Orchestrator** quản lý từng bước với trạng thái bền bỉ (`HOLD_FLIGHT → HOLD_HOTEL → CHARGE_PAYMENT → CONFIRM_ALL`). Nếu ngân hàng từ chối thẻ hoặc hãng bay báo hết chỗ ở giây cuối, Orchestrator tự động kích hoạt lệnh bù trừ hoàn tiền ví điện tử và nhả phòng khách sạn một cách có thứ tự, có nhật ký đầy đủ để CSKH đối soát từng mili-giây.',
      takeaway: 'Saga Pattern biến sự hỗn loạn của nhiều hệ thống rời rạc thành một quy trình kinh doanh nhất quán, an toàn và có thể kiểm toán.',
    },
  ],
  lab: {
    summary: 'Chạy một **Saga Orchestrator** mini bằng Node.js mô phỏng trọn vẹn kịch bản Đặt Tour (Vé máy bay + Khách sạn + Thanh toán thất bại → tự động chạy ngược chuỗi Giao dịch bù trừ `C2 → C1`).',
    tools: ['Node.js', 'Terminal'],
    steps: [
      {
        title: 'Chạy mô phỏng Saga Orchestrator tự động kích hoạt Compensating Transactions',
        instruction: 'Chạy đoạn script Node.js sau để quan sát `T1 (Flight)` và `T2 (Hotel)` thành công, `T3 (Payment)` ném lỗi và Orchestrator lập tức chạy ngược `C2 (CancelHotel)` → `C1 (CancelFlight)`.',
        command: 'node -e "const steps=[{n:\'Flight\',do:()=>1,undo:()=>console.log(\'UNDO Flight\')},{n:\'Hotel\',do:()=>1,undo:()=>console.log(\'UNDO Hotel\')},{n:\'Pay\',do:()=>{throw \'No money\'},undo:()=>console.log(\'UNDO Pay\')}];const done=[];try{for(const s of steps){s.do();console.log(\'OK\',s.n);done.push(s);}}catch(e){console.log(\'FAIL:\',e);while(done.length)done.pop().undo();}"',
        expectedOutput: 'OK Flight\nOK Hotel\nFAIL: No money\nUNDO Hotel\nUNDO Flight',
        tip: 'Thứ tự hoàn tác luôn đi theo nguyên tắc **LIFO (ngược lại với thứ tự đã làm)**: hủy Hotel trước rồi mới hủy Flight!',
      },
      {
        title: 'Quan sát cơ chế DNS nội bộ / phân giải nhiều IP dịch vụ',
        instruction: 'Kiểm tra trong Docker Compose (nếu có) hoặc nhớ quy tắc: 2 container nằm chung 1 Docker network có thể gọi nhau bằng đúng tên service (VD: `http://flight-svc:8080`) nhờ Embedded DNS ở `127.0.0.11`.',
        command: 'node -e "require(\'dns\').resolve4(\'cloudflare.com\',(e,ips)=>console.log(\'Discovered IPs:\',ips))"',
        expectedOutput: "Discovered IPs: [ '104.16.132.229', '104.16.133.229' ]",
      },
    ],
    reflectionQuestions: [
      'Tại sao trong kịch bản Đặt Tour trên, bước **Gửi email "Chúc mừng bạn đã đặt tour thành công"** phải xếp SAU bước Thanh toán thay vì xếp trước?',
      'Nếu chính máy chủ chạy **Saga Orchestrator** bị sập nguồn ngay sau khi vừa chạy xong `C2 (CancelHotel)` mà chưa kịp chạy `C1 (CancelFlight)`, làm sao hệ thống biết để chạy tiếp `C1` khi Orchestrator khởi động lại?',
    ],
  },
  quiz: [
    {
      id: 'm8-05-q1',
      kind: 'single',
      prompt: 'Tại sao các Microservice chạy trên Docker/Kubernetes cần **Service Discovery** thay vì ghi cứng (hardcode) địa chỉ IP trong file cấu hình?',
      options: [
        'Vì địa chỉ IPv4 không hoạt động bên trong container',
        'Vì Container/Pod được tạo mới, tiêu hủy và Auto-Scale liên tục khiến IP nội bộ thay đổi động — cần Service Registry / Internal DNS để tự động tra ra danh sách IP đang khỏe mạnh',
        'Vì Service Discovery giúp thay thế hoàn toàn HTTPS',
        'Vì hệ điều hành Linux cấm kết nối bằng IP',
      ],
      correctIndex: 1,
      explanation: 'Trong môi trường Cloud-Native, IP của các instance là tạm thời (ephemeral); Service Discovery cung cấp tên logic ổn định ánh xạ tới các instance khỏe mạnh hiện thời.',
    },
    {
      id: 'm8-05-q2',
      kind: 'single',
      prompt: 'Vì sao các kiến trúc Microservices (Database-per-Service) thường dùng **Saga Pattern** thay vì giao thức khóa phân tán **Two-Phase Commit (2PC)**?',
      options: [
        'Vì 2PC không hỗ trợ ngôn ngữ tiếng Việt',
        'Vì 2PC phải giữ khóa tài nguyên (lock) trên nhiều DB xuyên qua mạng làm giảm nặng thông lượng, tạo điểm nghẽn đồng bộ và không hoạt động được với NoSQL hay API thanh toán bên thứ 3',
        'Vì Saga nhanh hơn gọi hàm trong RAM',
        'Vì PostgreSQL không có ACID Transaction cục bộ',
      ],
      correctIndex: 1,
      explanation: '2PC hy sinh tính sẵn sàng (Availability) và thông lượng để giữ khóa đồng bộ xuyên nhiều hệ thống; Saga ưu tiên độ sẵn sàng cao và nhất quán cuối cùng (Eventual Consistency).',
    },
    {
      id: 'm8-05-q3',
      kind: 'incident',
      context: 'Một hệ thống đặt vé du lịch triển khai **Saga Choreography** qua Kafka cho quy trình gồm 9 Microservice (Flight → Hotel → Car → Insurance → Voucher → Wallet → Bank → Invoice → Loyalty). Sau 6 tháng phát triển, mỗi lần có 1 đơn hàng bị kẹt lỗi, không kỹ sư nào biết luồng sự kiện đang dừng ở đâu, thậm chí xuất hiện vòng lặp sự kiện vô hạn giữa `Voucher` và `Wallet`!',
      prompt: 'Hướng tái cấu trúc nào phù hợp nhất cho quy trình phức tạp 9 bước này?',
      options: [
        'Gộp hết 9 dịch vụ vào chung 1 bảng Excel',
        'Chuyển từ Saga Choreography sang **Saga Orchestration** (dùng Orchestrator như Temporal / Step Functions) để quản lý tập trung trạng thái, thứ tự các bước và luồng bù trừ rõ ràng',
        'Tắt hoàn toàn các giao dịch bù trừ',
        'Đổi từ Kafka sang email SMTP',
      ],
      correctIndex: 1,
      explanation: 'Choreography gọn cho 2–3 bước nhưng nhanh chóng biến thành "mạng nhện sự kiện" khi quy trình có nhiều bước rẽ nhánh; Orchestration đưa toàn bộ luồng điều phối về 1 State Machine minh bạch dễ theo dõi.',
    },
    {
      id: 'm8-05-q4',
      kind: 'single',
      prompt: 'Tính chất bắt buộc nào phải có ở mọi **Compensating Transaction** (Giao dịch bù trừ, ví dụ `CancelHotel` hay `RefundPayment`) trong Saga Pattern?',
      options: [
        'Phải xóa sạch lịch sử cũ trong Database không để lại dấu vết',
        'Phải **Idempotent** (gọi bù trừ 1 lần hay 3 lần do Retry vẫn chỉ hủy/hoàn tiền đúng 1 lần) và được Retry bền bỉ cho tới khi thành công',
        'Chỉ được phép chạy 1 lần duy nhất, lỗi là bỏ qua luôn',
        'Phải chạy đồng bộ trong dưới 1 mili-giây',
      ],
      correctIndex: 1,
      explanation: 'Trong hệ phân tán, lệnh bù trừ có thể phải retry nhiều lần do mạng chập chờn — nếu không Idempotent sẽ gây thảm họa hoàn tiền 2 lần!',
    },
    {
      id: 'm8-05-q5',
      kind: 'single',
      prompt: 'Trong Saga Pattern, kỹ thuật **Semantic Lock (Khóa ngữ nghĩa)** (VD: lưu đơn ở trạng thái `PENDING` cho tới khi toàn bộ Saga xong mới đổi thành `CONFIRMED`) dùng để khắc phục nhược điểm nào của Saga so với ACID?',
      options: [
        'Khắc phục việc thiếu tính **Isolation (Cô lập)** — ngăn các giao dịch khác thao tác nhầm lên dữ liệu đang chạy dở dang trước khi Saga hoàn tất',
        'Khắc phục việc thiếu tính Durability',
        'Thay thế cho chứng chỉ TLS',
        'Giảm kích thước ổ cứng của Database',
      ],
      correctIndex: 0,
      explanation: 'Vì mỗi Local Transaction đã commit ngay xuống DB riêng, Saga không có Isolation tự động; Semantic Lock dùng trạng thái nghiệp vụ (`PENDING` / `CONFIRMED` / `CANCELLED`) để kiểm soát an toàn.',
    },
  ],
  interview: [
    {
      question: 'Phân loại 3 loại giao dịch trong một quy trình Saga theo Chris Richardson: **Compensatable**, **Pivot** và **Retriable**. Cho ví dụ cụ thể với bài toán đặt tour.',
      answer:
        '(1) **Compensatable Transactions** (có thể bù trừ nếu sau đó lỗi): `Giữ vé máy bay (PENDING)` và `Giữ phòng khách sạn (PENDING)`. (2) **Pivot Transaction** (điểm bản lề không quay đầu — nếu nó thành công thì cả Saga buộc phải đi tới đích; nếu nó thất bại thì chạy bù trừ các bước trước): `Trừ tiền thẻ thanh toán`. (3) **Retriable Transactions** (nằm sau Pivot, được đảm bảo chắc chắn sẽ thử lại tới khi thành công): `Chốt xác nhận vé (CONFIRMED)`, `Chốt phòng (CONFIRMED)` và `Gửi email vé điện tử`.',
    },
    {
      question: 'Tại sao khi gọi **gRPC** trên Kubernetes Service (mặc định dùng `kube-proxy` L4), tải lại có thể bị dồn hết vào 1 Pod duy nhất dù Service Discovery trả đúng 5 Pod?',
      answer:
        'Vì gRPC chạy trên **HTTP/2 giữ 1 kết nối TCP dài duy nhất (Persistent Connection)** để ghép nhiều request. `kube-proxy` chỉ cân bằng tải ở tầng **L4 (lúc mới mở kết nối TCP)** nên mọi request tiếp theo trên kết nối đó đều đi thẳng vào đúng 1 Pod ban đầu! Giải pháp là dùng **Headless Service + Client-side L7 Load Balancing** hoặc **Service Mesh (Envoy/Istio/Linkerd)** để chia tải ở từng request HTTP/2.',
    },
  ],
  deliverable: {
    title: 'Thiết kế bản đặc tả **Saga Orchestration** hoàn chỉnh cho luồng Mua Vé Concert + Giao Vé Tận Nhà',
    brief: `Khi khách mua vé concert trên hệ thống gồm 4 Microservices: \`Ticket\`, \`Voucher\`, \`Payment\`, \`Delivery\`.
Hãy vẽ/liệt kê bảng đặc tả Saga gồm:
1) Thứ tự 4 bước chuẩn xác, phân loại rõ đâu là **Compensatable**, đâu là **Pivot** và đâu là **Retriable**
2) Giao dịch bù trừ (Compensating Transaction) tương ứng cho từng bước trước Pivot
3) Cách lưu trạng thái Saga bền bỉ (Saga Execution Log) để Orchestrator crash giữa chừng vẫn phục hồi chạy tiếp được.`,
    rubric: [
      '35% Sắp xếp đúng thứ tự nghiệp vụ: `1. Giữ vé (PENDING)` → `2. Khóa Voucher (PENDING)` → `3. Thanh toán (Pivot)` → `4. Chốt vé CONFIRMED & Tạo vận đơn Delivery (Retriable)`',
      '35% Xác định chính xác Compensating Transaction Idempotent cho bước 1 (`ReleaseTicket`) và bước 2 (`UnlockVoucher`) khi bước 3 thất bại',
      '30% Nêu rõ cơ chế lưu lịch sử trạng thái Saga (`saga_instances` table / Event Log như Temporal) để khôi phục (Resume) khi Orchestrator restart',
    ],
    sampleSolution: `| Bước | Service | Hành động thuận (\`Ti\`) | Phân loại | Bù trừ (\`Ci\`) nếu lỗi sau đó |
|---|---|---|---|---|
| 1 | \`Ticket\` | Giữ ghế trạng thái \`PENDING\` (Semantic Lock) | Compensatable | \`ReleaseTicket\` (Nhả ghế về \`AVAILABLE\`) |
| 2 | \`Voucher\` | Đánh dấu mã giảm giá \`LOCKED\` | Compensatable | \`UnlockVoucher\` (Trả lại mã cho khách) |
| 3 | \`Payment\` | Trừ tiền thẻ/ví (kèm \`Idempotency-Key\`) | **Pivot Transaction** | *(Điểm quyết định: lỗi ở đây → chạy \`C2 → C1\`)* |
| 4 | \`Ticket\` + \`Delivery\` | Đổi vé sang \`CONFIRMED\` & tạo đơn giao vé | **Retriable** | *(Không hủy: Retry bền bỉ cho tới khi xong!)* |

- **Khôi phục khi Orchestrator crash:** Mọi chuyển đổi trạng thái (\`STARTED → TICKET_RESERVED → VOUCHER_LOCKED → PAYMENT_FAILED → COMPENSATING → ABORTED\`) đều được ghi bền bỉ xuống bảng \`saga_state\` (hoặc nền tảng như **Temporal**). Khi Orchestrator khởi động lại, nó quét các Saga chưa kết thúc và tiếp tục gửi lại đúng lệnh/lệnh bù trừ đang dở (an toàn nhờ mọi bước đều Idempotent).`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu có trường hợp cực hiếm: khách thanh toán thành công (vượt qua Pivot), nhưng ngay lúc đó bước `ConfirmFlight` lại bị hãng hàng không bên ngoài từ chối vì lỗi hệ thống của họ (overbooking) — bạn xử lý thế nào trong Saga?',
      expectedPoints: 'Trong thực tế với đối tác bên ngoài, ngay cả bước sau Pivot đôi khi vẫn có thể thất bại nghiệp vụ. Lúc đó quy trình chuyển sang nhánh **Manual/Automated Compensation mở rộng**: tự động kích hoạt lệnh **`RefundPayment`** (tạo giao dịch hoàn tiền mới cho khách kèm thông báo xin lỗi + voucher bồi thường), chạy `CancelHotel` và tạo ticket cảnh báo cho đội CSKH theo dõi đảm bảo tiền về tài khoản khách.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Làm sao bạn phát hiện một phiên Saga bị "treo lơ lửng" (Stuck Saga — mãi ở trạng thái `PENDING` suốt 2 tiếng không tiến cũng không lùi) do một sự kiện phản hồi bị mất?',
      expectedPoints: 'Mọi bước trong Saga Orchestrator bắt buộc phải có **Step Timeout** (VD: sau 5 phút không thấy `PaymentSucceeded` hay `PaymentFailed`, Orchestrator chủ động gọi API truy vấn trạng thái thật của `Payment` — **Reconciliation / Active Query** — để biết chắc đã trừ tiền chưa rồi mới quyết định đi tiếp hay bù trừ!). Đồng thời có Metric & Alert theo dõi số lượng `stuck_sagas` vượt ngưỡng thời gian.',
    },
  ],
};
